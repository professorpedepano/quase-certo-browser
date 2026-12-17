import { app, BrowserWindow, WebContentsView, type WebContents } from "electron";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { addressToUrl, isSearchEngine, isWebUrl } from "../shared/address";
import type { BrowserState, SearchEngine, TabSnapshot } from "../shared/browser";
import { readEngine, saveEngine, readThemeColor, saveThemeColor } from "./settings";
import { normalizeHex } from "../shared/theme";
import { reorderTabs } from "../shared/tabs";
import { fetchFavicon } from "./favicon";

const TOOLBAR_HEIGHT = 90;
const MAX_TABS = 30;
type Tab = { id: string; title: string; favicon: string | null; faviconTask: AbortController | null; url: string; loading: boolean; error: string | null; view: WebContentsView | null };
const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object";

export class BrowserController {
  readonly window: BrowserWindow;
  private tabs: Tab[] = [];
  private activeId = "";
  private searchEngine: SearchEngine | null = readEngine();
  private themeColor = readThemeColor();
  private message: string | null = null;
  private uiReady = false;

  constructor(onClosed: () => void) {
    this.window = new BrowserWindow({
      title: "Quase Certo Browser",
      icon: join(app.getAppPath(), "assets", process.platform === "win32" ? "icon.ico" : "icon.png"),
      width: 1280, height: 800, minWidth: 720, minHeight: 480,
      show: false, backgroundColor: "#171719",
      webPreferences: {
        preload: join(__dirname, "preload.js"),
        nodeIntegration: false, contextIsolation: true, sandbox: true,
        webSecurity: true
      }
    });
    this.window.setMenuBarVisibility(false);
    this.window.webContents.on("will-navigate", (event) => event.preventDefault());
    this.window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    this.bindShortcuts(this.window.webContents);
    this.window.on("resize", () => this.layout());
    this.window.on("close", () => {
      for (const tab of this.tabs) this.disposeView(tab);
      this.tabs = [];
    });
    this.window.on("closed", onClosed);
    this.addTab();
    void this.window.loadFile(join(__dirname, "../renderer/index.html"))
      .then(() => {
        if (this.window.isDestroyed()) return;
        this.uiReady = true;
        this.window.show();
        this.sync();
        this.focusAddress();
      })
      .catch(console.error);
  }

  snapshot(): BrowserState {
    return {
      activeId: this.activeId, searchEngine: this.searchEngine, themeColor: this.themeColor, message: this.message,
      tabs: this.tabs.map((t): TabSnapshot => {
        const wc = t.view?.webContents;
        const history = wc && !wc.isDestroyed() && !wc.isCrashed() ? wc.navigationHistory : null;
        return {
          id: t.id, title: t.title, favicon: t.favicon, url: t.url, loading: t.loading, error: t.error,
          canGoBack: history?.canGoBack() ?? false,
          canGoForward: history?.canGoForward() ?? false
        };
      })
    };
  }

  private get active(): Tab | undefined { return this.tabs.find(t => t.id === this.activeId); }

  private sync(): void {
    if (this.window.isDestroyed()) return;
    this.layout();
    if (this.uiReady && !this.window.webContents.isDestroyed()) this.window.webContents.send("qc:state", this.snapshot());
  }

  // Native Chromium views occupy only the area underneath the React toolbar.
  private layout(): void {
    if (this.window.isDestroyed()) return;
    const [width, height] = this.window.getContentSize();
    for (const t of this.tabs) {
      if (!t.view) continue;
      t.view.setBounds({ x: 0, y: TOOLBAR_HEIGHT, width, height: Math.max(0, height - TOOLBAR_HEIGHT) });
      t.view.setVisible(t.id === this.activeId && !t.error);
    }
  }

  private addTab(initialUrl?: string): void {
    if (this.tabs.length >= MAX_TABS) {
      this.message = "Limite experimental de 30 abas atingido.";
      this.sync();
      return;
    }
    const tab: Tab = { id: randomUUID(), title: "Nova aba", favicon: null, faviconTask: null, url: "", loading: false, error: null, view: null };
    this.tabs.push(tab);
    this.activeId = tab.id;
    this.message = null;
    this.sync();
    if (initialUrl && isWebUrl(initialUrl)) this.navigate(tab, initialUrl);
    else this.focusAddress();
  }

