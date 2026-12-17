export const ENGINES = ["google", "duckduckgo", "bing"] as const;
export type SearchEngine = typeof ENGINES[number];

export interface TabSnapshot {
  id: string;
  title: string;
  favicon: string | null;
  url: string;
  loading: boolean;
  error: string | null;
  canGoBack: boolean;
  canGoForward: boolean;
}

export interface BrowserState {
  tabs: TabSnapshot[];
  activeId: string;
  searchEngine: SearchEngine | null;
  themeColor: string;
  message: string | null;
}

export type BrowserAction =
  | { type: "navigate"; input: string }
  | { type: "new-tab" }
  | { type: "move-tab"; id: string; targetId: string; position: "before" | "after" }
  | { type: "choose-color"; color: string }
  | { type: "select-tab"; id: string }
  | { type: "close-tab"; id: string }
  | { type: "back" | "forward" | "reload" | "stop" }
  | { type: "choose-engine"; engine: SearchEngine };

export interface BrowserAPI {
  getState(): Promise<BrowserState>;
  getWallpaper(): Promise<string | null>;
  chooseWallpaper(): Promise<string | null>;
  resetWallpaper(): Promise<void>;
  act(action: BrowserAction): Promise<void>;
  onState(callback: (state: BrowserState) => void): () => void;
  onFocusAddress(callback: () => void): () => void;
}
