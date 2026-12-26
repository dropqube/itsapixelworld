/* Echter Nachthimmel: Mondphase nach Datum, Sternbilder und Sternschnuppen */
import { D, H } from '../state';
import { test } from '../data/extras';
import { g, r, line, disc } from './draw';
import { gv } from './surfaces';
import { W, OY, T, light } from './view';

/** 0 = Neumond, 0,25 = zunehmender Halbmond, 0,5 = Vollmond */
export function moonPhase(): number {
  const fixed: Record<string, number> = { new: 0, waxing: 0.18, half: 0.25, full: 0.5, waning: 0.82 };
  if (test.moon in fixed) return fixed[test.moon];
  const day = new Date(D.base.getFullYear(), D.base.getMonth(), D.base.getDate());
  const julian = (+day + (H % 24) * 36e5) / 864e5 + 2440587.5;
  return ((((julian - 2451550.1) / 29.530588853) % 1) + 1) % 1;
}

/** beleuchteter Teil zeilenweise, so wie man ihn von der Nordhalbkugel sieht */
export function drawMoon(cx: number, cy: number, fade: number) {
  const R = 15, p = moonPhase(), k = Math.cos(p * Math.PI * 2);
  cx = Math.round(cx); cy = Math.round(cy);
  g.globalAlpha = fade;
  disc(cx, cy, R, '#252e5c');
  for (let y = -R; y <= R; y++) {
    const w = Math.round(R * Math.sqrt(Math.max(0, 1 - (y * y) / (R * R + 0.5))));
    const from = p < 0.5 ? Math.round(w * k) : -w;
    const to = p < 0.5 ? w : Math.round(-w * k);
    if (to > from) r(cx + from, cy + y, to - from + 1, 1, '#e8eeff');
  }
  // Krater, nur auf der hellen Seite kräftig
  for (const [a, b, c] of [[-5, -3, 3], [4, 4, 4], [5, -6, 2], [-3, 7, 2]]) {
    const w = Math.sqrt(R * R - b * b), lit = p < 0.5 ? a > w * k : a < -w * k;
    disc(cx + a, cy + b, c, lit ? '#b4bee4' : '#2e3866');
  }
  g.globalAlpha = 1;
  const glowing = (1 - Math.cos(p * Math.PI * 2)) / 2;
  gv.globalAlpha = fade * glowing * 0.7; gv.fillStyle = '#dfe6ff'; gv.beginPath(); gv.arc(cx, cy, 20, 0, 7); gv.fill(); gv.globalAlpha = 1;
}

const DIPPER = [[0, 0], [16, 4], [30, 12], [44, 22], [46, 38], [68, 42], [70, 24]];
const ORION = [[0, 0], [30, 4], [12, 26], [18, 28], [24, 30], [4, 56], [34, 52]];

function constellation(points: number[][], x: number, y: number, links: number[][], alpha: number) {
  g.globalAlpha = alpha * 0.25;
  for (const [a, b] of links) line(x + points[a][0], y + points[a][1], x + points[b][0], y + points[b][1], '#bcd4ff');
  g.globalAlpha = alpha;
  for (const [px, py] of points) { r(x + px - 1, y + py, 3, 1, '#ffffff'); r(x + px, y + py - 1, 1, 3, '#ffffff'); }
  g.globalAlpha = 1;
}

let star: { x: number; y: number; start: number } | null = null;
let nextAt = 6;
let forced = false;
export const shootingStar = () => { forced = true; };

/** Perseiden im August, Geminiden im Dezember: dann fallen deutlich mehr */
const meteorShower = () => (D.base.getMonth() === 7 && D.base.getDate() >= 9 && D.base.getDate() <= 14) || (D.base.getMonth() === 11 && D.base.getDate() >= 12 && D.base.getDate() <= 15);

export function nightSky(grey: number) {
  const clear = (1 - light) * (1 - grey);
  if (clear > 0.35) {
    const m = D.base.getMonth();
    constellation(DIPPER, W * 0.16, OY * 0.4 + 34, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]], clear);
    if (m >= 10 || m <= 2) constellation(ORION, W * 0.74, OY * 0.4 + 40, [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6]], clear);
  }
  if (!star && (forced || (clear > 0.4 && T > nextAt))) {
    star = { x: W * (0.15 + Math.random() * 0.6), y: OY * 0.3 + 20 + Math.random() * 70, start: T };
    forced = false;
  }
  if (!star) return;
  const u = (T - star.start) / 0.9;
  if (u >= 1) {
    star = null;
    nextAt = T + (meteorShower() ? 2 + Math.random() * 4 : 14 + Math.random() * 30);
    return;
  }
  const x = star.x + u * 190, y = star.y + u * 70;
  for (let i = 0; i < 18; i++) {
    g.globalAlpha = (1 - i / 18) * (1 - u * u);
    r(x - i * 4, y - i * 1.5, i < 3 ? 3 : 2, i < 3 ? 2 : 1, i < 4 ? '#ffffff' : '#bcd4ff');
  }
  g.globalAlpha = 1;
  gv.fillStyle = '#ffffff'; gv.fillRect(x - 4, y - 3, 9, 8);
}
