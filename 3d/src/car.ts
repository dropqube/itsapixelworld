/* Auto als gewölbter Körper: Querschnitte entlang der Längsachse, weiche Normalen, Schattierung in Farbstufen (Kachel "paint").
   Maße in Metern für ein Auto von 1,85 × 4,30 × 1,50, danach auf die Größe aus der Hausdatei gestreckt. y zeigt nach vorn. */
import { layer } from './art';
import { rgb, shade, type Frame, type Mesh, type V3 } from './mesh';

const LEN = 4.3, WID = 1.85, HIGH = 1.5, W1 = 1.33, W2 = -1.27, WR = 0.33, ARCH = 0.41, BELT = 0.93, ROOF = 1.47;
const mix = (a: number, b: number, t: number) => a + (b - a) * Math.max(0, Math.min(1, t)), smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** halbe Breite der Karosserie, vorn und hinten gerundet */
const half = (y: number) => { const e = Math.max(0, Math.abs(y) - (LEN / 2 - 0.55)) / 0.55; return (WID / 2 - 0.02) * (1 - 0.17 * e ** 2.6) + 0.025 * (Math.exp(-(((y - W1) / 0.34) ** 2)) + Math.exp(-(((y - W2) / 0.36) ** 2))); };
/** Oberkante: Haube fällt nach vorn, Heck kurz und hoch */
const deck = (y: number) => (y > 0 ? mix(0.95, 0.76, ((y - 0.75) / 1.4) ** 1.4 || 0) : mix(0.95, 0.9, (-y - 1.7) / 0.4)) - 0.1 * smooth(LEN / 2 - 0.16, LEN / 2, Math.abs(y));
/** Unterkante mit runden Radkästen */
const sill = (y: number) => { let z = 0.21; for (const w of [W1, W2]) { const d = Math.abs(y - w); if (d < ARCH) z = Math.max(z, WR + Math.sqrt(ARCH * ARCH - d * d) - 0.01); } return z; };
/** Dachlinie: schräge Frontscheibe, flaches Dach, schräge Heckscheibe */
const cabin = (y: number) => (y > 0.2 ? mix(ROOF - 0.03, BELT, (y - 0.2) / 0.78) : y > -1.25 ? ROOF - 0.03 * smooth(0, 0.2, y) - 0.03 * smooth(-0.6, -1.25, y) : mix(ROOF - 0.03, BELT, ((-1.25 - y) / 0.72) ** 1.25));

