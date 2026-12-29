/* Geometrie des Hauses ohne Grafik: Wände mit Öffnungen, Dachhöhen, Treppen, Raster und Laufwege.
   Bild (build.ts), Prüfung (check.ts) und Figur (figure.ts) benutzen dieselben Daten. */
import type { Route } from './drive';
import { AREAS, ITEMS, OPENINGS, type House, type Item, type Level, type Opening, type P2, type Roof, type Side, type Stair, type Wall } from './spec';

export const CELL = 0.1;
export const RADIUS = 0.2; // Platzbedarf der Figur
export const VEC: Record<Side, P2> = { top: [0, -1], right: [1, 0], bottom: [0, 1], left: [-1, 0] };

export function inPoly(p: P2[], x: number, y: number) {
  // läuft beim Hausaufbau millionenfach: bewusst ohne Zerlegen der Punkte in Einzelwerte, das kostet hier ein Vielfaches
  let c = false; const n = p.length; let b = p[n - 1];
  for (let i = 0; i < n; i++) {
    const a = p[i], ay = a[1], by = b[1];
    if (ay > y !== by > y && x < ((b[0] - a[0]) * (y - ay)) / (by - ay) + a[0]) c = !c;
    b = a;
  }
  return c;
}
export const areaOf = (p: P2[]) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
export function segDist(x: number, y: number, a: P2, b: P2) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
  const t = l ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l)) : 0;
  return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
}
/** Punkt sicher im Inneren (für Schild und Deckenlicht), auch bei L-Räumen */
export function innerPoint(p: P2[]): P2 {
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  let best: P2 = [(x0 + x1) / 2, (y0 + y1) / 2], bd = -1;
  for (let i = 1; i < 16; i++) for (let j = 1; j < 16; j++) {
    const x = x0 + ((x1 - x0) * i) / 16, y = y0 + ((y1 - y0) * j) / 16;
    if (!inPoly(p, x, y)) continue;
    const d = Math.min(...p.map((a, k) => segDist(x, y, a, p[(k + 1) % p.length])));
    if (d > bd + 1e-6) { bd = d; best = [x, y]; }
  }
  return best;
}

/* ---------- gedrehte Rechtecke ---------- */
export interface Rect { cx: number; cy: number; ux: number; uy: number; hw: number; hd: number } // u = Breitenrichtung
export function rectDist(r: Rect, x: number, y: number) {
  const dx = x - r.cx, dy = y - r.cy, a = Math.abs(dx * r.ux + dy * r.uy) - r.hw, b = Math.abs(-dx * r.uy + dy * r.ux) - r.hd;
  return a < 0 && b < 0 ? Math.max(a, b) : a <= 0 ? Math.max(b, 0) : b <= 0 ? a : Math.sqrt(a * a + b * b);
}
export const corners = (r: Rect): P2[] => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [
  r.cx + r.ux * r.hw * a - r.uy * r.hd * b, r.cy + r.uy * r.hw * a + r.ux * r.hd * b]);