  private disposeView(tab: Tab): void {
    tab.faviconTask?.abort();
    tab.faviconTask = null;
    if (!tab.view) return;
    const view = tab.view;
    tab.view = null;
    if (!this.window.isDestroyed()) this.window.contentView.removeChildView(view);
    if (!view.webContents.isDestroyed()) view.webContents.close();
  }

  private closeTab(id: string): void {
    const index = this.tabs.findIndex(t => t.id === id);
    if (index < 0) return;
    const tab = this.tabs[index];
    this.tabs.splice(index, 1);
    this.disposeView(tab);
    if (!this.tabs.length) { this.addTab(); return; }
    if (this.activeId === id) this.activeId = this.tabs[Math.min(index, this.tabs.length - 1)].id;
    this.sync();
  }

  private ensureView(tab: Tab): WebContents {
    if (tab.view?.webContents.isDestroyed() || tab.view?.webContents.isCrashed()) this.disposeView(tab);
    if (tab.view) return tab.view.webContents;
    const view = new WebContentsView({
      webPreferences: {
        partition: "persist:qc-web",
        nodeIntegration: false, contextIsolation: true, sandbox: true, webSecurity: true,
        allowRunningInsecureContent: false
      }
    });
    tab.view = view;
    view.setVisible(false);
    this.window.contentView.addChildView(view);
    const wc = view.webContents;
    const stillOpen = () => this.tabs.includes(tab) && tab.view === view && !wc.isDestroyed();
    const update = () => {
      if (!stillOpen()) return;
      const url = wc.getURL();
      if (isWebUrl(url)) tab.url = url;
      const title = wc.getTitle();
      if (title) tab.title = title.slice(0, 200);
      this.sync();
    };
    wc.on("will-navigate", (event) => {
      if (!isWebUrl(event.url)) event.preventDefault();
    });
    wc.on("will-redirect", (event) => {
      if (event.isMainFrame && !isWebUrl(event.url)) event.preventDefault();
    });
    wc.setWindowOpenHandler(({ url }) => {
      if (isWebUrl(url)) queueMicrotask(() => {
        if (!this.window.isDestroyed()) this.addTab(url);
      });
      return { action: "deny" };
    });
    wc.on("did-start-navigation", (event) => {
      if (!stillOpen() || !event.isMainFrame || event.isSameDocument) return;
      tab.faviconTask?.abort(); tab.faviconTask = null; tab.favicon = null; this.sync();
    });
    wc.on("did-start-loading", () => {
      if (!stillOpen()) return;
      tab.loading = true; tab.error = null; this.sync();
    });
    wc.on("did-stop-loading", () => {
      if (!stillOpen()) return;
      tab.loading = false; update();
    });
    wc.on("did-navigate", update);
    wc.on("did-navigate-in-page", update);
    wc.on("page-title-updated", update);
    wc.on("page-favicon-updated", (_event, icons) => {
      if (!stillOpen()) return;
      const page = wc.getURL();
      tab.faviconTask?.abort();
      const task = new AbortController();
      tab.faviconTask = task;
      const timeout = setTimeout(() => task.abort(), 4000);
      void fetchFavicon(wc.session, page, icons, task.signal).then(icon => {
        if (stillOpen() && tab.faviconTask === task && !task.signal.aborted && wc.getURL() === page) {
          tab.favicon = icon; this.sync();
        }
      }).finally(() => { clearTimeout(timeout); if (tab.faviconTask === task) tab.faviconTask = null; });
    });
    wc.on("did-fail-load", (_event, code, description, url, isMainFrame) => {
      if (!stillOpen() || !isMainFrame || code === -3) return;
      if (isWebUrl(url)) tab.url = url;
      tab.loading = false;
      tab.error = "Não foi possível carregar a página (" + description + ").";
      this.sync();
    });
    wc.on("render-process-gone", () => {
      if (!stillOpen()) return;
      tab.loading = false;
      tab.error = "O processo da página foi encerrado. Tente recarregar.";
      this.sync();
    });
    this.bindShortcuts(wc);
    return wc;
  }

