import config from "../../utils/config.js";
import { findActiveChannelConnection } from "./channel.service.js";

const META_API_TIMEOUT_MS = 8000;
const TYPING_TIMEOUT_MS = 2500;
const CHANNEL_TEXT_LIMITS = {
  instagram: 1000,
  messenger: 2000,
  whatsapp: 4096,
};

export const splitMessageChunks = (text = "", maxLen = 1000) => {
  const clean = String(text || "").trim();
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];

  const chunks = [];
  let remaining = clean;
  while (remaining.length > maxLen) {
    let splitIdx = remaining.lastIndexOf("\n", maxLen);
    if (splitIdx < Math.floor(maxLen * 0.4)) {
      splitIdx = remaining.lastIndexOf(" ", maxLen);
    }
    if (splitIdx <= 0) {
      splitIdx = maxLen;
    }
    chunks.push(remaining.slice(0, splitIdx).trim());
    remaining = remaining.slice(splitIdx).trim();
  }
  if (remaining) chunks.push(remaining);
  return chunks.filter(Boolean);
};

const postToMetaGraph = async (
  url,
  accessToken,
  payload,
  timeoutMs = META_API_TIMEOUT_MS,
) => {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(timeoutMs),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg = data?.error?.message || `Meta API HTTP ${res.status}`;
    throw new Error(errMsg);
  }
  return data;
};

const sendWhatsAppTurn = async ({ conn, to, text, attachments = [] }) => {
  const url = `https://graph.facebook.com/${config.META_GRAPH_VERSION}/${conn.external_account_id}/messages`;
  let primaryMessageId = null;

  for (const att of attachments.slice(0, 5)) {
    if (!att?.url) continue;
    const isDoc = att.type === "document";
    try {
      await postToMetaGraph(url, conn.access_token, {
        messaging_product: "whatsapp",
        to,
        type: isDoc ? "document" : "image",
        ...(isDoc
          ? { document: { link: att.url, filename: att.title || "menu.pdf" } }
          : { image: { link: att.url, ...(att.title && { caption: att.title }) } }),
      });
    } catch (err) {
      console.warn("WhatsApp attachment skipped:", err?.message || err);
    }
  }

  for (const chunk of splitMessageChunks(text, CHANNEL_TEXT_LIMITS.whatsapp)) {
    const data = await postToMetaGraph(url, conn.access_token, {
      messaging_product: "whatsapp",
      to,
      type: "text",
      text: { body: chunk },
    });
    primaryMessageId = data?.messages?.[0]?.id || primaryMessageId;
  }

  return primaryMessageId;
};

const sendMetaPageTurn = async ({ conn, channel, to, text, attachments = [] }) => {
  // Explicit asset ID works for both Facebook Page tokens and Instagram Unified Login system user tokens
  const url = `https://graph.facebook.com/${config.META_GRAPH_VERSION}/${conn.external_account_id}/messages`;
  const textLimit = CHANNEL_TEXT_LIMITS[channel] || 1000;
  let primaryMessageId = null;

  for (const att of attachments.slice(0, 5)) {
    if (!att?.url) continue;
    try {
      await postToMetaGraph(url, conn.access_token, {
        recipient: { id: to },
        messaging_type: "RESPONSE",
        message: {
          attachment: {
            type: att.type === "document" ? "file" : "image",
            payload: { url: att.url, is_reusable: true },
          },
        },
      });
    } catch (err) {
      console.warn(`${channel} attachment skipped:`, err?.message || err);
    }
  }

  for (const chunk of splitMessageChunks(text, textLimit)) {
    const data = await postToMetaGraph(url, conn.access_token, {
      recipient: { id: to },
      messaging_type: "RESPONSE",
      message: { text: chunk },
    });
    primaryMessageId = data?.message_id || primaryMessageId;
  }

  return primaryMessageId;
};

/**
 * Fault-isolated outbound channel dispatcher.
 * Never throws; returns delivery_status and external_message_id so callers track ✓ / ❌.
 */
export const dispatchOutboundMessage = async ({
  channel,
  externalAccountId = null,
  aiConfigId = null,
  externalUserId,
  text,
  attachments = [],
} = {}) => {
  if (!channel || channel === "web") {
    return {
      sent: true,
      external_message_id: null,
      delivery_status: "sent",
      delivery_error: null,
    };
  }

  try {
    const conn = await findActiveChannelConnection({
      channel,
      externalAccountId,
      aiConfigId,
    });

    if (!conn || !conn.access_token) {
      return {
        sent: false,
        external_message_id: null,
        delivery_status: "failed",
        delivery_error: `No active ${channel} connection found`,
      };
    }

    const externalMessageId =
      channel === "whatsapp"
        ? await sendWhatsAppTurn({
            conn,
            to: externalUserId,
            text,
            attachments,
          })
        : await sendMetaPageTurn({
            conn,
            channel,
            to: externalUserId,
            text,
            attachments,
          });

    return {
      sent: true,
      external_message_id: externalMessageId,
      delivery_status: "sent",
      delivery_error: null,
    };
  } catch (error) {
    const errMsg = error?.message || "Failed to deliver outbound message";
    console.error(`Channel dispatch error (${channel}):`, errMsg);
    return {
      sent: false,
      external_message_id: null,
      delivery_status: "failed",
      delivery_error: errMsg,
    };
  }
};

/**
 * Sends a non-blocking typing indicator ("typing..." / "يكتب الآن...") on Meta channels.
 * On WhatsApp this also marks the incoming message as read (`status: "read"`).
 */
export const sendTypingIndicator = async ({
  channel,
  externalAccountId = null,
  aiConfigId = null,
  externalUserId = null,
  messageId = null,
} = {}) => {
  if (!channel || channel === "web") {
    return { sent: false, skipped: true };
  }

  try {
    const conn = await findActiveChannelConnection({
      channel,
      externalAccountId,
      aiConfigId,
    });
    if (!conn?.access_token || !conn?.external_account_id) {
      return { sent: false, skipped: true };
    }

    const url = `https://graph.facebook.com/${config.META_GRAPH_VERSION}/${conn.external_account_id}/messages`;

    if (channel === "whatsapp") {
      if (!messageId) return { sent: false, skipped: true };
      await postToMetaGraph(
        url,
        conn.access_token,
        {
          messaging_product: "whatsapp",
          status: "read",
          message_id: String(messageId),
          typing_indicator: { type: "text" },
        },
        TYPING_TIMEOUT_MS,
      );
      return { sent: true };
    }

    if (!externalUserId) return { sent: false, skipped: true };
    await postToMetaGraph(
      url,
      conn.access_token,
      {
        recipient: { id: String(externalUserId) },
        sender_action: "typing_on",
      },
      TYPING_TIMEOUT_MS,
    );
    return { sent: true };
  } catch (error) {
    console.warn(`Typing indicator skipped (${channel}):`, error?.message || error);
    return { sent: false };
  }
};
