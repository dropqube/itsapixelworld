/* Die Figur beim Klettern, Sitzen, Schlafen und Baden */
import { HX } from './constants';
import { disc, g, line, r } from './draw';
import { PAL, closed, drawHair, map, noPack, type Look } from './characters';
import { SWING, restTime, resting, seatPos, swingAngle, type Body } from './moves';
import { OY, T, cam } from './view';

/* ---------- Leiter: von hinten ---------- */
const HAIR = ['...ohhhhhhhhhhhhho', '...ohhhhhhhhhhhhho', '...oHhhhhhhhhhhhHo', '...oHhhhhhhhhhhhHo', '....oHHhhhhhhhHHo', '.....ooHHHHHHHoo'];
const BACK = [
  '....oojjjjjjjoo', '...ojjoooooojjJo', '...ojoyyyyyyojJo', '...ojoyyyyyyojJo', '...ojoyzyyzyojJo', '...ojoyyyyyyojJo', '...ojoYYYYYYojJo',
  '...ojoyyyyyyojJo', '...ojoYYYYYYojJo', '....ojoooooojJo', '....oJJJJJJJJJo', '....oPPPPPPPPPo',
];
const LEG = ['oppPo', 'oppPo', 'oppPo', 'oppPo', 'oppPo', 'offfo', 'offfo', 'ooooo'];

const PLAIN = ['....oojjjjjjjoo', ...Array(8).fill('...ojjjjjjjjjJo'), '....ojjjjjjjJo', '....oJJJJJJJJJo', '....oPPPPPPPPPo'];