/** Möbel: Breite quer zur Blickrichtung */
export function itemRect(it: Item): Rect {
  const v = VEC[it.facing];
  return { cx: it.at[0], cy: it.at[1], ux: v[1], uy: -v[0], hw: it.size[0] / 2, hd: it.size[1] / 2 };
}
export const isFlat = (it: Item) => ITEMS[it.type].place === 'flat';
export const isMounted = (it: Item) => ITEMS[it.type].place === 'wall' || !!it.on || (ITEMS[it.type].place === 'mount' && it.z > 0);
/** Höhe, auf der ein mit "on" befestigtes Ding sitzt, null = Stelle liegt neben dem Bauteil */
export function hostTop(h: House, id: string, x: number, y: number): number | null {
  const r = h.roofs.find((q) => q.id === id); if (r) { const z = roofZ(r, x, y); return z === null ? null : z + (r.type === 'flat' ? 0.2 : 0.12); }
  const it = h.outside.items.find((q) => q.id === id); if (!it || rectDist(itemRect(it), x, y) > 0.02) return null;
  return it.z + (it.type === 'shed' ? it.height * 0.72 + (rectDist({ ...itemRect(it), hw: it.size[0] / 2 - 0.25, hd: it.size[1] / 2 - 0.1 }, x, y) < 0 ? 0.3 : 0.12) : it.height);
}
/** Wandgerät an der Seite eines Gartenhauses oder an einem Carportpfosten (nicht obendrauf) */
export const hangs = (h: House, it: Item) => !!it.on && ITEMS[it.type].place === 'wall' && h.outside.items.some((o) => o.id === it.on && (o.type === 'shed' || o.type === 'carport'));
/** Platz dafür: "facing" ist die Seite, "at" oder "corner" die Stelle daran. null = "at" liegt woanders */
export function sideSpot(h: House, it: Item, at?: P2): { at: P2; z: number } | null {
  const o = h.outside.items.find((q) => q.id === it.on)!, r = itemRect(o), v = VEC[it.facing], d = it.size[1] / 2, top = o.type === 'shed' ? o.height * 0.72 : o.height - 0.2, z = Math.max(0.1, Math.min(it.z, top - it.height - 0.05));
  if (at && rectDist(r, ...at) > 0.6) return null; const cx = it.corner.endsWith('left') ? -1 : it.corner.endsWith('right') ? 1 : 0, cy = it.corner.startsWith('top') ? -1 : it.corner.startsWith('bottom') ? 1 : 0;
  if (o.type === 'carport') {
    const score = (p: Rect) => (at ? -Math.hypot(p.cx - at[0], p.cy - at[1]) : cx || cy ? (p.cx - r.cx) * cx + (p.cy - r.cy) * cy : (p.cx - r.cx) * v[0] + (p.cy - r.cy) * v[1]), p = posts(o).sort((a, b) => score(b) - score(a))[0];
    return { at: [p.cx + v[0] * (0.08 + d), p.cy + v[1] * (0.08 + d)], z };
  }
  const hx = Math.abs(r.ux) * r.hw + Math.abs(r.uy) * r.hd, hy = Math.abs(r.uy) * r.hw + Math.abs(r.ux) * r.hd, along = v[0] ? hy : hx, max = Math.max(0, along - it.size[0] / 2 - 0.08);
  let k = at ? (v[0] ? at[1] - r.cy : at[0] - r.cx) : (v[0] ? cy : cx) * max; k = Math.max(-max, Math.min(max, k));
  const door = 0.5 + it.size[0] / 2; if (it.facing === o.facing && Math.abs(k) < door && door <= max) k = (Math.sign(k) || 1) * door; // neben die Tür, nicht darauf
  return { at: [r.cx + v[0] * (hx + d) + (v[0] ? 0 : k), r.cy + v[1] * (hy + d) + (v[0] ? k : 0)], z };
}
/** Mitte oder Ecke eines Bauteils auf dem Plan, etwas vom Rand eingerückt */
export function hostPoint(h: House, id: string, corner: Item['corner']): P2 | null {
  const r = h.roofs.find((q) => q.id === id), it = h.outside.items.find((q) => q.id === id); if (!r && !it) return null;
  const c = r ? [[r.area[0], r.area[1]], [r.area[0] + r.area[2], r.area[1] + r.area[3]]] : corners(itemRect(it!)), xs = c.map((p) => p[0]), ys = c.map((p) => p[1]);
  const [a, b, d, e] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], ix = Math.min(r ? 0.5 : 0.22, (d - a) / 2), iy = Math.min(r ? 0.5 : 0.22, (e - b) / 2);
  if (corner === 'center') return [(a + d) / 2, (b + e) / 2];
  return [corner.endsWith('left') ? a + ix : d - ix, corner.startsWith('top') ? b + iy : e - iy];
}

/* ---------- Wände ---------- */
export interface WallLine { wall: Wall; ux: number; uy: number; nx: number; ny: number; len: number; e0: number; e1: number; ops: Opening[] }
export interface Stretch { s0: number; s1: number }

function wallLine(w: Wall, all: Wall[], openings: Opening[]): WallLine {
  const dx = w.to[0] - w.from[0], dy = w.to[1] - w.from[1], len = Math.hypot(dx, dy) || 1e-6;
  const ux = dx / len, uy = dy / len;
  // an Ecken bis zur Außenseite der anderen Wand verlängern
  const ext = (p: P2) => {
    let e = 0;
    for (const o of all) {
      if (o === w) continue;
      const ol = Math.hypot(o.to[0] - o.from[0], o.to[1] - o.from[1]) || 1, cross = Math.abs((ux * (o.to[1] - o.from[1]) - uy * (o.to[0] - o.from[0])) / ol);
      if (cross < 0.2) continue;
      if (Math.min(Math.hypot(o.from[0] - p[0], o.from[1] - p[1]), Math.hypot(o.to[0] - p[0], o.to[1] - p[1])) < 0.06) e = Math.max(e, o.thickness / 2);
    }
    return e;
  };
  return { wall: w, ux, uy, nx: -uy, ny: ux, len, e0: ext(w.from), e1: ext(w.to), ops: openings.filter((o) => o.wall === w.id).sort((a, b) => a.offset - b.offset) };
}
export const wallAt = (w: WallLine, s: number, off = 0): P2 => [w.wall.from[0] + w.ux * s + w.nx * off, w.wall.from[1] + w.uy * s + w.ny * off];

