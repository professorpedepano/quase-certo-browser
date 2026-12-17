export const MAX_WALLPAPER_BYTES = 12 * 1024 * 1024;

/** Accept only ordinary raster formats. SVG and HTML are never imported. */
export function wallpaperMime(bytes: Uint8Array): "image/png" | "image/jpeg" | "image/webp" | null {
  if (bytes.length >= 8 && [137,80,78,71,13,10,26,10].every((n, i) => bytes[i] === n)) return "image/png";
  if (bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return "image/jpeg";
  if (bytes.length >= 12 && [82,73,70,70].every((n,i) => bytes[i] === n)
      && [87,69,66,80].every((n,i) => bytes[i + 8] === n)) return "image/webp";
  return null;
}
