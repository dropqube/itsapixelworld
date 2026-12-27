/* Kopie aus itsapixelworld 0.3.0, src/scene/draw.ts (MIT), unverändert. */
/* Zeichen-Grundfunktionen. Alles besteht aus fillRect – deshalb lassen sich die
   Objekte auch ohne Browser als PNG-Vorlagen exportieren (npm run vorlagen). */
type Ctx = CanvasRenderingContext2D;
type Pt = [number, number] | number[];

export let g: Ctx;
export const setG = (c: Ctx) => { g = c; };

export const rnd = (i: number, n = 0) => (((Math.sin(i * 127.1 + n * 311.7) * 43758.5453) % 1) + 1) % 1;
export const r = (x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = c;
  const a = Math.round(x), b = Math.round(y);
  g.fillRect(a, b, Math.round(x + w) - a, Math.round(y + h) - b);
};
export function poly(pts: Pt[], c: string) {
  let a = 1e9, b = -1e9;
  for (const p of pts) { a = Math.min(a, p[1]); b = Math.max(b, p[1]); }
  g.fillStyle = c;
  for (let y = Math.floor(a); y < b; y++) {
    const yc = y + 0.5, xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      if ((p[1] <= yc) !== (q[1] <= yc)) xs.push(p[0] + ((yc - p[1]) / (q[1] - p[1])) * (q[0] - p[0]));
    }
    xs.sort((m, n) => m - n);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const l = Math.round(xs[i]), rr = Math.round(xs[i + 1]);
      if (rr > l) g.fillRect(l, y, rr - l, 1);
    }
  }
}
export function disc(cx: number, cy: number, rx: number, c: string, ry = rx) {
  g.fillStyle = c;
  for (let y = -Math.round(ry); y <= ry; y++) {
    const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.5))));
    g.fillRect(Math.round(cx) - w, Math.round(cy) + y, w * 2 + 1, 1);
  }
}
export function line(x0: number, y0: number, x1: number, y1: number, c: string, w = 1) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  g.fillStyle = c;
  for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), w, w);
}
export const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16));
export const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
export const css = (v: number[], a = 1) => `rgba(${v[0] | 0},${v[1] | 0},${v[2] | 0},${a})`;
export const sh = (h: string, f: number) => css(hex(h).map((v) => Math.min(255, v * f)));

/** Körper mit Licht von rechts oben, Schattenkante und dunklem Umriss */
export function solid(x: number, y: number, w: number, h: number, c: string, d = 0) {
  if (d) {
    poly([[x, y], [x + d, y - d * 0.6], [x + w + d, y - d * 0.6], [x + w, y]], sh(c, 1.3));
    poly([[x + w, y], [x + w + d, y - d * 0.6], [x + w + d, y + h - d * 0.6], [x + w, y + h]], sh(c, 0.55));
  }
  r(x - 1, y - 1, w + 2, h + 2, sh(c, 0.3));
  r(x, y, w, h, c);
  r(x, y, w, 1, sh(c, 1.45));
  r(x + w - 2, y + 1, 2, h - 1, sh(c, 1.18));
  r(x, y + h - 3, w, 3, sh(c, 0.7));
  r(x, y + 1, 2, h - 4, sh(c, 0.82));
}

export function conifer(x: number, base: number, h: number, cols: string[], snow: boolean) {
  r(x - 2, base - h * 0.14, 5, h * 0.14, '#3b2a26');
  r(x + 1, base - h * 0.14, 2, h * 0.14, '#57402f');
  for (let y = 0; y < h * 0.9; y++) {
    const t = y / (h * 0.9), w = Math.max(1, t * h * 0.27 + (y % 11) * h * 0.011 - 2), yy = base - h + y;
    r(x - w, yy, w, 1, cols[0]);
    r(x, yy, w, 1, cols[1]);
    if (y % 11 === 10) {
      r(x - w, yy, w * 0.6, 1, sh(cols[0], 0.7));
      r(x + w * 0.35, yy - 1, w * 0.65, 1, cols[2]);
      if (snow) { r(x - w + 1, yy - 2, w * 0.7, 2, '#e9f1ff'); r(x + w * 0.2, yy - 2, w * 0.7, 2, '#ffffff'); }
    }
    if ((y * 7 + (x | 0)) % 13 === 0) r(x + w * 0.5, yy, 2, 1, cols[2]);
  }
}
export function books(x: number, y: number, n: number, seed: number) {
  for (let i = 0, xx = x; i < n; i++) {
    const w = 2 + ((rnd(i, seed) * 3) | 0), h = 9 + rnd(i, seed + 1) * 6;
    const c = ['#e25a5a', '#f2b84a', '#5ac08a', '#4a8ae0', '#b06ad0', '#e8e0d0', '#2fb4b8'][(i * seed) % 7];
    r(xx, y - h, w, h, c);
    r(xx, y - h, 1, h, sh(c, 1.35));
    r(xx, y - h + 3, w, 1, '#fff6d0');
    xx += w + 1;
  }
}
