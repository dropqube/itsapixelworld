// @ts-nocheck – Zeichencode wie die übrige Szene
/* Geräte im Keller, schaltbare Lampen, Ostern, Herbst und Silvester */
import { deco, dryerOn, dueBins, ext, fireworks } from '../data/extras';
import { has } from '../config/features';
import { partying, reportReady, shelf } from '../data/party';
import { WX } from './weather';
import { BINX, GY, HX, MID, HW } from './constants';
import { binList } from '../state';
import { g, rnd, r, disc, line, sh, solid } from './draw';
import { gv } from './surfaces';
import { W, OY, cam, T, light, still } from './view';
import { glow } from './effects';

/** anklickbare Dinge in der Szene: [x, y, Breite, Höhe] */
import { roofSpots } from './roof';
import { catInside } from './moves';
import { dogBox } from './pet';
import { hasCat, hasDog, playground } from '../data/family';

export const HOTSPOTS = {
  tv: [HX + 254, 326, 64, 42],
  heatpump: [302, GY - 74, 72, 74],
  fridge: [HX + 112, 420, 34, 58],
  dryer: [HX + 224, 446, 34, 32],
  dish: [HX + 306, 446, 36, 32],
  wardrobe: [HX + 360, 312, 34, 42],
  socket: [HX + 396, 310, 22, 26],
  shelf: [HX + 226, 318, 34, 32],
  sofa: [HX + 74, 342, 114, 36],
  bed: [HX + 28, 246, 90, 40],
  bath: [HX + 306, 246, 74, 38],
  swing: [1226, GY - 96, 78, 96],
  ladder: [HX + 207, 262, 17, 128],
  mailbox: [1064, GY - 62, 34, 62],
};
export const hotspot = (x: number, y: number) => {
  // die Katze wechselt je nach Wetter ihren Platz, der Hund läuft herum
  const cat = catInside() ? [HX + 106, 340, 34, 20] : [1134, GY - 52, 28, 24];
  // zuerst die Katze: bei Regen liegt sie auf dem Sofa
  const spots = { ...(hasDog() ? { dog: dogBox() } : {}), ...(hasCat() ? { cat } : {}), ...HOTSPOTS };
  if (!playground()) delete spots.swing;
  // was es im Haus nicht gibt, ist auch nicht anklickbar
  const needs = { heatpump: 'wp', fridge: 'fridge', dryer: 'dryer', dish: 'dish', wardrobe: 'wardrobe', socket: 'socket' };
  const all = Object.fromEntries(Object.entries({ ...spots, ...roofSpots() }).filter(([k]) => !needs[k] || has(needs[k])));
  const hit = Object.keys(all).find((k) => { const [a, b, w, h] = all[k]; return x >= a && x <= a + w && y >= b && y <= b + h; });
  // freier Himmel öffnet die Wetterwarte
  return hit ?? (y < 90 || (y < 190 && (x < HX - 30 || x > HX + HW + 30)) ? 'sky' : undefined);
};

