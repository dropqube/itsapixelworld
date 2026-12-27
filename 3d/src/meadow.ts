/* Bunte Wiese: wo Blumen stehen, was gesät wurde und wer darüber fliegt. Alles hängt nur von der Hausdatei und der Jahreszeit ab. */
import type { Atlas, Season } from './art';
import { rnd } from './aus2d/draw';
import type { Mesh, V3 } from './mesh';
import { inPoly, itemRect, rectDist, roomAt, segDist, type Model } from './model';
import type { P2 } from './spec';
import { art } from './sprites';

export interface Bloom { x: number; y: number; k: number; tall: boolean }
/** steht hier etwas, das keine Pflanze zulässt? */
export function busyAt(m: Model) {
  const h = m.house, [x, y, w, d] = h.plot, gl = m.levels[m.ground].level, solid = h.outside.items.filter((it) => !it.on && it.type !== 'carport').map(itemRect);
  return (px: number, py: number, gap = 0.2) => px < x + 0.15 || py < y + 0.15 || px > x + w - 0.15 || py > y + d - 0.15 || roomAt(gl, px, py) >= 0 || solid.some((r) => rectDist(r, px, py) < gap) || gl.walls.some((q) => segDist(px, py, q.from, q.to) < 0.4);
}
const known = new WeakMap<Model, Map<Season, Bloom[]>>();
/** Blumen im Rasen: bunte Inseln, am Rand des Grundstücks höhere Wildblumen, dazwischen einzelne */
export function meadow(m: Model, season: Season): Bloom[] {
  const by = known.get(m) ?? new Map<Season, Bloom[]>(); known.set(m, by); const had = by.get(season); if (had) return had; const l: Bloom[] = []; by.set(season, l); if (season === 'winter') return l;
  const h = m.house, [x, y, w, d] = h.plot, busy = busyAt(m), warm = season !== 'autumn', lids = h.outside.items.filter((i) => i.type === 'carport').map(itemRect), lawn = (px: number, py: number) => !busy(px, py) && !h.outside.areas.some((a) => inPoly(a.outline, px, py)) && !lids.some((r) => rectDist(r, px, py) < 0);
  const n = Math.min(warm ? 260 : 90, Math.round((w * d) / (warm ? 1.9 : 7)));
  for (let i = 0; i < n; i++) {
    const cx = x + rnd(i, 61) * w, cy = y + rnd(i, 62) * d, k = Math.floor(rnd(i, 63) * 20), edge = Math.min(cx - x, cy - y, x + w - cx, y + d - cy) < 1.1, tall = warm && (edge ? rnd(i, 66) < 0.6 : rnd(i, 66) < 0.06), many = tall ? 5 : warm ? 5 + rnd(i, 64) * 6 : 3 + rnd(i, 64) * 3;
    for (let q = 0; q < many; q++) { const a = rnd(i, q + 65) * 6.28, r = 0.12 + rnd(q, i + 66) * (tall ? 0.4 : 0.75), px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r * 0.9; if (lawn(px, py)) l.push({ x: px, y: py, k: k + (q % 3 ? 0 : 1 + (q % 2)), tall }); }
  }
  return l;
}

/** gesäter Fleck: keimt, wächst, blüht */
export interface Patch { at: P2; age: number; seed: number }
const SEEDS = 14;
export function drawPatch(q: Mesh, a: Atlas, p: Patch, hide: (x: number, y: number, z: number) => boolean) {
  for (let i = 0; i < SEEDS; i++) {
    const w = i * 2.4 + p.seed, r = 0.1 + Math.sqrt(i / SEEDS) * 0.36, at: V3 = [p.at[0] + Math.cos(w) * r, p.at[1] + Math.sin(w) * r, 0], t = p.age - 1.5 - rnd(i, p.seed) * 5; if (hide(...at)) continue;
    if (t < 0) { if (p.age > 0.4) q.sprite(at, art(a, 'seed', i % 3), false, 0.05); continue; }
    if (t < 4) { q.sprite(at, art(a, 'sprout', 0), i % 2 > 0, 0.05); continue; } if (t < 9) { q.sprite(at, art(a, 'sprout', 1), i % 2 > 0, 0.05); continue; }
    q.sprite(at, a.flower(Math.floor(rnd(i, p.seed + 1) * 24), i % 5 < 3), i % 2 > 0, 0.05);
  }
}

