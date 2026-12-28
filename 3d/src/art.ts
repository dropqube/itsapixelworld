/* Alle Texturen werden hier gezeichnet, mit den Zeichenfunktionen des 2D-Dashboards.
   Keine fremden Bilder, keine Modelle. 1 Texel = 1 Bildpunkt der niedrigen Auflösung.
   Kacheln (tile) sind grau und werden eingefärbt, 191 bleibt unverändert. Aufkleber (decal) sind farbig. */
import type { BinKind } from './aus2d/bins';
import { setG, r, rnd, disc, poly, line, sh, solid, books, conifer } from './aus2d/draw';
import { foliage } from './aus2d/nature';
import { BARE, FIG_H, FIG_W, FIG_FRAMES, drawFigureFrame, lookOf, map, type Look, type Outfit } from './aus2d/characters';
import type { House } from './spec';

export const T = 64;
const g = (v: number) => { const c = Math.max(0, Math.min(255, Math.round(v))); return `rgb(${c},${c},${c})`; };
const N = 191;

type Draw = () => void;
const tiles: Record<string, Draw> = {
  plain: () => r(0, 0, T, T, g(N)),
  paint: () => r(0, 0, T, T, g(N)),
  plaster: () => { r(0, 0, T, T, g(N)); for (let i = 0; i < 90; i++) r(rnd(i, 1) * T, rnd(i, 2) * T, 1 + rnd(i, 3) * 3, 1, g(N * (0.93 + rnd(i, 4) * 0.13))); },
  stripe: () => { r(0, 0, T, T, g(N)); for (let x = 0; x < T; x += 16) { r(x, 0, 6, T, g(N * 1.1)); r(x + 8, 0, 1, T, g(N * 0.88)); } },
  dots: () => { r(0, 0, T, T, g(N)); for (let y = 0; y < T; y += 8) for (let x = (y / 8) % 2 ? 0 : 8; x < T; x += 16) { r(x + 2, y + 2, 2, 2, g(N * 1.25)); r(x + 2, y + 4, 2, 1, g(N * 0.84)); } },
  tile: () => { for (let y = 0; y < T; y += 8) for (let x = 0; x < T; x += 8) { r(x, y, 8, 8, g(N * 0.78)); r(x, y, 7, 7, g(N * (0.96 + rnd(x, y) * 0.12))); r(x + 1, y + 1, 3, 1, g(N * 1.28)); } },
  wood: () => { for (let x = 0; x < T; x += 8) { r(x, 0, 8, T, g(N * (0.97 + rnd(x, 3) * 0.08))); r(x, 0, 1, T, g(N * 0.8)); r(x + 1, 0, 1, T, g(N * 1.12)); for (let i = 0; i < 3; i++) r(x + 3 + rnd(x, i) * 3, rnd(x, i + 5) * T, 1, 6, g(N * 0.9)); } },
  brick: () => { for (let y = 0, k = 0; y < T; y += 8, k++) for (let x = -8 * (k % 2); x < T; x += 16) { r(x, y, 16, 8, g(N * 0.72)); const f = 0.88 + rnd((x + T) % T, y) * 0.22; r(x, y, 15, 7, g(N * f)); r(x, y, 15, 1, g(N * f * 1.16)); } },
  // Klinker: kleine Steine (8×4), wechselnde Brennfarben, helle Fugen
  clinker: () => { r(0, 0, T, T, g(N * 1.12)); for (let y = 0, k = 0; y < T; y += 4, k++) for (let x = -4 * (k % 2); x < T; x += 8) { const q = rnd((x + T) % T, y + 5), f = q > 0.86 ? 0.66 : q > 0.7 ? 1.12 : 0.86 + rnd(y, (x + T) % T) * 0.14; r(x, y, 7, 3, g(N * f)); if (q > 0.4) r(x, y, 7, 1, g(N * f * 1.1)); } },
  siding: () => { for (let y = 0; y < T; y += 8) { r(0, y, T, 8, g(N * (0.97 + rnd(y, 2) * 0.06))); r(0, y, T, 1, g(N * 1.15)); r(0, y + 7, T, 1, g(N * 0.7)); r(rnd(y, 4) * T, y, 1, 7, g(N * 0.75)); } },
  grain: () => { r(0, 0, T, T, g(N)); for (let i = 0; i < 26; i++) r(rnd(i, 1) * T, rnd(i, 2) * T, 5 + rnd(i, 3) * 12, 1, g(N * (i % 2 ? 0.88 : 1.08))); },
  fabric: () => { r(0, 0, T, T, g(N)); for (let y = 0; y < T; y += 4) for (let x = (y / 4) % 2 ? 0 : 2; x < T; x += 4) r(x, y, 1, 1, g(N * 1.1)); },
  rooftile: () => { for (let y = 0, k = 0; y < T; y += 8, k++) { r(0, y, T, 8, g(N)); for (let x = -4 * (k % 2); x < T; x += 8) { const f = 0.92 + rnd((x + T) % T, y) * 0.18; r(x, y, 7, 7, g(N * f)); r(x, y + 5, 7, 2, g(N * f * 1.2)); r(x + 7, y, 1, 8, g(N * 0.66)); r(x + 1, y + 7, 6, 1, g(N * 0.55)); } } },
  gravel: () => { r(0, 0, T, T, g(N)); for (let i = 0; i < 260; i++) r(rnd(i, 1) * T, rnd(i, 2) * T, 2, 1, g(N * (0.8 + rnd(i, 3) * 0.4))); },
  leaves: () => { r(0, 0, T, T, g(N * 0.72)); for (let i = 0; i < 330; i++) { const x = rnd(i, 1) * T, y = rnd(i, 2) * T, f = [0.85, 1.05, 1.28][i % 3]; r(x, y, 3, 2, g(N * f)); } },
};
const decals: Record<string, [number, number, Draw]> = {
  earth: [T, T, () => {
    r(0, 0, T, T, '#4d3038');
    for (let i = 0; i < 70; i++) { const x = rnd(i, 1) * 60, y = rnd(i, 2) * 60; disc(x + 2, y + 2, 1 + rnd(i, 3) * (i % 9 ? 1.5 : 4), i % 3 ? '#6d4a48' : '#2f1f31', 1); if (i % 3 === 1) r(x + 1, y + 1, 2, 1, '#96706a'); }
  }],
  grassedge: [T, 12, () => { r(0, 0, T, 12, '#5a3b3a'); r(0, 0, T, 2, '#8fd465'); r(0, 2, T, 3, '#4fa25a'); r(0, 5, T, 2, '#2f7250'); for (let x = 0; x < T; x += 3) r(x, 6, 2, 2 + rnd(x, 36) * 4, '#2f7250'); for (let i = 0; i < 14; i++) r(rnd(i, 5) * T, 9 + rnd(i, 6) * 3, 2, 1, '#6d4a48'); }],
  solar: [22, 40, () => { r(0, 0, 22, 40, '#c8daf4'); r(1, 1, 20, 38, '#1f3f9a'); for (let y = 0; y < 6; y++) for (let x = 0; x < 3; x++) { const f = 1 + rnd(x, y) * 0.35; r(2 + x * 6.4, 2 + y * 6.2, 5, 5, sh('#2f62c8', f)); } for (let i = 0; i < 26; i++) r(4 + i * 0.6, 34 - i, 2, 1, '#8fc4ff'); }],
  window: [24, 32, () => { r(0, 0, 24, 32, '#8fd0f4'); r(0, 20, 24, 12, '#bfe6e8'); for (let i = 0; i < 26; i++) { r(16 - i * 0.6, 2 + i, 4, 1, '#d8f2ff'); r(22 - i * 0.6, 4 + i, 1, 1, '#d8f2ff'); } }],
  door: [18, 50, () => { solid(1, 1, 16, 48, '#c8946a'); for (const y of [5, 27]) { r(4, y, 10, 18, '#a8744e'); r(4, y + 17, 10, 1, '#e8b88a'); } r(14, 26, 2, 3, '#f2c14e'); }],
  entrance: [20, 52, () => { solid(1, 1, 18, 50, '#3a8c9a'); r(5, 6, 10, 14, '#ffe6a8'); r(9, 6, 2, 14, '#3a8c9a'); r(5, 12, 10, 1, '#3a8c9a'); for (const y of [26, 38]) { r(4, y, 12, 9, '#2f7482'); r(4, y + 8, 12, 1, '#7ac8cc'); } r(15, 27, 2, 4, '#f2c14e'); }],
  garage: [50, 50, () => { r(0, 0, 50, 50, '#d8dce8'); for (let y = 0; y < 50; y += 8) { r(0, y, 50, 1, '#f8faff'); r(0, y + 7, 50, 1, '#8a90a8'); } r(22, 42, 6, 2, '#5a6078'); }],
  books: [24, 46, () => { solid(1, 1, 22, 44, '#8a5a40'); r(3, 3, 18, 40, '#5a382c'); for (const [i, y] of [14, 24, 34, 43].entries()) { r(3, y, 18, 2, '#c4895a'); if (i !== 1) books(4, y, 4, 11 + i * 12); else { solid(4, y - 7, 6, 7, '#6ab0e8'); books(13, y, 2, 31); } } }],
  tv: [32, 18, () => { r(0, 0, 32, 18, '#1c2238'); r(1, 1, 30, 15, '#4a8ae0'); poly([[1, 16], [10, 7], [18, 16]], '#3a9a6a'); poly([[12, 16], [22, 9], [31, 16]], '#2f7a58'); disc(24, 5, 2, '#ffe27a'); }],
  tvstand: [36, 11, () => { solid(1, 1, 34, 9, '#9a6a48'); r(12, 2, 1, 7, '#6a4030'); r(23, 2, 1, 7, '#6a4030'); for (const x of [5, 16, 27]) r(x, 5, 4, 1, '#e8c48a'); }],
  drawers: [24, 20, () => { solid(1, 1, 22, 18, '#a87048'); for (const y of [3, 9]) { r(3, y + 5, 18, 1, '#6a4030'); r(6, y + 2, 3, 1, '#f2c14e'); r(15, y + 2, 3, 1, '#f2c14e'); } r(3, 14, 18, 1, '#d09a6a'); }],
  wardrobe: [40, 50, () => { solid(1, 1, 38, 48, '#d8b48a'); for (const x of [13, 26]) { r(x, 2, 1, 46, '#8a5a40'); r(x + 1, 2, 1, 46, '#f0d8b4'); } for (const x of [10, 16, 29]) r(x, 24, 1, 5, '#6a4030'); r(16, 6, 8, 38, '#c4e4f4'); line(17, 20, 22, 10, '#ffffff'); }],
  cupboard: [24, 20, () => { solid(1, 1, 22, 18, '#f0ead8'); r(12, 2, 1, 15, '#b8ac94'); r(3, 6, 18, 1, '#d8d0bc'); r(5, 4, 4, 1, '#8a94a8'); r(15, 4, 4, 1, '#8a94a8'); r(9, 9, 1, 4, '#8a94a8'); r(14, 9, 1, 4, '#8a94a8'); }],
  oven: [14, 20, () => { solid(1, 1, 12, 18, '#dfe5f2'); r(2, 2, 10, 3, '#3a4058'); for (const x of [3, 6, 9]) r(x, 3, 1, 1, '#ff8a5b'); r(3, 7, 8, 8, '#141a30'); r(4, 10, 6, 3, '#e8803a'); r(3, 6, 8, 1, '#98a4c0'); }],
  hob: [14, 14, () => { r(0, 0, 14, 14, '#1c2238'); for (const [x, y] of [[4, 4], [10, 4], [4, 10], [10, 10]]) { disc(x, y, 2, '#5a6480'); disc(x, y, 1, '#e8486a'); } }],
  dishwasher: [14, 20, () => { solid(1, 1, 12, 18, '#e4eaf6'); r(2, 2, 10, 3, '#b4c0d4'); r(8, 3, 3, 1, '#2be3a7'); r(3, 6, 8, 1, '#98a4c0'); }],
  fridge: [14, 42, () => { solid(1, 1, 12, 40, '#e8eef8'); r(2, 14, 10, 1, '#8b97b8'); r(3, 6, 1, 6, '#8b97b8'); r(3, 17, 1, 8, '#8b97b8'); r(7, 5, 4, 5, '#ffe27a'); r(8, 20, 3, 4, '#f4a8c0'); r(6, 27, 3, 2, '#4a8ae0'); }],
  washer: [14, 20, () => { solid(1, 1, 12, 18, '#f0f4fc'); r(2, 2, 4, 2, '#4a8ae0'); r(8, 2, 3, 1, '#2be3a7'); disc(7, 11, 5, '#98a4c0'); disc(7, 11, 4, '#2c3454'); disc(7, 12, 3, '#6ab0e8', 2); r(5, 11, 3, 1, '#e8486a'); }],
  dryer: [14, 20, () => { solid(1, 1, 12, 18, '#f0f4fc'); r(2, 2, 4, 2, '#ff8a5b'); r(8, 2, 3, 1, '#2be3a7'); disc(7, 11, 5, '#98a4c0'); disc(7, 11, 3, '#1c2238'); }],
  battery: [20, 36, () => { solid(1, 1, 18, 34, '#2c3454'); r(3, 3, 14, 1, '#4c587e'); r(3, 32, 14, 1, '#4c587e'); r(3, 6, 14, 24, '#141a30'); }],
  inverter: [16, 18, () => { solid(1, 1, 14, 16, '#dfe5f2'); r(3, 4, 10, 5, '#141a30'); r(4, 5, 5, 1, '#ffc233'); r(4, 7, 3, 1, '#2be3a7'); r(3, 2, 4, 1, '#e8486a'); for (let x = 3; x < 13; x += 2) r(x, 12, 1, 3, '#98a4c0'); }],
  tank: [16, 44, () => { solid(1, 1, 14, 42, '#d4dbea'); const c = ['#ff6a4a', '#f0604e', '#d85a6a', '#b0589a', '#7a62b8', '#4a72c8']; c.forEach((k, i) => r(4, 6 + i * 5, 8, 5, k)); r(4, 6, 1, 30, '#ffffff'); r(4, 38, 8, 2, '#98a4c0'); }],
  vent: [18, 18, () => { solid(1, 1, 16, 16, '#e4eaf6'); r(3, 3, 8, 11, '#1a2238'); disc(7, 8, 3, '#2be3a7'); disc(7, 8, 1, '#1a2238'); r(12, 3, 3, 2, '#2be3a7'); for (let y = 7; y < 14; y += 2) r(12, y, 3, 1, '#98a4c0'); }],
  wallbox: [8, 12, () => { solid(1, 1, 6, 10, '#e4eaf6'); r(2, 2, 4, 3, '#141a30'); r(3, 3, 2, 1, '#2be3a7'); disc(4, 8, 1, '#3a4058'); }],
  picture0: [20, 15, () => { solid(1, 1, 18, 13, '#b98a4a'); r(3, 3, 14, 9, '#9fd4f0'); poly([[3, 12], [8, 6], [13, 12]], '#4f9a6a'); poly([[9, 12], [13, 7], [17, 12]], '#3a7a58'); disc(14, 5, 1, '#ffd86a'); }],
  picture1: [20, 15, () => { solid(1, 1, 18, 13, '#b98a4a'); r(3, 3, 14, 9, '#2a3a6a'); r(3, 8, 14, 4, '#4a8ac0'); disc(10, 8, 2, '#ff9a5a'); r(5, 10, 10, 1, '#ffd0a0'); }],
  picture2: [20, 15, () => { solid(1, 1, 18, 13, '#8a5a6a'); r(3, 3, 14, 9, '#f8e0d0'); disc(10, 6, 3, '#d86a8a', 2); r(10, 8, 1, 4, '#3a7a58'); r(8, 10, 2, 1, '#3a7a58'); }],
  nesthole: [16, 13, () => { r(0, 0, 16, 13, '#b97c4e'); for (const x of [4, 9, 13]) r(x, 0, 1, 13, '#9a6238'); disc(8, 6, 3, '#3a2430'); }],
  snowedge: [T, 12, () => { r(0, 0, T, 12, '#5a3b3a'); r(0, 0, T, 5, '#eef4ff'); r(0, 5, T, 2, '#c3d3f0'); for (let x = 0; x < T; x += 3) r(x, 6, 2, 1 + rnd(x, 36) * 3, '#dbe6fb'); }],
  clock: [11, 11, () => { r(0, 0, 11, 11, '#8a5a40'); r(1, 1, 9, 9, '#fff6e4'); for (const [x, y] of [[5, 1], [9, 5], [5, 9], [1, 5]]) r(x, y, 1, 1, '#e2607a'); }],
  quilt: [32, 30, () => { r(0, 0, 32, 30, '#d96a8c'); const p = ['#f08fae', '#8a8ae0', '#f2c14e', '#6fc0bd']; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) r(1 + i * 8, 1 + j * 7.5, 7, 6, (i + j) % 2 ? '#d96a8c' : p[(i * 3 + j) % 4]); }],
  foam: [32, 12, () => { r(0, 0, 32, 12, '#bfe6f8'); for (let i = 0; i < 26; i++) disc(2 + rnd(i, 71) * 28, 1 + rnd(i, 72) * 10, 1 + rnd(i, 73) * 2, i % 3 ? '#ffffff' : '#dff2ff'); }],
  rug: [40, 28, () => { r(0, 0, 40, 28, '#b8484e'); r(2, 2, 36, 24, '#f2c14e'); r(3, 3, 34, 22, '#b8484e'); for (let x = 6; x < 36; x += 8) for (let y = 6; y < 24; y += 8) { r(x, y, 4, 4, '#f4e4c8'); r(x + 1, y + 1, 2, 2, '#8a2c42'); } }],
  monitor: [16, 10, () => { r(0, 0, 16, 10, '#1c2238'); r(1, 1, 14, 7, '#2a4a8a'); r(2, 2, 6, 1, '#8fd4f4'); r(2, 4, 9, 1, '#2be3a7'); r(2, 6, 5, 1, '#ffc233'); }],
  carfront: [36, 16, () => { r(0, 0, 36, 16, '#1f8f8a'); r(0, 0, 36, 1, '#46bdb2'); r(2, 4, 7, 4, '#f4fbff'); r(27, 4, 7, 4, '#f4fbff'); r(10, 6, 16, 3, '#146462'); r(12, 11, 12, 3, '#f4f7ff'); r(0, 14, 36, 2, '#10131c'); }],
  carrear: [36, 16, () => { r(0, 0, 36, 16, '#1f8f8a'); r(0, 0, 36, 1, '#46bdb2'); r(1, 3, 6, 5, '#d8243f'); r(29, 3, 6, 5, '#d8243f'); r(12, 8, 12, 3, '#f4f7ff'); r(0, 14, 36, 2, '#10131c'); }],
  carside: [64, 16, () => { r(0, 0, 64, 16, '#1f8f8a'); r(0, 0, 64, 1, '#46bdb2'); r(0, 9, 64, 3, '#146462'); r(0, 14, 64, 2, '#10131c'); r(20, 1, 1, 12, '#146462'); r(38, 1, 1, 12, '#146462'); r(30, 4, 4, 1, '#46bdb2'); r(48, 4, 4, 1, '#46bdb2'); for (const x of [12, 52]) { disc(x, 11, 8, '#08282c', 7); disc(x, 11, 5, '#10131c', 4); disc(x, 11, 3, '#d5dbee', 2); r(x - 1, 11, 3, 1, '#2c3454'); } }],
  carglass: [36, 14, () => { r(0, 0, 36, 14, '#2a3d63'); for (let i = 0; i < 14; i++) { r(18 - i, i, 5, 1, '#6d93c4'); r(28 - i, i, 2, 1, '#47689a'); } }],
  mailbox: [10, 10, () => { solid(1, 1, 8, 8, '#e8b84a'); r(3, 3, 4, 1, '#8a6a2a'); }],
  mirror: [16, 16, () => { r(0, 0, 16, 16, '#c9a46a'); r(1, 1, 14, 14, '#b8e4f4'); line(4, 9, 9, 4, '#ffffff'); line(7, 11, 11, 7, '#ffffff'); }],
  umbrella: [32, 32, () => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x += 1) { const a = Math.floor(((Math.atan2(y - 15.5, x - 15.5) + Math.PI) / (Math.PI / 4)) + 0.001) % 2; r(x, y, 1, 1, a ? '#f4ead8' : '#e8485a'); } }],
  parasol: [32, 32, () => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x += 1) { const a = Math.floor(((Math.atan2(y - 15.5, x - 15.5) + Math.PI) / (Math.PI / 4)) + 0.001) % 2; r(x, y, 1, 1, a ? '#fff4d8' : '#3aa0dc'); } }],
  ...Object.fromEntries([0, 1, 2, 3].map((k) => ['fan' + k, [26, 28, () => {
    solid(1, 1, 24, 26, '#e4eaf8'); r(3, 3, 6, 2, '#3d8bff'); disc(13, 15, 10, '#7a84a4'); disc(13, 15, 9, '#141a30');
    for (let i = 0; i < 5; i++) { const a = i * 1.2566 + k * 0.314; for (let q = 2; q < 9; q++) { const b = a + q * 0.09; r(13 + Math.cos(b) * q, 15 + Math.sin(b) * q, 2, 2, q < 5 ? '#8b97b8' : '#c3cbe0'); } }
    disc(13, 15, 1, '#e8ecf8');
  }]])) as Record<string, [number, number, Draw]>,
};
const names = [...Object.keys(tiles), ...Object.keys(decals)];
export const layer = (n: string) => { const i = names.indexOf(n); if (i < 0) throw new Error('Textur fehlt: ' + n); return i; };
export const decalSize = (n: string) => decals[n].slice(0, 2) as [number, number];
export const layerCount = names.length;

