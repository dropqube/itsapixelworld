// @ts-nocheck – Zeichencode wie die übrige Szene
/* Leben unter der Erde: Regenwurm, Mäusefamilie und Maulwurf, je nach Jahreszeit */
import { season } from '../state';
import { GY } from './constants';
import { g, r, disc } from './draw';
import { gv } from './surfaces';
import { OY, cam, T } from './view';
import { WX } from './weather';

/** Gang oder Höhle: weich aus Kreisen zusammengesetzt */
function tunnel(points, radius, color) {
  for (let k = 1; k < points.length; k++) {
    const [ax, ay] = points[k - 1], [bx, by] = points[k], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 4);
    for (let i = 0; i <= n; i++) disc(ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n, radius, color);
  }
}
/** Punkt auf einem Weg, u = 0…1 */
function along(points, u) {
  const len = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  let d = Math.max(0, Math.min(1, u)) * len.reduce((a, b) => a + b, 0), i = 0;
  while (i < len.length - 1 && d > len[i]) d -= len[i++];
  const f = d / len[i], [ax, ay] = points[i], [bx, by] = points[i + 1];
  return [ax + (bx - ax) * f, ay + (by - ay) * f];
}
/** warmes Licht in einer Höhle, damit man nachts noch etwas sieht */
function warm(x, y, w, h, alpha) {
  gv.globalAlpha = alpha; gv.fillStyle = '#ffb45a'; gv.fillRect(x - cam, y + OY, w, h); gv.globalAlpha = 1;
}
function zzz(x, y) {
  for (let i = 0; i < 3; i++) {
    const u = (T * 0.35 + i / 3) % 1, s = 3 + Math.round(u * 3), zx = x + u * 12 + Math.sin(u * 6) * 2, zy = y - u * 20;
    g.globalAlpha = 1 - u;
    r(zx, zy, s, 1, '#e8f0ff'); r(zx, zy + s - 1, s, 1, '#e8f0ff');
    for (let k = 1; k < s - 1; k++) r(zx + s - 1 - k, zy + k, 1, 1, '#e8f0ff');
    g.globalAlpha = 1;
  }
}

/* ---------- Regenwurm: frisst sich hin und her ---------- */
const LEFT = 868, RIGHT = 1032, WY = 450;
function worm(s) {
  const speed = s === 'winter' ? 4 : 9, span = RIGHT - LEFT;
  const pos = (t) => { const u = (((t * speed) % (2 * span)) + 2 * span) % (2 * span); return u < span ? [LEFT + u, 1] : [RIGHT - (u - span), -1]; };
  const wave = (x) => WY + Math.sin(x * 0.16) * 3;
  const gang = [];
  for (let x = LEFT - 2; x <= RIGHT + 2; x += 8) gang.push([x, wave(x)]);
  tunnel(gang, 4, '#1c1020');
  const [hx, dir] = pos(T);
  // Krümel vor der Schnauze
  for (let x = LEFT + 8; x < RIGHT; x += 13) if ((x - hx) * dir > 4) { r(x, wave(x) - 1, 3, 3, '#a87a52'); r(x, wave(x) - 1, 1, 1, '#d8aa78'); }
  const bulge = Math.floor((T * 5) % 18);
  for (let i = 17; i > 0; i--) {
    const [x] = pos(T - (i * 2.4) / speed);
    disc(x, wave(x) + Math.sin(T * 6 - i) * 0.7, i === bulge ? 3.6 : i > 14 ? 2 : 2.7, i === 5 ? '#f4aab0' : i % 3 ? '#d9848c' : '#bc6672');
  }
  const hy = wave(hx);
  disc(hx, hy, 3.4, '#e89aa0');
  r(hx + dir, hy - 2, 1, 1, '#2a1420');
  if (Math.sin(T * 10) > 0) r(hx + dir * 3, hy, 2, 2, '#6a2a38'); // kaut
}