export function drawClimbing(x: number, feet: number, look: Look) {
  const { pal } = look, d = look.kid ? 5 : 0, left = Math.round(x) - 10, y = Math.round(feet) - 46 + d, high = Math.floor(feet / 8) % 2 === 0;
  const back = look.pack ? BACK : PLAIN;
  // Beine abwechselnd auf den Sprossen
  map(LEG, left + 4, y + 33 - d - (high ? 5 : 0), pal); map(LEG, left + 10, y + 33 - d - (high ? 0 : 5), pal);
  r(left + 5, y + 32 - d, 9, 3, pal.p);
  map([...look.top!, ...HAIR], left, y + 2, pal);
  map(back.filter((_, j) => !d || j < 3 || j > 7), left, y + 16, pal);
  if (look.hair === 'long') map(['....ohhhhhhhhhho', '....ohhQhhhhhhho', '....ohhQhhhhhhho', '....oHhhhhhhhhHo', '....oHhhhhhhhhHo', '.....oHHHHHHHHo', '......oooooooo'], left, y + 15, pal);
  if (look.hair === 'tail') { r(left + 7, y + 14, 6, 10, pal.o); r(left + 8, y + 14, 4, 9, pal.h); r(left + 8, y + 13, 4, 2, '#ff5a8a'); }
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
const PACK = ['..oooo', '.oyyyyo', 'oyyyyyyo', 'oyzyyzyo', 'oyyyyyyo', 'oYYYYYYo', 'oyyyyyyo', 'oYYYYYYo', '.oooooo'];

/** Oberkörper im Sitzen: unten ist die Hüfte schon Teil der Beine */
function upperBody(left: number, seat: number, look: Look, dozing: boolean, breathe: number) {
  const { torso, arm, pal } = look, rows = torso.slice(0, torso.length - 2).map((row, j) => (look.pack ? noPack(row, j) : row)), top = seat - rows.length - 19 + 4 - breathe;
  const head = dozing || T % 4.1 > 3.95 ? closed(look.head) : look.head;
  map(head, left, top, pal);
  map(rows, left, top + 15, pal);
  if (look.hair) drawHair(look, left - 1, top, 0);
  map(arm.slice(0, look.kid ? 5 : 7), left + 8, top + 18, pal);
  return top;
}
export function drawSitting(x: number, look: Look, dozing = false) {
  const { pal } = look, bare = look.outfit === 'sommer', left = Math.round(x) - 11, breathe = Math.sin(T * 1.8 + x) > 0.6 ? 1 : 0;
  if (look.pack) map(PACK, HX + 62, 382, PAL);
  const legs = LAP.map((row, j) => (bare && j > 5 && j < 11 ? row.replace(/p/g, 's').replace(/P/g, 'S') : row)).filter((_, j) => !look.kid || j < 6 || j > 8);
  map(legs, left, 361, pal);
  const top = upperBody(left, 361, look, dozing, breathe), y = top + (look.kid ? 21 : 25);
  // Unterarm liegt auf dem Oberschenkel
  r(left + 10, y, 8, 5, pal.o); r(left + 10, y + 1, 5, 3, bare ? pal.s : pal.j); r(left + 15, y + 1, 3, 3, pal.s);
}

/* ---------- Schaukel ---------- */
const STRETCHED = ['.....oPPPpppppppppppppoo', '.....oPPPpppppppppppppoffo', '.....oPPPppppppppppppPoffo', '.....oPPPPPpppppppppPPoffo', '.....oooooooooooooooooofFo', '.......................ooo'];
const TUCKED = [
  '.....oPPPpppppppooo', '.....oPPPpppppppppo', '.....oPPPppppppppPo', '.....oPPPPPppppppPo', '.....oooooooooppPPo', '...........oppPPo', '..........oppPPo', '.........oppPPo', '........offfoo', '.......offfo', '.......offo', '........oo',
];
export function drawSwinging(look: Look) {
  const { pal } = look, a = swingAngle(), [sx, sy] = seatPos(), left = Math.round(sx) - 14, seat = Math.round(sy) - 5;
  const bare = look.outfit === 'sommer', skin = (rows: string[], from: number) => (bare ? rows.map((row) => row.slice(0, from) + row.slice(from).replace(/p/g, 's').replace(/P/g, 'S')) : rows);
  const legs = a > 0.12 ? skin(STRETCHED, 14) : a < -0.12 ? TUCKED.map((row, j) => (bare && j > 4 ? row.replace(/p/g, 's').replace(/P/g, 'S') : row)) : LAP.map((row, j) => (bare && j > 5 && j < 11 ? row.replace(/p/g, 's').replace(/P/g, 'S') : row)).filter((_, j) => j < 6 || j > 8);
  map(legs, left, seat, pal);
  const top = upperBody(left, seat, look, false, 0);
  // Seil vor dem Körper, die Hand hält es fest
  line(SWING.x, SWING.y, sx, sy, '#3a3448', 2);
  const y = top + (look.kid ? 17 : 19), u = (y - SWING.y) / (sy - SWING.y), hx = Math.round(SWING.x + (sx - SWING.x) * u);
  r(left + 9, y - 1, Math.max(4, hx - left - 6), 5, pal.o); r(left + 10, y, Math.max(2, hx - left - 10), 3, bare ? pal.s : pal.j); r(hx - 1, y - 1, 4, 5, pal.o); r(hx, y, 3, 3, pal.s);
}

/* ---------- Bett ---------- */
/** Kopf in Rückenlage: um 90° gedreht, der Scheitel zeigt zum Kopfteil */
const lying = (rows: string[], w: number) => Array.from({ length: w }, (_, j) => rows.map((row) => row[w - 1 - j] ?? '.').join(''));

/** bis zu zwei Personen teilen sich Bett und Decke */
export function drawSleeping(t: number, sleepers: { look: Look; slot: number }[]) {
  const breathe = Math.sin(T * 1.5) > 0 ? 1 : 0;
  for (const { look, slot } of [...sleepers].sort((a, b) => b.slot - a.slot)) {
    const x = HX + 51 + slot * 5, y = 247 - slot * 12;
    if (slot) { r(HX + 45, 240, 17, 16, '#5e6988'); r(HX + 46, 241, 15, 14, '#dfe6f5'); }
    if (look.hair) { r(x - 1, y + 9, 9, 9, look.pal.o); r(x, y + 10, 7, 7, look.pal.h); r(x + 1, y + 11, 2, 5, look.pal.H); }
    map(lying(closed(look.bareHead!).slice(3), 19), x, y, look.pal);
  }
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

export function drawBathing(t: number, look: Look) {
  const bob = Math.sin(T * 1.3) > 0 ? 1 : 0, x = HX + 316, y = 236 + bob, pal = look.pal, foam = Math.min(1, 0.35 + t * 0.4);
  map(T % 3.3 > 2.4 ? closed(look.bareHead!) : look.bareHead!, x, y, pal);
  // Kinder baden im Badeshirt
  map(look.kid ? SHOULDERS.map((row) => row.replace(/s/g, 'j').replace(/S/g, 'J')) : SHOULDERS, x, y + 15, pal);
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
  if (look.pack) map(PACK, HX + 286, 282, PAL);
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

/** Zeichen über einer Person: Schlafgeräusch und Seifenblasen */
export function cozyAir(b: Body, dozing: boolean) {
  const at = resting(b), t = restTime(b);
  if (dozing) {
    // im Sitzen eingenickt: ein kleines „zZ“
    const beat = (T + b.id * 0.9) % 3.2;
    for (let i = 0; i < 3; i++) {
      const age = beat - i * 0.6;
      if (age < 0) continue;
      g.globalAlpha = Math.min(1, age * 5, (3.2 - beat) * 2.5);
      letterZ(Math.round(b.x + 6 + i * 6 - cam), Math.round(326 - i * 5 + OY), 4 + i);
      g.globalAlpha = 1;
    }
  }
  // „ZzZzZ“ wie im Comic: große und kleine Buchstaben kommen nacheinander, dann von vorn
  if (at === 'bed' && b.slot === 0 && t > 0.8) {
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
