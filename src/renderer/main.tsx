import React, { useEffect, useRef, useState, type FormEvent, type CSSProperties, type DragEvent } from "react";
import { createRoot } from "react-dom/client";
import { ArrowLeft, ArrowRight, RotateCw, RotateCcw, X, Plus, Search, Globe, Home, SlidersHorizontal, Image, Check, TriangleAlert } from "lucide-react";
import { FaYoutube, FaGithub, FaWikipediaW, FaRedditAlien } from "react-icons/fa6";
import type { BrowserAPI, BrowserState, BrowserAction, SearchEngine } from "../shared/browser";
import "./style.css";
import { ThemePicker } from "./ThemePicker";
import { DEFAULT_THEME_COLOR, accessibleAccent } from "../shared/theme";
import appIcon from "../../assets/icon.png";

declare global { interface Window { quaseCerto: BrowserAPI } }
const NAMES: Record<SearchEngine, string> = { google: "Google", duckduckgo: "DuckDuckGo", bing: "Bing" };
const shortcuts = [
  { name: "YouTube", url: "https://www.youtube.com/", Icon: FaYoutube, color: "youtube" },
  { name: "GitHub", url: "https://github.com/", Icon: FaGithub, color: "github" },
  { name: "Wikipedia", url: "https://pt.wikipedia.org/", Icon: FaWikipediaW, color: "wikipedia" },
  { name: "Reddit", url: "https://www.reddit.com/", Icon: FaRedditAlien, color: "reddit" }
];

function Brand({ small = false }: { small?: boolean }) {
  return <span className={"brand-mark" + (small ? " small" : "")} aria-hidden="true"><img src={appIcon} alt="" /></span>;
}