/* ---------- Treppen ---------- */
export interface Tread extends Rect { z: number; flight: number; landing: boolean }
export interface StairModel {
  stair: Stair; from: number; to: number; rise: number; steps: number; going: number; len: number;
  treads: Tread[]; foot: P2; head: P2; shortLeg: number;
  /** unten, oben: erreichbar? von der Seite betreten? */
  access: [boolean, boolean]; side: [boolean, boolean];
  /** Punkt und Höhe nach s Metern auf der Lauflinie */
  at: (s: number) => { x: number; y: number; z: number; ux: number; uy: number };
}
function stairModel(st: Stair, levels: Level[]): StairModel | null {
  const from = levels.findIndex((l) => l.id === st.from), to = levels.findIndex((l) => l.id === st.to);
  if (from < 0 || to < 0) return null;
  const z0 = levels[from].elevation, rise = levels[to].elevation - z0, p = st.path, h = st.width / 2, last = p.length - 2;
  const seg = p.slice(1).map((b, i) => { const a = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6; return { a, l, ux: (b[0] - a[0]) / l, uy: (b[1] - a[1]) / l }; });
  const run = seg.map((s, i) => Math.max(0, s.l - (i > 0 ? h : 0) - (i < last ? h : 0)));
  const shortLeg = Math.min(...seg.map((s, i) => s.l - (i > 0 ? h : 0) - (i < last ? h : 0)));
  const total = run.reduce((a, b) => a + b, 0) || 1e-6, steps = Math.max(2, Math.round(rise / (st.type === 'space_saving' ? 0.21 : 0.18)));
  const treads: Tread[] = [];
  let up = 0;
  seg.forEach((s, i) => {
    const n = run[i] > 0.08 ? Math.max(1, Math.round((steps * run[i]) / total)) : 0, start = i > 0 ? h : 0, dz = (rise * run[i]) / total;
    for (let k = 0; k < n; k++) {
      const d = start + (run[i] * (k + 0.5)) / n;
      treads.push({ cx: s.a[0] + s.ux * d, cy: s.a[1] + s.uy * d, ux: s.ux, uy: s.uy, hw: run[i] / n / 2, hd: h, z: z0 + up + (dz * (k + 1)) / n, flight: i, landing: false });
    }
    up += dz;
    if (i < last) { const q = p[i + 1]; treads.push({ cx: q[0], cy: q[1], ux: s.ux, uy: s.uy, hw: h, hd: h, z: z0 + up, flight: i, landing: true }); }
  });
  const len = seg.reduce((a, s) => a + s.l, 0), f = seg[0], e = seg[last], end = p[p.length - 1];
  const at = (s: number) => {
    s = Math.max(0, Math.min(len, s));
    let i = 0, z = z0, d = s;
    while (i < last && d > seg[i].l) { d -= seg[i].l; z += (rise * run[i]) / total; i++; }
    const q = seg[i], on = Math.max(0, Math.min(run[i], d - (i > 0 ? h : 0)));
    return { x: q.a[0] + q.ux * d, y: q.a[1] + q.uy * d, z: z + (rise * on) / total, ux: q.ux, uy: q.uy };
  };
  return { access: [true, true], side: [false, false], stair: st, from, to, rise, steps, going: total / Math.max(1, steps - 1), len, treads, foot: [p[0][0] - f.ux * 0.35, p[0][1] - f.uy * 0.35], head: [end[0] + e.ux * 0.35, end[1] + e.uy * 0.35], shortLeg, at };
}