/* ---------- Mäusefamilie ---------- */
function mouse(x, y, dir, k = 1, coat = '#b9a59c', asleep = false) {
  for (let i = 0; i < 8; i++) r(x - dir * (6 * k + i * 1.4 * k), y + 1 + Math.sin(i * 0.8 + (asleep ? 0 : T * 5)) * 1.2, 2, 1, '#e8a0a8');
  disc(x, y, 7 * k, coat, 4.5 * k);
  disc(x + dir * 6 * k, y - 2 * k, 4 * k, coat, 3.5 * k);
  disc(x + dir * 5 * k, y - 6 * k, 2.6 * k, coat); disc(x + dir * 5 * k, y - 6 * k, 1.4 * k, '#f2a8b4');
  if (asleep) r(x + dir * 7 * k - 1, y - 3 * k, 3, 1, '#2a1c24');
  else r(x + dir * 7 * k, y - 3 * k, 2, 2, '#1c1018');
  r(x + dir * 10 * k - (dir < 0 ? 1 : 0), y - k, 2, 2, '#f07a8c');
}
const acorn = (x, y) => { disc(x, y, 2.6, '#c8853c', 3); r(x - 3, y - 4, 6, 2, '#6a4326'); r(x, y - 6, 1, 2, '#6a4326'); };
function mice(s) {
  const cx = 74, floor = 456;
  tunnel([[14, GY + 6], [20, 420], [38, 436]], 4.5, '#1c1020');
  disc(cx, 440, 52, '#1c1020', 22); disc(cx, 441, 48, '#4a2e30', 19);
  r(cx - 40, floor, 80, 2, '#7a5238');
  // Kerze auf einem Fingerhut
  r(cx + 33, floor - 6, 6, 6, '#a8b0c4'); r(cx + 35, floor - 11, 2, 5, '#f4f1ea');
  r(cx + 35, floor - 14 - (Math.sin(T * 9) > 0 ? 1 : 0), 2, 3, '#ffd24a');
  warm(cx - 40, 426, 82, 30, 0.13 + Math.sin(T * 7) * 0.02);
  // Nest aus Stroh
  for (let i = 0; i < 46; i++) r(cx - 38 + (i * 7) % 34, floor - 1 - (i % 5), 5, 1, i % 3 ? '#d8b45a' : '#a8823c');

  if (s === 'winter') {
    const b = Math.sin(T * 1.6) > 0 ? 1 : 0; // ruhiges Atmen
    mouse(cx - 25, floor - 8 - b, 1, 1.1, '#a8948c', true);
    mouse(cx - 9, floor - 7 - b, -1, 1, '#c4b0a6', true);
    mouse(cx - 17, floor - 5, 1, 0.65, '#d0beb4', true);
    r(cx - 36, floor - 6 - b, 38, 6 + b, '#c8485c'); // Decke
    for (let x = cx - 34; x < cx; x += 8) r(x, floor - 6 - b, 3, 6 + b, '#e8e0d0');
    for (let i = 0; i < 7; i++) acorn(cx + 12 + (i % 4) * 5, floor - 3 - (i > 3 ? 5 : 0));
    zzz(cx - 4, floor - 18);
  } else if (s === 'spring') {
    mouse(cx + 12, floor - 5, -1, 1.1, '#a8948c');
    mouse(cx - 37, floor - 7, 1, 1, '#c4b0a6');
    for (let i = 0; i < 3; i++) mouse(cx - 24 + i * 9, floor - 6 - Math.max(0, Math.sin(T * 5 + i * 2)) * 3, i % 2 ? 1 : -1, 0.55, '#e4cfc6');
    disc(cx + 23, floor - 12, 3, '#ff8ab0'); r(cx + 23, floor - 12, 1, 1, '#ffd24a'); r(cx + 23, floor - 9, 1, 9, '#5a9a4a');
  } else if (s === 'summer') {
    const u = Math.sin(T * 0.9), v = Math.sin(T * 1.3 + 2);
    mouse(cx + u * 20, floor - 5, Math.cos(T * 0.9) > 0 ? 1 : -1, 1.1, '#a8948c');
    mouse(cx - 26 + v * 8, floor - 5, Math.cos(T * 1.3 + 2) > 0 ? 1 : -1, 0.75, '#d0beb4');
    mouse(cx + 18, floor - 5, -1, 0.75, '#c4b0a6');
    r(cx - 12, floor - 14, 14, 2, '#8a5a40'); // Regal mit Käse und Beeren
    r(cx - 11, floor - 20, 8, 6, '#ffd24a'); r(cx - 9, floor - 18, 2, 2, '#c89a20');
    disc(cx - 1, floor - 17, 3, '#e8486a');
  } else {
    // Herbst: eine Maus schleppt Eicheln in den Vorrat
    const u = (T * 0.18) % 2, p = u < 1 ? u : 2 - u, x = 36 + p * 54, dir = u < 1 ? 1 : -1;
    const stock = 2 + (Math.floor(T * 0.09) % 8);
    for (let i = 0; i < stock; i++) acorn(cx + 10 + (i % 4) * 6, floor - 3 - Math.floor(i / 4) * 5);
    mouse(x, floor - 5, dir, 1, '#a8948c');
    if (u < 1) acorn(x + 12, floor - 6);
    mouse(cx - 26, floor - 6, 1, 0.75, '#d0beb4', Math.sin(T * 0.7) > 0.6);
    disc(cx - 36, floor - 2, 4, '#d8702a', 2); disc(cx + 1, floor - 1, 4, '#c8482a', 2);
  }
}