function App() {
  const [state, setState] = useState<BrowserState | null>(null);
  const [address, setAddress] = useState("");
  const [homeSearch, setHomeSearch] = useState("");
  const [editing, setEditing] = useState(false);
  const [now, setNow] = useState(new Date());
  const [localError, setLocalError] = useState("");
  const [wallpaper, setWallpaper] = useState<string | null>(null);
  const [wallpaperFailed, setWallpaperFailed] = useState(false);
  const [customize, setCustomize] = useState(false);
  const [themePreview, setThemePreview] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<{id: string; position: "before" | "after"} | null>(null);
  const dragSource = useRef<string | null>(null);
  const [pendingWallpaper, setPendingWallpaper] = useState(false);
  const [appearanceError, setAppearanceError] = useState("");
  const addressRef = useRef<HTMLInputElement>(null);
  const customizeRef = useRef<HTMLButtonElement>(null);
  const tab = state?.tabs.find(t => t.id === state.activeId);
  const home = !tab?.url;
  const actualColor = state?.themeColor ?? DEFAULT_THEME_COLOR;
  const themeColor = customize ? themePreview ?? actualColor : actualColor;
  const { accent, ink } = accessibleAccent(themeColor);
  const themeStyle = { "--theme-color": themeColor, "--accent": accent, "--accent-ink": ink } as CSSProperties;

  useEffect(() => {
    const unsub = window.quaseCerto.onState(setState);
    const unfocus = window.quaseCerto.onFocusAddress(() => {
      addressRef.current?.focus(); addressRef.current?.select();
    });
    window.quaseCerto.getState().then(setState).catch(() => setLocalError("Falha ao conectar à janela."));
    window.quaseCerto.getWallpaper().then(setWallpaper).catch(() => {});
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => { unsub(); unfocus(); clearInterval(timer); };
  }, []);

  useEffect(() => {
    setAddress(tab?.url ?? ""); setEditing(false); setHomeSearch(""); setCustomize(false); setThemePreview(null);
  }, [tab?.id]);
  useEffect(() => { if (!editing) setAddress(tab?.url ?? ""); }, [tab?.url]);
  useEffect(() => { if (!home) setCustomize(false); }, [home]);

  function act(action: BrowserAction) {
    setLocalError("");
    void window.quaseCerto.act(action).catch(() => setLocalError("Não foi possível executar a ação."));
  }
  function navigate(input: string) {
    if (!input.trim()) return;
    setEditing(false);
    addressRef.current?.blur();
    act({ type: "navigate", input });
  }
  function submitAddress(e: FormEvent) { e.preventDefault(); navigate(address); }
  function submitHome(e: FormEvent) { e.preventDefault(); navigate(homeSearch); }
  function closeCustomize() { setCustomize(false); setThemePreview(null); customizeRef.current?.focus(); }
  function endDrag() { dragSource.current = null; setDraggedId(null); setDropTarget(null); }
  function dragStart(e: DragEvent<HTMLDivElement>, id: string) {
    dragSource.current = id; setDraggedId(id);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", id);
  }
  function dragOver(e: DragEvent<HTMLDivElement>, id: string) {
    if (!dragSource.current || dragSource.current === id) { setDropTarget(null); return; }
    e.preventDefault(); e.dataTransfer.dropEffect = "move";
    const rect = e.currentTarget.getBoundingClientRect();
    setDropTarget({ id, position: e.clientX < rect.left + rect.width / 2 ? "before" : "after" });
  }
  function dropTab(e: DragEvent<HTMLDivElement>, id: string) {
    const source = dragSource.current;
    if (!source || source === id) { endDrag(); return; }
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    act({ type: "move-tab", id: source, targetId: id, position: e.clientX < rect.left + rect.width / 2 ? "before" : "after" });
    endDrag();
  }
  async function importWallpaper() {
    setPendingWallpaper(true); setAppearanceError("");
    try {
      const data = await window.quaseCerto.chooseWallpaper();
      if (data) { setWallpaper(data); setWallpaperFailed(false); }
    } catch { setAppearanceError("Não foi possível importar a imagem. Use PNG, JPG ou WebP de até 12 MB."); }
    finally { setPendingWallpaper(false); }
  }
  async function resetWallpaper() {
    setPendingWallpaper(true); setAppearanceError("");
    try { await window.quaseCerto.resetWallpaper(); setWallpaper(null); setWallpaperFailed(false); }
    catch { setAppearanceError("Não foi possível restaurar o wallpaper padrão."); }
    finally { setPendingWallpaper(false); }
  }
  const time = now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const date = now.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="app" style={themeStyle}>
      <header className="browser-chrome">
        <div className="tab-strip">
          <div className="app-symbol" title="Quase Certo Browser"><Brand small /></div>
          <div className="tabs" role="tablist" aria-label="Abas abertas">
            {state?.tabs.map((t, index) => (
              <div className={"tab" + (t.id === state.activeId ? " active" : "") + (t.id === draggedId ? " dragging" : "") + (dropTarget?.id === t.id ? " drop-" + dropTarget.position : "")} key={t.id}
                draggable onDragStart={e => dragStart(e, t.id)} onDragOver={e => dragOver(e, t.id)} onDrop={e => dropTab(e, t.id)} onDragEnd={endDrag}>
                <button type="button" className="tab-select" role="tab" aria-selected={t.id === state.activeId} title={t.title} onClick={() => act({ type: "select-tab", id: t.id })} onKeyDown={e => {
                    if (e.altKey && e.shiftKey && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
                      const offset = e.key === "ArrowLeft" ? -1 : 1;
                      const target = state.tabs[index + offset];
                      if (target) { e.preventDefault(); act({ type: "move-tab", id: t.id, targetId: target.id, position: offset < 0 ? "before" : "after" }); }
                    }
                  }}>
                  {t.loading ? <span className="spinner" /> : t.favicon ? <img className="favicon" src={t.favicon} alt="" draggable={false} /> : t.url ? <Globe className="tab-icon" /> : <img className="favicon new-tab-icon" src={appIcon} alt="" draggable={false} />}
                  <span className="tab-label">{t.title}</span>
                </button>
                <button type="button" className="close-tab" aria-label={"Fechar " + t.title} onClick={() => act({ type: "close-tab", id: t.id })}><X /></button>
              </div>
            ))}
          </div>
          <button type="button" className="new-tab icon-button" title="Nova aba (Ctrl+T)" aria-label="Nova aba" onClick={() => act({ type: "new-tab" })}><Plus /></button>
          <div className="chrome-end" />
        </div>
        <div className="toolbar">
          <div className="nav-buttons">
            <button type="button" className="icon-button" aria-label="Voltar" title="Voltar" disabled={!tab?.canGoBack} onClick={() => act({ type: "back" })}><ArrowLeft /></button>
            <button type="button" className="icon-button" aria-label="Avançar" title="Avançar" disabled={!tab?.canGoForward} onClick={() => act({ type: "forward" })}><ArrowRight /></button>
            <button type="button" className="icon-button" aria-label={tab?.loading ? "Interromper" : "Recarregar"} title={tab?.loading ? "Interromper" : "Recarregar (Ctrl+R)"} disabled={!tab?.url} onClick={() => act({ type: tab?.loading ? "stop" : "reload" })}>{tab?.loading ? <X /> : <RotateCw />}</button>
            <button type="button" className="icon-button home-button" aria-label="Abrir início em uma nova guia" title="Abrir início em uma nova guia" onClick={() => act({ type: "new-tab" })}><Home /></button>
          </div>
          <form className="address-bar" onSubmit={submitAddress}>
            <span className={"address-indicator" + (tab?.url.startsWith("http:") ? " insecure" : "")} title={tab?.url.startsWith("http:") ? "Conexão HTTP sem criptografia" : "Endereço da página"}>{tab?.url.startsWith("http:") ? <TriangleAlert /> : tab?.url ? <Globe /> : <Search />}</span>
            <input ref={addressRef} type="text" autoComplete="off" spellCheck={false} aria-label="Endereço ou pesquisa" placeholder="Pesquisar ou digitar endereço" value={address} onFocus={() => setEditing(true)} onBlur={() => setEditing(false)} onChange={e => setAddress(e.target.value)} onKeyDown={e => { if (e.key === "Escape") { setAddress(tab?.url ?? ""); e.currentTarget.blur(); } }} />
            <button type="submit" title="Navegar" aria-label="Navegar"><ArrowRight /></button>
          </form>
          {(state?.message || localError) && <div className="notice" role="status">{state?.message || localError}</div>}
        </div>
      </header>

      <main className="content">
        {!state && <div className="loading-screen">{localError || "Iniciando navegador…"}</div>}
        {state && home && (
          <section className={"home" + (wallpaper && !wallpaperFailed ? " has-wallpaper" : "")}>
            {wallpaper && !wallpaperFailed && <img className="wallpaper" src={wallpaper} alt="" onError={() => setWallpaperFailed(true)} />}
            <div className="wallpaper-shade" />
            <aside className="clock-card" aria-label="Hora local">
              <span className="clock-time">{time}</span>
              <span className="clock-date">{date}</span>
            </aside>
            <div className="home-inner">
              <div className="home-brand"><Brand /><h1>Quase Certo<span>.</span></h1></div>
              {state.searchEngine ? (
                <>
                  <form className="home-search" onSubmit={submitHome}>
                    <Search />
                    <input aria-label={"Pesquisar com " + NAMES[state.searchEngine]} placeholder={"Pesquisar com " + NAMES[state.searchEngine] + " ou digitar endereço"} value={homeSearch} onChange={e => setHomeSearch(e.target.value)} />
                    <button type="submit" aria-label="Pesquisar"><ArrowRight /></button>
                  </form>
                  <div className="shortcuts" aria-label="Atalhos">
                    {shortcuts.map(({ name, url, Icon, color }) => <button key={name} type="button" className="shortcut" onClick={() => navigate(url)}><span className={"shortcut-mark " + color}><Icon /></span><span className="shortcut-name">{name}</span></button>)}
                  </div>
                </>
              ) : (
                <section className="onboarding">
                  <h2>Escolha seu buscador</h2>
                  <p>Você poderá trocar depois em Personalizar.</p>
                  <div className="engine-options">
                    {(Object.keys(NAMES) as SearchEngine[]).map(engine => <button key={engine} onClick={() => act({ type: "choose-engine", engine })}>{NAMES[engine]} <ArrowRight /></button>)}
                  </div>
                </section>
              )}
            </div>
            <button ref={customizeRef} type="button" className="customize-button" onClick={() => { setAppearanceError(""); setThemePreview(null); setCustomize(true); }}><SlidersHorizontal /> Personalizar</button>
            {customize && (
              <div className="customize-overlay" onMouseDown={e => { if (e.target === e.currentTarget) closeCustomize(); }}>
                <section className="customize-panel" role="dialog" aria-modal="true" aria-labelledby="customize-title" onKeyDown={e => { if (e.key === "Escape") closeCustomize(); }}>
                  <div className="panel-heading">
                    <h2 id="customize-title">Personalizar nova guia</h2>
                    <button autoFocus type="button" className="icon-button" aria-label="Fechar personalização" onClick={closeCustomize}><X /></button>
                  </div>
                  <ThemePicker current={actualColor} onPreview={setThemePreview} onApply={color => act({ type: "choose-color", color })} />
                  <div className="panel-divider" />
                  <h3>Wallpaper</h3>
                  <div className="wallpaper-preview">
                    {wallpaper && !wallpaperFailed ? <img src={wallpaper} alt="Wallpaper atual" /> : <div className="preview-default"><img src={appIcon} alt="" /></div>}
                    <span className="preview-label">{wallpaper && !wallpaperFailed ? "Sua imagem" : "Padrão"}</span>
                  </div>
                  <button type="button" className="panel-action primary-action" disabled={pendingWallpaper} onClick={() => void importWallpaper()}><Image /> {pendingWallpaper ? "Aguarde…" : "Escolher imagem"}</button>
                  <p className="hint">PNG, JPG ou WebP · até 12 MB</p>
                  <button type="button" className="panel-action" disabled={pendingWallpaper || !wallpaper} onClick={() => void resetWallpaper()}><RotateCcw /> Restaurar padrão</button>
                  {(appearanceError || wallpaperFailed) && <p className="appearance-error" role="alert">{appearanceError || "Não foi possível exibir essa imagem."}</p>}
                  <div className="panel-divider" />
                  <h3>Mecanismo de pesquisa</h3>
                  <div className="engine-options panel-engines">
                    {(Object.keys(NAMES) as SearchEngine[]).map(engine => <button key={engine} type="button" aria-pressed={state.searchEngine === engine} onClick={() => act({ type: "choose-engine", engine })}>{NAMES[engine]} {state.searchEngine === engine && <Check />}</button>)}
                  </div>
                </section>
              </div>
            )}
          </section>
        )}
        {state && tab?.error && (
          <section className="error-page">
            <TriangleAlert className="error-icon" />
            <h1>Essa página não abriu.</h1>
            <p>{tab.error}</p><p className="failed-address">{tab.url}</p>
            <button className="primary" onClick={() => act({ type: "reload" })}>Tentar novamente <RotateCw /></button>
          </section>
        )}
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<React.StrictMode><App /></React.StrictMode>);
