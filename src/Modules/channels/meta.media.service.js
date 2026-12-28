import { v2 as cloudinary } from "cloudinary";
import { sniffMediaMimeType } from "./meta.parser.service.js";

const isFacebookGraphUrl = (rawUrl) => {
  try {
    return new URL(rawUrl).hostname === "graph.facebook.com";
  } catch {
    return false;
  }
};

const isTextContentType = (res) =>
  cleanMimeType(res.headers.get("content-type") || "").startsWith("text/");

const fetchBinary = async (url, { accessToken = null } = {}) => {
  const headers = {};
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  return await fetch(url, {
    headers,
    signal: AbortSignal.timeout(MEDIA_DOWNLOAD_TIMEOUT_MS),
  });
};

const resolveAttachmentFallbackUrl = async (messageId, accessToken) => {
  if (!messageId || !accessToken) return null;
  const res = await fetch(
    `https://graph.facebook.com/${config.META_GRAPH_VERSION}/${messageId}/attachments`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(MEDIA_DOWNLOAD_TIMEOUT_MS),
    },
  );
  if (!res.ok) return null;
  const body = await res.json().catch(() => null);
  const att = body?.data?.[0];
  return (
    att?.audio_data?.url ||
    att?.image_data?.url ||
    att?.file_url ||
    att?.url ||
    null
  );
};

export const downloadMetaMedia = async (mediaRef, accessToken) => {
  if (!mediaRef || !accessToken) return null;

  try {
    let downloadUrl = mediaRef.url;
    let resolvedMime = mediaRef.mimetype;
    let sendBearer = mediaRef.kind === "whatsapp_id";

    if (mediaRef.kind === "whatsapp_id") {
      const metaRes = await fetch(
        `https://graph.facebook.com/${config.META_GRAPH_VERSION}/${mediaRef.id}`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
          signal: AbortSignal.timeout(MEDIA_DOWNLOAD_TIMEOUT_MS),
        },
      );
      if (!metaRes.ok) {
        console.error("WhatsApp media lookup failed:", metaRes.status);
        return null;
      }
      const metaData = await metaRes.json();
      downloadUrl = metaData?.url;
      if (metaData?.mime_type) {
        resolvedMime = cleanMimeType(metaData.mime_type);
      }
    } else if (downloadUrl) {
      sendBearer = isFacebookGraphUrl(downloadUrl);
    }

    if (!downloadUrl) return null;

    let fileRes = await fetchBinary(downloadUrl, {
      accessToken: sendBearer ? accessToken : null,
    });

    // Edge CDN (e.g. lookaside.fbsbx.com) may reject or return an HTML gate; retry via Graph attachment API
    if (
      (!fileRes.ok || isTextContentType(fileRes)) &&
      mediaRef.kind === "direct_url" &&
      mediaRef.messageId
    ) {
      const fallbackUrl = await resolveAttachmentFallbackUrl(
        mediaRef.messageId,
        accessToken,
      );
      if (fallbackUrl) {
        fileRes = await fetchBinary(fallbackUrl, {
          accessToken: isFacebookGraphUrl(fallbackUrl) ? accessToken : null,
        });
      }
    }

    if (!fileRes.ok) {
      console.error("Meta media binary fetch failed:", fileRes.status);
      return null;
    }

    const headerMime = cleanMimeType(fileRes.headers.get("content-type") || "");
    if (headerMime.startsWith("text/")) {
      console.error("Meta media returned non-binary content-type:", headerMime);
      return null;
    }

    const contentLength = Number(fileRes.headers.get("content-length") || 0);
    if (contentLength > MAX_MEDIA_DOWNLOAD_BYTES) {
      console.warn("Meta media exceeds 10MB limit (header):", contentLength);
      void fileRes.body?.cancel?.().catch(() => {});
      return null;
    }

    const arrayBuf = await fileRes.arrayBuffer();
    if (!arrayBuf.byteLength || arrayBuf.byteLength > MAX_MEDIA_DOWNLOAD_BYTES) {
      if (arrayBuf.byteLength > MAX_MEDIA_DOWNLOAD_BYTES) {
        console.warn("Meta media exceeds 10MB limit (body):", arrayBuf.byteLength);
      }
      return null;
    }

    const buffer = Buffer.from(arrayBuf);
    const sniffedMime = sniffMediaMimeType(buffer, mediaRef.expectedKind);
    if (sniffedMime) {
      resolvedMime = sniffedMime;
    } else if (headerMime.startsWith("audio/") || headerMime.startsWith("image/")) {
      resolvedMime = headerMime;
    } else if (headerMime === "video/mp4" && mediaRef.expectedKind === "audio") {
      resolvedMime = "audio/mp4";
    }

    if (
      !resolvedMime ||
      (!resolvedMime.startsWith("audio/") && !resolvedMime.startsWith("image/"))
    ) {
      console.warn("Unsupported Meta media MIME type:", headerMime || resolvedMime);
      return null;
    }

    return { buffer, mimetype: resolvedMime };
  } catch (error) {
    console.error("Meta media download error:", error?.message || error);
    return null;
  }
};

export const uploadBufferToCloudinarySafe = (buffer, mimetype) => {
  if (!buffer || !config.CLOUDINARY_CLOUD_NAME) {
    return Promise.resolve(null);
  }

  const uploadPromise = new Promise((resolve) => {
    const resourceType = mimetype?.startsWith("audio/") ? "video" : "image";
    const stream = cloudinary.uploader.upload_stream(
      { folder: "cono-inbox", resource_type: resourceType },
      (err, result) => {
        if (err) {
          console.error("Cloudinary inbox upload error:", err.message);
          return resolve(null);
        }
        return resolve(result?.secure_url || null);
      },
    );
    stream.end(buffer);
  });

  const timeoutPromise = new Promise((resolve) =>
    setTimeout(() => resolve(null), CLOUDINARY_TIMEOUT_MS),
  );

  return Promise.race([uploadPromise, timeoutPromise]);
};

