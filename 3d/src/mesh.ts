/* Eckpunkte sammeln: Quader und Flächen mit Kachel oder Aufkleber */
import { decalSize, layer, type Sprite } from './art';

export const PX = 20;                 // Bildpunkte je Meter entlang einer Achse (45° gedreht)
export const PZ = Math.sqrt(600);     // Bildpunkte je Meter Höhe bei 30° Blickwinkel (24,49)
export const STRIDE = 15;
export type V3 = [number, number, number];
/** Material: "#farbe" | ["kachel", "#farbe"] | { d: "aufkleber" }; e = Leuchten bei Nacht (1), Fenster außen (2), innen (3) */
export type Mat = string | [string, string] | { d: string; e?: number } | { c: string; e: number } | null;
export type Faces = { all?: Mat; top?: Mat; front?: Mat; back?: Mat; right?: Mat; left?: Mat };

const cache = new Map<string, V3>();
export const rgb = (h: string): V3 => { let c = cache.get(h); if (!c) { c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as V3; cache.set(h, c); } return c; };
export const shade = (h: string, f: number) => '#' + rgb(h).map((v) => Math.min(255, Math.round(v * 255 * f)).toString(16).padStart(2, '0')).join('');

export const OBJ = { floor: 0, wall: 1, stair: 2, roof: 3, first: 4, last: 30, sprite: 31 };

export class Mesh {
  data = new Float32Array(STRIDE * 6 * 256);
  n = 0;
  obj = 0; level = 0;
  private next = OBJ.first;
  newObj() { this.obj = this.next; this.next = this.next >= OBJ.last ? OBJ.first : this.next + 1; }
  clear() { this.n = 0; this.next = OBJ.first; }
  vert(p: V3, n: V3, u: number, v: number, c: V3, e: number, lay: number, id: number) {
    if ((this.n + 1) * STRIDE > this.data.length) { const d = new Float32Array(this.data.length * 2); d.set(this.data); this.data = d; }
    const d = this.data, o = this.n++ * STRIDE;
    d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2]; d[o + 3] = n[0]; d[o + 4] = n[1]; d[o + 5] = n[2]; d[o + 6] = u; d[o + 7] = v;
    d[o + 8] = c[0]; d[o + 9] = c[1]; d[o + 10] = c[2]; d[o + 11] = e; d[o + 12] = lay; d[o + 13] = id; d[o + 14] = this.level;
  }
  /** alles über einer Höhe abschneiden */
  clip(z: number) {
    const src = this.data.slice(0, this.n * STRIDE), n = this.n; this.n = 0;
    const put = (v: Float32Array) => { if ((this.n + 1) * STRIDE > this.data.length) { const d = new Float32Array(this.data.length * 2); d.set(this.data); this.data = d; } this.data.set(v, this.n++ * STRIDE); };
    for (let i = 0; i < n; i += 3) {
      const t = [0, 1, 2].map((k) => src.subarray((i + k) * STRIDE, (i + k + 1) * STRIDE)), p: Float32Array[] = [];
      t.forEach((a, k) => { const b = t[(k + 1) % 3], A = a[2] <= z, B = b[2] <= z; if (A) p.push(a); if (A !== B) { const f = (z - a[2]) / (b[2] - a[2]), c = a.slice(); for (let q = 0; q < 8; q++) c[q] = a[q] + (b[q] - a[q]) * f; p.push(c); } });
      for (let k = 1; k + 1 < p.length; k++) { put(p[0]); put(p[k]); put(p[k + 1]); }
    }
  }
  /** Viereck: links oben, rechts oben, rechts unten, links unten (von außen gesehen) */
  quad(a: V3, b: V3, c: V3, d: V3, n: V3, mat: Mat, face: number, size: [number, number], off: [number, number] = [0, 0]) {
    if (!mat) return;
    let col: V3 = [0.75, 0.75, 0.75], lay = 0, e = 0, u0 = off[0], v0 = off[1], u1 = off[0] + size[0], v1 = off[1] + size[1];
    if (typeof mat === 'string') { col = rgb(mat); lay = layer('plain'); }
    else if (Array.isArray(mat)) { col = rgb(mat[1]); lay = layer(mat[0]); }
    else if ('d' in mat) { lay = layer(mat.d); e = mat.e ?? 0; const s = decalSize(mat.d); u0 = 0.02; v0 = 0.02; u1 = s[0] - 0.02; v1 = s[1] - 0.02; }
    else { col = rgb(mat.c); e = mat.e; lay = layer('plain'); }
    const id = this.obj * 8 + face, V = (p: V3, u: number, v: number) => this.vert(p, n, u, v, col, e, lay, id);
    V(a, u0, v0); V(b, u1, v0); V(c, u1, v1); V(a, u0, v0); V(c, u1, v1); V(d, u0, v1);
  }
  /** Bildtafel (statt der Farbe steht die Höhe in Metern in den Eckpunkten, für den Schatten): Fußpunkt in der Welt, Bild aus dem Atlas, dreht sich mit der Kamera */
  sprite(at: V3, s: Sprite, flip = false, bias = 0, e = 0) {
    const l = -Math.floor(s.w / 2), rr = l + s.w, [u0, u1] = flip ? [s.x + s.w, s.x] : [s.x, s.x + s.w], c: V3 = [s.h / PZ, 0.75, 0.75], id = 255;
    const V = (x: number, y: number, u: number, v: number) => this.vert(at, [x, y, bias], u, v, c, e, -1, id);
    V(l, s.h, u0, s.y); V(rr, s.h, u1, s.y); V(rr, 0, u1, s.y + s.h); V(l, s.h, u0, s.y); V(rr, 0, u1, s.y + s.h); V(l, 0, u0, s.y + s.h);
  }
}

