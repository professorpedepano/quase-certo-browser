import { nativeImage, type Session } from "electron";
import { isWebUrl } from "../shared/address";

const MAX_BYTES = 256 * 1024;

/**
 * Load small, same-origin raster favicons without credentials or redirects.
 * The trusted interface only receives a resized PNG data URL, never remote URLs.
 */
export async function fetchFavicon(session: Session, page: string, icons: string[], signal: AbortSignal): Promise<string | null> {
  if (!isWebUrl(page)) return null;
  const origin = new URL(page).origin;
  for (const icon of icons.slice(0, 3)) {
    if (!isWebUrl(icon) || new URL(icon).origin !== origin || signal.aborted) continue;
    try {
      const response = await session.fetch(icon, { credentials: "omit", redirect: "error", signal });
      const mime = response.headers.get("content-type") || "";
      if (!response.ok || !/^image\/(png|jpeg|webp|x-icon|vnd\.microsoft\.icon)\b/i.test(mime)
          || Number(response.headers.get("content-length")) > MAX_BYTES || !response.body) {
        await response.body?.cancel();
        continue;
      }
      const reader = response.body.getReader();
      const chunks: Buffer[] = [];
      let size = 0;
      let exceeded = false;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > MAX_BYTES) { exceeded = true; await reader.cancel(); break; }
        chunks.push(Buffer.from(value));
      }
      if (exceeded) continue;
      const image = nativeImage.createFromBuffer(Buffer.concat(chunks));
      if (!image.isEmpty()) return image.resize({ width: 32, height: 32, quality: "good" }).toDataURL();
    } catch { /* A generic site icon remains available. */ }
  }
  return null;
}