/* ---------- Maulwurf ---------- */
const DEN = [1128, 442];
const WAYS = [[DEN, [1106, 430], [1099, GY + 4]], [DEN, [1158, 428], [1178, GY + 4]]];
function mole(x, y, dir, dig = false) {
  disc(x, y, 10, '#43384f', 7.5);
  disc(x - dir * 2, y + 2, 6, '#5a4c66', 4);
  disc(x + dir * 8, y - 1, 5, '#43384f', 4.5);
  r(x + dir * 12 - 1, y - 2, 4, 3, '#f29aa6');
  r(x + dir * 8, y - 4, 2, 1, '#0e0810');
  const a = dig ? Math.round(Math.sin(T * 14) * 3) : 0; // Schaufelpfoten
  r(x + dir * 6 - 2, y + 4 + a, 5, 4, '#f4b0b4'); r(x + dir * 6 - 2, y + 7 + a, 1, 2, '#ffffff'); r(x + dir * 6 + 2, y + 7 + a, 1, 2, '#ffffff');
  r(x - dir * 6 - 2, y + 5 - a, 5, 3, '#f4b0b4');
}
function hill(x, h, s) {
  if (h < 1) return;
  for (let i = 0; i < h; i++) r(x - (h - i) - 6, GY - i, (h - i) * 2 + 12, 1, i % 3 ? '#6a4638' : '#82563e');
  for (let i = 0; i < h; i += 2) r(x - 5 + ((i * 7) % 11), GY - i, 2, 2, '#4a2e30');
  if (WX.snow > 0) r(x - 7, GY - h, 14, 3, '#eef4ff');
  else if (s === 'autumn') { r(x - 4, GY - h - 1, 5, 2, '#e2863a'); r(x + 5, GY - h + 3, 4, 2, '#b4503a'); }
}
function moleLife(s) {
  for (const way of WAYS) tunnel(way, 6, '#1c1020');
  disc(DEN[0], DEN[1], 30, '#1c1020', 17); disc(DEN[0], DEN[1] + 1, 26, '#4a2e30', 14);
  for (let i = 0; i < 26; i++) r(DEN[0] - 20 + (i * 7) % 34, DEN[1] + 10 - (i % 4), 6, 1, i % 3 ? '#b89a4a' : '#8a6c30');
  warm(DEN[0] - 22, DEN[1] - 10, 44, 22, 0.1);

  if (s === 'winter') {
    hill(1099, 3, s); hill(1178, 2, s);
    const b = Math.sin(T * 1.4) > 0 ? 1 : 0, x = DEN[0] - 2, y = DEN[1] + 3 - b;
    mole(x, y, 1);
    r(x + 7, y - 5, 4, 2, '#43384f'); r(x + 6, y - 4, 5, 1, '#0e0810'); // Augen zu
    r(x + 1, y - 10, 11, 4, '#e8486a'); r(x - 2, y - 12, 7, 4, '#e8486a'); disc(x - 4, y - 9, 2.5, '#ffffff'); // Zipfelmütze
    r(x - 14, y + 2, 20, 8, '#4a78c8'); r(x - 14, y + 2, 20, 2, '#8ab0ee');
    zzz(x + 10, y - 16);
    return;
  }
  // Runde: Pause im Bau, hinauf, buddeln und Erde werfen, zurück – abwechselnd links und rechts
  const period = s === 'autumn' ? 20 : 13, n = Math.floor(T / period), t = (T % period) / period;
  const side = n % 2, way = WAYS[side], top = way[2], full = s === 'summer' ? 17 : s === 'spring' ? 13 : 10;
  const up = t >= 0.45 && t < 0.75, grow = t < 0.45 ? 0.6 : up ? 0.6 + ((t - 0.45) / 0.3) * 0.4 : 1;
  hill(WAYS[1 - side][2][0], Math.round(full * 0.7), s);
  if (up) {
    const peek = Math.min(1, (t - 0.45) * 14, (0.75 - t) * 14);
    mole(top[0], GY - full * grow + 6 - peek * 9, side ? -1 : 1, true);
  }
  hill(top[0], Math.round(full * grow), s);
  if (up) {
    for (let i = 0; i < 12; i++) {
      const u = (T * 1.4 + i / 12) % 1, d = (i % 2 ? 1 : -1) * (6 + (i % 5) * 4);
      r(top[0] + d * u, GY - full - 4 - Math.sin(u * 3.14) * (14 + (i % 3) * 6) + u * 10, 3, 3, i % 3 ? '#82563e' : '#a87a52');
    }
  } else if (t < 0.25) {
    mole(DEN[0] + Math.sin(T * 1.2) * 5, DEN[1] + 4, Math.cos(T * 1.2) > 0 ? 1 : -1);
  } else {
    const climbing = t < 0.45, u = climbing ? (t - 0.25) / 0.2 : 1 - (t - 0.75) / 0.25;
    const [x, y] = along(way, u);
    mole(x, y, (climbing ? 1 : -1) * (side ? 1 : -1), true);
  }
}

export function underground() {
  const s = season();
  worm(s);
  mice(s);
  moleLife(s);
}
