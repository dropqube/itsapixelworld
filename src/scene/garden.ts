/* Wetterfolgen im Garten: Pfützen, Schneemann, Vogelhäuschen und Igel */
import { season } from '../state';
import { GY } from './constants';
import { g, rnd, r, disc, line, solid } from './draw';
import { T, light } from './view';
import { WX } from './weather';

/** 0 … 1: wie nass der Boden noch ist und wie weit der Schneemann steht */
let wet = 0, snowman = 0, last = 0;

function puddles() {
  if (WX.rain || wet <= 0.02) return; // bei Regen zeichnet die Szene Spiegel-Pfützen
  for (const [x, w] of [[24, 54], [190, 40], [282, 26], [842, 66], [1000, 30], [1110, 70]]) {
    const size = w * (0.3 + 0.7 * wet), left = x + (w - size) / 2;
    g.globalAlpha = 0.45 + 0.4 * wet;
    r(left + 3, GY, size - 6, 1, '#8fc4ee'); r(left, GY + 1, size, 3, '#3a6a9a'); r(left + 4, GY + 4, size - 8, 1, '#24486c');
    g.globalAlpha = 1;
    r(left + size * 0.25 + Math.sin(T * 1.5 + x) * 3, GY + 1, size * 0.2, 1, '#e4f4ff');
  }
}

function drawSnowman(x: number) {
  if (snowman <= 0.03) return;
  const s = Math.min(1, snowman), melted = WX.snow ? 0 : 1 - s;
  const low = 11 * (0.4 + 0.6 * s), mid = 8 * s, head = 6 * s;
  disc(x, GY - low * 0.8, low * (1 + melted * 0.5), '#dbe6fb', low * 0.85);
  if (s < 0.35) { r(x - 16, GY - 2, 32, 2, '#dbe6fb'); r(x + 10, GY - 3, 8, 2, '#f08a2a'); return; }
  const my = GY - low * 1.5 - mid * 0.6, hy = my - mid - head * 0.6;
  disc(x + melted * 3, my, mid, '#eaf1ff'); disc(x + melted * 6, hy, head, '#ffffff');
  const hx = x + melted * 6;
  r(hx - 3, hy - 2, 2, 2, '#202434'); r(hx + 2, hy - 2, 2, 2, '#202434'); r(hx + 1, hy + 1, 7 * s, 2, '#f08a2a');
  for (let i = 0; i < 3; i++) r(x - 1 + melted * 3, my - 4 + i * 4, 2, 2, '#2a3050');
  line(x - mid, my, x - mid - 9, my - 6, '#6a4630', 2); line(x + mid, my, x + mid + 9, my - 7, '#6a4630', 2);
  if (s > 0.75) {
    r(hx - 6, hy - head - 1, 13, 2, '#2a2434'); r(hx - 4, hy - head - 8, 9, 7, '#2a2434'); r(hx - 4, hy - head - 3, 9, 2, '#c4485a');
    r(x - mid * 0.8, my - mid + 1, mid * 1.6, 3, '#e8486a'); r(x + 3, my - mid + 3, 3, 8, '#e8486a');
  }
}

/** Kohlmeise in drei Haltungen: sitzt, pickt, flattert */
function bird(x: number, y: number, dir: number, pose: number, belly: string) {
  const down = pose === 1 ? 2 : 0;
  disc(x, y - 3, 4, belly, 3);
  r(x - 3, y - 6, 6, 3, '#4a5a7a');
  disc(x + dir * 3, y - 6 + down, 2.4, '#22283c'); r(x + dir * 3 - 1, y - 6 + down, 2, 2, '#ffffff');
  r(x + dir * 6 - (dir < 0 ? 1 : 0), y - 5 + down, 2, 1, '#f2b84a');
  r(x - dir * 6 - 1, y - 6, 3, 2, '#2a3454');
  if (pose === 2) r(x - 3, y - 9 + (Math.sin(T * 30) > 0 ? 5 : 0), 5, 2, '#6a7aa0');
  else { r(x - 1, y, 1, 2, '#3a2a2a'); r(x + 2, y, 1, 2, '#3a2a2a'); }
}

