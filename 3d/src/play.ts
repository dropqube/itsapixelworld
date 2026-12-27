/* Spielturm: Holzturm mit Giebeldach, Rutsche, Kletterrampe, Sandkasten und Balken mit zwei Schaukeln. Selbst gebaut.
   Örtliche Koordinaten: L/B = linke hintere Ecke, y zeigt zur Rutsche. */
import type { Item, P2 } from './spec';
import { VEC } from './model';
import { Frame, shade, type Mat, type Mesh, type V3 } from './mesh';

export const DECK = 1.2, BEAM = 2.12, ROPE = 1.62, SWING_Y = 1.0;
/** Stelle im Spielturm, gemessen von der linken hinteren Ecke, als Punkt in der Welt */
export function playAt(it: Item, x: number, y: number): P2 { const v = VEC[it.facing], a = x - it.size[0] / 2, b = y - it.size[1] / 2; return [it.at[0] + v[1] * a + v[0] * b, it.at[1] - v[0] * a + v[1] * b]; }
/** x der beiden Schaukeln */
export const seats = (it: Item) => { const b = it.size[0] - 2.6; return [2.3 + b * 0.34, 2.3 + b * 0.76]; };

export type Part = 'swing' | 'slide';
const known = new WeakMap<Item, Item[]>();
/** ein Spielturm zählt beim Antippen und Benutzen als zwei Dinge */
export function parts(it: Item): Item[] {
  if (it.type !== 'play_tower') return [it]; let l = known.get(it); if (l) return l; const [w, d] = it.size, mk = (part: Part, x0: number, x1: number, y0: number, y1: number, height: number) => ({ ...it, id: `${it.id}#${part}`, part, whole: it, at: playAt(it, (x0 + x1) / 2, (y0 + y1) / 2), size: [x1 - x0, y1 - y0] as P2, height }) as Item;
  l = [mk('slide', 0, 2.3, 0.4, d - 0.1, 2.3), mk('swing', 2.35, w, 0, 2, 2.2)]; known.set(it, l); return l;
}

type Row = [y: number, top: number, bottom: number];
/** Platte entlang einer Linie in y-Richtung, darf geneigt und geknickt sein */
export function slab(f: Frame, x: number, X: number, rows: Row[], mat: Mat, side: Mat = mat) {
  const p = (a: number, b: number, c: number) => f.p(a, b, c), m = f.m, L = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  for (let i = 0; i + 1 < rows.length; i++) {
    const [y0, t0, b0] = rows[i], [y1, t1, b1] = rows[i + 1], d = f.dir(0, 1), dy = y1 - y0, dz = t1 - t0, len = Math.hypot(dy, dz) * 22, w = (X - x) * 20;
    m.quad(p(x, y0, t0), p(X, y0, t0), p(X, y1, t1), p(x, y1, t1), L([-d[0] * dz, -d[1] * dz, dy]), mat, 0, [w, len]);
    m.quad(p(x, y1, b1), p(X, y1, b1), p(X, y0, b0), p(x, y0, b0), L([d[0] * (b1 - b0), d[1] * (b1 - b0), -dy]), side, 5, [w, len]);
    m.quad(p(X, y1, t1), p(X, y0, t0), p(X, y0, b0), p(X, y1, b1), f.dir(1, 0), side, 2, [len, 4]);
    m.quad(p(x, y0, t0), p(x, y1, t1), p(x, y1, b1), p(x, y0, b0), f.dir(-1, 0), side, 4, [len, 4]);
    if (!i) m.quad(p(X, y0, t0), p(x, y0, t0), p(x, y0, b0), p(X, y0, b0), f.dir(0, -1), side, 3, [w, 4]);
    if (i + 2 === rows.length) m.quad(p(x, y1, t1), p(X, y1, t1), p(X, y1, b1), p(x, y1, b1), f.dir(0, 1), side, 1, [w, 4]);
  }
}
/** Rahmen, dessen y-Achse in eine andere örtliche Richtung zeigt */
export const turned = (m: Mesh, f: Frame, x: number, y: number, z: number, dx: number, dy: number) => { const o = f.p(x, y, 0), a = f.dir(dy, -dx); return new Frame(m, o[0], o[1], z, a[0], a[1]); };
export const frameOf = (m: Mesh, it: Item, z: number) => { const v = VEC[it.facing], o = playAt(it, 0, 0); return new Frame(m, o[0], o[1], z, v[1], -v[0]); };

