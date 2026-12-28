/* Zeitreise: ein vergangener Tag läuft im Haus ab. Die Werte liefert die 2D-Version (dort src/data/past.ts), hier stehen nur Uhr und Umrechnung. */
import { tr } from './i18n';
import type { Reading } from './live';
import type { Value } from './spec';

export interface Point { h: number; pv: number; imp: number; exp: number; chg: number; dis: number; soc: number; tout: number | null; wp: number | null; car: number | null; carSoc: number | null; dhw: number | null; room: number | null }
export interface Day { label: string; base: number; rise: number; set: number; pts: Point[]; wx: string[]; sum: { pv: number; imp: number; exp: number } }
const KEYS = ['h', 'pv', 'imp', 'exp', 'chg', 'dis', 'soc', 'tout', 'wp', 'car', 'carSoc', 'dhw', 'room'] as const;
/** Nachricht der 2D-Version prüfen; null = unbrauchbar */
export function dayFrom(x: unknown): Day | null {
  const d = x as Day | null, n = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null); if (!d || typeof d !== 'object' || !Array.isArray(d.pts) || !Array.isArray(d.wx) || n(d.base) === null) return null;
  const pts = d.pts.slice(0, 2000).map((p) => Object.fromEntries(KEYS.map((k) => [k, n((p as unknown as Record<string, unknown>)?.[k])])) as unknown as Point).filter((p) => p.h !== null); if (!pts.length) return null;
  return { label: String(d.label).slice(0, 80), base: d.base, rise: n(d.rise) ?? 7, set: n(d.set) ?? 19, pts, wx: d.wx.slice(0, 49).map((w) => String(w).slice(0, 30)), sum: { pv: n(d.sum?.pv) ?? 0, imp: n(d.sum?.imp) ?? 0, exp: n(d.sum?.exp) ?? 0 } };
}
export class Journey {
  h = 0; playing = true; constructor(public day: Day) {}
  /** 24 Stunden in etwa 48 Sekunden */
  tick(dt: number) { if (!this.playing) return; this.h = Math.min(24, this.h + dt / 2); if (this.h >= 24) this.playing = false; }
  get now(): Point { const h = Math.min(this.h, 23.999); return this.day.pts.reduce((a, b) => (Math.abs(b.h - h) < Math.abs(a.h - h) ? b : a)); }
  get date() { const b = new Date(this.day.base), m = Math.min(1439, Math.floor(this.h * 60)); return new Date(b.getFullYear(), b.getMonth(), b.getDate(), 0, m); }
  get night() { return this.h < this.day.rise || this.h >= this.day.set; }
  get sky() { return this.day.wx[Math.min(this.day.wx.length - 1, Math.floor(this.h * 2))] ?? null; }
  /** lag an diesem Tag bis jetzt Schnee? */
  get snowed() { return this.day.wx.slice(0, Math.floor(this.h * 2) + 1).some((w) => /snowy/.test(w)); }
  get power() { const p = this.now; return { pv: p.pv, grid: p.imp - p.exp, batt: p.dis - p.chg, wp: p.wp, car: p.car }; }
  /** Wert eines Schilds; undefined = davon weiß die Zeitreise nichts */
  read(v: Value): Reading | undefined {
    const p = this.now, W = (n: number | null, note = ''): Reading => ({ x: n === null ? null : v.unit === 'kW' ? Math.abs(n) / 1000 : Math.abs(n), unit: v.unit === 'kW' ? 'kW' : 'W', note }), C = (n: number | null): Reading => (v.unit === '°F' && n !== null ? { x: n * 1.8 + 32, unit: '°F' } : { x: n, unit: '°C' });
    switch (v.kind) {
      case 'pv': return W(p.pv); case 'wp': return W(p.wp);
      case 'batt': { const b = p.dis - p.chg; return v.unit === '%' ? { x: p.soc, unit: '%' } : W(b, b ? (b > 0 ? tr('entlädt') : tr('lädt')) : ''); }
      case 'grid': { const g = p.imp - p.exp; return W(g, g ? (g > 0 ? tr('Bezug') : tr('Einspeisung')) : ''); }
      case 'home': return W(Math.max(0, p.pv + p.dis + p.imp - p.chg - p.exp));
      case 'car': return v.unit === '%' ? { x: p.carSoc, unit: '%' } : W(p.car);
      case 'dhw': return C(p.dhw); case 'temp': return C(p.tout); case 'room': return C(p.room);
    }
    return undefined;
  }
}
