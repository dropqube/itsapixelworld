/* Zeichnet ein Auto aus der Autodatei (vehicle.ts): gewölbter Körper aus Querschnitten mit weichen Normalen, Kachel "paint" für Farbstufen.
   Details sind Formen in Seiten-, Front-, Heck- oder Draufsicht. Sie werden auf die Karosserie projiziert und dort zugeschnitten.
   Hier zeigt y nach vorn, in der Datei läuft x von vorn nach hinten: y = length / 2 - x. */
import { layer } from './art';
import { rgb, shade, type Frame, type Mesh, type V3 } from './mesh';
import type { P2 } from './spec';
import { along, type Detail, type Vehicle } from './vehicle';

const mix = (a: number, b: number, t: number) => a + (b - a) * Math.max(0, Math.min(1, t)), smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const line = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
/** Linie leicht glätten, die Enden bleiben */
const curve = (l: P2[], x: number, r = 0.09) => { const k = Math.min(r, Math.max(0, x - l[0][0]), Math.max(0, l[l.length - 1][0] - x)); return (along(l, x - k) + 2 * along(l, x - k / 2) + 2 * along(l, x) + 2 * along(l, x + k / 2) + along(l, x + k)) / 8; };
/** Eckpunkt: Ort und Normale im Auto */
type Q = [number, number, number, number, number, number]; interface Tri { q: [Q, Q, Q]; cabin: boolean; id: number }

/** Vieleck in Dreiecke zerlegen */
function ears(s: P2[]): P2[][] {
  const l = s.filter((p, i) => { const o = s[(i + s.length - 1) % s.length]; return Math.hypot(p[0] - o[0], p[1] - o[1]) > 1e-6; }), area = l.reduce((a, p, i) => { const q = l[(i + 1) % l.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0); if (area < 0) l.reverse(); const out: P2[][] = [], cr = (a: P2, b: P2, c: P2) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let guard = 0; l.length > 3 && guard < 500; guard++) { const n = l.length, i = l.findIndex((b, k) => { const a = l[(k + n - 1) % n], c = l[(k + 1) % n]; return cr(a, b, c) > 1e-9 && !l.some((p) => p !== a && p !== b && p !== c && cr(a, b, p) >= 0 && cr(b, c, p) >= 0 && cr(c, a, p) >= 0); }), k = i < 0 ? l.findIndex((b, j) => Math.abs(cr(l[(j + n - 1) % n], b, l[(j + 1) % n])) <= 1e-9) : i; if (k < 0) break; if (i >= 0) out.push([l[(k + n - 1) % n], l[k], l[(k + 1) % n]]); l.splice(k, 1); }
  if (l.length === 3) out.push(l); return out;
}
/** Stück einer Fläche auf ein konvexes Vieleck (gegen den Uhrzeigersinn) zuschneiden. uv = Lage in der Ansicht */
function clip(poly: { uv: P2; q: Q }[], by: P2[]) {
  for (let i = 0; i < by.length && poly.length; i++) { const a = by[i], b = by[(i + 1) % by.length], side = (p: P2) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), out: typeof poly = []; poly.forEach((p, k) => { const o = poly[(k + 1) % poly.length], s = side(p.uv), t = side(o.uv); if (s >= 0) out.push(p); if (s >= 0 !== t >= 0) { const f = s / (s - t); out.push({ uv: [mix(p.uv[0], o.uv[0], f), mix(p.uv[1], o.uv[1], f)], q: p.q.map((v, j) => v + (o.q[j] - v) * f) as Q }); } }); poly = out; } return poly;
}
/** Teile eines Details: gefüllte Dreiecke in der Ansicht */
function pieces(d: Detail): P2[][] {
  const sq = (x: number, y: number, r: number): P2[] => [[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]];
  if (d.kind === 'line') return d.shape.slice(1).map((b, i) => { const a = d.shape[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = d.width / 2, u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l, e = i || i < d.shape.length - 2 ? w * 0.6 : 0; return [[a[0] + v * w - u * e, a[1] - u * w - v * e], [b[0] + v * w + u * e, b[1] - u * w + v * e], [b[0] - v * w + u * e, b[1] + u * w + v * e], [a[0] - v * w - u * e, a[1] + u * w - v * e]] as P2[]; });
  if (d.kind === 'dots') { const X = d.shape.map((p) => p[0]), Y = d.shape.map((p) => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), nx = Math.floor((x1 - x0) / d.gap), ny = Math.floor((y1 - y0) / d.gap), out: P2[][] = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = (x0 + x1) / 2 + (i - nx / 2) * d.gap, y = (y0 + y1) / 2 + (j - ny / 2) * d.gap; if (within(d.shape, x, y)) out.push(sq(x, y, d.width / 2)); if (out.length > 160) return out; } return out; }
  return ears(d.shape);
}
const within = (s: P2[], x: number, y: number) => { let r = false; s.forEach((a, i) => { const b = s[(i + s.length - 1) % s.length]; if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) r = !r; }); return r; };

