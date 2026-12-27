/* Die Figur beim Klettern, Sitzen, Schlafen und Baden */
import { HX } from './constants';
import { disc, g, r } from './draw';
import { BARE, LOOKS, PAL, closed, map, type Outfit } from './characters';
import { resting, restTime } from './moves';
import { OY, T, cam } from './view';
import { ext } from '../data/extras';

/* ---------- Leiter: von hinten ---------- */
const HAIR = ['...ohhhhhhhhhhhhho', '...ohhhhhhhhhhhhho', '...oHhhhhhhhhhhhHo', '...oHhhhhhhhhhhhHo', '....oHHhhhhhhhHHo', '.....ooHHHHHHHoo'];
const TOP: Record<Outfit, string[]> = {
  winter: LOOKS.winter.head.slice(0, 8),
  mild: [...LOOKS.mild.head.slice(0, 7), '...ohhhhhhhhhhhhho'],
  sommer: ['', '', '', '......ooooooooo', '.....occccccccCo', '....occccccccccCo', '...occcccccccccccCo', '...oDDDDDDDDDDDDDo'],
};
const BACK = [
  '....oojjjjjjjoo', '...ojjoooooojjJo', '...ojoyyyyyyojJo', '...ojoyyyyyyojJo', '...ojoyzyyzyojJo', '...ojoyyyyyyojJo', '...ojoYYYYYYojJo',
  '...ojoyyyyyyojJo', '...ojoYYYYYYojJo', '....ojoooooojJo', '....oJJJJJJJJJo', '....oPPPPPPPPPo',
];
const LEG = ['oppPo', 'oppPo', 'oppPo', 'oppPo', 'oppPo', 'offfo', 'offfo', 'ooooo'];

export function drawClimbing(x: number, feet: number, look: Outfit) {
  const { pal } = LOOKS[look], left = Math.round(x) - 10, y = Math.round(feet) - 46, high = Math.floor(feet / 8) % 2 === 0;
  // Beine abwechselnd auf den Sprossen
  map(LEG, left + 4, y + 33 - (high ? 5 : 0), pal); map(LEG, left + 10, y + 33 - (high ? 0 : 5), pal);
  r(left + 5, y + 32, 9, 3, pal.p);
  map([...TOP[look], ...HAIR], left, y + 2, pal);
  map(BACK, left, y + 16, pal);
  // Arme greifen neben dem Kopf nach oben
  for (const [ax, up] of [[1, high], [15, !high]] as [number, boolean][]) {
    const top = y + (up ? 4 : 11);
    r(left + ax - 1, top - 1, 5, y + 24 - top, pal.o); r(left + ax, top, 3, 3, pal.s); r(left + ax, top + 3, 3, y + 19 - top, pal.j); r(left + ax + 2, top + 3, 1, y + 19 - top, pal.J);
  }
}

/* ---------- Sofa ---------- */
const LAP = [
  '.....oPPPpppppppppooo', '.....oPPPppppppppppppo', '.....oPPPpppppppppppPpo', '.....oPPPPPpppppppppPpo', '.....ooooooooooooppPPpo',
  '...............oPppPPpo', '...............oPppoPpo', '...............oPppoPpo', '...............oPppoPpo', '...............oPppoPpo', '...............oPppoPpo',
  '...............offfooffo', '...............offFFoffo', '...............offffffffo', '...............oooooooooo',
];
/** ohne Rucksack: der steht neben dem Sofa */
const noPack = (row: string, j: number) => (j < 2 ? row : j === 2 ? row.replace(/^\.\.ooo/, '....o') : row.replace(/^\.[.o][oyY]+(?=[jJ])/, (m) => ' '.repeat(m.length - 1).replaceAll(' ', '.') + 'o'));
const PACK = ['..oooo', '.oyyyyo', 'oyyyyyyo', 'oyzyyzyo', 'oyyyyyyo', 'oYYYYYYo', 'oyyyyyyo', 'oYYYYYYo', '.oooooo'];

