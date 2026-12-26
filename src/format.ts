import { L, locale } from './i18n';
import { binKind } from './bins';
export const nf = (v: number | null | undefined, d = 0) =>
  v === null || v === undefined || !Number.isFinite(+v)
    ? '–'
    : (+v).toLocaleString(locale, { minimumFractionDigits: d, maximumFractionDigits: d });
export const power = (w: number | null) => (w === null ? '–' : w >= 1000 ? nf(w / 1000, 1) + ' kW' : nf(w) + ' W');
export const clockS = (h: number) => {
  const m = Math.round((((h % 24) + 24) % 24) * 60);
  return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
};
export const esc = (v: unknown) => String(v).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
export const binColor = (n: string) => ({ organic: '#3ecf6a', paper: '#3d8bff', packaging: '#ffd23f', residual: '#8a93a8' })[binKind(n)];
export const shortDate = (s: string) =>
  new Date(s + 'T00:00:00').toLocaleDateString(locale, { day: 'numeric', month: 'numeric' });
export const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector(s) as unknown as T;

export const WXNAME = L.wx;
export const WXICON: Record<string, string> = {
  sunny: '☀', 'clear-night': '☾', partlycloudy: '⛅', cloudy: '☁', rainy: '🌧', pouring: '🌧', 'lightning-rainy': '⛈',
  lightning: '⛈', snowy: '❄', 'snowy-rainy': '🌨', fog: '🌫', windy: '💨',
};
/** lesbare Bezeichnungen für HA-Zustände */
export const stateName = (v: string | undefined | null) => (v ? L.states[v] || L.states[v.toLowerCase()] || v : '–');
