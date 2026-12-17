import React, { useEffect, useRef, useState, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import type { BrowserAPI, BrowserState, BrowserAction, SearchEngine } from "../shared/browser";
import "./style.css";

declare global { interface Window { quaseCerto: BrowserAPI } }
const NAMES: Record<SearchEngine, string> = { google: "Google", duckduckgo: "DuckDuckGo", bing: "Bing" };
const shortcuts = [
  { name: "YouTube", url: "https://www.youtube.com/", mark: "▶", color: "red" },
  { name: "GitHub", url: "https://github.com/", mark: "GH", color: "violet" },
  { name: "Wikipedia", url: "https://pt.wikipedia.org/", mark: "W", color: "neutral" },
  { name: "Reddit", url: "https://www.reddit.com/", mark: "R", color: "orange" }
];

function App() {
  const [state, setState] = useState<BrowserState | null>(null);
  const [address, setAddress] = useState("");
  const [homeSearch, setHomeSearch] = useState("");
  const [editing, setEditing] = useState(false);
  const [now, setNow] = useState(new Date());
  const [localError, setLocalError] = useState("");
  const addressRef = useRef<HTMLInputElement>(null);
  const tab = state?.tabs.find(t => t.id === state.activeId);
  const home = !tab?.url;

  useEffect(() => {
    const unsub = window.quaseCerto.onState(setState);
    const unfocus = window.quaseCerto.onFocusAddress(() => {
      addressRef.current?.focus(); addressRef.current?.select();
    });
    window.quaseCerto.getState().then(setState).catch(() => setLocalError("Falha ao conectar à janela."));
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => { unsub(); unfocus(); clearInterval(timer); };
  }, []);

  useEffect(() => { setAddress(tab?.url ?? ""); setEditing(false); setHomeSearch(""); }, [tab?.id]);
  useEffect(() => { if (!editing) setAddress(tab?.url ?? ""); }, [tab?.url]);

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
  const time = now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const date = now.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="app">
      <header className="browser-chrome">
        <div className="tab-strip">
          <div className="brand" title="Quase Certo Browser"><span>Q</span><span className="brand-dot" /></div>
          <div className="tabs" role="tablist" aria-label="Abas abertas">
            {state?.tabs.map(t => (
              <div className={"tab" + (t.id === state.activeId ? " active" : "")} key={t.id}>
                <button type="button" className="tab-select" role="tab" aria-selected={t.id === state.activeId} title={t.title} onClick={() => act({ type: "select-tab", id: t.id })}>
                  <span className={t.loading ? "spinner" : "tab-symbol"}>{t.loading ? "" : "◈"}</span>
                  <span className="tab-label">{t.title}</span>
                </button>
                <button type="button" className="close-tab" aria-label={"Fechar " + t.title} onClick={() => act({ type: "close-tab", id: t.id })}>×</button>
              </div>
            ))}
          </div>
          <button type="button" className="new-tab icon-button" title="Nova aba (Ctrl+T)" aria-label="Nova aba" onClick={() => act({ type: "new-tab" })}>+</button>
        </div>
        <div className="toolbar">
          <div className="nav-buttons">
            <button type="button" className="icon-button" aria-label="Voltar" title="Voltar" disabled={!tab?.canGoBack} onClick={() => act({ type: "back" })}>‹</button>
            <button type="button" className="icon-button" aria-label="Avançar" title="Avançar" disabled={!tab?.canGoForward} onClick={() => act({ type: "forward" })}>›</button>
            <button type="button" className="icon-button reload" aria-label={tab?.loading ? "Interromper" : "Recarregar"} title={tab?.loading ? "Interromper" : "Recarregar (Ctrl+R)"} disabled={!tab?.url} onClick={() => act({ type: tab?.loading ? "stop" : "reload" })}>{tab?.loading ? "×" : "↻"}</button>
          </div>
          <form className="address-bar" onSubmit={submitAddress}>
            <span className={"address-indicator" + (tab?.url.startsWith("http:") ? " insecure" : "")} title={tab?.url.startsWith("http:") ? "Conexão HTTP sem criptografia" : "Endereço da página"}>{tab?.url.startsWith("http:") ? "HTTP" : "↗"}</span>
            <input ref={addressRef} type="text" autoComplete="off" spellCheck={false} aria-label="Endereço ou pesquisa" placeholder="Pesquisar ou digitar endereço" value={address} onFocus={() => setEditing(true)} onBlur={() => setEditing(false)} onChange={e => setAddress(e.target.value)} />
            <button type="submit" title="Navegar" aria-label="Navegar">→</button>
          </form>
          {(state?.message || localError) && <div className="notice" role="status">{state?.message || localError}</div>}
          <span className="version" title="Versão experimental">v0.1</span>
        </div>
      </header>

      <main className="content">
        {!state && <div className="loading-screen">{localError || "Iniciando navegador…"}</div>}
        {state && home && (
          <section className="home">
            <div className="home-inner">
              <div className="time">{time}</div>
              <p className="date">{date}</p>
              <h1>Quase Certo<span>.</span></h1>
              {state.searchEngine ? (
                <>
                  <form className="home-search" onSubmit={submitHome}>
                    <span>⌕</span>
                    <input aria-label={"Pesquisar com " + NAMES[state.searchEngine]} placeholder={"Pesquisar com " + NAMES[state.searchEngine]} value={homeSearch} onChange={e => setHomeSearch(e.target.value)} />
                    <button type="submit" aria-label="Pesquisar">→</button>
                  </form>
                  <div className="shortcuts">
                    {shortcuts.map(s => <button key={s.name} type="button" className="shortcut" onClick={() => navigate(s.url)}><span className={"shortcut-mark " + s.color}>{s.mark}</span><span>{s.name}</span></button>)}
                  </div>
                </>
              ) : (
                <section className="onboarding">
                  <h2>Escolha seu buscador</h2>
                  <p>Ele será usado nas pesquisas da barra de endereços.</p>
                  <div className="engine-options">
                    {(Object.keys(NAMES) as SearchEngine[]).map(engine => <button key={engine} onClick={() => act({ type: "choose-engine", engine })}>{NAMES[engine]} <span>→</span></button>)}
                  </div>
                </section>
              )}
            </div>
          </section>
        )}
        {state && tab?.error && (
          <section className="error-page">
            <span className="error-icon" aria-hidden="true">!</span>
            <h1>Essa página não abriu.</h1>
            <p>{tab.error}</p><p className="failed-address">{tab.url}</p>
            <button className="primary" onClick={() => act({ type: "reload" })}>Tentar novamente</button>
          </section>
        )}
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<React.StrictMode><App /></React.StrictMode>);