export function car(f: Frame, m: Mesh, w: number, d: number, h: number, paint: string) {
  const sx = w / WID, sy = d / LEN, sz = h / HIGH, lay = layer('paint'), P = (x: number, y: number, z: number): V3 => f.p(x * sx, y * sy, z * sz);
  const dark = '#1a1d2a', glass = '#2c426c', glint = '#7fa6d6', lamp = '#f6f3d8', red = '#d8243f', trim = shade(paint, 0.62);
  /** Gitter mit weichen Normalen, col = Farbe je Feld. out = ungefähr nach außen, legt die Seite der Normalen fest */
  const grid = (g: V3[][], out: (i: number, j: number) => V3, col: (i: number, j: number) => string | null) => {
    const n = g.length, k = g[0].length, sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const N = g.map((r, i) => r.map((_, j): V3 => { const a = sub(g[Math.min(n - 1, i + 1)][j], g[Math.max(0, i - 1)][j]), b = sub(g[i][Math.min(k - 1, j + 1)], g[i][Math.max(0, j - 1)]); let c: V3 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const o = out(i, j), l = (Math.hypot(...c) || 1) * (c[0] * o[0] + c[1] * o[1] + c[2] * o[2] < 0 ? -1 : 1); c = [c[0] / l, c[1] / l, c[2] / l]; const q = f.dir(c[0], c[1]); return [q[0], q[1], c[2]]; }));
    const id = m.obj * 8 + 1;
    for (let i = 0; i + 1 < n; i++) for (let j = 0; j + 1 < k; j++) { const c0 = col(i, j); if (!c0) continue; const c = rgb(c0), V = (a: number, b: number) => m.vert(P(...g[a][b]), N[a][b], 1, 1, c, 0, lay, id); V(i, j); V(i + 1, j); V(i + 1, j + 1); V(i, j); V(i + 1, j + 1); V(i, j + 1); }
  };
  const line = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

  // Räder: Reifen, Felge mit fünf Speichen, dahinter dunkler Radkasten
  f.box(-0.72 * sx, -LEN * 0.44 * sy, 0.16 * sz, 1.44 * sx, LEN * 0.88 * sy, 0.5 * sz, '#0c0e16');
  for (const wy of [W1, W2]) for (const s of [-1, 1]) {
    m.newObj(); const R = [0, 0.05, 0.13, 0.21, 0.235, 0.27, 0.315, WR, WR], X = [0.86, 0.862, 0.845, 0.86, 0.872, 0.885, 0.88, 0.855, 0.62], A = 30;
    grid(R.map((r, i) => line(0, Math.PI * 2, A).map((a): V3 => [s * X[i], wy + Math.sin(a) * r, WR + Math.cos(a) * r])), (i, j) => (i < 7 ? [s, 0, 0] : [0, Math.sin((j / A) * Math.PI * 2), Math.cos((j / A) * Math.PI * 2)]), (i, j) => (i < 1 ? '#8a94ac' : i < 3 ? (j % 6 < 3 ? '#dfe6f4' : '#2c3246') : i === 3 ? '#b8c2d8' : '#20232f'));
  }

  // Karosserie: jede Station läuft von der linken Schwelle über die Schulter zur rechten
  m.newObj(); const ys = [...new Set([...line(-LEN / 2, LEN / 2, 72), ...[W1, W2].flatMap((c) => line(c - ARCH, c + ARCH, 14)), 0.62, 0.6, -0.36, -0.34, -1.12, -1.1])].sort((a, b) => a - b), side = [0, 0.16, 0.34, 0.52, 0.68, 0.8, 0.9], arc = line(0.12, Math.PI / 2, 9).slice(1);
  const ring = (y: number): V3[] => { const b = sill(y), t = deck(y), hw = half(y), r = 0.17, l: V3[] = []; const flank = (u: number) => hw * (1 - 0.05 * (1 - u) ** 2 - 0.035 * u * u); for (const u of side) l.push([-flank(u), y, mix(b, t - r, u)]); for (const a of arc) l.push([-flank(1) * Math.cos(a) ** 0.55, y, t - r + r * Math.sin(a) ** 0.8 + 0.02 * Math.sin(a) ** 6]); l[l.length - 1][0] = 0; return [...l, ...l.slice(0, -1).reverse().map(([x, a, z]): V3 => [-x, a, z])]; };
  const body = ys.map(ring), K = body[0].length;
  grid(body, (i, j) => { const p = body[i][j]; return [p[0] * 0.8, 0, j > side.length - 2 && j < K - side.length + 1 ? 1 : 0.02]; }, (i, j) => {
    const y = (ys[i] + ys[i + 1]) / 2, q = [body[i][j], body[i][j + 1]], z = (q[0][2] + q[1][2]) / 2, x = Math.abs(q[0][0] + q[1][0]) / 2, flank = j < side.length || j >= K - side.length - 1, front = LEN / 2 - y, rear = LEN / 2 + y, thin = ys[i + 1] - ys[i] < 0.025;
    if (flank && z < 0.33) return dark; if (z < 0.42 && (front < 0.3 || rear < 0.3)) return trim;
    if (front < 0.34 && z > 0.54 && x > 0.5 && (flank || z < 0.72)) return front < 0.27 ? lamp : '#b9c6dc';
    if (rear < 0.24 && z > 0.56 && x > 0.5) return red;
    if (flank && z > 0.36 && (thin && [0.61, -0.35, -1.11].some((c) => Math.abs(y - c) < 0.02))) return trim;
    if (flank && z > 0.62 && z < 0.72 && ((y > -0.24 && y < -0.08) || (y > -1.02 && y < -0.86))) return shade(paint, 1.4);
    if (!flank && y > 0.98 && front > 0.2 && x > 0.5 && x < 0.56) return shade(paint, 0.86); return paint;
  });
  // Bug und Heck schließen, leicht gewölbt
  for (const s of [1, -1]) {
    const y0 = (s * LEN) / 2, b = sill(y0), t = deck(y0), hw = half(y0) * 0.955, xs = line(-1, 1, 26), zs = line(0, 1, 14);
    const face = zs.map((v) => xs.map((u): V3 => { const c = Math.abs(u), z = mix(b, t + 0.02 - 0.14 * c ** 7, v); return [u * hw * (1 - 0.02 * v), y0 + s * (0.075 * (1 - c ** 3) * (1 - 0.35 * v) * (1 - (2 * v - 1) ** 6) + (v < 0.42 ? 0.035 * (1 - c ** 8) * Math.sin((v / 0.42) * Math.PI) : 0)), z]; }));
    grid(face, () => [0, s, 0.15], (i, j) => { const z = (face[i][j][2] + face[i + 1][j][2]) / 2, x = Math.abs(face[i][j][0] + face[i][j + 1][0]) / 2;
      if (z < 0.31) return dark; if (z > 0.36 && z < 0.49 && x < 0.27) return '#eef2fa'; if (z < 0.44) return trim;
      if (s > 0) return z > 0.51 && z < 0.63 ? (x > 0.45 ? lamp : x < 0.38 ? dark : paint) : paint;
      return z > 0.53 && z < 0.73 && x > 0.5 ? red : z > 0.53 && z < 0.56 && x < 0.44 ? trim : paint; });
  }
  // Kabine: Glas rundum, dünne Säulen, rundes Dach
  m.newObj(); const cy = [...new Set([...line(-1.97, -1.25, 12), ...line(-1.25, 0.2, 22), ...line(0.2, 0.98, 14)])], up = [0, 0.1, 0.3, 0.55, 0.78, 0.9], over = line(0, Math.PI / 2, 8).slice(1);
  const cab = cy.map((y) => { const t = Math.max(BELT + 0.004, cabin(y)), base = Math.min(half(y), 0.9) - 0.09, r = Math.min(0.1, (t - BELT) * 0.5), wide = (z: number) => base - 0.17 * ((z - BELT) / (ROOF - BELT)), l: V3[] = up.map((u): V3 => { const z = mix(BELT - 0.03, t - r, u); return [-wide(z), y, z]; }); for (const a of over) l.push([-wide(t - r) * Math.cos(a) ** 0.5, y, t - r + r * Math.sin(a) + 0.015 * Math.sin(a) ** 4]); l[l.length - 1][0] = 0; return [...l, ...l.slice(0, -1).reverse().map(([x, a, z]): V3 => [-x, a, z])]; }), C = cab[0].length;
  grid(cab, (i, j) => { const p = cab[i][j]; return [p[0], cy[i] > 0.2 ? 0.4 : cy[i] < -1.25 ? -0.4 : 0, j >= up.length - 1 && j <= C - up.length ? 1 : 0.05]; }, (i, j) => {
    const y = (cy[i] + cy[i + 1]) / 2, z = (cab[i][j][2] + cab[i][j + 1][2]) / 2, x = Math.abs(cab[i][j][0] + cab[i][j + 1][0]) / 2, flank = j < up.length || j >= C - up.length - 1, stripe = (v: number) => { const q = ((v % 1.1) + 1.1) % 1.1; return q < 0.13 || (q > 0.2 && q < 0.25) ? glint : glass; };
    if (flank) return z < BELT + 0.02 ? dark : z > cabin(y) - 0.115 || (y > -0.4 && y < -0.3) || y < -1.32 || y > 0.72 ? paint : y > -1.1 && y < -1.04 ? dark : stripe(y + z * 0.9 + 0.2);
    if (y > 0.2) return x > 0.62 || y < 0.26 ? paint : y > 0.93 ? dark : stripe(x * Math.sign(cab[i][j][0] || 1) * 0.8 + y * 0.8 + 0.1); if (y < -1.25) return x > 0.58 || y > -1.33 || y < -1.88 ? paint : stripe(x * Math.sign(cab[i][j][0] || 1) * 0.8 - y * 0.7); return paint;
  });
  // Außenspiegel
  for (const s of [-1, 1]) { m.newObj(); const g = line(-1, 1, 6).map((a) => line(0, Math.PI * 2, 10).map((b): V3 => { const r = Math.sqrt(1 - a * a * 0.98); return [s * (0.93 + a * 0.09), 0.66 + Math.cos(b) * r * 0.06, 0.98 + Math.sin(b) * r * 0.065]; })); grid(g, (i, j) => { const p = g[i][j]; return [p[0] - s * 0.93, p[1] - 0.66, p[2] - 0.98]; }, () => paint); }
}