type Bug = 'bee' | 'bumble' | 'butterfly' | 'ladybird' | 'dragonfly';
interface Fly { bug: Bug; k: number; at: V3; from: V3; to: V3; t: number; dur: number; wait: number; right: number; sway: number }
/** Insekten: fliegen von Blüte zu Blüte, nie durch Wände, Autos oder Dächer */
export class Insects {
  flies: Fly[] = []; private spots: V3[]; private ponds: P2[][];
  constructor(private m: Model, private season: Season, private top: (x: number, y: number) => number, private grass: (x: number, y: number) => boolean, beds: V3[], private rand: () => number = Math.random) {
    const blooms = meadow(m, season), warm = season === 'spring' || season === 'summer';
    this.spots = [...blooms.filter((b) => top(b.x, b.y) < 0.2).map((b): V3 => [b.x, b.y, b.tall ? 0.52 : 0.27]), ...beds]; this.ponds = m.house.outside.areas.filter((a) => a.type === 'water' && !a.floor).map((a) => a.outline);
    if (season === 'winter' || !this.spots.length) return; const n = this.spots.length, c = (a: number, b: number, v: number) => Math.round(Math.max(a, Math.min(b, v))), add = (bug: Bug, count: number, kinds: number) => { for (let i = 0; i < count; i++) { const p = this.any(this.spots); this.flies.push({ bug, k: i % kinds, at: [...p], from: [...p], to: [...p], t: 1, dur: 1, wait: this.rand() * 3, right: 1, sway: this.rand() * 6 }); } };
    add('butterfly', warm ? c(3, 16, n / 26) : c(1, 4, n / 40), 6); add('bee', warm ? c(5, 22, n / 18) : c(2, 6, n / 30), 1); add('bumble', warm ? c(2, 7, n / 60) : 1, 1); add('ladybird', c(2, 9, n / 45), 1);
    for (const p of warm ? this.ponds : []) { const q = this.over(p); if (q) for (let i = 0; i < 3; i++) this.flies.push({ bug: 'dragonfly', k: i % 2, at: [...q], from: [...q], to: [...q], t: 1, dur: 1, wait: this.rand() * 2, right: 1, sway: this.rand() * 6 }); }
  }
  private any<T>(l: T[]): T { return l[Math.floor(this.rand() * l.length)]; }
  /** Stelle über einem Teich */
  private over(p: P2[]): V3 | null { const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), r = (a: number[]) => Math.min(...a) + this.rand() * (Math.max(...a) - Math.min(...a)); for (let i = 0; i < 20; i++) { const x = r(xs), y = r(ys); if (inPoly(p, x, y)) return [x, y, 0.35 + this.rand() * 0.5]; } return null; }
  /** neue Blüten, etwa frisch gesäte */
  bloom(p: V3) { this.spots.push(p); }
  private free(a: V3, b: V3) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, n = Math.ceil(l / 0.08); for (let i = 0; i <= n; i++) { const x = a[0] + ((b[0] - a[0]) * i) / n, y = a[1] + ((b[1] - a[1]) * i) / n; for (const s of [-0.16, 0, 0.16]) if (this.top(x + nx * s, y + ny * s) > 0.2) return false; } return true; }
  update(dt: number, night: boolean) {
    if (night) return;
    for (const f of this.flies) {
      if (f.t < 1) {
        f.t = Math.min(1, f.t + dt / f.dur); const u = f.t, l = Math.hypot(f.to[0] - f.from[0], f.to[1] - f.from[1]) || 1, nx = -(f.to[1] - f.from[1]) / l, ny = (f.to[0] - f.from[0]) / l, arc = Math.sin(u * Math.PI), walk = f.bug === 'ladybird' && f.k === 0, w = walk ? 0 : arc * Math.sin(u * f.dur * (f.bug === 'butterfly' ? 7 : 4) + f.sway) * (f.bug === 'bumble' ? 0.05 : 0.14);
        f.at = [f.from[0] + (f.to[0] - f.from[0]) * u + nx * w, f.from[1] + (f.to[1] - f.from[1]) * u + ny * w, f.from[2] + (f.to[2] - f.from[2]) * u + (walk || f.bug === 'dragonfly' ? 0 : arc * (f.bug === 'butterfly' ? 0.5 + Math.abs(Math.sin(u * f.dur * 5)) * 0.16 : 0.32))]; continue;
      }
      if ((f.wait -= dt) > 0) continue; let to: V3 | null = null;
      if (f.bug === 'dragonfly') { const p = this.any(this.ponds), q = this.over(p); if (q && [0.25, 0.5, 0.75].every((t) => inPoly(p, f.at[0] + (q[0] - f.at[0]) * t, f.at[1] + (q[1] - f.at[1]) * t)) && this.free(f.at, q)) to = q; }
      else if (f.bug === 'ladybird' && (f.k = this.rand() < 0.75 ? 0 : 1) === 0) { const a = this.rand() * 6.28, r = 0.2 + this.rand() * 0.5, q: V3 = [f.at[0] + Math.cos(a) * r, f.at[1] + Math.sin(a) * r, 0]; if (this.grass(q[0], q[1]) && this.free(f.at, q)) { to = q; f.at[2] = 0; } }
      else for (let i = 0; i < 12 && !to; i++) { const q = this.any(this.spots), d = Math.hypot(q[0] - f.at[0], q[1] - f.at[1]); if (d > 0.25 && d < (i < 8 ? 2.6 : 6) && this.free(f.at, q)) to = q; }
      if (!to) { f.wait = 0.4 + this.rand(); continue; }
      const d = Math.hypot(to[0] - f.at[0], to[1] - f.at[1], to[2] - f.at[2]), v = { bee: 1.1, bumble: 0.75, butterfly: 0.8, ladybird: f.k ? 0.9 : 0.09, dragonfly: 2.6 }[f.bug]; f.from = [...f.at]; f.to = [...to]; f.t = 0; f.dur = Math.max(0.35, d / v); f.right = 0; f.wait = f.bug === 'dragonfly' ? 0.3 + this.rand() * 1.4 : f.bug === 'butterfly' ? 0.6 + this.rand() * 3.5 : 0.5 + this.rand() * 2.2;
    }
  }
  draw(S: (at: V3, n: string, k?: number, flip?: boolean, bias?: number) => void, c: number, s: number, time: number) {
    for (const f of this.flies) {
      const air = f.t < 1, left = (f.to[0] - f.from[0]) * c + (f.to[1] - f.from[1]) * s < 0;
      if (f.bug === 'butterfly') S(f.at, 'butterfly', f.k * 2 + (air ? Math.floor(time * 9 + f.sway) % 2 : Math.sin(time * 2 + f.sway) > 0 ? 1 : 0), left, 0.3);
      else if (f.bug === 'ladybird') S(f.at, 'ladybird', air && f.k ? 2 : air ? Math.floor(time * 5) % 2 : 0, left, 0.12);
      else if (f.bug === 'dragonfly') S([f.at[0], f.at[1], f.at[2] + Math.sin(time * 5 + f.sway) * 0.02], 'dragonfly', f.k * 2 + (Math.floor(time * 18) % 2), left, 0.3);
      else S([f.at[0], f.at[1], f.at[2] + Math.sin(time * 9 + f.sway) * 0.02], f.bug, air || f.wait > 0.9 ? Math.floor(time * 16 + f.sway) % 2 : 0, left, 0.3);
    }
  }
}