/** Leuchten für das Licht bei Nacht: quer und längs in Metern ab Mitte, Höhe */
export function lampsOf(v: Vehicle): { x: number; y: number; z: number; front: boolean }[] {
  const out: { x: number; y: number; z: number; front: boolean }[] = []; for (const d of v.details) if ((d.light === 'front' && d.view === 'front') || (d.light === 'rear' && d.view === 'rear')) { const s = d.shape, x = s.reduce((a, p) => a + p[0], 0) / s.length, z = s.reduce((a, p) => a + p[1], 0) / s.length, front = d.view === 'front'; for (const k of d.both && Math.abs(x) > 0.12 ? [1, -1] : [1]) if (!out.some((o) => o.front === front && Math.abs(o.x - x * k) < 0.25)) out.push({ x: x * k, y: (front ? 1 : -1) * v.length / 2, z, front }); } return out.slice(0, 8);
}
/** Wo die Leuchte wirklich sitzt: An gerundeten Ecken liegt sie weiter innen (Anteil der halben Länge) */
export const setback = (v: Vehicle, x: number) => { const l = v.plan.length > 1 ? v.plan : [[0, v.width * 0.42], [0.35, v.width / 2]] as P2[], e = [...l].find((p) => p[1] >= Math.abs(x) + 0.04); return 1 - Math.min(0.12, (e ? e[0] : 0.2) / (v.length / 2)); };