/* ---------- Dach ---------- */
/** Unterkante des Dachs an einem Punkt, null = nicht überdacht */
/** Dachverlängerung: Anfang und Ende entlang der Seite, Eckpunkte an Wand und Außenkante, Stützen */
export function porch(r: Roof) {
  const p = r.porch!, [ax, ay, w, d] = r.area, v = VEC[p.side], lying = v[1] !== 0, len = lying ? w : d, a = Math.min(p.from, len), b = Math.min(len, a + (p.width ?? len)), full = a < 0.05 && b > len - 0.05;
  const wall = p.side === 'top' ? ay : p.side === 'bottom' ? ay + d : p.side === 'left' ? ax : ax + w, at = (s: number, out: number): P2 => (lying ? [ax + s, wall + v[1] * out] : [wall + v[0] * out, ay + s]);
  const n = p.posts, posts: Rect[] = Array.from({ length: n }, (_, i) => { const c = at(n === 1 ? (a + b) / 2 : a + 0.12 + ((b - a - 0.24) * i) / (n - 1), p.depth - 0.2); return { cx: c[0], cy: c[1], ux: 1, uy: 0, hw: 0.08, hd: 0.08 }; });
  const c = at((a + b) / 2, p.depth / 2), area: Rect = { cx: c[0], cy: c[1], ux: 1, uy: 0, hw: lying ? (b - a) / 2 : p.depth / 2, hd: lying ? p.depth / 2 : (b - a) / 2 };
  return { a, b, full, at, posts, area, pitch: (Math.atan2(r.eaves - p.height, p.depth) * 180) / Math.PI };
}
/** Krüppelwalm: wie weit der kleine Walm waagerecht vom Giebel bis zum First reicht. Er ist so steil wie das übrige Dach. */
export function hipRun(r: Roof) {
  const [, , w, d] = r.area, t = Math.tan((r.pitch * Math.PI) / 180), [half, len] = r.ridge === 'x' ? [d / 2, w] : [w / 2, d];
  return Math.min(r.hip === undefined ? half / 3 : r.hip / t, half, len / 2);
}
export function roofZ(r: Roof, x: number, y: number): number | null {
  const [ax, ay, w, d] = r.area, e = 0.02;
  if (x < ax - e || y < ay - e || x > ax + w + e || y > ay + d + e) return null;
  const t = Math.tan((r.pitch * Math.PI) / 180), l = Math.max(0, x - ax), ri = Math.max(0, ax + w - x), o = Math.max(0, y - ay), u = Math.max(0, ay + d - y);
  if (r.type === 'flat') return r.eaves;
  if (r.type === 'shed') return r.eaves + t * { top: u, bottom: o, left: ri, right: l }[r.high];
  const main = r.ridge === 'x' ? Math.min(o, u) : Math.min(l, ri);
  if (r.type === 'half_hip') { const half = (r.ridge === 'x' ? d : w) / 2, end = r.ridge === 'x' ? Math.min(l, ri) : Math.min(o, u); return r.eaves + t * Math.min(main, half - hipRun(r) + end); }
  return r.eaves + t * (r.type === 'hip' ? Math.min(l, ri, o, u) : main);
}

/** Liegt dieses Dach über Räumen dieser Ebene? Entscheidend ist die Dachfläche am Ort, nicht die Traufe. */
export function covers(r: Roof, l: Level) {
  return l.rooms.some((q) => {
    if (q.open) return false;
    const xs = q.outline.map((p) => p[0]), ys = q.outline.map((p) => p[1]), a = Math.min(...xs), b = Math.min(...ys), w = Math.max(...xs) - a, d = Math.max(...ys) - b, N = 12;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = a + (w * (i + 0.5)) / N, y = b + (d * (j + 0.5)) / N; if (inPoly(q.outline, x, y) && (roofZ(r, x, y) ?? -99) > l.elevation + 0.3) return true; }
    return false;
  });
}
/** Dach, das unter dem Fußboden dieser Ebene beginnt und über ihren Räumen weiterläuft. Beim Hineinsehen wird es in Fußbodenhöhe abgeschnitten. */
export const reaches = (r: Roof, l: Level) => r.eaves <= l.elevation + 0.3 && covers(r, l);

/** Ragt eine Öffnung in die Dachschräge? Dann ist dort keine Wand mehr, in der sie sitzen könnte. */
export function inRoof(h: House, li: number, w: WallLine, o: Opening) {
  const l = h.levels[li], up = h.levels[li + 1], s = o.offset + o.width / 2, mid = wallAt(w, s), k = w.wall.thickness / 2;
  if (up && (up.walls.some((q) => segDist(mid[0], mid[1], q.from, q.to) < q.thickness / 2 + 0.02) || [1, -1].some((n) => roomAt(up, ...wallAt(w, s, n * (k + 0.1))) >= 0))) return false;
  let z: number | null = null;
  for (const r of h.roofs) if (roofZ(r, ...mid) !== null && (r.eaves > l.elevation + 0.15 || covers(r, l))) { const a = [1, -1].map((n) => roofZ(r, ...wallAt(w, s, n * k * 0.98))).filter((v): v is number => v !== null); if (a.length) z = Math.max(z ?? -99, Math.min(...a)); }
  return z !== null && l.elevation + o.sill + o.height > z + 0.02;
}

