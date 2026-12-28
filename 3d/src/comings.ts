/* Heimkommen und Weggehen: der Weg zwischen Grundstücksrand und Haustür, bevorzugt über Wege und Einfahrt. */
import { CELL, cellOf, cellPos, inPoly, nearestFree, roomAt, wallAt, type Model } from './model';
import type { P2 } from './spec';

export interface Gate { /** am Rand des Grundstücks */ edge: P2; /** vor der Haustür */ door: P2; /** im Flur */ hall: P2 | null; /** vom Rand zur Tür */ way: P2[] }
const EDGE = 0.32;
/** null = von draußen führt kein Weg zu einer Tür */
export function gateOf(m: Model): Gate | null {
  const g = m.ground, lv = m.levels[g], bl = lv.blocked, out = (k: number) => lv.room[k] < 0 || lv.level.rooms[lv.room[k]].open, plot = m.house.plot;
  const doors: { door: P2; hall: P2 | null; rank: number }[] = [];
  for (const w of lv.walls) for (const o of w.ops) { const rank = { entrance: 0, door: 1, glass_door: 2, passage: 2, garage_door: 3 }[o.type as string]; if (rank === undefined) continue;
    for (const s of [1, -1]) { const t = w.wall.thickness / 2, p = wallAt(w, o.offset + o.width / 2, (t + 0.5) * s), q = wallAt(w, o.offset + o.width / 2, -(t + 0.9) * s), a = roomAt(lv.level, ...p), b = roomAt(lv.level, ...q); if ((a >= 0 && !lv.level.rooms[a].open) || b < 0 || lv.level.rooms[b].open) continue;
      const door = nearestFree(m, g, ...p, 0.6, out), hall = nearestFree(m, g, ...q, 1, (k) => lv.room[k] === b); if (door) doors.push({ door, hall, rank }); } }
  doors.sort((a, b) => a.rank - b.rank);
  // Kosten je Belag: lieber auf dem Weg als über den Rasen
  const cost = new Float32Array(m.nx * m.ny).fill(2.4), prio = { path: 1, drive: 1.15, terrace: 1.2 } as Record<string, number>;
  for (const a of m.house.outside.areas) { const c = prio[a.type]; if (c) for (let k = 0; k < cost.length; k++) if (cost[k] > c && inPoly(a.outline, ...cellPos(m, k))) cost[k] = c; }
  for (const d of doors) { const r = reach(m, d.door, bl, out, cost, (k) => { const [x, y] = cellPos(m, k); return Math.min(x - plot[0], y - plot[1], plot[0] + plot[2] - x, plot[1] + plot[3] - y) < EDGE; }); if (r) return { edge: r[0], door: d.door, hall: d.hall, way: r }; }
  return null;
}
/** Dijkstra von der Tür nach außen; Rückgabe ist der Weg vom Rand zur Tür */
function reach(m: Model, from: P2, bl: Uint8Array, out: (k: number) => boolean, cost: Float32Array, goal: (k: number) => boolean): P2[] | null {
  const n = bl.length, dist = new Float32Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), start = cellOf(m, ...from); if (start < 0) return null;
  // Eimer statt Heap: Schritte kosten höchstens 0,34
  const W = 0.02, buckets: number[][] = []; const put = (k: number, d: number) => { const i = Math.floor(d / W); (buckets[i] ??= []).push(k); }; dist[start] = 0; put(start, 0);
  for (let i = 0; i < buckets.length; i++) for (const k of buckets[i] ?? []) {
    if (Math.floor(dist[k] / W) < i) continue;
    if (goal(k)) { const cells: P2[] = []; const ids: number[] = []; for (let c = k; c >= 0; c = prev[c]) { cells.push(cellPos(m, c)); ids.push(c); } return pull(m, cells, ids.map((c) => dist[c]), bl, cost); }
    const x = k % m.nx, y = Math.floor(k / m.nx);
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b) continue; const u = x + a, v = y + b, c = v * m.nx + u; if (u < 0 || v < 0 || u >= m.nx || v >= m.ny || bl[c] || !out(c) || bl[y * m.nx + u] || bl[v * m.nx + x]) continue; const d = dist[k] + CELL * (a && b ? Math.SQRT2 : 1) * cost[c]; if (d < dist[c] - 1e-5) { dist[c] = d; prev[c] = k; put(c, d); } }
  }
  return null;
}
/** gerade ziehen, solange das nicht über den Rasen abkürzt */
function pull(m: Model, p: P2[], d: number[], bl: Uint8Array, cost: Float32Array): P2[] {
  const line = (a: P2, b: P2) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 0.04); let s = 0; for (let i = 0; i <= n; i++) { const k = cellOf(m, a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n); if (k < 0 || bl[k]) return Infinity; s += cost[k]; } return (s / (n + 1)) * l; };
  const out = [p[0]]; let i = 0; while (i < p.length - 1) { let j = i + 1; for (let k = i + 2; k < p.length; k++) if (line(p[i], p[k]) <= Math.abs(d[i] - d[k]) * 1.03 + 0.03) j = k; out.push(p[j]); i = j; } return out;
}