/* ---------- fest gezeichnet (Teil des Hauses) ---------- */
export function appliances() {
  // Kühlschrank mit Zettel und Magneten
  if (has('fridge')) {
  solid(HX + 114, 422, 30, 56, '#e4eaf6', 8);
  r(HX + 115, 442, 28, 1, '#98a4c0'); r(HX + 139, 430, 2, 9, '#8b97b8'); r(HX + 139, 447, 2, 12, '#8b97b8');
  r(HX + 120, 450, 9, 11, '#fff6c8'); r(HX + 122, 453, 5, 1, '#8a8a9a'); r(HX + 122, 456, 4, 1, '#8a8a9a');
  r(HX + 123, 449, 3, 2, '#e8486a'); r(HX + 132, 429, 3, 3, '#3ecf6a'); r(HX + 125, 431, 3, 3, '#4a8ae0');
  }
  // Apfelkiste daneben
  for (let i = 0; i < 5; i++) disc(HX + 150 + i * 3.5, 466 - (i % 2) * 3, 3, i % 3 ? '#d84a4a' : '#9ac04a');
  solid(HX + 147, 468, 19, 10, '#b98a5a');
  // Trockner unter der Werkzeugwand
  if (has('dryer')) {
  solid(HX + 224, 448, 34, 30, '#eef1f8', 5);
  r(HX + 225, 455, 32, 1, '#b8c0d4'); r(HX + 228, 450, 8, 3, '#141a30'); r(HX + 250, 450, 3, 3, '#8b97b8');
  disc(HX + 241, 466, 10, '#98a4c0'); disc(HX + 241, 466, 8, '#2c3454');
  }
  // Geschirrspüler mit Arbeitsplatte
  if (has('dish')) {
  solid(HX + 304, 446, 40, 4, '#b97c4e', 5);
  solid(HX + 306, 450, 36, 28, '#c4cede', 4);
  r(HX + 307, 457, 34, 1, '#8b97b8'); r(HX + 311, 460, 26, 2, '#5e6988'); r(HX + 310, 452, 9, 3, '#141a30');
  solid(HX + 310, 440, 7, 6, '#6ab0e8'); solid(HX + 322, 442, 10, 4, '#f4f1ea');
  }
  // Garderobe: Leuchtleiste am Brett, Wandleuchte über der Tür
  if (has('wardrobe')) r(HX + 364, 319, 30, 3, '#5e6988');
  if (!has('socket')) return;
  r(HX + 405, 314, 2, 5, '#8a5a40'); r(HX + 400, 319, 12, 2, '#c9a46a');
  for (let i = 0; i < 8; i++) r(HX + 402 - i * 0.5, 321 + i, 8 + i, 1, '#d8c8a8');
}

/* ---------- bewegt, wird mit beleuchtet ---------- */
export function movingThings() {
  const x = ext();
  // Die Tonne, die raus muss, leuchtet und hat einen Pfeil über sich
  const due = dueBins();
  binList().forEach(([n], i) => {
    if (!due.includes(n)) return;
    const x = BINX(i), pulse = 0.5 + 0.5 * Math.sin(T * 4), hop = Math.round(pulse * 3);
    gv.globalAlpha = 0.45 + 0.4 * pulse; gv.fillStyle = '#ffe27a'; gv.fillRect(x - 3 - cam, GY - 40 + OY, 32, 42); gv.globalAlpha = 1;
    r(x - 3, GY - 1, 32, 2, '#ffe27a');
    r(x + 10, GY - 58 - hop, 6, 8, '#ffd24a'); r(x + 7, GY - 50 - hop, 12, 2, '#ffd24a'); r(x + 9, GY - 48 - hop, 8, 2, '#ffd24a'); r(x + 11, GY - 46 - hop, 4, 2, '#ffd24a');
  });
  // Trophäenregal neben dem Fernseher
  for (let i = 0; i < 10; i++) {
    const cx = HX + 228 + (i % 5) * 6, base = i < 5 ? 332 : 348, c = [null, '#c8804a', '#cfd8e8', '#ffd24a'][shelf[i] || 0];
    if (!c) { r(cx + 1, base - 2, 3, 2, '#00000038'); continue; }
    r(cx, base - 9, 5, 3, c); r(cx + 1, base - 6, 3, 2, c); r(cx + 2, base - 4, 1, 2, c); r(cx + 1, base - 2, 3, 2, c); r(cx + 1, base - 8, 1, 2, '#ffffff');
  }
  for (const y of [332, 348]) { r(HX + 226, y, 34, 2, '#8a5a40'); r(HX + 226, y, 34, 1, '#c4895a'); }
  // Post im Briefkasten: Fähnchen hoch, Umschlag wippt
  if (reportReady()) {
    r(1090, GY - 58, 2, 18, '#c4485a'); r(1092, GY - 58, 8, 6, '#ea4a6c');
    const up = Math.round(Math.sin(T * 3) * 2);
    r(1069, GY - 62 + up, 17, 11, '#f4f7ff'); line(1069, GY - 62 + up, 1077, GY - 56 + up, '#8b97b8'); line(1085, GY - 62 + up, 1077, GY - 56 + up, '#8b97b8');
  }
  if (dryerOn()) {
    // Wäsche dreht sich in der Trommel
    for (let i = 0; i < 5; i++) {
      const a = (still ? 0 : T * 5) + i * 1.26;
      disc(HX + 241 + Math.cos(a) * 4.5, 466 + Math.sin(a) * 4.5, 2.4, ['#e8486a', '#f4f1ea', '#4a8ae0', '#f2b84a', '#8ac05a'][i]);
    }
  }
  const style = deco();
  if (style === 'easter') {
    for (const [ex, c, band] of [[22, '#ff8ab0', '#ffffff'], [50, '#8ad0ff', '#ffd23f'], [88, '#ffd23f', '#e8486a'], [1056, '#b48cff', '#ffffff'], [1100, '#7ae0a0', '#ff8ab0'], [1188, '#ffb03a', '#4a8ae0']]) {
      disc(ex, GY - 6, 4, c, 6); r(ex - 3, GY - 7, 7, 2, band); r(ex - 2, GY - 10, 2, 2, '#ffffff');
    }
    // Osterhase
    const hop = Math.max(0, Math.sin(T * 3)) * (Math.sin(T * 0.4) > 0.5 ? 6 : 0), bx = 1122, by = GY - hop;
    disc(bx, by - 8, 8, '#d8c0a8', 7); disc(bx + 7, by - 15, 5, '#d8c0a8'); r(bx + 5, by - 27, 3, 9, '#d8c0a8'); r(bx + 9, by - 26, 3, 8, '#d8c0a8');
    r(bx + 6, by - 25, 1, 6, '#f4a8c0'); r(bx + 9, by - 16, 2, 2, '#2a2030'); disc(bx - 8, by - 9, 3, '#ffffff');
  }
  if (style === 'autumn') for (const [px, s] of [[40, 9], [90, 7], [1060, 10], [1180, 8]]) {
    disc(px, GY - s, s + 2, '#e2782a', s); disc(px - s * 0.6, GY - s, s * 0.6, '#f29038', s); disc(px + s * 0.6, GY - s, s * 0.6, '#c85e1c', s);
    r(px - 1, GY - s * 2 - 3, 3, 4, '#4a7a3a');
  }
}