/* ---------- Ebene ---------- */
export interface LevelModel { level: Level; index: number; walls: WallLine[]; blocked: Uint8Array; room: Int16Array; solid: Uint8Array }
export interface Model {
  house: House; levels: LevelModel[]; stairs: StairModel[]; ground: number;
  x0: number; y0: number; nx: number; ny: number; // Raster über das Grundstück
  /** Räume, in denen das Licht aus ist (id) */ dark?: Set<string>;
  /** Zellen, die nur das geparkte Auto versperrt, je Auto */ under: Map<string, number[]>;
  /** Weg des Autos (drive.ts) und die Fläche dazu */ route?: Route | null; lane?: Uint8Array;
}
export function roomAt(l: Level, x: number, y: number) { const q = l.rooms; for (let i = 0; i < q.length; i++) if (inPoly(q[i].outline, x, y)) return i; return -1; }
export const inPlot = (h: House, x: number, y: number) => x > h.plot[0] && y > h.plot[1] && x < h.plot[0] + h.plot[2] && y < h.plot[1] + h.plot[3];

/** Ebene, die an das Gelände anschließt: kleinste Höhe über oder nahe 0 */
export function groundIndex(h: House) {
  let best = 0, d = 1e9;
  h.levels.forEach((l, i) => { const k = Math.abs(l.elevation); if (k < d) { d = k; best = i; } });
  return best;
}
/** Wo ein Aufgang die Decke darüber durchbricht */
export const holeTreads = (s: StairModel, h: House) => s.treads.filter((t) => t.z > h.levels[s.to].elevation - 2.25);

export function blockRect(m: { x0: number; y0: number; nx: number; ny: number }, grid: Uint8Array, r: Rect, grow: number, v = 1) {
  const c = corners({ ...r, hw: r.hw + grow, hd: r.hd + grow });
  const ix = (x: number) => Math.floor((x - m.x0) / CELL), iy = (y: number) => Math.floor((y - m.y0) / CELL);
  const a = Math.max(0, ix(Math.min(...c.map((p) => p[0])))), b = Math.min(m.nx - 1, ix(Math.max(...c.map((p) => p[0]))));
  const e = Math.max(0, iy(Math.min(...c.map((p) => p[1])))), f = Math.min(m.ny - 1, iy(Math.max(...c.map((p) => p[1]))));
  for (let j = e; j <= f; j++) for (let i = a; i <= b; i++)
    if (rectDist(r, m.x0 + (i + 0.5) * CELL, m.y0 + (j + 0.5) * CELL) < grow + 1e-6) grid[j * m.nx + i] = v;
}
/** feste Wandstücke zwischen den Öffnungen; test entscheidet, welche Öffnungen frei bleiben */
export function solidParts(w: WallLine, free: (o: Opening) => boolean): Stretch[] {
  const out: Stretch[] = [];
  let s = -w.e0;
  for (const o of w.ops) if (free(o)) { if (o.offset > s) out.push({ s0: s, s1: o.offset }); s = Math.max(s, o.offset + o.width); }
  if (w.len + w.e1 > s) out.push({ s0: s, s1: w.len + w.e1 });
  return out;
}
export const partRect = (w: WallLine, p: Stretch): Rect => {
  const c = wallAt(w, (p.s0 + p.s1) / 2);
  return { cx: c[0], cy: c[1], ux: w.ux, uy: w.uy, hw: (p.s1 - p.s0) / 2, hd: w.wall.thickness / 2 };
};
/** Pfosten des Carports in den Ecken */
export function posts(it: Item): Rect[] {
  const r = itemRect(it);
  return corners({ ...r, hw: r.hw - 0.12, hd: r.hd - 0.12 }).map(([cx, cy]) => ({ ...r, cx, cy, hw: 0.08, hd: 0.08 }));
}

/** Spielturm: Turm mit Rampe, Rutsche und der Bereich, in dem die Schaukeln schwingen */
export function playRects(it: Item, /** auch der Platz vor Rampe und Rutsche */ around = false): Rect[] {
  const r = itemRect(it), P = (x0: number, x1: number, y0: number, y1: number): Rect => { const a = (x0 + x1) / 2 - r.hw, b = (y0 + y1) / 2 - r.hd; return { ...r, cx: r.cx + r.ux * a - r.uy * b, cy: r.cy + r.uy * a + r.ux * b, hw: (x1 - x0) / 2, hd: (y1 - y0) / 2 }; };
  return [P(0, 2.3, 0.4, 1.6), P(1.38, 2.02, 1.6, 3.45), P(2.3, r.hw * 2, 0, 2), ...(around ? [P(-0.7, 0, 0.6, 1.4), P(1.3, 2.1, 3.45, 4.2)] : [])];
}

