import crypto from "crypto";
import config from "../../utils/config.js";
import { channelConnectionModel } from "../../DB/Models/channelConnection.model.js";
import { conversationModel } from "../../DB/Models/conversation.model.js";
import { messageModel } from "../../DB/Models/message.model.js";
import {
  findActiveChannelConnection,
  findConnectionByVerifyToken,
} from "./channel.service.js";
import {
  dispatchOutboundMessage,
  sendTypingIndicator,
} from "./channel.dispatcher.js";
import {
  findExistingExternalMessage,
  handleAiTurn,
  updateMessageDeliveryStatus,
} from "../ai/ai.session.service.js";
import { emitInboxEvent } from "../../utils/realtime.js";
import { sniffMediaMimeType, normalizeMetaWebhookPayload } from "./meta.parser.service.js";
import { downloadMetaMedia, uploadBufferToCloudinarySafe } from "./meta.media.service.js";

const mapWithConcurrency = async (items, limit, worker) => {
  if (!items.length) return [];
  const results = new Array(items.length);
  let cursor = 0;

  const runner = async () => {
    while (cursor < items.length) {
      const idx = cursor++;
      try {
        results[idx] = { status: "fulfilled", value: await worker(items[idx]) };
      } catch (reason) {
        results[idx] = { status: "rejected", reason };
      }
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, runner),
  );
  return results;
};

const groupMessagesBySender = (messages = []) => {
  const buckets = new Map();
  for (const msg of messages) {
    const key = `${msg.channel}:${msg.externalAccountId}:${msg.senderId}`;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(msg);
  }
  return [...buckets.values()];
};

const processIncomingMessage = async (item) => {
  const dedupIds = [
    ...(item.externalMessageIds || []),
    item.externalMessageId,
  ].filter(Boolean);
  if (dedupIds.length > 0 && (await findExistingExternalMessage(dedupIds))) {
    return;
  }

  const conn = await findActiveChannelConnection({
    channel: item.channel,
    externalAccountId: item.externalAccountId,
  });

  if (!conn) {
    console.warn(
      `No active channel connection for ${item.channel}:${item.externalAccountId}`,
    );
    return;
  }

  const slug = conn.aiConfig?.slug || "default";
  const runtimeCfg = await loadRuntimeBusinessConfig(slug).catch(() => null);
  const channelAiEnabled =
    runtimeCfg?.is_ai_enabled !== false &&
    runtimeCfg?.enabled_channels?.[item.channel] !== false;

  // Send immediate non-blocking typing indicator (~150ms) before media download / geocoding
  if (channelAiEnabled) {
    void sendTypingIndicator({
      channel: item.channel,
      externalAccountId: item.externalAccountId,
      aiConfigId: conn.ai_config_id,
      externalUserId: item.senderId,
      messageId: item.externalMessageId,
    }).catch(() => {});
  }

  const [media, enrichedText] = await Promise.all([
    item.mediaRef
      ? downloadMetaMedia(item.mediaRef, conn.access_token)
      : Promise.resolve(null),
    enrichLocationContext({
      text: item.text,
      coordsList: item.locationCoords,
    }),
  ]);

  let mediaUploadPromise = null;
  if (item.mediaRef) {
    if (media?.buffer) {
      mediaUploadPromise = uploadBufferToCloudinarySafe(
        media.buffer,
        media.mimetype,
      );
    } else if (!enrichedText?.trim()) {
      console.warn(
        `Unable to download media for ${item.channel}:${item.externalMessageId}`,
      );
      await dispatchOutboundMessage({
        channel: item.channel,
        externalAccountId: item.externalAccountId,
        aiConfigId: conn.ai_config_id,
        externalUserId: item.senderId,
        text: "عذراً، تعذر تحميل المقطع الصوتي أو الصورة. من فضلك أعد إرسالها أو اكتب طلبك نصياً وسأساعدك فوراً.",
      });
      return;
    }
  }

  const turn = await handleAiTurn({
    message: enrichedText,
    media,
    mediaUploadPromise,
    sessionId: item.senderId,
    externalMessageId: item.externalMessageId,
    externalMessageIds: item.externalMessageIds || [],
    replyToExternalMessageId: item.replyToExternalMessageId || null,
    customerName: item.customerName,
    businessSlug: slug,
    mode: "customer",
    channel: item.channel,
  });

  if (turn.skipped || !turn.reply) return;

  const dispatch = await dispatchOutboundMessage({
    channel: item.channel,
    externalAccountId: item.externalAccountId,
    aiConfigId: conn.ai_config_id,
    externalUserId: item.senderId,
    text: turn.reply,
    attachments: turn.attachments || [],
  });

  if (turn.assistant_message_id) {
    await updateMessageDeliveryStatus({
      messageId: turn.assistant_message_id,
      delivery_status: dispatch.delivery_status,
      delivery_error: dispatch.delivery_error,
      newExternalMessageId: dispatch.external_message_id,
    });
  }
};

export const verifyMetaWebhook = async (req, res, next) => {
  try {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];

    if (mode !== "subscribe" || !token) {
      return res.sendStatus(403);
    }

    if (config.META_VERIFY_TOKEN && token === config.META_VERIFY_TOKEN) {
      return res.status(200).send(String(challenge || ""));
    }

    const conn = await findConnectionByVerifyToken(token);
    if (conn) {
      return res.status(200).send(String(challenge || ""));
    }

    return res.sendStatus(403);
  } catch (error) {
    next(error);
  }
};

export const handleMetaWebhook = async (req, res) => {
  const sigHeader = req.headers["x-hub-signature-256"];
  if (config.META_APP_SECRET) {
    if (!verifyMetaSignature(req.rawBody, sigHeader)) {
      return res.sendStatus(403);
    }
  } else if (config.NODE_ENV === "production") {
    console.error("META_APP_SECRET is required in production to verify webhooks");
    return res.sendStatus(403);
  }

  try {
    const { messages, statuses } = normalizeMetaWebhookPayload(req.body);
    const senderQueues = groupMessagesBySender(messages);

    // Serialize same-sender messages in exact arrival order while running distinct users/statuses with bounded concurrency
    const [statusResults, queueResults] = await Promise.all([
      mapWithConcurrency(statuses, WEBHOOK_STATUS_CONCURRENCY, (st) =>
        updateMessageDeliveryStatus(st),
      ),
      mapWithConcurrency(senderQueues, WEBHOOK_MESSAGE_CONCURRENCY, async (queue) => {
        for (const msg of queue) {
          try {
            await processIncomingMessage(msg);
          } catch (err) {
            console.error(
              `Meta incoming message failed (${msg.channel}:${msg.externalMessageId}):`,
              err?.message || err,
            );
          }
        }
      }),
    ]);

    for (const r of [...statusResults, ...queueResults]) {
      if (r.status === "rejected") {
        console.error(
          "Meta webhook task failed:",
          r.reason?.message || r.reason,
        );
      }
    }

    return res.status(200).send("EVENT_RECEIVED");
  } catch (error) {
    console.error("Meta webhook processing error:", error?.message || error);
    return res.status(200).send("EVENT_RECEIVED");
  }
};

export { sniffMediaMimeType, normalizeMetaWebhookPayload, downloadMetaMedia };