/* ---------- Leuchtendes ---------- */
function burst(cx, cy, age, color) {
  const radius = 12 + age * 62, fade = Math.min(1, (1 - age) * 1.6);
  g.globalAlpha = fade;
  for (let i = 0; i < 34; i++) {
    const a = i * 0.1848, k = 0.7 + rnd(i, 77) * 0.45;
    const px = cx + Math.cos(a) * radius * k - cam, py = cy + Math.sin(a) * radius * k + age * age * 26 + OY;
    r(px - 1, py - 1, 3, 3, color);
    r(px - Math.cos(a) * 6, py - Math.sin(a) * 6, 2, 2, color);
    r(px - Math.cos(a) * 11, py - Math.sin(a) * 11, 1, 1, '#ffffff');
    gv.globalAlpha = fade * 0.8; gv.fillStyle = color; gv.fillRect(px - 4, py - 4, 10, 10);
  }
  g.globalAlpha = 1; gv.globalAlpha = 1;
}

/* Pokal über dem Haus mit Strahlen und Konfetti */
function ceremony() {
  const cx = MID + 104 - cam, cy = 58 + Math.round(Math.sin(T * 3) * 4) + OY, gold = '#ffd24a';
  for (let i = 0; i < 10; i++) {
    const a = T * 0.8 + i * 0.628;
    for (let d = 24; d < 44; d += 6) { g.globalAlpha = 1 - (d - 20) / 30; r(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2, 2, '#fff2c0'); }
  }
  g.globalAlpha = 1;
  r(cx - 12, cy - 16, 25, 10, gold); r(cx - 10, cy - 6, 21, 4, gold); r(cx - 6, cy - 2, 13, 3, gold); r(cx - 2, cy + 1, 5, 7, '#e0a82c'); r(cx - 8, cy + 8, 17, 5, gold);
  r(cx - 18, cy - 14, 6, 3, gold); r(cx - 18, cy - 11, 3, 6, gold); r(cx + 13, cy - 14, 6, 3, gold); r(cx + 16, cy - 11, 3, 6, gold);
  r(cx - 8, cy - 13, 3, 9, '#fff6c8'); r(cx - 12, cy - 16, 25, 1, '#ffffff');
  gv.globalAlpha = 0.55; gv.fillStyle = gold; gv.fillRect(cx - 18, cy - 20, 37, 34); gv.globalAlpha = 1;
  for (let i = 0; i < 90; i++) {
    const u = (T * (0.25 + rnd(i, 61) * 0.25) + rnd(i, 62)) % 1;
    const px = cx - 170 + rnd(i, 63) * 340 + Math.sin(T * 3 + i) * 6, py = cy - 50 + u * 260;
    r(px, py, 3, Math.sin(T * 8 + i) > 0 ? 3 : 1, ['#ff5a7a', '#ffd24a', '#5affb4', '#5ab4ff', '#e07aff'][i % 5]);
  }
}