export function buildModel(house: House): Model {
  const [px, py, pw, pd] = house.plot, x0 = px, y0 = py, nx = Math.round(pw / CELL), ny = Math.round(pd / CELL);
  const g = { x0, y0, nx, ny }, ground = groundIndex(house);
  const stairs = house.stairs.map((s) => stairModel(s, house.levels)).filter((s): s is StairModel => !!s);
  const under = new Map<string, number[]>();
  const levels = house.levels.map((level, index): LevelModel => {
    const walls = level.walls.map((w) => wallLine(w, level.walls, level.openings));
    const blocked = new Uint8Array(nx * ny), solid = new Uint8Array(nx * ny), room = new Int16Array(nx * ny).fill(-1);
    const roofs = house.roofs.filter((r) => r.type !== 'flat' && r.eaves < level.elevation + level.height - 0.05 && covers(r, level));
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + (i + 0.5) * CELL, y = y0 + (j + 0.5) * CELL, k = j * nx + i, r = roomAt(level, x, y);
      room[k] = r;
      if (r < 0 && index !== ground) blocked[k] = 1;
      // unter der Dachschräge kann man nicht mehr stehen
      if (r >= 0 && !level.rooms[r].open) { const z = Math.max(...roofs.map((f) => roofZ(f, x, y) ?? -99)); if (z > -99 && z < level.elevation + 1.5) blocked[k] = 1; }
    }
    for (const w of walls) {
      for (const p of solidParts(w, (o) => OPENINGS[o.type].walk)) blockRect(g, blocked, partRect(w, p), RADIUS);
      for (const p of solidParts(w, (o) => o.type !== 'garage_door' && o.type !== 'entrance')) blockRect(g, solid, partRect(w, p), 0);
    }
    // Balkone: am Geländer ist Schluss
    if (index !== ground) level.rooms.forEach((r) => { if (r.open) r.outline.forEach((a, i) => { const b = r.outline[(i + 1) % r.outline.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      if (!edgeShared(level, r.id, a, b)) blockRect(g, blocked, { cx: (a[0] + b[0]) / 2, cy: (a[1] + b[1]) / 2, ux: (b[0] - a[0]) / l, uy: (b[1] - a[1]) / l, hw: l / 2, hd: 0.03 }, RADIUS); }); });
    const items = [...level.furniture, ...(index === ground ? house.outside.items : [])];
    for (const it of items) {
      if (isFlat(it) || isMounted(it) || it.type === 'car') continue;
      if (it.type === 'carport') posts(it).forEach((r) => blockRect(g, blocked, r, 0.15));
      else if (it.type === 'play_tower') playRects(it).forEach((r) => blockRect(g, blocked, r, 0.15));
      else blockRect(g, blocked, itemRect(it), 0.15);
    }
    if (index === ground) for (const r of house.roofs) if (r.porch) porch(r).posts.forEach((q) => blockRect(g, blocked, q, 0.15));
    if (index === ground) for (const a of house.outside.areas) if (a.type === 'water' || a.type === 'bed')
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (inPoly(a.outline, x0 + (i + 0.5) * CELL, y0 + (j + 0.5) * CELL)) blocked[j * nx + i] = 1;
    for (const s of stairs) {
      if (s.from === index) s.treads.forEach((t) => blockRect(g, blocked, t, 0.12));
      if (s.to === index) holeTreads(s, house).forEach((t) => blockRect(g, blocked, t, 0.12));
    }
    // Autos zuletzt: So ist bekannt, was frei wird, wenn eines wegfährt
    for (const it of items) if (it.type === 'car') { const was = blocked.slice(); blockRect(g, blocked, itemRect(it), 0.15); under.set(it.id, [...blocked.keys()].filter((k) => blocked[k] !== was[k])); }
    return { level, index, walls, blocked, room, solid };
  });
  const m: Model = { house, levels, stairs, ground, x0, y0, nx, ny, under };
  // Antritt und Austritt: geradeaus, sonst von der Seite. Nie durch eine Wand hindurch.
  for (const s of stairs) {
    const find = (l: number, end: P2, ux: number, uy: number, front: P2): { at: P2; side: boolean } | null => { // u zeigt in die Treppe hinein
      const open = (k: number) => { const q = cellPos(m, k), n = Math.ceil(Math.hypot(q[0] - end[0], q[1] - end[1]) / 0.05); for (let i = 1; i <= n; i++) { const c = cellOf(m, end[0] + ((q[0] - end[0]) * i) / n, end[1] + ((q[1] - end[1]) * i) / n); if (c < 0 || levels[l].solid[c]) return false; } return true; };
      const o = s.stair.width / 2 + 0.3, side = (k: number): P2 => [end[0] + ux * 0.15 - uy * o * k, end[1] + uy * 0.15 + ux * o * k];
      const a = nearestFree(m, l, ...front, 0.45, open); if (a) return { at: a, side: false };
      for (const k of [1, -1]) { const b = nearestFree(m, l, ...side(k), 0.45, open); if (b) return { at: b, side: true }; }
      return null;
    };
    const p = s.stair.path, a = s.at(0), b = s.at(s.len), f = find(s.from, p[0], a.ux, a.uy, s.foot), h = find(s.to, p[p.length - 1], -b.ux, -b.uy, s.head);
    s.access = [!!f, !!h]; if (f) s.foot = f.at; if (h) s.head = h.at; s.side = [!!f?.side, !!h?.side];
  }
  return m;
}
/** Liegt an dieser Raumkante eine Wand oder ein anderer Raum? */
export function edgeShared(level: Level, id: string, a: P2, b: P2) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  if (level.walls.some((w) => segDist(mx, my, w.from, w.to) < w.thickness / 2 + 0.1)) return true;
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
  return level.rooms.some((r) => r.id !== id && (inPoly(r.outline, mx + nx * 0.15, my + ny * 0.15) || inPoly(r.outline, mx - nx * 0.15, my - ny * 0.15)));
}
export const AREA_TYPES = Object.keys(AREAS);