  private navigate(tab: Tab, url: string): void {
    if (!isWebUrl(url)) return;
    tab.error = null;
    tab.faviconTask?.abort(); tab.faviconTask = null; tab.favicon = null;
    tab.url = url;
    tab.title = new URL(url).hostname;
    tab.loading = true;
    const wc = this.ensureView(tab);
    this.sync();
    void wc.loadURL(url).catch((error: unknown) => {
      if (wc.isDestroyed() || tab.view?.webContents !== wc) return;
      const why = error instanceof Error ? error.message : String(error);
      if (why.includes("ERR_ABORTED")) return;
      if (!tab.error) tab.error = "Não foi possível abrir esse endereço.";
      tab.loading = false; this.sync();
    });
  }

  private focusAddress(): void {
    if (this.window.isDestroyed() || !this.uiReady) return;
    this.window.webContents.focus();
    this.window.webContents.send("qc:focus-address");
  }

  private bindShortcuts(contents: WebContents): void {
    contents.on("before-input-event", (event, input) => {
      if (input.type !== "keyDown" || !(input.control || input.meta) || input.alt) return;
      switch (input.key.toLowerCase()) {
        case "l": event.preventDefault(); this.focusAddress(); break;
        case "t": event.preventDefault(); this.addTab(); break;
        case "w": event.preventDefault(); if (this.active) this.closeTab(this.active.id); break;
        case "r": event.preventDefault(); this.handle({ type: "reload" }); break;
      }
    });
  }

  // Validate every IPC action in the main process, even from our own UI.
  handle(action: unknown): void {
    if (!record(action) || typeof action.type !== "string") return;
    const tab = this.active;
    this.message = null;
    switch (action.type) {
      case "new-tab": this.addTab(); return;
      case "move-tab":
        if (typeof action.id === "string" && typeof action.targetId === "string" &&
            (action.position === "before" || action.position === "after")) {
          this.tabs = reorderTabs(this.tabs, action.id, action.targetId, action.position);
        }
        break;
      case "choose-color": {
        const color = normalizeHex(action.color);
        if (color) {
          try { saveThemeColor(color); this.themeColor = color; }
          catch { this.message = "Não foi possível salvar o tema."; }
        }
        break;
      }
      case "select-tab":
        if (typeof action.id === "string" && this.tabs.some(t => t.id === action.id)) this.activeId = action.id;
        break;
      case "close-tab":
        if (typeof action.id === "string") this.closeTab(action.id);
        return;
      case "choose-engine":
        if (isSearchEngine(action.engine)) {
          try { saveEngine(action.engine); this.searchEngine = action.engine; }
          catch { this.message = "Não foi possível salvar o buscador."; }
        }
        this.sync(); this.focusAddress(); return;
      case "navigate":
        if (tab && typeof action.input === "string") {
          try { this.navigate(tab, addressToUrl(action.input, this.searchEngine)); }
          catch (error) { this.message = error instanceof Error ? error.message : "Endereço inválido."; this.sync(); }
        }
        return;
      case "back":
        if (tab?.view && !tab.view.webContents.isDestroyed() && !tab.view.webContents.isCrashed() && tab.view.webContents.navigationHistory.canGoBack()) {
          tab.error = null; tab.view.webContents.navigationHistory.goBack();
        }
        break;
      case "forward":
        if (tab?.view && !tab.view.webContents.isDestroyed() && !tab.view.webContents.isCrashed() && tab.view.webContents.navigationHistory.canGoForward()) {
          tab.error = null; tab.view.webContents.navigationHistory.goForward();
        }
        break;
      case "reload":
        if (tab?.url && isWebUrl(tab.url)) {
          if (tab.error || !tab.view) this.navigate(tab, tab.url);
          else tab.view.webContents.reload();
        }
        break;
      case "stop": if (tab?.view && !tab.view.webContents.isDestroyed()) tab.view.webContents.stop(); break;
      default: return;
    }
    this.sync();
  }
}