export function drawSitting(x: number, look: Outfit) {
  const { head, torso, arm, pal } = LOOKS[look], left = Math.round(x) - 11;
  const breathe = Math.sin(T * 1.8) > 0.6 ? 1 : 0, top = 329 - breathe;
  map(PACK, HX + 62, 382, PAL);
  const legs = look === 'sommer' ? LAP.map((row, j) => (j > 5 && j < 11 ? row.replace(/p/g, 's').replace(/P/g, 'S') : row)) : LAP;
  map(legs, left, 361, pal);
  map(T % 4.1 > 3.95 ? closed(head) : head, left, top, pal);
  map(torso.slice(0, 13).map(noPack), left, top + 15, pal);
  // Unterarm liegt auf dem Oberschenkel
  map(arm.slice(0, 7), left + 8, top + 18, pal);
  r(left + 10, top + 25, 8, 5, pal.o); r(left + 10, top + 26, 5, 3, look === 'sommer' ? pal.s : pal.j); r(left + 15, top + 26, 3, 3, pal.s);
}

/* ---------- Bett ---------- */
/** Kopf in Rückenlage: um 90° gedreht, der Scheitel zeigt zum Kopfteil */
const lying = (rows: string[], w: number) => Array.from({ length: w }, (_, j) => rows.map((row) => row[w - 1 - j] ?? '.').join(''));
const SLEEPER = lying(closed(BARE).slice(3), 19);

export function drawSleeping(t: number) {
  const breathe = Math.sin(T * 1.5) > 0 ? 1 : 0;
  map(SLEEPER, HX + 51, 247, PAL);
  // Decke wölbt sich über dem Körper und hebt sich beim Atmen
  const height = (i: number) => Math.round((i < 6 ? 8 + i * 0.8 : i > 42 ? 12 - (i - 42) * 1.2 : 11 + Math.sin(i * 0.22) * 1.5) * Math.min(1, t * 3)) + breathe;
  const patch = ['#f08fae', '#8a8ae0', '#f2c14e', '#6fc0bd'];
  for (let i = 0; i < 49; i++) {
    const h = height(i), x = HX + 63 + i, y = 265 - h;
    r(x, y - 1, 1, 1, '#5a2440'); r(x, y, 1, 277 - y, '#d96a8c');
    if (i < 5) { r(x, y, 1, 277 - y, i ? '#f6f0e4' : '#d8d4c8'); continue; }
    const c = Math.floor((i - 5) / 8), inside = (i - 5) % 8 < 7;
    if (inside) for (let k = 0, yy = y + 2; yy < 275; yy += 6, k++) r(x, yy, 1, Math.min(5, 276 - yy), (c + k) % 2 ? '#d96a8c' : patch[(c * 3 + k) % 4]);
    r(x, y, 1, 1, '#ff9ab8');
  }
}

/* ---------- Badewanne ---------- */
const SHOULDERS = ['......ossssso', '....oosssssssoo', '...osssssssssssso', '..ossssssssssssSso', '..osssssssssssSsso', '..osSssssssssSssSo'];