/* ---------- Laufwege ---------- */
export const cellOf = (m: Model, x: number, y: number) => {
  const i = Math.floor((x - m.x0) / CELL), j = Math.floor((y - m.y0) / CELL);
  return i < 0 || j < 0 || i >= m.nx || j >= m.ny ? -1 : j * m.nx + i;
};
export const cellPos = (m: Model, k: number): P2 => [m.x0 + ((k % m.nx) + 0.5) * CELL, m.y0 + (Math.floor(k / m.nx) + 0.5) * CELL];
export const free = (m: Model, l: number, x: number, y: number) => { const k = cellOf(m, x, y); return k >= 0 && !m.levels[l].blocked[k]; };
/** nächste freie Stelle; ok schränkt die Suche ein */
export function nearestFree(m: Model, l: number, x: number, y: number, max = 1.5, ok: (k: number) => boolean = () => true): P2 | null {
  const n = Math.ceil(max / CELL), ci = Math.floor((x - m.x0) / CELL), cj = Math.floor((y - m.y0) / CELL);
  let best = -1, bd = max * max;
  for (let j = Math.max(0, cj - n); j <= Math.min(m.ny - 1, cj + n); j++) for (let i = Math.max(0, ci - n); i <= Math.min(m.nx - 1, ci + n); i++) {
    const k = j * m.nx + i;
    if (m.levels[l].blocked[k] || !ok(k)) continue;
    const d = (m.x0 + (i + 0.5) * CELL - x) ** 2 + (m.y0 + (j + 0.5) * CELL - y) ** 2;
    if (d < bd) { bd = d; best = k; }
  }
  return best < 0 ? null : cellPos(m, best);
}
export function clearLine(m: Model, l: number, a: P2, b: P2) {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.04);
  for (let i = 0; i <= n; i++) if (!free(m, l, a[0] + ((b[0] - a[0]) * i) / (n || 1), a[1] + ((b[1] - a[1]) * i) / (n || 1))) return false;
  return true;
}
export type Leg = { type: 'walk'; level: number; points: P2[] } | { type: 'stair'; index: number; up: boolean };