export function car(f: Frame, m: Mesh, w: number, d: number, h: number, v: Vehicle, paint: string, lit: boolean) {
  const LEN = v.length, WID = v.width, C = v.cabin, { radius: WR } = v.wheels, ARCH = WR + 0.075, wheels = [v.wheels.front, v.wheels.rear], cl = v.clearance, sx = w / WID, sy = d / LEN, sz = h / v.height, lay = layer('paint'), X = (y: number) => LEN / 2 - y, trim = v.trim, roofC = v.roofColor ?? paint;
  const named = (c: string) => (c === 'paint' ? paint : c === 'trim' ? trim : c === 'glass' ? v.glass : c === 'roof' ? roofC : c), glint = shade(v.glass, 2.1);
  const at = (x: number) => (x > LEN / 2 ? LEN - x : x), nose = (x: number) => Math.max(0, 0.55 - at(x)) / 0.55, bulge = (x: number) => 0.022 * wheels.reduce((s, c) => s + Math.exp(-(((x - c) / 0.35) ** 2)), 0);
  const half = (x: number) => (v.plan.length > 1 ? Math.min(WID / 2, curve(v.plan, x)) - 0.02 : (WID / 2 - 0.02) * (1 - 0.17 * nose(x) ** 2.6)) + bulge(x);
  const deck = (x: number) => curve(v.top, x) - 0.07 * smooth(0.14, 0, at(x)), sill = (x: number) => { let z = cl; for (const c of wheels) { const q = Math.abs(x - c); if (q < ARCH) z = Math.max(z, Math.min(deck(x) - 0.12, WR + Math.sqrt(ARCH * ARCH - q * q) - 0.01)); } return z; };
  const put = (q: Q, c: V3, e: number, id: number, off = 0, gloss = false) => { const n = f.dir(q[3], q[4]); m.vert(f.p((q[0] + q[3] * off) * sx, (q[1] + q[4] * off) * sy, (q[2] + q[5] * off) * sz), [n[0], n[1], q[5]], gloss ? 2 : 1, 1, c, e, lay, id); };
  const skin: Tri[] = [];
  /** Gitter mit weichen Normalen, col = Farbe je Feld. out = ungefähr nach außen, legt die Seite der Normalen fest */
  const grid = (g: V3[][], out: (i: number, j: number) => V3, col: (i: number, j: number) => string | null, keep?: 'body' | 'cabin') => {
    const n = g.length, k = g[0].length, sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], id = m.obj * 8 + 1;
    const N = g.map((r, i) => r.map((p, j): Q => { const a = sub(g[Math.min(n - 1, i + 1)][j], g[Math.max(0, i - 1)][j]), b = sub(g[i][Math.min(k - 1, j + 1)], g[i][Math.max(0, j - 1)]), c: V3 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], o = out(i, j), l = (Math.hypot(...c) || 1) * (c[0] * o[0] + c[1] * o[1] + c[2] * o[2] < 0 ? -1 : 1); return [...p, c[0] / l, c[1] / l, c[2] / l]; }));
    for (let i = 0; i + 1 < n; i++) for (let j = 0; j + 1 < k; j++) { const c0 = col(i, j); if (!c0) continue; const c = rgb(c0), gloss = c0 === paint || c0 === roofC; for (const t of [[N[i][j], N[i + 1][j], N[i + 1][j + 1]], [N[i][j], N[i + 1][j + 1], N[i][j + 1]]] as [Q, Q, Q][]) { t.forEach((q) => put(q, c, 0, id, 0, gloss)); if (keep) skin.push({ q: t, cabin: keep === 'cabin', id }); } }
  };

  // Räder: Reifen, Felge mit Speichen, dahinter dunkler Radkasten
  f.box(-WID * 0.39 * sx, -LEN * 0.44 * sy, (cl - 0.04) * sz, WID * 0.78 * sx, LEN * 0.88 * sy, 0.5 * sz, '#0c0e16'); const rim = v.wheels.rim, sp = v.wheels.spokes, A = sp ? sp * Math.max(4, Math.round(30 / sp)) : 28, per = sp ? A / sp : 0, wide = WID / 1.85, gapC = shade(rim, 0.22);
  for (const c of wheels) for (const s of [-1, 1]) {
    m.newObj(); const k = WR / 0.33, R = [0, 0.05, 0.13, 0.215, 0.24, 0.27, 0.315, 0.33, 0.33].map((r) => r * k), Y = [0.86, 0.862, 0.845, 0.86, 0.872, 0.885, 0.88, 0.855, 0.62].map((x) => x * wide);
    grid(R.map((r, i) => line(0, Math.PI * 2, A).map((a): V3 => [s * Y[i], LEN / 2 - c + Math.sin(a) * r, WR + Math.cos(a) * r])), (i, j) => (i < 7 ? [s, 0, 0] : [0, Math.sin((j / A) * Math.PI * 2), Math.cos((j / A) * Math.PI * 2)]), (i, j) => (i < 1 ? shade(rim, 0.7) : i < 3 ? (!per || j % per < per / 2 ? rim : gapC) : i === 3 ? v.wheels.edge ?? shade(rim, 0.82) : '#20232f'));
  }

  // Karosserie: jede Station läuft von der linken Schwelle über die Schulter zur rechten
  m.newObj(); const xs = [...new Set([...line(0, LEN, Math.round(LEN / 0.06)), ...wheels.flatMap((c) => line(c - ARCH, c + ARCH, 14))])].filter((x) => x >= 0 && x <= LEN).sort((a, b) => a - b), side = [0, 0.16, 0.34, 0.52, 0.68, 0.8, 0.9], arc = line(0.12, Math.PI / 2, 9).slice(1);
  const ring = (x: number): V3[] => { const b = sill(x), t = deck(x), hw = half(x), r = Math.min(0.17, (t - b) * 0.6), l: V3[] = [], y = LEN / 2 - x, flank = (u: number) => hw * (1 - 0.05 * (1 - u) ** 2 - 0.035 * u * u); for (const u of side) l.push([-flank(u), y, mix(b, t - r, u)]); for (const a of arc) l.push([-flank(1) * Math.cos(a) ** 0.55, y, t - r + r * Math.sin(a) ** 0.8 + 0.02 * Math.sin(a) ** 6]); l[l.length - 1][0] = 0; return [...l, ...l.slice(0, -1).reverse().map(([p, q, z]): V3 => [-p, q, z])]; };
  const body = xs.map(ring), K = body[0].length, low = cl + 0.1;
  grid(body, (i, j) => [body[i][j][0] * 0.8, 0, j > side.length - 2 && j < K - side.length + 1 ? 1 : 0.02], (i, j) => ((j < side.length || j >= K - side.length - 1) && (body[i][j][2] + body[i][j + 1][2]) / 2 < low ? trim : paint), 'body');
  // Bug und Heck schließen, leicht gewölbt
  for (const s of [1, -1]) {
    const x0 = s > 0 ? 0 : LEN, y0 = (s * LEN) / 2, b = sill(x0), t = deck(x0), hw = half(x0) * 0.955, us = line(-1, 1, 26), zs = line(0, 1, 14);
    const face = zs.map((k) => us.map((u): V3 => { const c = Math.abs(u), z = mix(b, t + 0.02 - 0.14 * c ** 7, k); return [u * hw * (1 - 0.02 * k), y0 + s * (0.075 * (1 - c ** 3) * (1 - 0.35 * k) * (1 - (2 * k - 1) ** 6) + (k < 0.42 ? 0.035 * (1 - c ** 8) * Math.sin((k / 0.42) * Math.PI) : 0)), z]; }));
    grid(face, () => [0, s, 0.15], (i, j) => ((face[i][j][2] + face[i + 1][j][2]) / 2 < low - 0.02 ? trim : paint), 'body');
  }
  // Kabine: Dach und Säulen in Farbe, das Glas kommt als Detail dazu
  m.newObj(); const x0 = C.roof[0][0], x1 = C.roof[C.roof.length - 1][0], cx = line(x0, x1, Math.round((x1 - x0) / 0.07)), up = [0, 0.1, 0.3, 0.55, 0.78, 0.9], over = line(0, Math.PI / 2, 8).slice(1), foot = (x: number) => deck(x) - 0.03, top = Math.max(...C.roof.map((p) => p[1]));
  const roofZ = (x: number) => Math.max(foot(x) + 0.034, curve(C.roof, x, 0.12)), hw = (x: number, z: number) => Math.min(half(x), WID / 2 - 0.02) - C.inset - C.lean * Math.max(0, (z - foot(x)) / (top - foot(x)));
  const cab = cx.map((x) => { const t = roofZ(x), b = foot(x), r = Math.min(0.1, (t - b) * 0.5), y = LEN / 2 - x, l: V3[] = up.map((u): V3 => { const z = mix(b, t - r, u); return [-hw(x, z), y, z]; }); for (const a of over) l.push([-hw(x, t - r) * Math.cos(a) ** 0.5, y, t - r + r * Math.sin(a) + 0.015 * Math.sin(a) ** 4]); l[l.length - 1][0] = 0; return [...l, ...l.slice(0, -1).reverse().map(([p, q, z]): V3 => [-p, q, z])]; }), CN = cab[0].length;
  grid(cab, (i, j) => [cab[i][j][0], cx[i] < C.windscreen[1] ? 0.4 : cx[i] > C.rearWindow[0] ? -0.4 : 0, j >= up.length - 1 && j <= CN - up.length ? 1 : 0.05], (i, j) => (j > up.length && j < CN - up.length - 2 && cx[i] >= C.windscreen[1] - 0.05 && cx[i + 1] <= C.rearWindow[0] + 0.05 ? roofC : paint), 'cabin');

  // Scheiben vorn und hinten: von oben gesehen zwischen den Säulen
  const pane = (a: number, b: number): Detail => { const e = (x: number) => Math.max(0.1, hw(x, roofZ(x)) - C.pillar), l = line(a, b, 6); return { view: 'top', kind: 'area', color: 'glass', shape: [...l.map((x): P2 => [x, e(x)]), ...l.reverse().map((x): P2 => [x, -e(x)])], both: false, light: 'none', width: 0, gap: 0 }; };
  const panes = [pane(...C.windscreen), pane(...C.rearWindow)], all: Detail[] = [...panes, ...v.details];
  all.forEach((q, order) => {
    const views = q.view === 'sides' ? ['left', 'right'] : [q.view], c = rgb(named(q.color)), glass = q.color === 'glass', gc = rgb(glint), e = lit && q.light !== 'none' ? 1 : 0, onRoof = order < panes.length, off = 0.003 + order * 0.0004, parts = pieces(q).map((s) => { const a = s.reduce((k, p, i) => { const o = s[(i + 1) % s.length]; return k + p[0] * o[1] - o[0] * p[1]; }, 0); return a < 0 ? [...s].reverse() : s; }), copies = q.both && !/sides|left|right/.test(q.view) ? [1, -1] : [1];
    for (const name of views) for (const k of copies) {
      const mine = parts.map((s) => (k > 0 ? s : s.map((p): P2 => (name === 'top' ? [p[0], -p[1]] : [-p[0], p[1]])).reverse())), box = mine.map((s) => [Math.min(...s.map((p) => p[0])), Math.max(...s.map((p) => p[0])), Math.min(...s.map((p) => p[1])), Math.max(...s.map((p) => p[1]))]); if (!mine.length) continue; const U0 = Math.min(...box.map((b) => b[0])), U1 = Math.max(...box.map((b) => b[1])), V0 = Math.min(...box.map((b) => b[2])), V1 = Math.max(...box.map((b) => b[3]));
      for (const t of skin) {
        if (onRoof && !t.cabin) continue; const n = [3, 4, 5].map((i) => (t.q[0][i] + t.q[1][i] + t.q[2][i]) / 3), y = t.q[0][1];
        if (name === 'front' ? n[1] < 0.16 || y < LEN / 2 - 0.5 || t.cabin : name === 'rear' ? n[1] > -0.16 || y > (t.cabin ? 1.1 : 0.5) - LEN / 2 : name === 'top' ? n[2] < (onRoof ? 0.04 : 0.4) : name === 'right' ? n[0] < 0.3 : n[0] > -0.3) continue;
        const uv = (p: Q): P2 => (name === 'front' ? [-p[0], p[2]] : name === 'rear' ? [p[0], p[2]] : name === 'top' ? [X(p[1]), p[0]] : [X(p[1]), p[2]]), P = t.q.map((p) => ({ uv: uv(p), q: p })), a0 = Math.min(P[0].uv[0], P[1].uv[0], P[2].uv[0]), a1 = Math.max(P[0].uv[0], P[1].uv[0], P[2].uv[0]), b0 = Math.min(P[0].uv[1], P[1].uv[1], P[2].uv[1]), b1 = Math.max(P[0].uv[1], P[1].uv[1], P[2].uv[1]); if (a1 < U0 || a0 > U1 || b1 < V0 || b0 > V1) continue;
        mine.forEach((s, i) => {
          const b = box[i]; if (a1 < b[0] || a0 > b[1] || b1 < b[2] || b0 > b[3]) return; const r = clip(P, s); if (r.length < 3) return; const fan = (l: typeof r, col: V3, o: number) => { for (let j = 1; j + 1 < l.length; j++) for (const p of [l[0], l[j], l[j + 1]]) put(p.q, col, e, t.id, o, q.color === 'paint' || q.color === 'roof'); }; fan(r, c, off);
          if (glass) { const sl = name === 'top' ? 0.6 : -0.9, g = (p: P2) => p[0] - sl * p[1], lo = Math.min(...r.map((p) => g(p.uv))), hi = Math.max(...r.map((p) => g(p.uv))); for (let z = Math.floor(lo / 1.1); z <= hi / 1.1; z++) for (const [u0, u1] of [[0.02, 0.15], [0.22, 0.27]]) { const A = z * 1.1 + u0, B = z * 1.1 + u1; if (B < lo || A > hi) continue; const strip = clip(r, [[A + sl * -9, -9], [B + sl * -9, -9], [B + sl * 9, 9], [A + sl * 9, 9]]); if (strip.length > 2) fan(strip, gc, off + 0.0002); } }
        });
      }
    }
  });
  // Außenspiegel
  if (v.mirrors) { const [mx, mz] = v.mirrors.at, my = LEN / 2 - mx, mw = WID / 2 + 0.005; for (const s of [-1, 1]) { m.newObj(); const g = line(-1, 1, 6).map((a) => line(0, Math.PI * 2, 10).map((b): V3 => { const r = Math.sqrt(1 - a * a * 0.98); return [s * (mw + a * 0.09), my + Math.cos(b) * r * 0.06, mz + Math.sin(b) * r * 0.065]; })); grid(g, (i, j) => { const p = g[i][j]; return [p[0] - s * mw, p[1] - my, p[2] - mz]; }, () => v.mirrors!.color ?? paint); } }
  // Dachreling: schmales Rohr knapp über dem Dachrand
  if (v.rails) { const a = C.windscreen[1] + 0.12, b = C.rearWindow[0] - 0.02, l = line(a, b, 16); for (const s of [-1, 1]) { m.newObj(); const g = l.map((x, i) => { const z = roofZ(x) + 0.02 - (i === 0 || i === 16 ? 0.05 : 0), px = s * (hw(x, roofZ(x)) - 0.05); return line(0, Math.PI * 2, 6).map((q): V3 => [px + Math.cos(q) * 0.022, LEN / 2 - x, z + Math.sin(q) * 0.022]); }); grid(g, (i, j) => { const q = (j / 6) * Math.PI * 2; return [Math.cos(q), 0, Math.sin(q)]; }, () => v.rails!); } }
}
