export const DEFAULT_THEME_COLOR = "#A7A9AE";

export function normalizeHex(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const value = input.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(value)) return "#" + [...value].map(c => c + c).join("").toUpperCase();
  if (/^[0-9a-f]{6}$/i.test(value)) return "#" + value.toUpperCase();
  return null;
}

export interface HSV { h: number; s: number; v: number }
export function hexToHSV(input: string): HSV {
  const hex = normalizeHex(input) ?? DEFAULT_THEME_COLOR;
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min;
  let h = 0;
  if (delta) {
    if (max === r) h = ((g - b) / delta) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
    h = ((h * 60) + 360) % 360;
  }
  return { h, s: max === 0 ? 0 : delta / max, v: max };
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));
export function hsvToHex({ h, s, v }: HSV): string {
  h = ((h % 360) + 360) % 360; s = clamp(s); v = clamp(v);
  const c = v * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = v - c;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return "#" + [r, g, b].map(n => Math.round((n + m) * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
}

function luminance(input: string): number {
  const hex = normalizeHex(input) ?? DEFAULT_THEME_COLOR;
  const rgb = [1, 3, 5].map(i => {
    const n = parseInt(hex.slice(i, i + 2), 16) / 255;
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  });
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
}

export function accessibleAccent(input: string): { accent: string; ink: string } {
  const hex = normalizeHex(input) ?? DEFAULT_THEME_COLOR;
  const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  let accent = hex;
  // Very dark colors retain their exact value in the picker, but interactive
  // highlights are lightened for contrast against the dark chrome.
  for (let step = 1; (luminance(accent) + 0.05) / (luminance("#1A1B1E") + 0.05) < 4.5 && step <= 20; step++) {
    accent = "#" + rgb.map(n => Math.round(n + (255 - n) * step / 20).toString(16).padStart(2, "0")).join("").toUpperCase();
  }
  return { accent, ink: luminance(accent) > 0.179 ? "#101114" : "#FFFFFF" };
}
