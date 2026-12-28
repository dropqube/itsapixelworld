/* Energiefluss als Leitung: Sie läuft sichtbar am Haus entlang (Dach, Fallrohr, Sockel, Boden) und verschwindet hinter allem, was davor steht. Nichts geht quer durchs Bild. */
import { Frame, type Mesh, type V3 } from './mesh';
import { CELL, VEC, inPlot, roofZ, roomAt, segDist, type Model } from './model';
import type { P2 } from './spec';

/** kürzester Weg vom Verteiler zu jedem Punkt. An Wänden entlang ist es billig, quer durch den Raum teuer, durch die Wand geht es nur auf kurzem Weg. */
export class Ways {
  private from: Int32Array; private nx: number; private ny: number; private k: number; private start = -1;
  constructor(private m: Model, private hub: P2) {
    const area = m.nx * m.ny, s = (this.k = area > 60000 ? 2 : 1), nx = (this.nx = Math.floor(m.nx / s)), ny = (this.ny = Math.floor(m.ny / s)), lv = m.levels[m.ground].level, cost = new Float32Array(nx * ny);
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      const [px, py] = this.at(y * nx + x); if (!inPlot(m.house, px, py)) { cost[y * nx + x] = -1; continue; } const r = roomAt(lv, px, py), inside = r >= 0 && !lv.rooms[r].open; let d = 9; for (const w of lv.walls) { const q = segDist(px, py, w.from, w.to) - w.thickness / 2; if (q < d) d = q; }
      cost[y * nx + x] = d < 0.02 ? 9 : d < 0.05 + 0.1 * s ? (inside ? 1.4 : 1) : inside ? 3.2 : 2.4;
    }
    const cell = (this.start = this.cell(hub)), N = nx * ny, best = new Float64Array(N * 4).fill(1e9); this.from = new Int32Array(N * 4).fill(-1); const heap: [number, number][] = [], D = [1, nx, -1, -nx];
    const push = (c: number, i: number) => { let a = heap.push([c, i]) - 1; while (a) { const p = (a - 1) >> 1; if (heap[p][0] <= heap[a][0]) break; [heap[p], heap[a]] = [heap[a], heap[p]]; a = p; } };
    const pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; let a = 0; for (;;) { let b = a * 2 + 1; if (b >= heap.length) break; if (b + 1 < heap.length && heap[b + 1][0] < heap[b][0]) b++; if (heap[a][0] <= heap[b][0]) break; [heap[a], heap[b]] = [heap[b], heap[a]]; a = b; } } return top; };
    for (let d = 0; d < 4; d++) { best[cell * 4 + d] = 0; push(0, cell * 4 + d); }
    while (heap.length) { const [c, i] = pop(); if (c > best[i]) continue; const n = i >> 2, dir = i & 3, x = n % nx; for (let d = 0; d < 4; d++) { if (d === (dir + 2) % 4 && c) continue; const q = n + D[d]; if (q < 0 || q >= N || d === 0 && x === nx - 1 || d === 2 && !x || cost[q] < 0) continue; const e = c + cost[q] * s + (d === dir ? 0 : 6), j = q * 4 + d; if (e < best[j]) { best[j] = e; this.from[j] = i; push(e, j); } } }
    this.best = best;
  }
  private best: Float64Array;
  private at(i: number): P2 { return [this.m.x0 + ((i % this.nx) + 0.5) * CELL * this.k, this.m.y0 + (Math.floor(i / this.nx) + 0.5) * CELL * this.k]; }
  private cell([x, y]: P2) { const c = (v: number, o: number, n: number) => Math.max(0, Math.min(n - 1, Math.floor((v - o) / CELL / this.k))); return c(y, this.m.y0, this.ny) * this.nx + c(x, this.m.x0, this.nx); }
  /** vom Punkt zum Verteiler, nur Ecken */
  path(to: P2): P2[] | null {
    const c = this.cell(to); let i = -1; for (let d = 0; d < 4; d++) if (i < 0 || this.best[c * 4 + d] < this.best[i]) i = c * 4 + d; if (this.best[i] > 1e8) return null; const cells: number[] = []; for (let g = 0; i >= 0 && g < 9999; g++) { cells.push(i >> 2); if (i >> 2 === this.start) break; i = this.from[i]; }
    const p = cells.map((q) => this.at(q)), out = p.filter((q, k) => !k || k === p.length - 1 || Math.abs((p[k + 1][0] - q[0]) * (q[1] - p[k - 1][1]) - (p[k + 1][1] - q[1]) * (q[0] - p[k - 1][0])) > 1e-6); if (!out.length) return null;
    // Enden genau auf die Geräte ziehen, ohne schräge Stücke
    const snap = (e: number, n: number, q: P2) => { const a = out[e], b = out[n]; if (b) { if (Math.abs(a[0] - b[0]) < 1e-6) b[0] = q[0]; else b[1] = q[1]; } out[e] = [...q]; }; if (out.length > 1) { snap(0, 1, to); snap(out.length - 1, out.length - 2, this.hub); } return out;
  }
}
/** Leitung vom Modulfeld: am Rand des Felds die Dachfläche hinunter, unter der Traufe an die Wand, dann zum Boden */
export function downpipe(m: Model, hub: P2): { pts: V3[]; foot: P2 } | null {
  const r = m.house.roofs.find((q) => q.solar); if (!r) return null; const { side, columns } = r.solar!, v = VEC[side], [x, y, w, d] = r.area, vert = v[1] !== 0, cx = x + w / 2, cy = y + d / 2, half = vert ? d / 2 : w / 2, len = vert ? w : d, c = vert ? cx : cy, h = vert ? hub[0] : hub[1];
  const reach = Math.min((columns * 1.1) / 2 + 0.2, len / 2 - 0.15), A = c + (h < c ? -reach : reach),
    // Fenster und Türen darunter frei lassen: vom Feldrand aus die nächste Stelle ohne Öffnung
    busy = (t: number) => m.levels.some((l) => l.walls.some((o) => Math.abs(o.nx * v[0] + o.ny * v[1]) > 0.9 && Math.abs((vert ? o.wall.from[1] - cy : o.wall.from[0] - cx) * (vert ? v[1] : v[0]) - half) < 0.5 && o.ops.some((q) => { const s = [q.offset, q.offset + q.width].map((e) => (vert ? o.wall.from[0] + o.ux * e : o.wall.from[1] + o.uy * e)); return t > Math.min(...s) - 0.22 && t < Math.max(...s) + 0.22; }))),
    a = Array.from({ length: 60 }, (_, i) => A + Math.ceil(i / 2) * 0.1 * (i % 2 ? 1 : -1)).find((t) => Math.abs(t - c) < len / 2 - 0.12 && !busy(t)) ?? A, P = (o: number): P2 => (vert ? [a, cy + v[1] * o] : [cx + v[0] * o, a]), Z = (p: P2) => (roofZ(r, ...p) ?? r.eaves) + 0.21, up = P(half * 0.55), low = P(half - 0.02), edge = P(half + (r.type === 'flat' ? 0.1 : r.overhang)), foot = P(half + 0.14), z1 = Z(low), slope = r.type === 'flat' ? 0 : Math.tan((r.pitch * Math.PI) / 180) * r.overhang;
  return { foot, pts: [[...up, Z(up)], [...low, z1], [...edge, z1 - slope], [...edge, z1 - slope - 0.3], [...foot, z1 - slope - 0.3], [...foot, 0.06]] };
}
/** ein Stück Leitung zwischen zwei Punkten. Achsparallele Stücke als Quader, Dachschrägen als Band */
export function bar(q: Mesh, a: V3, b: V3, t: number, mat: string | { c: string; e: number }) {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); if (l < 0.004) return; const flat = Math.hypot(d[0], d[1]);
  if (flat < 0.004 || Math.abs(d[2]) < 0.004 && (Math.abs(d[0]) < 0.004 || Math.abs(d[1]) < 0.004)) { new Frame(q, 0, 0, 0).box(Math.min(a[0], b[0]) - t / 2, Math.min(a[1], b[1]) - t / 2, Math.min(a[2], b[2]) - t / 2, Math.abs(d[0]) + t, Math.abs(d[1]) + t, Math.abs(d[2]) + t, mat); return; }
  const s: P2 = flat ? [(-d[1] / flat) * t * 0.6, (d[0] / flat) * t * 0.6] : [t, 0], up = t * 0.6; q.quad([a[0] - s[0], a[1] - s[1], a[2] + up], [b[0] - s[0], b[1] - s[1], b[2] + up], [b[0] + s[0], b[1] + s[1], b[2] + up], [a[0] + s[0], a[1] + s[1], a[2] + up], [0, 0, 1], mat, 0, [l * 20, t * 20]);
}
/** Teilstück einer Linie zwischen zwei Längen */
export function along(pts: V3[], from: number, to: number): [V3, V3][] {
  const out: [V3, V3][] = []; let s = 0; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), u = Math.max(0, from - s), w = Math.min(l, to - s); if (l && w > u) { const P = (k: number): V3 => [a[0] + ((b[0] - a[0]) * k) / l, a[1] + ((b[1] - a[1]) * k) / l, a[2] + ((b[2] - a[2]) * k) / l]; out.push([P(u), P(w)]); } s += l; } return out;
}
export const lengthOf = (p: V3[]) => p.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1], q[2] - p[i - 1][2]) : 0), 0);
