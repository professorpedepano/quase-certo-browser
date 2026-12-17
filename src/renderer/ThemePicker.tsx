import { useEffect, useState, type PointerEvent, type KeyboardEvent } from "react";
import { Check, Palette } from "lucide-react";
import { DEFAULT_THEME_COLOR, normalizeHex, hsvToHex, hexToHSV, type HSV } from "../shared/theme";

const presets = [
  { name: "Grafite", color: DEFAULT_THEME_COLOR },
  { name: "Azul", color: "#6589E8" },
  { name: "Roxo", color: "#9B79DD" },
  { name: "Vermelho", color: "#C65C62" },
  { name: "Âmbar", color: "#D49A4D" },
  { name: "Verde", color: "#6FA17B" },
  { name: "Turquesa", color: "#52B3BE" },
  { name: "Rosa", color: "#D78AA9" }
];

interface Props {
  current: string;
  onPreview: (color: string) => void;
  onApply: (color: string) => void;
}

export function ThemePicker({ current, onPreview, onApply }: Props) {
  const [hex, setHex] = useState(current);
  const [hsv, setHsv] = useState<HSV>(() => hexToHSV(current));
  const normalized = normalizeHex(hex);
  const draft = normalized ?? hsvToHex(hsv);
  useEffect(() => { setHex(current); setHsv(hexToHSV(current)); }, [current]);

  function pickHex(value: string) {
    setHex(value);
    const color = normalizeHex(value);
    if (color) { setHsv(hexToHSV(color)); onPreview(color); }
  }
  function pickHSV(value: HSV) {
    setHsv(value);
    const color = hsvToHex(value);
    setHex(color);
    onPreview(color);
  }
  function wheel(e: PointerEvent<HTMLDivElement>) {
    const bounds = e.currentTarget.getBoundingClientRect();
    const dx = (e.clientX - bounds.left - bounds.width / 2) / (bounds.width / 2);
    const dy = (e.clientY - bounds.top - bounds.height / 2) / (bounds.height / 2);
    const h = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360;
    const s = Math.min(1, Math.hypot(dx, dy));
    pickHSV({ ...hsv, h, s });
  }
  function keyWheel(e: KeyboardEvent<HTMLDivElement>) {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
    e.preventDefault();
    const h = (hsv.h + (e.key === "ArrowLeft" ? -5 : e.key === "ArrowRight" ? 5 : 0) + 360) % 360;
    const s = Math.max(0, Math.min(1, hsv.s + (e.key === "ArrowUp" ? .05 : e.key === "ArrowDown" ? -.05 : 0)));
    pickHSV({ ...hsv, h, s });
  }
  const angle = hsv.h * Math.PI / 180;
  const marker = { left: (50 + Math.cos(angle) * hsv.s * 50) + "%", top: (50 + Math.sin(angle) * hsv.s * 50) + "%" };

  return <section className="theme-picker" aria-label="Cor do navegador">
    <h3>Cor do navegador</h3>
    <div className="theme-presets">
      {presets.map(p => <button type="button" className="theme-swatch" key={p.name} title={p.name} aria-label={p.name} aria-pressed={draft === p.color} style={{ backgroundColor: p.color }} onClick={() => pickHex(p.color)}>{draft === p.color && <Check />}</button>)}
    </div>
    <div className="theme-picker-body">
      <div className="color-wheel" tabIndex={0} aria-label="Círculo cromático. Setas esquerda e direita alteram o matiz; cima e baixo alteram a saturação."
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); wheel(e); }}
        onPointerMove={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) wheel(e); }}
        onPointerUp={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); }}
        onKeyDown={keyWheel}>
        <div className="wheel-brightness" style={{ opacity: 1 - hsv.v }} />
        <div className="wheel-marker" style={marker}><span style={{ backgroundColor: draft }} /></div>
      </div>
      <label className="brightness-label">Luminosidade
        <input aria-label="Luminosidade da cor" type="range" min="0" max="100" value={Math.round(hsv.v * 100)} onChange={e => pickHSV({ ...hsv, v: Number(e.target.value) / 100 })} />
      </label>
      <label className="hex-label" htmlFor="theme-hex">Código hexadecimal</label>
      <div className="hex-field">
        <span className="hex-preview" style={{ backgroundColor: draft }} />
        <input id="theme-hex" type="text" spellCheck={false} autoComplete="off" maxLength={7} value={hex} onChange={e => pickHex(e.target.value)} placeholder="#A7A9AE" aria-invalid={!normalized} />
      </div>
      {!normalized && <p className="appearance-error">Use um hexadecimal válido, como #A7A9AE.</p>}
      <button type="button" className="panel-action primary-action" disabled={!normalized || normalized === current} onClick={() => { if (normalized) onApply(normalized); }}><Palette /> Aplicar cor</button>
    </div>
  </section>;
}