export function drawBathing(t: number, look: Outfit) {
  const bob = Math.sin(T * 1.3) > 0 ? 1 : 0, x = HX + 316, y = 236 + bob, pal = LOOKS[look].pal, foam = Math.min(1, 0.35 + t * 0.4);
  map(T % 3.3 > 2.4 ? closed(BARE) : BARE, x, y, PAL);
  map(SHOULDERS, x, y + 15, PAL);
  // Knie schaut aus dem Schaum
  disc(HX + 361, 254 + bob, 4, PAL.o, 5); disc(HX + 361, 255 + bob, 3, PAL.s, 5); r(HX + 361, 251 + bob, 2, 2, '#ffe0c4');
  // Schaumkrone auf dem Kopf
  for (const [dx, dy, s] of [[6, 4, 3], [10, 2, 4], [14, 4, 3], [9, -1, 2]]) disc(x + dx, y + dy, s * foam, dx % 4 ? '#e4f4ff' : '#ffffff');
  // Schaumberg am Rand, wächst nach dem Einsteigen
  for (let i = 0; i < 26; i++) {
    const fx = HX + 311 + i * 2.5, puff = Math.sin(i * 2.3) * 1.5 + Math.sin(T * 1.1 + i) * 0.6;
    if (Math.abs(fx - (HX + 345)) < 8) continue; // Platz für die Ente
    disc(fx, 259 - foam * (2.5 + puff), 2 + foam * (1.6 + (i % 3) * 0.7), i % 3 ? '#ffffff' : '#d8ecff');
  }
  r(HX + 306, 260, 72, 4, '#ffffff'); r(HX + 306, 263, 72, 1, '#b8c4dc');
  for (const [dx, h] of [[318, 5], [336, 3], [358, 6]]) { const l = Math.round(h * foam); r(HX + dx, 262, 4, l, '#ffffff'); r(HX + dx + 1, 262 + l, 2, 1, '#d8ecff'); }
  // Kleider und Rucksack liegen auf dem Boden
  map(PACK, HX + 286, 282, PAL);
  r(HX + 295, 287, 13, 5, pal.o); r(HX + 296, 288, 11, 2, pal.j); r(HX + 296, 290, 11, 1, pal.p);
}

/* ---------- darüber, unbeleuchtet: „zZz“ und Seifenblasen ---------- */
function letterZ(x: number, y: number, s: number) {
  const w = s > 7 ? 2 : 1;
  const draw = (o: number, c: string) => {
    r(x - o, y - o, s + 2 * o, w + 2 * o, c);
    for (let i = 0; i < s; i++) r(x + s - w - i * (s - w) / (s - 1) - o, y + i - o, w + 2 * o, 1 + 2 * o, c);
    r(x - o, y + s - w - o, s + 2 * o, w + 2 * o, c);
  };
  draw(1, '#241830'); draw(0, '#ffffff');
}
function bubble(x: number, y: number, s: number) {
  g.globalAlpha = 0.28; disc(x, y, s, '#bfe8ff'); g.globalAlpha = 0.95;
  for (let a = 0; a < 6.28; a += 0.8 / s) r(x + Math.round(Math.cos(a) * s), y + Math.round(Math.sin(a) * s), 1, 1, a < 2 ? '#ff9ad8' : a < 4 ? '#8ae8ff' : '#ffffff');
  if (s > 2) r(x - s / 2, y - s / 2, 2, 1, '#ffffff');
  g.globalAlpha = 1;
}

export function cozyAir() {
  if (!ext().home) return;
  const at = resting(), t = restTime();
  // „ZzZzZ“ wie im Comic: große und kleine Buchstaben kommen nacheinander, dann von vorn
  if (at === 'bed' && t > 0.8) {
    const beat = (t - 0.8) % 4.6;
    for (let i = 0; i < 5; i++) {
      const age = beat - i * 0.5;
      if (age < 0) continue;
      const big = i % 2 === 0, size = big ? 9 + i / 2 : 6 + (i > 2 ? 1 : 0);
      g.globalAlpha = Math.min(1, age * 5, (4.6 - beat) * 2.5);
      letterZ(Math.round(HX + 64 + i * 13 - cam), Math.round(238 - i * 5.5 + (big ? 0 : 4) - Math.min(1, age) * 3 + Math.sin(T * 2 + i) * 1.2 + OY), Math.round(size));
      g.globalAlpha = 1;
    }
  }
  if (at === 'bath') for (let i = 0; i < 13; i++) {
    const age = t - i * 0.33;
    if (age < 0) continue;
    const life = age / (3.2 + (i % 4) * 0.5), u = life % 1, s = 1 + (i % 4);
    const x = HX + 314 + ((i * 37 + Math.floor(life) * 23) % 58) + Math.sin(T * 1.6 + i * 2) * 5 - cam, y = 252 - u * (30 + (i % 5) * 3) + OY;
    if (u < 0.94) bubble(Math.round(x), Math.round(y), s);
    else for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) r(x + dx * (s + 1), y + dy * (s + 1), 1, 1, '#ffffff'); // geplatzt
  }
}
