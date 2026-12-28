/* Energiefluss: Lichtpunkte laufen wie in 2D durch die Leitungen, vom Dach zum Wechselrichter und von dort zu Batterie, Wärmepumpe, Auto und Netz.
   Je mehr Leistung, desto schneller. Die Wege folgen den Achsen des Hauses: erst senkrecht, dann waagerecht. */
import { gateOf } from './comings';
import type { Mesh, V3 } from './mesh';
import { solarField } from './build';
import { Ways, along, bar, downpipe, lengthOf } from './pipes';
import { tr } from './i18n';
import type { Atlas } from './art';
import { art } from './sprites';
import { roofZ, roomAt, type Model } from './model';
import type { ItemType, P2 } from './spec';

/** Watt. Netz: + Bezug, − Einspeisung. Batterie: + Entladen, − Laden. null = kein Wert */
export interface Power { pv: number | null; grid: number | null; batt: number | null; wp: number | null; car: number | null }
/** Darstellungen zur Auswahl */
export const FLOWS = { dots: tr('Lichtpunkte'), pipes: tr('Leitungen am Haus'), devices: tr('Nur an den Geräten') };
export type FlowStyle = keyof typeof FLOWS;
const TINT = ['#ffc233', '#ff5a6a', '#3ecf6a', '#2be3a7', '#c48cff', '#ff7ac8'];
const COLOR = { pv: 0, grid: 1, feed: 2, batt: 3, wp: 4, car: 5 };
export class Flow {
  private ways: Partial<Record<keyof Power, V3[]>> = {}; private run: Partial<Record<keyof Power, number>> = {}; private spots: Partial<Record<keyof Power, V3>> = {}; private hub: V3 | null = null; private lines: Partial<Record<keyof Power, V3[]>> | null = null; private round = 0;
  constructor(private m: Model) {
    const h = m.house, spot = (...t: ItemType[]): V3 | null => { for (const k of t) { for (const l of m.levels) for (const i of l.level.furniture) if (i.type === k) return [i.at[0], i.at[1], l.level.elevation + i.z + i.height * 0.6]; const o = h.outside.items.find((i) => i.type === k); if (o) return [o.at[0], o.at[1], o.z + o.height * 0.6]; } return null; };
    const g = m.levels[m.ground].level, r0 = h.roofs.find((r) => r.solar) ?? h.roofs[0], hub = spot('inverter', 'battery', 'hot_water_tank') ?? (r0 ? [r0.area[0] + r0.area[2] / 2, r0.area[1] + r0.area[3] / 2, g.elevation + 1] as V3 : null); if (!hub) return; this.hub = hub;
    const way = (from: V3): V3[] => { const low = Math.min(from[2], hub[2]), z = from[2] > hub[2] + 2 ? hub[2] : low, pts: V3[] = [from, [from[0], from[1], z], [hub[0], from[1], z], [hub[0], hub[1], z], hub]; return pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]) > 0.05); };
    const solar = h.roofs.find((r) => r.solar); if (solar) { const [x, y, w, d] = solar.area, s = solar.solar!.side, a = x + w / 2 + (s === 'left' ? -w / 4 : s === 'right' ? w / 4 : 0), b = y + d / 2 + (s === 'top' ? -d / 4 : s === 'bottom' ? d / 4 : 0); this.ways.pv = way([a, b, (roofZ(solar, a, b) ?? solar.eaves) + 0.15]); this.spots.pv = [x + w / 2, y + d / 2, (roofZ(solar, x + w / 2, y + d / 2) ?? solar.eaves) + 0.15]; }
    const gate = gateOf(m); if (gate) this.spots.grid = [...gate.edge, 0.3]; if (gate) this.ways.grid = way([...gate.edge, 0.15]);
    for (const [k, t] of [['batt', 'battery'], ['wp', 'heat_pump'], ['car', 'wallbox']] as [keyof Power, ItemType][]) { const p = spot(t); if (p) this.spots[k] = [p[0], p[1], p[2] + 0.3]; if (p && Math.hypot(p[0] - hub[0], p[1] - hub[1], p[2] - hub[2]) > 0.1) this.ways[k] = way(p); }
  }
  /** fließt gerade etwas? */
  active(p: Power) { return (Object.keys(this.ways) as (keyof Power)[]).some((k) => Math.abs(p[k] ?? 0) > 20); }
  /** Leitungswege, erst suchen, wenn sie jemand sehen will */
  private routes() {
    if (this.lines) return this.lines; const out: Partial<Record<keyof Power, V3[]>> = (this.lines = {}), { m, hub } = this; if (!hub) return out; const e = m.levels[m.ground].level.elevation, lv = m.levels[m.ground].level, w = new Ways(m, [hub[0], hub[1]]);
    const lay = (p: P2[]): V3[] => p.map((q) => [q[0], q[1], 0.06 + (roomAt(lv, ...q) >= 0 ? Math.max(0, e) : 0)]);
    const down = downpipe(m, [hub[0], hub[1]]); if (down) { const p = w.path(down.foot); if (p) out.pv = [...down.pts, ...lay(p), hub]; }
    for (const k of ['grid', 'batt', 'wp', 'car'] as const) { const s = this.spots[k]; if (!s || k !== 'grid' && !this.ways[k]) continue; const p = w.path([s[0], s[1]]); if (p) out[k] = [s, ...lay(p), hub]; } return out;
  }
  /** Leitungen mit Lichtimpulsen. Die Tiefe entscheidet, was man davon sieht. */
  private pipes(q: Mesh, dt: number, p: Power, view: number | null) {
    const l = this.routes(), g = this.m.levels[this.m.ground].level.elevation, show = (a: V3, b: V3) => view === null || view === this.m.ground && Math.max(a[2], b[2]) < g + 0.9; q.level = -1;
    (Object.keys(l) as (keyof Power)[]).forEach((k, n) => {
      const w = p[k] ?? 0, side = n * 0.055, pts = l[k]!.map((v, i): V3 => (v[2] < 0.3 + Math.max(0, g) && i ? [v[0] + side * 0.7, v[1] + side * 0.7, v[2]] : v)), len = lengthOf(pts); q.newObj(); for (const [a, b] of along(pts, 0, len)) if (show(a, b)) bar(q, a, b, 0.045, '#3c4560'); if (Math.abs(w) < 20) return;
      const inward = k === 'pv' || (k === 'grid' || k === 'batt') && w > 0, col = TINT[k === 'grid' && w < 0 ? COLOR.feed : COLOR[k]], gap = 2.2, t = (this.run[k] = ((this.run[k] ?? 0) + dt * (0.8 + Math.min(2.4, Math.sqrt(Math.abs(w)) / 30))) % gap);
      for (let s = (inward ? t : gap - t) - gap; s < len; s += gap) { q.newObj(); for (const [u, v, e] of [[0, 0.55, 1], [0.55, 0.8, 0.45]] as const) for (const [a, b] of inward ? along(pts, s + 0.8 - v, s + 0.8 - u) : along(pts, s + u, s + v)) if (show(a, b)) bar(q, a, b, 0.075, { c: col, e }); }
    });
  }
  /** nur Quelle und Verbraucher: Pfeile steigen auf oder sinken ein */
  private marks(q: Mesh, a: Atlas, time: number, p: Power, seen: (at: V3) => boolean) {
    for (const k of Object.keys(this.spots) as (keyof Power)[]) { const w = p[k] ?? 0, s = this.spots[k]!; if (Math.abs(w) < 20) continue; const gives = k === 'pv' || (k === 'grid' || k === 'batt') && w > 0, col = k === 'grid' && w < 0 ? COLOR.feed : COLOR[k], n = 2 + Math.min(3, Math.floor(Math.abs(w) / 1500)); if (!seen(s)) continue;
      for (let i = 0; i < n; i++) { const u = (time * (0.35 + Math.min(0.5, Math.abs(w) / 9000)) + i / n) % 1; q.sprite([s[0], s[1], s[2] + 0.35 + (gives ? u : 1 - u) * 0.95], art(a, 'chevron', col + (gives ? 0 : 6)), false, 0.9, 1); } }
  }
  /** Wärme steigt am Speicher und an der Wärmepumpe auf, solange sie heizt */
  private warmth(q: Mesh, a: Atlas, time: number, seen: (at: V3) => boolean) {
    const list = [...this.m.levels.flatMap((l) => l.level.furniture.filter((i) => i.type === 'hot_water_tank').map((i): V3 => [i.at[0], i.at[1], l.level.elevation + i.height])), ...this.m.house.outside.items.filter((i) => i.type === 'heat_pump').map((i): V3 => [i.at[0], i.at[1], i.z + i.height])];
    for (const s of list) if (seen(s)) for (let i = 0; i < 3; i++) { const u = (time * 0.45 + i / 3) % 1; q.sprite([s[0] + (i - 1) * 0.16, s[1], s[2] + 0.05 + u * 0.55], art(a, 'warm', Math.floor(time * 5 + i) % 4), false, 0.4, 0.8); }
  }
  /** Glanz auf den Modulen: Zwei Lichter laufen um das Feld, ein Schimmer zieht darüber. Je mehr Leistung, desto schneller und länger. */
  shine(q: Mesh, dt: number, watt: number) {
    if (watt < 20) return; const pw = Math.min(1, watt / 6000); this.round += dt * (0.8 + pw * 2.2); q.level = -1;
    for (const r of this.m.house.roofs) {
      const f = solarField(r); if (!f) continue; const W = f.A * 2, H = f.b1 - f.b0, L = 2 * (W + H), P = (s: number): [number, number] => { s = ((s % L) + L) % L; return s < W ? [-f.A + s, f.b1] : s < W + H ? [f.A, f.b1 - (s - W)] : s < 2 * W + H ? [f.A - (s - W - H), f.b0] : [-f.A, f.b0 + (s - 2 * W - H)]; };
      const dot = (a: number, b: number, z: number, c: string, e: number) => q.quad(f.at(a - z, b + z, 0.13), f.at(a + z, b + z, 0.13), f.at(a + z, b - z, 0.13), f.at(a - z, b - z, 0.13), f.n, { c, e }, 0, [2, 2]);
      const tail = Math.round(8 + pw * 16); q.newObj(); for (const o of [0, L / 2]) for (let i = 0; i < tail; i++) { const u = i / tail, [a, b] = P(this.round + o - i * 0.11); if (u > 0.55 && i % 2) continue; dot(a, b, 0.075 * (1 - u * 0.5), u < 0.2 ? '#ffffff' : u < 0.55 ? '#ffe89a' : '#ffc233', 1); }
      // Schimmer: schräge, locker gepunktete Bahn
      const x = ((this.round * 0.55) % (W + H + 3)) - f.A - 1; for (let i = 0; i < 26; i++) { const b = f.b0 + (H * (i + 0.5)) / 26, a = x - (b - f.b0) * 0.7; for (let j = 0; j < 3; j++) { const h = a + j * 0.16; if ((i + j) % 2 && h > -f.A + 0.1 && h < f.A - 0.1) dot(h, b, 0.035, '#e8f6ff', 1); } }
    }
  }
  /** style = gewählte Darstellung, view = null von außen */
  show(q: Mesh, a: Atlas, dt: number, time: number, p: Power, style: FlowStyle, view: number | null, seen: (at: V3) => boolean) {
    if (style === 'dots') return this.draw(q, a, dt, p, seen); if (style === 'pipes') this.pipes(q, dt, p, view); else this.marks(q, a, time, p, seen); if ((p.wp ?? 0) > 50) this.warmth(q, a, time, seen);
  }
  draw(q: Mesh, a: Atlas, dt: number, p: Power, seen: (at: V3) => boolean) {
    for (const k of Object.keys(this.ways) as (keyof Power)[]) {
      const w = p[k] ?? 0, pts = this.ways[k]!; if (Math.abs(w) < 20) continue;
      // zum Wechselrichter hin: PV, Netzbezug, Entladen. Von ihm weg: alles andere.
      const inward = k === 'pv' || (k === 'grid' || k === 'batt') && w > 0, col = k === 'grid' && w < 0 ? COLOR.feed : COLOR[k], t = (this.run[k] = ((this.run[k] ?? 0) + dt * (0.7 + Math.min(2.2, Math.sqrt(Math.abs(w)) / 32))) % 1.1); let at = inward ? t : 1.1 - t;
      for (let i = 1; i < pts.length; i++) { const A = pts[i - 1], B = pts[i], l = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]); for (; at < l; at += 1.1) { const u = at / l, v: V3 = [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, A[2] + (B[2] - A[2]) * u]; if (seen(v)) q.sprite(v, art(a, 'volt', col), false, 14, 1); } at -= l; }
    }
  }
}