/** Örtliches Koordinatensystem: x nach rechts, y nach vorn, z nach oben */
export class Frame {
  constructor(public m: Mesh, private ox: number, private oy: number, private oz: number, private ux = 1, private uy = 0) {}
  p(x: number, y: number, z: number): V3 { return [this.ox + x * this.ux - y * this.uy, this.oy + x * this.uy + y * this.ux, this.oz + z]; }
  dir(x: number, y: number): V3 { return [x * this.ux - y * this.uy, x * this.uy + y * this.ux, 0]; }
  /** Quader: Ecke links hinten unten, Breite, Tiefe, Höhe */
  box(x: number, y: number, z: number, w: number, d: number, h: number, f: Faces | string | [string, string] | { c: string; e: number }) {
    const F: Faces = typeof f === 'string' || Array.isArray(f) || 'c' in f ? { all: f } : f, M = (k: keyof Faces) => (F[k] === undefined ? F.all ?? null : F[k]!);
    const X = x + w, Y = y + d, Z = z + h, m = this.m, p = (a: number, b: number, c: number) => this.p(a, b, c), W = w * PX, D = d * PX, H = h * PZ;
    m.quad(p(x, y, Z), p(X, y, Z), p(X, Y, Z), p(x, Y, Z), [0, 0, 1], M('top'), 0, [W, D]);
    m.quad(p(x, Y, Z), p(X, Y, Z), p(X, Y, z), p(x, Y, z), this.dir(0, 1), M('front'), 1, [W, H]);
    m.quad(p(X, Y, Z), p(X, y, Z), p(X, y, z), p(X, Y, z), this.dir(1, 0), M('right'), 2, [D, H]);
    m.quad(p(X, y, Z), p(x, y, Z), p(x, y, z), p(X, y, z), this.dir(0, -1), M('back'), 3, [W, H]);
    m.quad(p(x, y, Z), p(x, Y, Z), p(x, Y, z), p(x, y, z), this.dir(-1, 0), M('left'), 4, [D, H]);
  }
}