const PINE = '#e2bd80', DARK = '#c79a5c', BLUE = '#2a56d8';
/** Höhe der Rutschfläche an der Stelle y */
const TRACK: P2[] = [[1.5, DECK + 0.02], [1.75, DECK - 0.04], [2.0, DECK - 0.22], [2.9, 0.42], [3.15, 0.29], [3.45, 0.25]];
export function slideZ(y: number) { let i = 0; while (i + 2 < TRACK.length && y > TRACK[i + 1][0]) i++; const [a, b] = [TRACK[i], TRACK[i + 1]], u = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * u; }

export function tower(m: Mesh, it: Item, z: number, snow: boolean) {
  const f = frameOf(m, it, z), W = it.size[0], h = Math.max(2.7, it.height), eaves = h - 0.62, col = it.color ?? BLUE, wood: Mat = ['wood', PINE], board: Mat = ['siding', PINE], box = (x: number, y: number, a: number, w: number, d: number, b: number, s: Parameters<Frame['box']>[6]) => f.box(x, y, a, w, d, b, s);
  const x0 = 1.1, x1 = 2.3, y0 = 0.4, y1 = 1.6, t = 0.1;
  // Fallschutz aus Rindenmulch unter Schaukel und Rutsche
  m.newObj(); box(x1 - 0.1, 0.02, 0, W - x1 + 0.05, 1.96, 0.015, { all: null, top: ['gravel', snow ? '#e6eefc' : '#a8744a'] }); box(1.15, 1.6, 0, 1.1, 1.95, 0.012, { all: null, top: ['gravel', snow ? '#e6eefc' : '#a8744a'] });
  // Sandkasten unter dem Turm
  m.newObj(); box(x0, y0, 0, x1 - x0, y1 - y0, 0.14, snow ? '#eef4ff' : '#ecd08a'); m.newObj(); for (const y of [y0, y1 - 0.07]) box(x0, y, 0, x1 - x0, 0.07, 0.24, board); for (const x of [x0, x1 - 0.07]) box(x, y0 + 0.07, 0, 0.07, y1 - y0 - 0.14, 0.24, board);
  m.newObj(); box(x0 + 0.35, y0 + 0.4, 0.14, 0.14, 0.14, 0.12, '#e8486a'); box(x0 + 0.62, y0 + 0.62, 0.14, 0.1, 0.1, 0.1, '#ffd23f');
  // Pfosten, Boden, rote Wand, Geländer
  m.newObj(); for (const x of [x0, x1 - t]) for (const y of [y0, y1 - t]) box(x, y, 0, t, t, eaves + 0.02, wood);
  m.newObj(); box(x0 - 0.02, y0 - 0.02, DECK - 0.12, x1 - x0 + 0.04, y1 - y0 + 0.04, 0.12, { all: board, top: ['grain', PINE] });
  m.newObj(); box(x1 - 0.05, y0 + t, 0.3, 0.04, y1 - y0 - 2 * t, 0.72, '#7a1f33');
  for (const [a, b, w, d] of [[x1 - 0.06, y0 + t, 0.05, y1 - y0 - 2 * t], [x0 + t, y0 + 0.01, x1 - x0 - 2 * t, 0.05]]) { m.newObj(); box(a, b, DECK + 0.58, w, d, 0.07, wood); m.newObj(); const n = 5, along = d > w; for (let i = 0; i < n; i++) box(along ? a + 0.01 : a + 0.05 + (i * (w - 0.18)) / (n - 1), along ? b + 0.05 + (i * (d - 0.18)) / (n - 1) : b + 0.01, DECK, along ? 0.03 : 0.09, along ? 0.09 : 0.03, 0.58, shade(PINE, i % 2 ? 1.03 : 0.94)); }
  m.newObj(); box(x0 + t, y1 - 0.06, DECK + 0.58, x1 - x0 - 2 * t, 0.05, 0.07, wood); for (const x of [x0 + t, x1 - t - 0.12]) box(x, y1 - 0.05, DECK, 0.12, 0.03, 0.58, PINE);
  // Dach: Giebel über der Rutsche
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, reach = (x1 - x0) / 2 + 0.16, half = (y1 - y0) / 2 + 0.2;
  for (const y of [y0 + 0.02, y1 - 0.06]) { m.newObj(); const n = 9; for (let i = 0; i < n; i++) { const w = ((x1 - x0) / 2) * (1 - i / n); box(cx - w, y, eaves + 0.02 + (i * (h - eaves - 0.12)) / n, w * 2, 0.04, (h - eaves - 0.12) / n + 0.002, i % 2 ? PINE : shade(PINE, 0.92)); } }
  for (const k of [1, -1]) { m.newObj(); const g = turned(m, f, cx, cy, z, k, 0); slab(g, -half, half, [[0, h, h - 0.06], [reach, eaves - 0.04, eaves - 0.1]], ['siding', shade(PINE, 1.06)], DARK); if (snow) slab(g, -half + 0.02, half - 0.02, [[0.02, h + 0.05, h], [reach - 0.05, eaves + 0.02, eaves - 0.03]], '#f4f8ff'); }
  m.newObj(); box(cx - 0.05, cy - half, h - 0.02, 0.1, half * 2, 0.05, snow ? '#ffffff' : DARK);
  // Kletterrampe mit Sprossen
  m.newObj(); const ramp = turned(m, f, x0, cy, z, -1, 0); slab(ramp, -0.4, 0.4, [[0, DECK, DECK - 0.07], [1.08, 0.05, 0]], ['grain', PINE], DARK); m.newObj(); for (let i = 1; i < 7; i++) { const y = (1.08 * i) / 7, a = DECK - (y / 1.08) * (DECK - 0.05); ramp.box(-0.36, y - 0.03, a - 0.02, 0.72, 0.06, 0.06, DARK); }
  // Rutsche: Bahn und Wangen
  m.newObj(); slab(f, 1.44, 1.96, TRACK.map(([y, a]): Row => [y, a, a - 0.07]), shade(col, 1.25), shade(col, 0.8)); for (const x of [1.38, 1.96]) { m.newObj(); slab(f, x, x + 0.06, TRACK.map(([y, a], i): Row => [y, a + (i === 0 ? 0.34 : i === 1 ? 0.3 : i === 5 ? 0.1 : 0.17), a - 0.07]), shade(col, 1.45), col); } m.newObj(); box(1.44, 3.3, 0, 0.5, 0.1, 0.18, shade(col, 0.7)); if (snow) { m.newObj(); box(1.46, 3.18, 0.27, 0.48, 0.25, 0.03, '#f4f8ff'); }
  // Schaukelbalken und A-Bock
  m.newObj(); box(x1 - 0.1, SWING_Y - 0.06, BEAM, W - x1 + 0.02, 0.12, 0.15, { all: ['siding', PINE], top: ['grain', PINE] }); if (snow) { m.newObj(); box(x1 + 0.05, SWING_Y - 0.05, BEAM + 0.15, W - x1 - 0.15, 0.1, 0.03, '#f4f8ff'); }
  for (const k of [1, -1]) { m.newObj(); const g = turned(m, f, W - 0.16, SWING_Y, z, 0, k); slab(g, -0.05, 0.05, [[0, BEAM + 0.12, BEAM - 0.2], [0.86, 0.12, 0], [0.92, 0, 0]], ['wood', PINE], PINE); } m.newObj(); box(W - 0.24, SWING_Y - 0.1, BEAM - 0.16, 0.14, 0.2, 0.18, '#7d879f');
}
/** eine Schaukel im Winkel a; k 0 = Korb für die Kleinen, 1 = blaues Brett */
export function swing(m: Mesh, it: Item, z: number, k: number, a: number, snow: boolean) {
  const f = frameOf(m, it, z), x = seats(it)[k], P = (l: number): P2 => [SWING_Y + Math.sin(a) * l, BEAM - Math.cos(a) * l], n = 11; m.newObj();
  for (const s of [-0.2, 0.2]) for (let i = 0; i < n; i++) { const [y, b] = P((ROPE * (i + 0.5)) / n); f.box(x + s - 0.018, y - 0.018, b - ROPE / n / 2, 0.036, 0.036, ROPE / n, i % 2 ? '#c4cbdc' : '#8f99b0'); }
  const [y, b] = P(ROPE); m.newObj(); f.box(x - 0.24, y - 0.11, b - 0.05, 0.48, 0.22, 0.06, k ? '#2a7ae0' : '#23283a'); if (snow && Math.abs(a) < 0.03) f.box(x - 0.2, y - 0.09, b + 0.01, 0.4, 0.18, 0.03, '#f4f8ff');
  if (!k) { m.newObj(); for (const s of [-0.21, 0, 0.21]) f.box(x + s - 0.015, y + 0.09, b, 0.03, 0.03, 0.2, '#e03048'); f.box(x - 0.24, y + 0.085, b + 0.2, 0.48, 0.04, 0.04, '#23283a'); f.box(x - 0.24, y - 0.11, b + 0.2, 0.48, 0.04, 0.04, '#23283a'); }
}
/** Wo die Schaukel hängt: Sitzmitte in der Welt */
export function swingSeat(it: Item, k: number, a: number, z: number): V3 { const p = playAt(it, seats(it)[k], SWING_Y + Math.sin(a) * ROPE); return [p[0], p[1], z + BEAM - Math.cos(a) * ROPE]; }
/** Rutschfahrt: Ort und Haltung zur Zeit t. Rampe hoch, über das Podest, hinsetzen, los. */
export const RIDE = 6.1;
export function ride(it: Item, t: number): { at: V3; dir: P2; sit: boolean } {
  const v = VEC[it.facing], cl = (u: number) => Math.max(0, Math.min(1, u)), P = (x: number, y: number, z: number, dir: P2, sit: boolean) => { const p = playAt(it, x, y); return { at: [p[0], p[1], z] as V3, dir, sit }; }, right: P2 = [v[1], -v[0]];
  if (t < 0.4) { const u = t / 0.4; return P(-0.35 + 0.35 * u, 1, 0, right, false); }
  if (t < 2.4) { const u = (t - 0.4) / 2, low = u > 0.8; return P(1.1 * u, 1, 0.05 + (DECK - 0.05) * u - (low ? 0.36 : 0), right, low); }
  if (t < 3.2) { const u = (t - 2.4) / 0.8; return P(1.1 + 0.6 * u, 1 + 0.45 * u, DECK - 0.36, u > 0.6 ? v : right, true); } // geduckt unter dem Dach durch
  if (t < 3.9) return P(1.7, 1.5, slideZ(1.5) - 0.4, v, true);
  const u = cl((t - 3.9) / 1.1), y = 1.5 + 1.85 * u * u * (1.6 - 0.6 * u); return P(1.7, y, slideZ(y) - 0.4 + (u >= 1 ? 0.03 * Math.abs(Math.sin(t * 9)) * cl(5.6 - t) : 0), v, true);
}
/** Fuß der Rampe und Ende der Rutsche */
export const rampFoot = (it: Item) => playAt(it, -0.35, 1), slideEnd = (it: Item) => playAt(it, 1.7, 3.85);