const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true })!; setG(x); return x; };
export function paintTiles() {
  const out = new Uint8Array(T * T * 4 * names.length), x = canvas(T, T);
  names.forEach((n, i) => { x.clearRect(0, 0, T, T); (tiles[n] ?? decals[n][2])(); out.set(x.getImageData(0, 0, T, T).data, i * T * T * 4); });
  return out;
}

/* ---------- Bildtafeln, die sich immer zur Kamera drehen ---------- */
export interface Sprite { x: number; y: number; w: number; h: number }
export const ATLAS = 1024;
export const rear = (look: Look): Look => ({ ...look, head: back(look.outfit === 'mild' ? look.bareHead ?? BARE : look.head), torso: look.torso.map((q) => q.replace(/z/g, 'j').replace(/s/g, 'h')) });
const back = (rows: string[]) => rows.map((row, j) => (j >= 8 ? row.replace(/[seb]/g, 'h').replace(/S/g, 'H') : row));
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
/** Liegt im Winter Schnee? Live nur, wenn es wirklich geschneit hat */
export const frost = { lying: true };
/** Farben ohne Schnee: Winter ohne Schnee ist fahles Gras und kahle Äste */
export const white = (s: Season) => s === 'winter' && frost.lying;
/** Laubfarben je Jahreszeit, von dunkel nach hell */
const LEAF: Record<Season, string[][]> = {
  spring: [['#2f6a4a', '#4a9a54', '#7cc85a', '#c4ec84'], ['#2f6a50', '#6aa85c', '#f0a0c0', '#ffd8e6'], ['#2f6a4a', '#4a9a54', '#7cc85a', '#c4ec84'], ['#8a4a68', '#e080a8', '#f8b4d0', '#fff0f6']],
  summer: [['#1f5a4a', '#2f7f54', '#57a94e', '#a6d460'], ['#1f5a4a', '#2f7f54', '#57a94e', '#a6d460'], ['#1f5a4a', '#2f7f54', '#57a94e', '#a6d460'], ['#2f6a50', '#4f9a5c', '#e98fb0', '#ffd0e0']],
  autumn: [['#7a3a24', '#b8562c', '#e2863a', '#f8c04a'], ['#6a2a2c', '#a83a34', '#d8583c', '#f09050'], ['#6a5a28', '#a88a30', '#e0b83c', '#f8e07a'], ['#7a3a24', '#b8562c', '#e2863a', '#f8c04a']],
  winter: [[], [], [], []],
};
/** kahle Äste mit Schnee */
function bare(c: number, h: number, seed: number) {
  const grow = (x: number, y: number, a: number, l: number, n: number) => { const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l; line(x, y, ex, ey, n > 2 ? '#553a32' : '#6a4a3c', n > 2 ? 3 : n > 1 ? 2 : 1); if (frost.lying && Math.abs(Math.cos(a)) > 0.3) line(x, y - 1, ex, ey - 1, '#eef4ff'); if (n) for (let i = 0; i < 3; i++) grow(ex, ey, a + (i - 1) * 0.62 + (rnd(n * 7 + i, seed + ex) - 0.5) * 0.4, l * (0.62 + rnd(i, seed + ey) * 0.16), n - 1); };
  grow(c, h * 0.55, -Math.PI / 2, h * 0.17, 3);
}
export class Atlas {
  ctx = canvas(ATLAS, ATLAS);
  private map = new Map<string, Sprite>();
  private x = 0; private y = 0; private row = 0;
  dirty = true;
  /** Tonnen nach Abfallart, von links */ bins: BinKind[] = ['residual', 'organic', 'paper', 'packaging']; /** gelten sie laut Kalender? Dann stehen genau diese Tonnen da */ counted = false; /** Pokale im Regal, 3 = Gold */ cups: number[] = []; /** ausgeschaltete Lampen */ dead = new Set<string>();
  constructor(public season: Season = 'summer') {}
  add(key: string, w: number, h: number, draw: Draw) {
    const known = this.map.get(key);
    if (known) return known;
    if (this.x + w + 1 > ATLAS) { this.x = 0; this.y += this.row + 1; this.row = 0; }
    if (this.y + h > ATLAS) return this.map.values().next().value!; // Atlas voll: erstes Bild wiederverwenden
    const s = { x: this.x, y: this.y, w, h };
    setG(this.ctx); this.ctx.save(); this.ctx.translate(s.x, s.y); this.ctx.beginPath(); this.ctx.rect(0, 0, w, h); this.ctx.clip(); draw(); this.ctx.restore();
    this.x += w + 1; this.row = Math.max(this.row, h); this.map.set(key, s); this.dirty = true;
    return s;
  }
  tree(h: number, seed: number) {
    h = Math.round(h * 24.5); const w = Math.round(h * 0.78), k = seed % 4;
    return this.add(`tree${h}-${k}`, w, h, () => {
      const c = w / 2; r(c - 3, h * 0.5, 6, h * 0.5, '#553a32'); r(c + 1, h * 0.5, 2, h * 0.5, '#7a5442'); r(c - 5, h - 2, 10, 2, '#3b2a26');
      if (this.season === 'winter') bare(c, h, k); else foliage(c - 1, h * 0.36, w * 0.42, h * 0.31, LEAF[this.season][k], k * 7);
    });
  }
  conifer(h: number) { h = Math.round(h * 24.5); const w = Math.round(h * 0.62); return this.add('conifer' + h, w, h, () => conifer(Math.floor(w / 2), h, h, ['#1f4a48', '#2c6458', '#48886a'], white(this.season))); }
  bush(h: number, seed: number) { h = Math.round(h * 24.5); const w = Math.round(h * 1.35), k = seed % 3; return this.add(`bush${h}-${k}`, w, h, () => { foliage(w / 2 - 1, h * 0.56, w * 0.44, h * 0.42, white(this.season) ? ['#3a4a5a', '#7a8ca8', '#c3d3f0', '#ffffff'] : this.season === 'winter' ? ['#2a3a34', '#3e5244', '#5a6c50', '#84906a'] : this.season === 'autumn' ? ['#5a3428', '#8a5030', '#c07838', '#e8a850'] : ['#1a4238', '#2c6444', '#4c8c4e', '#8fd465'], k + 40); if (k === 1 && (this.season === 'spring' || this.season === 'summer')) for (let i = 0; i < 9; i++) r(4 + rnd(i, 2) * (w - 8), 4 + rnd(i, 3) * (h - 9), 2, 2, i % 2 ? '#ff90a8' : '#ffd0e0'); }); }
  /** Blumen je Jahreszeit: niedrig (Rasen, Schotterrasen) oder hoch (Beet) */
  flower(k: number, tall: boolean) {
    const s = this.season, low = s === 'spring' ? ['daisy', 'crocus', 'dandelion', 'clover'] : s === 'autumn' ? ['mushroom', 'clover', 'aster', 'dandelion'] : ['daisy', 'clover', 'poppy', 'cornflower', 'dandelion'], high = s === 'spring' ? ['tulip', 'daffodil', 'tulip2', 'hyacinth'] : s === 'autumn' ? ['aster', 'heather', 'dahlia', 'aster2'] : ['lavender', 'coneflower', 'poppy', 'sunflower', 'dahlia', 'cornflower'];
    const list = tall ? high : low, n = list[k % list.length], H = n === 'sunflower' ? 26 : tall ? 15 : 9;
    return this.add(`fl-${n}-${H}`, 11, H, () => {
      const y0 = H, stem = (x: number, t: number, c = '#3f9058') => { r(x, t, 1, y0 - t, c); r(x + (x % 2 ? 1 : -1), y0 - 3, 1, 2, '#5cb060'); }, bloom = (x: number, y: number, c: string, m: string) => { r(x - 1, y, 3, 1, c); r(x, y - 1, 1, 3, c); r(x, y, 1, 1, m); }, big = (x: number, y: number, c: string, l: string, m: string) => { r(x - 1, y - 2, 3, 5, c); r(x - 2, y - 1, 5, 3, c); r(x - 1, y - 2, 2, 1, l); r(x - 2, y - 1, 1, 1, l); r(x, y, 1, 1, m); };
      const bunch = (f: (x: number, y: number) => void) => { const p = tall ? [[2, 5], [5, 2], [8, 6]] : [[2, 3], [7, 1], [9, 5]]; for (const [x, y] of p) { stem(x, y + 1); f(x, y); } };
      switch (n) {
        case 'mushroom': for (const [x, y, w] of [[1, 3, 5], [7, 5, 3]]) { r(x + (w >> 1) - 1 + (w < 4 ? 1 : 0), y + 2, w > 3 ? 3 : 1, H - y - 2, '#f4ead8'); r(x, y + 1, w, 2, '#d8303c'); r(x + 1, y, w - 2, 1, '#f0505a'); r(x + 1, y + 1, 1, 1, '#ffffff'); if (w > 3) r(x + 3, y + 2, 1, 1, '#ffffff'); } break;
        case 'sunflower': r(5, 6, 1, 20, '#3f9058'); r(2, 16, 3, 2, '#5cb060'); r(6, 12, 3, 2, '#5cb060'); r(2, 2, 7, 7, '#f2b02a'); r(3, 1, 5, 9, '#ffd23f'); r(1, 3, 9, 5, '#ffd23f'); r(4, 3, 3, 5, '#6a4028'); r(3, 4, 5, 3, '#6a4028'); r(4, 4, 1, 1, '#94603c'); break;
        case 'lavender': case 'hyacinth': case 'heather': { const c = n === 'lavender' ? ['#8a6ae0', '#b49cff'] : n === 'hyacinth' ? ['#e8609c', '#ff9cc4'] : ['#b04890', '#e07cc0']; for (const [x, y] of [[1, 5], [3, 2], [5, 4], [7, 1], [9, 5]]) { stem(x, y + 5); for (let i = 0; i < 6; i++) r(x - (i % 2), y + i, 2, 1, c[i % 2]); } break; }
        case 'tulip': case 'tulip2': bunch((x, y) => { const c = n === 'tulip' ? '#f04a5c' : '#ff9a3c'; r(x - 1, y - 1, 3, 4, c); r(x, y - 2 < 0 ? 0 : y - 2, 1, 1, c); r(x - 1, y - 1, 1, 2, n === 'tulip' ? '#ff8c94' : '#ffcc6a'); }); break;
        case 'coneflower': bunch((x, y) => { r(x - 2, y + 1, 5, 1, '#e86ab0'); r(x - 1, y, 3, 1, '#ff9cd0'); r(x, y - 1, 1, 1, '#d8682a'); r(x - 2, y + 2, 1, 1, '#c84c94'); r(x + 2, y + 2, 1, 1, '#c84c94'); }); break;
        case 'dahlia': bunch((x, y) => big(x, y + 1, '#e8486a', '#ff8ca0', '#ffd23f')); break;
        case 'daffodil': bunch((x, y) => big(x, y + 1, '#ffe04a', '#fff4a0', '#f2903a')); break;
        case 'poppy': bunch((x, y) => { r(x - 1, y, 4, 3, '#e83a30'); r(x, y - 1 < 0 ? 0 : y - 1, 2, 1, '#ff6a54'); r(x, y + 1, 2, 1, '#2a1c2c'); }); break;
        case 'aster': case 'aster2': bunch((x, y) => (tall ? big(x, y + 1, n === 'aster' ? '#9a6ae0' : '#f07a3a', n === 'aster' ? '#c8a4ff' : '#ffb060', '#ffd23f') : bloom(x, y + 1, '#b48cff', '#ffd23f'))); break;
        case 'crocus': bunch((x, y) => { r(x - 1, y, 3, 3, '#9a6af0'); r(x, y, 1, 1, '#ffc233'); }); break;
        case 'clover': bunch((x, y) => { r(x - 1, y, 3, 2, '#ff9cc0'); r(x, y, 1, 1, '#ffd8e4'); }); break;
        case 'cornflower': bunch((x, y) => bloom(x, y + 1, '#4a7cf0', '#c4d8ff')); break;
        default: bunch((x, y) => bloom(x, y + 1, n === 'daisy' ? '#ffffff' : '#ffd23f', n === 'daisy' ? '#ffc233' : '#f2a03a'));
      }
    });
  }
  reed(k: number) { return this.add('reed' + (k % 3), 9, 26, () => { for (let i = 0; i < 5; i++) { const x = 1 + ((i * 3 + k) % 7), h = 14 + rnd(i, k) * 9; r(x, 26 - h, 1, h, this.season === 'winter' || this.season === 'autumn' ? ['#b89a5a', '#8a7040'][i % 2] : ['#4fa25a', '#2f7250', '#8fd465'][i % 3]); if (i < 2) { r(x - 1, 26 - h - 1, 2, 6, '#7a4a30'); r(x - 1, 26 - h, 1, 3, '#a06a44'); } } }); }
  lily(k: number) { return this.add('lily' + (k % 2), 15, 8, () => { r(2, 2, 11, 5, '#2f8a58'); r(1, 3, 13, 3, '#2f8a58'); r(3, 2, 8, 2, '#5cba68'); r(9, 4, 5, 1, '#3a8cc0'); if (k % 2 && this.season !== 'autumn') { r(5, 1, 5, 3, '#ff9cc8'); r(6, 0, 3, 4, '#ffd0e4'); r(7, 2, 1, 1, '#ffd23f'); } }); }
  tuft(k: number) { return this.add('tuft' + k, 9, 8, () => { for (let i = 0; i < 6; i++) { const x = 1 + i * 1.3, h = 3 + rnd(i, k) * 5; r(x, 8 - h, 1, h, ['#4fa25a', '#8fd465', '#2f7250'][i % 3]); } if (k > 2) { const c = ['#ffd23f', '#ff90a8', '#ffffff', '#b48cff'][k - 3]; r(3, 1, 3, 2, c); r(4, 0, 1, 4, c); r(4, 1, 1, 1, '#f2a03a'); r(4, 4, 1, 4, '#3fa066'); } }); }
  plant(h: number) {
    h = Math.max(14, Math.round(h * 24.5)); const w = Math.round(h * 1.05);
    return this.add('plant' + h, w, h, () => {
      const c = Math.floor(w / 2), y = h - 9;
      for (let i = 0; i < h * 1.1; i++) { const a = -3.14 * rnd(i, 3), len = h * (0.2 + rnd(i, 7) * 0.6), ex = c + Math.cos(a) * len * 0.72, ey = y + Math.sin(a) * len; line(c, y, ex, ey, i % 3 ? '#2f8a58' : '#4aa862'); r(ex - 1, ey - 1, 3, 2, i % 3 ? '#3fa066' : '#7ad47a'); }
      solid(c - 5, h - 9, 11, 8, '#c86a4a'); r(c - 4, h - 7, 9, 1, '#e89070');
    });
  }
  lantern(h: number, on = true) { h = Math.round(h * 24.5); return this.add((on ? 'lantern' : 'lantaus') + h, 19, h, () => { r(7, h - 4, 7, 4, '#3a3f5a'); r(9, 18, 3, h - 20, '#4c5478'); r(11, 18, 1, h - 20, '#8a94bc'); solid(4, 9, 12, 12, '#3a3f5a'); r(6, 11, 8, 8, on ? '#ffe9a8' : '#8f96a8'); poly([[1, 9], [10, 0], [19, 9]], '#3a3f5a'); }); }
  cat() { return this.add('cat', 20, 10, () => map(['...........o...o', '..........okoooko', '....ooooooonkkkno', '..ookKKKKkokkkkkko', '.okKKkkkkkokookooko', 'okKkkkkkkkokkknkkko', 'okkkkkkkkkkowwwwko', '.ooKKKKKKKooooooo', '...ooooooooo'], 0, 1, { o: '#1a1222', k: '#3e2e42', K: '#5e4866', w: '#ecdccc', n: '#ee90a0' })); }
  /** Laufbilder der 2D-Figur, von vorn und (neu) von hinten */
  figure(f: Pick<House['figure'], 'kind' | 'hair'>, pose: number, away: boolean, outfit: Outfit = 'mild', shades = false) {
    return this.add(`fig${f.kind}${f.hair}${pose}${away}${outfit}${shades}`, FIG_W + 4, FIG_H + 2, () => {
      const look = lookOf(f.kind, f.hair, outfit);
      drawFigureFrame(pose, 2, 1, false, 0, outfit, shades && !away, away ? rear(look) : look);
    });
  }
  /** die schlafende Katze ist unterwegs */ catAway = false;
  frames = FIG_FRAMES;
  data() { return this.ctx.getImageData(0, 0, ATLAS, ATLAS); }
}
