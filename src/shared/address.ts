import { ENGINES, type SearchEngine } from "./browser";

export function isSearchEngine(value: unknown): value is SearchEngine {
  return typeof value === "string" && (ENGINES as readonly string[]).includes(value);
}

/** Remote pages may only navigate to ordinary HTTP(S) URLs. */
export function isWebUrl(input: string): boolean {
  try {
    const url = new URL(input);
    return (url.protocol === "https:" || url.protocol === "http:")
      && !!url.hostname && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function addressToUrl(input: string, engine: SearchEngine | null): string {
  const value = input.trim();
  if (!value || value.length > 4096) throw new Error("Digite um endereço ou uma pesquisa válida.");

  // Explicit URLs are validated, never passed blindly to Electron.
  if (/^https?:\/\//i.test(value)) {
    if (!isWebUrl(value)) throw new Error("Endereço inválido.");
    return new URL(value).href;
  }
  // Recognize hostnames, including ports and local development addresses.
  if (!/\s/.test(value) && /^(localhost|\[[0-9a-f:]+\]|[a-z0-9-]+(?:\.[a-z0-9-]+)+)(?::\d+)?(?:[/?#].*)?$/i.test(value)) {
    const local = /^(localhost|127\.0\.0\.1|\[::1\])(?::|[/?#]|$)/i.test(value);
    const target = (local ? "http://" : "https://") + value;
    if (isWebUrl(target)) return new URL(target).href;
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) throw new Error("Esse protocolo não é permitido.");
  if (!engine) throw new Error("Escolha um buscador para fazer pesquisas.");

  const bases: Record<SearchEngine, string> = {
    google: "https://www.google.com/search?q=",
    duckduckgo: "https://duckduckgo.com/?q=",
    bing: "https://www.bing.com/search?q="
  };
  return bases[engine] + encodeURIComponent(value);
}
