/* Ladekabel: von der Wallbox zum Boden, dort um alles herum, und an der günstigsten Ecke des Autos wieder hoch. */
import { VEC, cellOf, findPath, itemRect, nearestFree, roomAt, type Model } from './model';
import type { V3 } from './mesh';
import type { Item, P2 } from './spec';

export const REACH = 30;
export interface Cable { w: Item; c: Item; length: number; points: V3[] }
const Z = 0.03, len = (p: P2[]) => p.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);

/** vier Ansteckpunkte, einer je Ecke des Autos, jeweils mit den freien Stellen daneben */
function ports(c: Item): { port: P2; beside: P2[] }[] {
  const r = itemRect(c), P = (a: number, b: number): P2 => [r.cx + r.ux * a - r.uy * b, r.cy + r.uy * a + r.ux * b];
  return [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([i, j]) => ({ port: P(i * r.hw, j * r.hd * 0.72), beside: [P(i * (r.hw + 0.32), j * r.hd * 0.72), P(i * r.hw * 0.7, j * (r.hd + 0.32))] }));
}
/** kürzester freier Weg. null = es gibt keinen */
export function route(m: Model, w: Item, c: Item): Cable | null {
  const g = m.ground, lv = m.levels[g], v = VEC[w.facing], front: P2 = [w.at[0] + v[0] * 0.35, w.at[1] + v[1] * 0.35], inside = roomAt(lv.level, ...front) >= 0 || roomAt(lv.level, ...c.at) >= 0;
  const wall = (a: P2, b: P2) => { for (let i = 1; i < 8; i++) { const k = cellOf(m, a[0] + ((b[0] - a[0]) * i) / 8, a[1] + ((b[1] - a[1]) * i) / 8); if (k < 0 || lv.solid[k]) return true; } return false; };
  const home = roomAt(lv.level, ...front), foot = nearestFree(m, g, ...front, 0.8, (k) => (home < 0 ? lv.room[k] < 0 : lv.room[k] === home)); if (!foot) return null; let best: Cable | null = null;
  for (const { port, beside } of ports(c)) for (const b of beside) {
    const end = nearestFree(m, g, ...b, 0.4); if (!end || wall(end, port)) continue; const legs = findPath(m, g, foot, { level: g, at: end }); if (!legs || legs.length !== 1 || legs[0].type !== 'walk') continue;
    const path = legs[0].points, l = len(path) + Math.hypot(foot[0] - w.at[0], foot[1] - w.at[1]) + Math.hypot(end[0] - port[0], end[1] - port[1]) + w.z + 0.6; if (best && l >= best.length) continue;
    if (!inside && path.some((p, i) => { if (!i) return false; const q = path[i - 1], n = Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / 0.1); for (let k = 0; k <= n; k++) if (roomAt(lv.level, q[0] + ((p[0] - q[0]) * k) / (n || 1), q[1] + ((p[1] - q[1]) * k) / (n || 1)) >= 0) return true; return false; })) continue; // nicht quer durchs Wohnzimmer
    best = { w, c, length: l, points: shape(w, v, foot, path, end, port) };
  }
  return best;
}
/** Durchhang an der Wallbox, runde Ecken am Boden, Bogen hoch zum Auto. Punkte alle 13 cm. */
function shape(w: Item, v: P2, foot: P2, path: P2[], end: P2, port: P2): V3[] {
  const round: P2[] = [path[0]]; for (let i = 1; i < path.length - 1; i++) { const p = path[i]; for (const q of [path[i - 1], path[i + 1]]) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, d = Math.min(0.14, l / 3); round.push([p[0] + ((q[0] - p[0]) * d) / l, p[1] + ((q[1] - p[1]) * d) / l]); } } round.push(path[path.length - 1]);
  const out: V3[] = [], top = w.z + 0.12, a: P2 = [w.at[0] + v[0] * 0.12, w.at[1] + v[1] * 0.12];
  for (let i = 0; i <= 8; i++) { const u = i / 8, e = u * u; out.push([a[0] + (foot[0] - a[0]) * e, a[1] + (foot[1] - a[1]) * e, Math.max(Z, top * (1 - Math.sin((u * Math.PI) / 2)))]); }
  for (let i = 1; i < round.length; i++) { const p = round[i - 1], q = round[i], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.13)); for (let k = 1; k <= n; k++) out.push([p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n, Z]); }
  for (let i = 1; i <= 6; i++) { const u = i / 6; out.push([end[0] + (port[0] - end[0]) * Math.sin((u * Math.PI) / 2), end[1] + (port[1] - end[1]) * Math.sin((u * Math.PI) / 2), Z + 0.6 * u * u]); }
  return out;
}
