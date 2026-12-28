/* Räumliches Wetter: Wolken, die über dem Grundstück ziehen und Schatten werfen. Form der Wolken wie im Himmel dahinter (gl.ts, clouds). */
import { PZ } from './mesh';
const PM = 20 * Math.SQRT2, PUFFS = 12, MAX = 7, EDGE = 5, frac = (v: number) => v - Math.floor(v), r = (i: number, k: number) => frac(Math.sin(i * 127.1 + k * 311.7) * 43758.5453);
export interface Eye { c: number; s: number; ox: number; oy: number; W: number; H: number }
/** Was der Zeichner braucht. sight: x, y, Radius in Bildpunkten, Rang · Unterkante, Blitz, Lichtseite, 0. shade: x, y, Radius in Metern am Boden, 0 · 0, 0, 0, 0. dense = Bodennebel, veil = Schleier über allem */
export interface Space { sight: number[]; shade: number[]; box: [number, number, number, number]; /** Richtung zur Sonne, steiler gestellt, damit die Schatten auf dem Grundstück bleiben */ high: [number, number]; dense: number; veil: number }
interface Cloud { x: number; y: number; z: number; s: number; n: number }
export class Clouds {
  private at = [0, 0]; private hit = 0;
  /** dir = Richtung, in die der Wind weht; speed in m/s im Bild */
  move(dt: number, dir: readonly [number, number], speed: number) { this.at[0] += dir[0] * speed * dt; this.at[1] += dir[1] * speed * dt; }
  strike() { this.hit++; }
  list(plot: readonly number[], top: number, cloud: number): Cloud[] {
    const n = cloud < 0.03 ? 0 : Math.min(MAX, 2 + Math.round(cloud * 5)), W = plot[2] + 2 * EDGE, D = plot[3] + 2 * EDGE, o: Cloud[] = [];
    for (let i = 0; i < n; i++) {
      const u = frac(i * 0.618 + r(i, 2) * 0.12 + this.at[0] / W) * W, v = frac(i * 0.382 + 0.12 + r(i, 3) * 0.1 + this.at[1] / D) * D, e = Math.min(1, Math.min(u, W - u, v, D - v) / 2.5); // am Rand wachsen und schwinden sie, statt zu springen
      if (e > 0.08) o.push({ x: plot[0] - EDGE + u, y: plot[1] - EDGE + v, z: top + 0.8 + r(i, 4) * 1.8, s: (0.72 + r(i, 1) * 0.38 + cloud * cloud * 0.4) * e, n: i });
    }
    return o;
  }
  space(plot: readonly number[], top: number, w: { cloud: number; rain: number; snow: number; fog: number }, eye: Eye, sun: readonly number[]): Space {
    const wet = Math.min(1, (w.rain + w.snow) * 3), all = w.fog > 0.55 && !wet ? [] : this.list(plot, top, w.cloud), sight: number[] = [], shade: number[] = [], h = Math.max(0.35, sun[2]), high: [number, number] = [(sun[0] * 0.3) / h, (sun[1] * 0.3) / h], side = sun[0] * eye.c + sun[1] * eye.s < 0 ? -1 : 1;
    const seen = all.map((c) => ({ c, X: Math.round((c.x * eye.c + c.y * eye.s) * PM + eye.ox), Y: Math.round((-c.x * eye.s + c.y * eye.c) * PM * 0.5 - c.z * PZ + eye.oy), d: -c.x * eye.s + c.y * eye.c })).sort((a, b) => a.d - b.d);
    const near = seen.filter((q) => q.X > 0 && q.X < eye.W && q.Y > 0 && q.Y < eye.H * 0.45), struck = (near.length ? near : seen)[this.hit % Math.max(1, near.length || seen.length)];
    seen.forEach((q, rank) => {
      const { c } = q, k = c.s, base = q.Y + Math.round(28 * k);
      for (let i = 0; i < PUFFS; i++) {
        const u = i / (PUFFS - 1), b = Math.sin(u * 3.14), px = Math.round((-90 + u * 180 + (r(i, c.n) - 0.5) * 20) * k), py = Math.round((16 - b * (16 + r(i, c.n + 1) * 26)) * k), R = (12 + b * 14 + r(i, c.n + 2) * 9) * k;
        sight.push(q.X + px, q.Y + py, R, rank, base, q === struck ? 1 : 0, side, q.X);
        const a = 0.5 + c.n * 0.4, m = (px / PM) * 1.7, t = ((i % 2 ? 1 : -1) * b * 52 * k) / PM; shade.push(c.x - high[0] * c.z + Math.cos(a) * m - Math.sin(a) * t, c.y - high[1] * c.z + Math.sin(a) * m + Math.cos(a) * t, (R / PM) * 3.3, 0, 0, 0, 0, 0);
      }
    });
    return { sight, shade, box: [plot[0], plot[1], plot[2], plot[3]], high, dense: w.fog * (1 - 0.6 * wet), veil: w.fog * Math.max(wet, 0.2) };
  }
}
/** Kachelbares Rauschen für die Nebelschwaden, 32 × 32 × 16 */
export function mist(): Uint8Array {
  const N = 32, D = 16, o = new Uint8Array(N * N * D), sm = (t: number) => t * t * (3 - 2 * t), L = (a: number, b: number, t: number) => a + (b - a) * t;
  const oct = (x: number, y: number, z: number, n: number, d: number, seed: number) => { const X = (x / N) * n, Y = (y / N) * n, Z = (z / D) * d, i = Math.floor(X), j = Math.floor(Y), k = Math.floor(Z), fx = sm(X - i), fy = sm(Y - j), fz = sm(Z - k), g = (a: number, b: number, c: number) => r((a % n) + (b % n) * 17 + (c % d) * 131, seed); return L(L(L(g(i, j, k), g(i + 1, j, k), fx), L(g(i, j + 1, k), g(i + 1, j + 1, k), fx), fy), L(L(g(i, j, k + 1), g(i + 1, j, k + 1), fx), L(g(i, j + 1, k + 1), g(i + 1, j + 1, k + 1), fx), fy), fz); };
  for (let z = 0; z < D; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) o[(z * N + y) * N + x] = Math.round(255 * (oct(x, y, z, 4, 2, 1) * 0.6 + oct(x, y, z, 10, 5, 2) * 0.4));
  return o;
}