export function lights() {
  const x = ext();
  if (partying()) ceremony();
  // Kontrolllämpchen
  if (has('fridge')) glow(HX + 133, 435, 2, 2, x.fridgeW === null ? '#5e6988' : x.fridgeW > 20 ? '#2be3a7' : '#2a6a5a', 1, 1);
  if (dryerOn()) glow(HX + 230, 451, 4, 1, '#ffb03a', 1, 2);
  if (x.dish === 'run') {
    glow(HX + 312, 453, 4, 1, '#4da3ff', 1, 3);
    for (let i = 0; i < 6; i++) { const u = (i / 6 + T * 0.6) % 1; g.globalAlpha = 1 - u; r(HX + 313 + i * 4 - cam, 476 - u * 12 + OY, 1, 2, '#8ad0ff'); }
    g.globalAlpha = 1;
  }
  if (x.dish === 'done') glow(HX + 312, 453, 4, 1, '#3ecf6a', Math.sin(T * 4) > 0 ? 1 : 0.35, 4);
  // Lampen
  if (x.wardrobe) { glow(HX + 365, 320, 28, 2, '#fff2c0', 1, 6); g.globalAlpha = 0.22; for (let i = 0; i < 4; i++) r(HX + 365 - i - cam, 323 + i * 7 + OY, 28 + i * 2, 7, '#ffe6a8'); g.globalAlpha = 1; }
  if (x.socket) { glow(HX + 402, 328, 8, 3, '#ffd98a', 1, 9); g.globalAlpha = 0.25; for (let i = 0; i < 4; i++) r(HX + 400 - i * 3 - cam, 330 + i * 8 + OY, 12 + i * 6, 8, '#ffd98a'); g.globalAlpha = 1; }
  const style = deco(), night = 1 - light;
  if (style === 'autumn' && night > 0.3) for (const [px, s] of [[40, 9], [90, 7], [1060, 10], [1180, 8]]) {
    glow(px - s * 0.5, GY - s * 1.3, 3, 3, '#ffd24a', night, 2); glow(px + s * 0.3, GY - s * 1.3, 3, 3, '#ffd24a', night, 2); glow(px - s * 0.4, GY - s * 0.7, s * 0.9, 2, '#ffd24a', night, 2);
  }
  if (fireworks()) {
    // Raketen steigen neben dem Dach auf und zerplatzen
    for (let i = 0; i < 7; i++) {
      const period = 2.4 + i * 0.29, t = (T + i * 0.83) % period, n = Math.floor((T + i * 0.83) / period);
      const side = rnd(n, i + 3);
      const cx = side < 0.5 ? cam + W * (0.06 + side * 0.44) : cam + W * (0.72 + (side - 0.5) * 0.52);
      const cy = 110 - OY * 0.35 + rnd(n, i + 9) * 90;
      const color = ['#ff5a7a', '#ffd24a', '#5affb4', '#5ab4ff', '#e07aff'][(n + i) % 5];
      if (t < 0.8) {
        const py = GY - (GY - cy) * Math.sin((t / 0.8) * 1.5708);
        g.globalAlpha = 0.9; r(cx - cam, py + OY, 2, 3, '#ffe6a8'); g.globalAlpha = 0.4; r(cx - cam, py + 4 + OY, 1, 9, '#ffb03a'); g.globalAlpha = 1;
      } else if (t < 2.2) burst(cx, cy, (t - 0.8) / 1.4, color);
    }
  }
}
