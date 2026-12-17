import { app } from "electron";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { isSearchEngine } from "../shared/address";
import { DEFAULT_THEME_COLOR, normalizeHex } from "../shared/theme";
import type { SearchEngine } from "../shared/browser";

const settingsPath = () => join(app.getPath("userData"), "settings.json");

function readSettings(): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(readFileSync(settingsPath(), "utf8"));
    return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
  } catch { return {}; }
}

function saveSettings(changes: Record<string, unknown>): void {
  mkdirSync(app.getPath("userData"), { recursive: true });
  writeFileSync(settingsPath(), JSON.stringify({ ...readSettings(), ...changes }, null, 2), "utf8");
}

export function readEngine(): SearchEngine | null {
  const value = readSettings().searchEngine;
  return isSearchEngine(value) ? value : null;
}
export function saveEngine(searchEngine: SearchEngine): void { saveSettings({ searchEngine }); }
export function readThemeColor(): string { return normalizeHex(readSettings().themeColor) ?? DEFAULT_THEME_COLOR; }
export function saveThemeColor(themeColor: string): void { saveSettings({ themeColor }); }