/** Alle von einem Punkt erreichbaren Zellen (alle Ebenen). Mit Ziel: kürzester Weg. */
export function search(m: Model, level: number, from: P2, goal?: { level: number; at: P2 }) {
  const size = m.nx * m.ny, total = size * m.levels.length, dist = new Float64Array(total).fill(Infinity), prev = new Int32Array(total).fill(-1);
  const start = cellOf(m, ...from) + level * size, end = goal ? cellOf(m, ...goal.at) + goal.level * size : -1;
  // Treppen verbinden Zellen verschiedener Ebenen
  const links = new Map<number, [number, number][]>();
  for (const s of m.stairs) {
    const a = nearestFree(m, s.from, ...s.foot, 0.45), b = nearestFree(m, s.to, ...s.head, 0.45);
    if (!a || !b) continue;
    const p = cellOf(m, ...a) + s.from * size, q = cellOf(m, ...b) + s.to * size;
    links.set(p, [...(links.get(p) ?? []), [q, s.len * 1.3]]);
    links.set(q, [...(links.get(q) ?? []), [p, s.len * 1.3]]);
  }
  // Binärheap
  const heap: number[] = [], cost: number[] = [];
  const push = (k: number, c: number) => { let i = heap.length; heap.push(k); cost.push(c);
    while (i) { const p = (i - 1) >> 1; if (cost[p] <= c) break; heap[i] = heap[p]; cost[i] = cost[p]; i = p; } heap[i] = k; cost[i] = c; };
  const pop = () => { const k = heap[0], c = cost[0], lk = heap.pop()!, lc = cost.pop()!, n = heap.length;
    if (n) { let i = 0; for (;;) { let j = i * 2 + 1; if (j >= n) break; if (j + 1 < n && cost[j + 1] < cost[j]) j++; if (cost[j] >= lc) break; heap[i] = heap[j]; cost[i] = cost[j]; i = j; } heap[i] = lk; cost[i] = lc; }
    return [k, c]; };
  dist[start] = 0; push(start, 0);
  const D = CELL * Math.SQRT2;
  while (heap.length) {
    const [k, c] = pop();
    if (c > dist[k]) continue;
    if (k === end) break;
    const l = Math.floor(k / size), q = k - l * size, i = q % m.nx, j = Math.floor(q / m.nx), bl = m.levels[l].blocked;
    const go = (n: number, w: number) => { if (c + w < dist[n]) { dist[n] = c + w; prev[n] = k; push(n, c + w); } };
    const L = i > 0 && !bl[q - 1], R = i < m.nx - 1 && !bl[q + 1], U = j > 0 && !bl[q - m.nx], B = j < m.ny - 1 && !bl[q + m.nx];
    if (L) go(k - 1, CELL); if (R) go(k + 1, CELL); if (U) go(k - m.nx, CELL); if (B) go(k + m.nx, CELL);
    if (L && U && !bl[q - m.nx - 1]) go(k - m.nx - 1, D); if (R && U && !bl[q - m.nx + 1]) go(k - m.nx + 1, D);
    if (L && B && !bl[q + m.nx - 1]) go(k + m.nx - 1, D); if (R && B && !bl[q + m.nx + 1]) go(k + m.nx + 1, D);
    for (const [n, w] of links.get(k) ?? []) go(n, w);
  }
  return { dist, prev, size, start, end };
}
export function findPath(m: Model, level: number, from: P2, goal: { level: number; at: P2 }): Leg[] | null {
  const r = search(m, level, from, goal);
  if (r.end < 0 || !Number.isFinite(r.dist[r.end])) return null;
  const cells: number[] = [];
  for (let k = r.end; k >= 0; k = r.prev[k]) cells.push(k);
  cells.reverse();
  const legs: Leg[] = [];
  let cur: P2[] = [from], lv = level;
  const flush = (to?: P2) => { if (to) cur.push(to); legs.push({ type: 'walk', level: lv, points: smooth(m, lv, cur) }); };
  for (let i = 1; i < cells.length; i++) {
    const l = Math.floor(cells[i] / r.size);
    if (l !== lv) {
      const idx = m.stairs.findIndex((s) => {
        const [lo, hi] = l > lv ? [lv, l] : [l, lv], at = cur[cur.length - 1], p = l > lv ? s.foot : s.head;
        return s.from === lo && s.to === hi && Math.hypot(p[0] - at[0], p[1] - at[1]) < 0.7;
      });
      const s = m.stairs[idx], path = s.stair.path, up = l > lv;
      flush(up ? path[0] : path[path.length - 1]);
      legs.push({ type: 'stair', index: idx, up });
      lv = l; cur = [up ? path[path.length - 1] : path[0]];
    }
    cur.push(cellPos(m, cells[i] - l * r.size));
  }
  if (cur.length > 1 && lv === goal.level) cur[cur.length - 1] = goal.at;
  flush();
  return legs;
}
/** unnötige Ecken herausnehmen: so weit geradeaus, wie nichts im Weg ist */
function smooth(m: Model, l: number, p: P2[]) {
  const out = [p[0]];
  let i = 0;
  while (i < p.length - 1) {
    let j = Math.min(p.length - 1, i + 1), step = 1;
    for (let k = i + 2; k < p.length; k += step) { if (clearLine(m, l, p[i], p[k])) j = k; else if (k - j > 12) break; }
    out.push(p[j]); i = j;
  }
  return out;
}
