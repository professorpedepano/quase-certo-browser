import { app } from "electron";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { isSearchEngine } from "../shared/address";
import type { SearchEngine } from "../shared/browser";

const settingsPath = () => join(app.getPath("userData"), "settings.json");
export function readEngine(): SearchEngine | null {
  try {
    const value = JSON.parse(readFileSync(settingsPath(), "utf8")) as { searchEngine?: unknown };
    return isSearchEngine(value.searchEngine) ? value.searchEngine : null;
  } catch { return null; }
}

export function saveEngine(searchEngine: SearchEngine): void {
  mkdirSync(app.getPath("userData"), { recursive: true });
  writeFileSync(settingsPath(), JSON.stringify({ searchEngine }, null, 2), "utf8");
}