function feeder(x: number, hungry: boolean) {
  r(x - 1, GY - 34, 3, 34, '#7a5640');
  solid(x - 13, GY - 36, 27, 3, '#a8764c');
  r(x - 10, GY - 50, 2, 14, '#8a5a40'); r(x + 9, GY - 50, 2, 14, '#8a5a40');
  for (let i = 0; i < 8; i++) r(x - 15 + i * 2, GY - 51 - i, 31 - i * 4, 1, WX.snow ? '#eef4ff' : i < 2 ? '#96364e' : '#c4505a');
  for (let i = 0; i < 12; i++) r(x - 9 + rnd(i, 201) * 18, GY - 38 - (i % 2), 2, 2, i % 3 ? '#e0b050' : '#8a6a3a');
  r(x + 4, GY - 46, 4, 7, '#e8d8a0'); // Meisenknödel
  if (!hungry) return;
  if (light < 0.3) { bird(x - 4, GY - 37, 1, 0, '#d8b840'); return; } // nachts schläft eine
  // zwei picken am Futter, eine fliegt an und ab
  bird(x - 7, GY - 37, 1, Math.sin(T * 5) > 0.3 ? 1 : 0, '#f2cc40');
  bird(x + 7, GY - 37, -1, Math.sin(T * 4 + 2) > 0.5 ? 1 : 0, '#e8865a');
  const u = (T * 0.16) % 1;
  if (u < 0.3) { const k = u / 0.3; bird(x + 70 - k * 68, GY - 90 + k * 36 + Math.sin(k * 12) * 4, -1, 2, '#f2cc40'); }
  else if (u < 0.75) bird(x, GY - 58, -1, 0, '#f2cc40');
  else { const k = (u - 0.75) / 0.25; bird(x - k * 70, GY - 58 - k * 40, -1, 2, '#f2cc40'); }
  bird(x - 18 + Math.round(Math.sin(T * 0.7) * 4), GY - 2, 1, Math.sin(T * 6) > 0 ? 1 : 0, '#c89a6a');
}

function hedgehog(s: string) {
  const sleeping = s === 'winter';
  // Laubhaufen (Herbst und Winter)
  if (s === 'autumn' || sleeping) {
    for (let i = 0; i < 70; i++) {
      const a = rnd(i, 211) * 2 - 1, x = 68 + a * 15, y = GY - rnd(i, 212) * (1 - a * a) * 13;
      r(x, y - 2, 4, 2, ['#e2863a', '#c4483a', '#f2b84a', '#8a5a32'][i % 4]);
    }
    if (WX.snow) { disc(68, GY - 11, 11, '#eef4ff', 4); }
  }
  if (!sleeping && s !== 'autumn' && light > 0.35) return; // im Frühling und Sommer nachtaktiv
  let x = 70, dir = 1, step = 0;
  if (!sleeping) {
    const u = (T * 0.035) % 2, forward = u < 1, k = forward ? u : 2 - u;
    const pause = Math.sin(T * 0.9) > 0.6;
    x = 38 + k * 66; dir = forward ? 1 : -1; step = pause ? 0 : Math.floor(T * 6) % 2;
  }
  const y = GY - (sleeping ? 3 : 1), breathe = sleeping && Math.sin(T * 1.4) > 0.2 ? 1 : 0;
  disc(x, y - 5, 9, '#6a4a3a', 6 + breathe);
  for (let i = 0; i < 26; i++) { const a = Math.PI * (0.05 + (i / 26) * 0.9); line(x + Math.cos(a) * 6, y - 5 - Math.sin(a) * 4, x + Math.cos(a) * 11 - dir, y - 5 - Math.sin(a) * (9 + breathe), i % 2 ? '#8a6a50' : '#4a3228'); }
  disc(x + dir * 9, y - 3, 4, '#d8b090', 3);
  r(x + dir * 13 - 1, y - 3, 2, 2, '#241820');
  if (sleeping) {
    r(x + dir * 9 - 1, y - 4, 3, 1, '#241820');
    for (let i = 0; i < 3; i++) { const u = (i / 3 + T * 0.25) % 1; if (u < 0.85) { const zx = x + 12 + u * 9, zy = y - 14 - u * 18; r(zx, zy, 3, 1, '#ffffff'); r(zx + 1, zy + 1, 1, 1, '#ffffff'); r(zx, zy + 2, 3, 1, '#ffffff'); } }
  } else {
    r(x + dir * 9, y - 4, 2, 2, '#241820');
    r(x - 5 + step * 2, y - 1, 3, 2, '#3a2a26'); r(x + 4 - step * 2, y - 1, 3, 2, '#3a2a26');
  }
}

export function garden() {
  const dt = Math.min(0.1, Math.max(0, T - last));
  last = T;
  wet = WX.rain ? 1 : Math.max(0, wet - dt / 180);
  snowman = WX.snow ? Math.min(1, snowman + dt / 6) : Math.max(0, snowman - dt / ((WX.temp ?? 5) > 1 ? 90 : 600));
  const s = season();
  const cold = !!WX.snow || (WX.temp !== null && WX.temp < 1);
  puddles();
  if (s === 'winter' || cold) feeder(1116, cold);
  drawSnowman(1184);
  hedgehog(s);
}
