/* Pixelbilder für Tiere, Jahreszeiten und Tätigkeiten. Vogel, Igel und Schneemann folgen dem 2D-Garten (src/scene/garden.ts). */
import { disc, line, poly, r, rnd } from './aus2d/draw';
import { FIG_H, FIG_W, closed, drawCatFrame, drawFigureFrame, lookOf, map, type Look, type Outfit } from './aus2d/characters';
import { rear, type Atlas, type Sprite } from './art';
import type { House } from './spec';

const RABBIT = { o: '#2e2028', k: '#a88468', K: '#86644e', w: '#f4ead8', B: '#e8a8a0', e: '#1c1418', n: '#e88a90' }, GREY = { ...RABBIT, k: '#a0a0ac', K: '#7c7c8a' };
const SIT = ['........oo.oo', '.......oBooBo', '.......oBooBo', '.......okookoo', '......okkkkkko', '......okkkekko', '..ooookkkkkkkno', '.okkkkkkkkkwwo', 'okkKkkkkkkwwo', 'wokKKkkkkkwwo', 'wwokKkkkkkkwo', '.ookkkkookkko', '..oooooo.oooo'];
const HOP = ['.........ooo', '.......ooBBko', '......oBBokkkoo', '..oooookkkkkekko', '.okkkkkkkkkkkkno', 'wokKkkkkkkkwwoo', 'wwokKkkkkkwwo', '.okkkoooookko', 'okkoo....okko', 'ooo.......ooo'];
const NIBBLE = ['.........oo', '........oBooo', '..oooo..oBoBBo', '.okkkkooookkko', 'okkKkkkkkkkkkko', 'okKKkkkkkkkekko', 'wokKkkkkkkkkkno', 'wwokkkookkkwwo', '.oooooo.ooooo'];
const DUCK = { o: '#20202c', g: '#2f8a5a', e: '#101018', y: '#f2b84a', w: '#f4f7ff', k: '#8a5a40', b: '#b8bcc8' };
const SWIM = ['..........ooo', '.........ogggo', '.........oggego', '.........ogggyyo', 'oo.......owwwoo', 'oboooooookkko', 'obbkkbbbkkkko', '.obbbbbbbkkko', '..obbbbbbbbo'], DOZE = ['', '', '', '', 'oo....oooo', 'obooooggggoo', 'obbkkbgggokko', '.obbbbbyykkko', '..obbbbbbbbo'];
const OWL = ['.o......o', '.oooooooo', 'okwwkkwwko', 'okwewwewko', 'okkwyywkko', 'oKkkkkkkKo', 'oKkwkwkkKo', 'oKkkwkwkKo', '.oKkkkkKo', '..oyooyo'], OWLP = { o: '#2a1c24', k: '#9a7450', K: '#6e4e38', w: '#f4e6cc', e: '#1c1418', y: '#f2b84a' };

/** Kohlmeise wie im 2D-Garten: sitzt 0, pickt 1, Flügel oben 2, Flügel unten 3 */
const bird = (pose: number, belly: string) => { const x = 8, y = 10, d = pose === 1 ? 2 : 0; disc(x, y - 3, 4, belly, 3); r(x - 3, y - 6, 6, 3, '#4a5a7a'); disc(x + 3, y - 6 + d, 2.4, '#22283c'); r(x + 2, y - 6 + d, 2, 2, '#ffffff'); r(x + 6, y - 5 + d, 2, 1, '#f2b84a'); r(x - 7, y - 6, 3, 2, '#2a3454'); if (pose > 1) r(x - 3, y - 9 + (pose === 3 ? 5 : 0), 5, 2, '#6a7aa0'); else { r(x - 1, y, 1, 2, '#3a2a2a'); r(x + 2, y, 1, 2, '#3a2a2a'); } };
/** Igel: läuft 0/1, eingerollt 2 */
const hedgehog = (f: number) => {
  const x = 10, y = 11; disc(x, y - 4, 7, '#6a4a3a', 5);
  for (let i = 0; i < 22; i++) { const a = f === 2 ? (i / 22) * 6.28 : Math.PI * (0.05 + (i / 22) * 0.9); line(x + Math.cos(a) * 5, y - 4 - Math.sin(a) * 3, x + Math.cos(a) * 8.5, y - 4 - Math.sin(a) * (f === 2 ? 5.5 : 7), i % 2 ? '#8a6a50' : '#4a3228'); }
  if (f === 2) return; disc(x + 7, y - 2, 3, '#d8b090', 2); r(x + 10, y - 2, 2, 1, '#241820'); r(x + 7, y - 3, 1, 1, '#241820'); r(x - 4 + f * 2, y, 3, 1, '#3a2a26'); r(x + 3 - f * 2, y, 3, 1, '#3a2a26');
};
/** Erdhügel in sieben Größen */
const mound = (k: number, snow: boolean) => { const w = 4 + k * 1.2, h = 1.5 + k * 1.5; for (let j = 0; j < h; j++) { const u = j / h, q = Math.round(w * Math.sqrt(1 - u * u)); r(11 - q - 1, 12 - j, q * 2 + 2, 1, '#2f1f22'); r(11 - q, 12 - j, q * 2, 1, u > 0.6 ? '#8a6050' : '#6a463e'); } for (let i = 0; i < k * 4; i++) r(11 + (rnd(i, 61) - 0.5) * w * 1.5, 12 - rnd(i, 62) * h * 0.75, 2, 1, i % 3 ? '#9a7060' : '#4d3038'); if (snow && k < 3) r(11 - w * 0.6, 12 - h, w * 1.2, 1, '#eef4ff'); };
const COLS = ['#e2863a', '#c4483a', '#f2b84a', '#8a5a32'];
const letterZ = (x: number, y: number, s: number) => { for (const [o, c] of [[1, '#241830'], [0, '#ffffff']] as const) { r(x - o, y - o, s + 2 * o, 1 + 2 * o, c); for (let i = 0; i < s; i++) r(x + s - 1 - i - o, y + i - o, 1 + 2 * o, 1 + 2 * o, c); r(x - o, y + s - 1 - o, s + 2 * o, 1 + 2 * o, c); } };
const soap = (n: number, w: number, y: number) => { for (let i = 0; i < n; i++) disc(2 + rnd(i, 81) * (w - 4), y + rnd(i, 82) * 3, 2 + rnd(i, 83) * 2, i % 3 ? '#ffffff' : '#d8ecff'); };

/** Obst: ganz 0, angebissen 1, halb 2, Rest 3, unreif 4 */
const FRUIT_ART: Record<string, [string[], Record<string, string>, string[]]> = {
  apple: [['....oL..', '.ooosoo.', 'oRRRRRRo', 'oRwRRRRo', 'oRRRRRDo', 'oRRRRRDo', '.oRRDDo.', '..oooo..'], { R: '#ea3a3c', w: '#ffd8cc', D: '#b4203a' }, ['....s...', '.ooosoo.', '.oRffRo.', '..offo..', '..oppo..', '..offo..', '.oRffDo.', '..oooo..']],
  pear: [['...ss...', '..oRRo..', '..oRRo..', '.oRRRDo.', 'oRwRRRDo', 'oRwRRRDo', 'oRRRRDDo', '.oooooo.'], { R: '#ecd23c', w: '#fffbd0', D: '#b8902a' }, ['....s...', '...oso..', '...oo...', '...oo...', '..offo..', '..oppo..', '.oRffDo.', '..oooo..']],
  plum: [['....s...', '..oosoo.', '.oRRDRRo', 'oRwRDRRo', 'oRRRDRRo', 'oRRRDRDo', '.oRRDDo.', '..oooo..'], { R: '#7a4ac0', w: '#d4b8ff', D: '#50308c' }, ['', '', '', '...oo...', '..oppo..', '..oppo..', '...oo...', '']],
  cherry: [['....sL..', '...s.s..', '..s..s..', '.oo..oo.', 'oRRooRRo', 'owRRowRo', 'oRDooRDo', '.oo..oo.'], { R: '#d81c40', w: '#ffc0cc', D: '#8c1030' }, ['....s...', '...s.s..', '..s..s..', '.s....s.', '.p....p.', '', '', '']],
};
const fruitArt = (n: string, k: number) => { const [whole, c, core] = FRUIT_ART[n], pal = { o: '#2a1420', s: '#6a4a30', L: '#5cc060', f: '#fff0c8', p: '#8a5a38', ...c, ...(k === 4 ? { R: '#8cc050', w: '#c8e890', D: '#5c9040' } : {}) }; map(k === 3 ? core : n === 'cherry' && k && k < 4 ? whole.map((q, j) => (j < 3 ? q : q.slice(0, 4))) : whole, 0, 1, pal); if ((k === 1 || k === 2) && n !== 'cherry') { disc(6.5, 4.5, k === 1 ? 2 : 3, '#fff0c8'); r(8 - k * 1, 3, k, 4, '#f0d8a0'); } };

/** Farben der Fundstücke, wie in 2D */
const GEMS = [['#4fbf5a', '#c8ff9a'], ['#f4a8a0', '#fff0e0'], ['#8a4a2a', '#e0a060'], ['#8ad0ff', '#ffffff'], ['#e07aff', '#8affd0'], ['#ffe27a', '#ffffff'], ['#d8a83a', '#fff0a0'], ['#4a7ae0', '#c8e0ff'], ['#c89a40', '#ffe8a0'], ['#e8486a', '#ffc0d0']];
/* Hund: Pixelkarten aus der 2D-Version, src/scene/pet.ts (MIT) */
const DOG: Record<string, string> = { o: '#2a1a16', k: '#c98a4a', K: '#8a5630', w: '#f6ead6', n: '#241830', e: '#241830', r: '#e8486a' };
const DOG_BODY = ['...............oooo', '..............okkkko', '.............oKKkkekoo', '.............oKKkkkkwno', '.............oKKkkkwwwo', '..ooooooooooooKokkwwoo',  '.okkkkkkkkkkkkorrrro', '.okkkkkkkkkkkkkkwwo', '.okkkkkkkkkkkkkwwwo', '.oKkkkkkkkkkkkkwwo', '.oKKkwwwwwwwkkkkoo',];
const DOG_LEGS = [['..okkoooooookkko', '...okko...okko', '...okko...okko', '....okko.okko', '....owwo.owwo', '....oooo.oooo'], ['..okkoooooookkko', '.okko.......okko', '.okko........okko', 'okko.........okko', 'owwo..........owwo', 'oooo..........oooo']];
const DOG_SIT = ['.......oooo', '......okkkko', '.....oKKkkekoo', '.....oKKkkkkwno', '.....oKKkkkwwwo', '......oKokkwwoo', '.....okorrrro', '....okkkkkwwo', '...okkkkkkwwo',  '..okkkkkkkwwo', '..okkkkkkkkwo', '.oKkkkkkkkkko', '.oKKkkkkokkko', '.oKKkkkkokkko', '.oKKkkkookkko', '.oowwwwoowwwo', '..ooooooooooo',];
const DOG_SLEEP = ['....oooooooooo..ooo', '..ookkkkkkkkkkookkko', '.okkkkkkkkkkkkoKKkkkoo', 'okkkkkkkkkkkkkoKKooowno', 'oKkkkkkkkkkkkwoKKkkwwwo', 'oKKkkkwwwwwwwwwookwwwo', '.oowwoooooowwooooooo'];
const CAT_WALK = ['................o..o', '...............okooko', '.oo............okkkkko', 'okko...........okekkek', '.oko..oooooooooookkknko', '.okooookkkkkkkkkkokwwo', '..okkkkkKkkKkkKkkkkoo', '...okkkkKkkKkkKkkkwo', '...okkkkkkkkkkkkkkwo', '...okkkkkkkkkkkkkko'];
const CAT_LEGS = [['....oko.ooooooo.oko', '....oko........oko', '....owo........owo'], ['...oko.okooooko.oko', '..oko...oko.oko..oko', '..owo...owo.owo..owo']];
const CAT_COL = { o: '#1a1222', k: '#3e2e42', K: '#5e4866', w: '#ecdccc', n: '#ee90a0', e: '#c8f070' };
const LIGHTS = ['#ff5a5a', '#ffd24a', '#4affa0', '#5ab4ff', '#ff7ad0'];
const ART: Record<string, [number, number, (k: number) => void]> = {
  rabbit: [17, 13, (k) => map([SIT, HOP, NIBBLE][k % 3], 0, 13 - [13, 10, 9][k % 3], k > 2 ? GREY : RABBIT)],
  bird: [18, 13, (k) => bird(k % 4, ['#f2cc40', '#e8865a', '#c89a6a', '#8ab4e8'][Math.floor(k / 4)])],
  chicks: [18, 9, (k) => { for (let i = 0; i < 3; i++) { const up = (k >> i) & 1; disc(4 + i * 5, 6 - up, 2, '#c8a070'); r(3 + i * 5, 3 - up, 3, up ? 2 : 1, '#f2903a'); r(3 + i * 5, 5 - up, 1, 1, '#241820'); } }],
  nest: [24, 9, () => { disc(12, 5, 11, '#6a4a30', 4); disc(12, 3, 8, '#3a261c', 2); for (let i = 0; i < 26; i++) { const x = 1 + rnd(i, 1) * 19; line(x, 3 + rnd(i, 2) * 5, x + 4, 3 + rnd(i, 3) * 5, i % 2 ? '#a07848' : '#c8a060'); } }],
  hedgehog: [23, 13, hedgehog],
  duck: [16, 9, (k) => map(k ? DOZE : SWIM, 0, 0, DUCK)],
  frog: [11, 10, (k) => { if (k === 2) { r(1, 3, 9, 3, '#1f4a30'); r(2, 2, 7, 3, '#4fb04a'); r(0, 6, 3, 2, '#3a8a40'); r(8, 6, 3, 2, '#3a8a40'); r(7, 0, 2, 2, '#ffffff'); r(8, 0, 1, 1, '#141a24'); return; } r(1, 4, 9, 6, '#1f4a30'); r(2, 3, 7, 6, '#4fb04a'); r(3, 6, 5, 3, k ? '#fff2a0' : '#b8e08a'); if (k) r(3, 5, 6, 4, '#fff2a0'); r(2, 1, 2, 3, '#4fb04a'); r(7, 1, 2, 3, '#4fb04a'); r(2, 1, 2, 2, '#ffffff'); r(7, 1, 2, 2, '#ffffff'); r(3, 2, 1, 1, '#141a24'); r(8, 2, 1, 1, '#141a24'); r(1, 9, 3, 1, '#7fd060'); r(7, 9, 3, 1, '#7fd060'); }],
  bee: [5, 4, (k) => { r(0, 2, 4, 2, '#ffc233'); r(1, 2, 1, 2, '#2a1c2c'); r(3, 2, 1, 2, '#2a1c2c'); r(1, k ? 0 : 1, 2, 1, '#e8f4ff'); }],
  owleyes: [11, 11, () => map(OWL.map((q) => q.replace(/[^we]/g, '.')), 0, 1, OWLP)],
  owl: [11, 11, (k) => map(k ? OWL.map((q, j) => (j === 3 ? q.replace(/[we]/g, 'k') : q)) : OWL, 0, 1, OWLP)],
  butterfly: [8, 6, (k) => { const c = ['#ffd23f', '#ff90a8', '#8fd4f4', '#ff8a3a', '#c48cff', '#ffffff'][k >> 1]; if (k & 1) { r(3, 0, 2, 5, c); r(3, 1, 1, 4, '#241830'); } else { r(0, 0, 3, 3, c); r(5, 0, 3, 3, c); r(1, 3, 2, 2, c); r(5, 3, 2, 2, c); r(3, 1, 2, 4, '#241830'); } }],
  leafpile: [40, 17, (k) => { for (let i = 0; i < 150; i++) { const a = rnd(i, 211) * 2 - 1; r(20 + a * 18 + (k ? (rnd(i, 5) - 0.5) * 3 : 0), 15 - rnd(i, 212) * (1 - a * a) * (k ? 15 : 13), 3, 2, COLS[i % 4]); } }],
  leafpilesnow: [40, 17, () => { ART.leafpile[2](0); disc(20, 4, 11, '#eef4ff', 2); disc(12, 7, 6, '#eef4ff', 2); }],
  mound: [24, 13, (k) => mound(k, false)], moundsnow: [24, 13, (k) => mound(k, true)],
  mole: [17, 15, (k) => { disc(8, 8, 6, '#1c1622', 7); disc(8, 8, 5, '#4a4254', 6); disc(6, 5, 2, '#6a6078', 2); r(7, 8, 3, 2, '#f090a0'); r(8, 7, 1, 1, '#ffc0c8'); r(k ? 4 : 5, 6, 1, 1, '#ffffff'); r(k ? 10 : 11, 6, 1, 1, '#ffffff'); for (const x of [0, 12]) { r(x, 10, 5, 4, '#1c1622'); r(x + 1, 10, 3, 3, '#f0a8a8'); } r(6, 11, 5, 1, '#6a6078'); }],
  clod: [3, 3, (k) => { r(0, 0, 2 + k, 2, k ? '#6a463e' : '#8a6050'); }],
  /** Zweig im Sturm */ twig: [8, 8, (k) => { const d = [[0, 4, 7, 4], [1, 7, 6, 1], [4, 0, 4, 7], [1, 1, 6, 7]][k]; line(d[0], d[1], d[2], d[3], '#5a3a28'); r(3, 3, 2, 2, COLS[k & 3]); r(5, 5, 2, 1, '#6cb84a'); }],
  /** Blatt im Sturm, größer als das fallende Laub */ gale: [6, 6, (k) => { const c = ['#8fd45a', '#e2863a', '#6cb84a', '#c8943a'][k & 3]; if (k & 4) { poly([[0, 5], [1, 1], [5, 0], [4, 4]], '#2a2a20'); poly([[1, 4], [2, 1], [5, 1], [3, 4]], c); } else { r(0, 1, 6, 3, '#2a2a20'); r(1, 1, 4, 2, c); r(2, 3, 2, 1, c); } }],
  leaf: [3, 2, (k) => { r(0, 0, k & 4 ? 2 : 3, k & 4 ? 2 : 1, COLS[k & 3]); }],
  petal: [2, 2, (k) => { r(0, 0, 2, k ? 1 : 2, k ? '#ffd8e6' : '#f8b4d0'); }],
  brolly: [23, 17, (k) => { const c = [['#e8485a', '#ff8088'], ['#3d8bff', '#8ab8ff'], ['#f2c230', '#ffe48a'], ['#3ecf6a', '#9af0b0']][k % 4]; r(11, 0, 1, 17, '#2a2436'); for (let y = 0; y < 8; y++) { const h = Math.round(Math.sqrt(1 - ((8 - y) / 8.6) ** 2) * 11); r(11 - h, y + 1, h * 2 + 1, 1, '#1a1424'); if (h > 1) { r(12 - h, y + 1, h * 2 - 1, 1, c[0]); r(12 - h + (h >> 2), y + 1, Math.max(1, h >> 1), 1, c[1]); } } for (const x of [0, 6, 14, 20]) r(x, 9, 3, 1, c[0]); }],
  raindrop: [3, 8, (k) => { for (let i = 0; i < 7; i++) r(k ? 0 + Math.floor(i / 3) : 1, i, 1, 1, i > 3 ? '#d8ecff' : '#8fc4f0'); }],
  /** 0 dünn, 1 kräftig, +2 auf Schnee */ gust: [2, 2, (k) => { r(0, 0, k & 1 ? 2 : 1, k & 1 ? 2 : 1, (k & 1) ? (k > 1 ? '#5b93e6' : '#ffffff') : k > 1 ? '#8fb8f0' : '#cfe6ff'); }],
  rainhit: [5, 3, (k) => { if (k) { r(0, 1, 1, 1, '#c8e4ff'); r(4, 1, 1, 1, '#c8e4ff'); } else { r(1, 2, 3, 1, '#c8e4ff'); r(2, 0, 1, 1, '#e8f4ff'); } }],
  /** vom Sturm getriebener Schnee */ sleet: [6, 4, (k) => { for (let i = 0; i < 5; i++) r(i, k ? Math.floor(i / 3) : Math.floor(i / 2), 1 + +(i > 2), 1, i > 1 ? '#ffffff' : '#d8e6fa'); }],
  hail: [3, 3, (k) => { r(0, 0, 2 + k, 2 + k, '#a8c4e4'); r(0, 0, 1 + k, 1 + k, '#ffffff'); }],
  flake: [3, 3, (k) => { if (k === 2) { r(1, 0, 1, 3, '#ffffff'); r(0, 1, 3, 1, '#ffffff'); } else r(0, 0, k ? 2 : 1, k ? 2 : 1, '#ffffff'); }],
  snowman: [42, 50, (k) => {
    if (k) { disc(20, 40, 11, '#dbe6fb', 9); disc(17, 38, 5, '#ffffff', 4); if (k > 1) { disc(20, 28, 8, '#eaf1ff'); disc(18, 26, 4, '#ffffff'); } return; }
    const x = 20, G = 49; disc(x, G - 9, 11, '#dbe6fb', 9); const my = G - 21, hy = my - 11; disc(x, my, 8, '#eaf1ff'); disc(x, hy, 6, '#ffffff'); r(x - 3, hy - 2, 2, 2, '#202434'); r(x + 2, hy - 2, 2, 2, '#202434'); r(x + 1, hy + 1, 7, 2, '#f08a2a');
    for (let i = 0; i < 3; i++) r(x - 1, my - 4 + i * 4, 2, 2, '#2a3050'); line(x - 8, my, x - 17, my - 6, '#6a4630', 2); line(x + 8, my, x + 17, my - 7, '#6a4630', 2);
    r(x - 6, hy - 7, 13, 2, '#2a2434'); r(x - 4, hy - 14, 9, 7, '#2a2434'); r(x - 4, hy - 9, 9, 2, '#c4485a'); r(x - 6, my - 7, 13, 3, '#e8486a'); r(x + 3, my - 5, 3, 8, '#e8486a');
  }],
  heart: [9, 8, () => { for (const [d, c] of [[0, '#5a1430'], [1, '#ff5a7a']] as const) { disc(2.5, 2.5, 2.5 - d, c); disc(5.5, 2.5, 2.5 - d, c); poly([[0 + d, 3], [8 - d, 3], [4, 7 - d]], c); } r(2, 2, 1, 1, '#ffd0dc'); }],
  dogwalk: [25, 18, (k) => { for (let i = 0; i < 6; i++) r(2 - Math.round(i * 0.6), 6 - i, 2, 2, i > 3 ? DOG.w : DOG.k); map(DOG_BODY, 1, 0, DOG); map(DOG_LEGS[k], 1, 11, DOG); }],
  dogsit: [22, 18, (k) => { for (let i = 0; i < 7; i++) r(6 - i, 15 - (i > 3 ? i - 3 + (k & 1) * 2 : 0), 2, 2, i > 4 ? DOG.w : DOG.k); map(DOG_SIT, 2, 0, DOG); if (k > 1) r(16, 5, 2, 3, '#f08098'); }],
  dogsleep: [31, 13, (k) => { disc(15, 11, 15, '#b8486a', 1.6); r(3, 9, 25, 2, '#e07a98'); map(DOG_SLEEP, 4, 3 - k, DOG); }],
  catwalk: [24, 14, (k) => { map(CAT_WALK, 0, 0, CAT_COL); map(CAT_LEGS[k], 0, 10, CAT_COL); }],
  catsit: [16, 17, (k) => drawCatFrame(k === 1, 0, 0)],
  mouse: [13, 6, (k) => { line(0, 3, 4, 4, '#d8a8a0'); disc(7, 3.5, 4, '#5a4a50', 2.2); disc(7, 3.5, 3.2, '#a8948c', 1.6); r(10, 3, 2, 2, '#a8948c'); r(12, 4, 1, 1, '#ff90a8'); r(9, 0, 2, 2, '#e4b8b0'); r(10, 3, 1, 1, '#141018'); r(k ? 5 : 6, 5, 1, 1, '#5a4a50'); r(k ? 9 : 8, 5, 1, 1, '#5a4a50'); }],
  mousekid: [8, 4, (k) => { r(0, 2, 2, 1, '#d8a8a0'); r(2, 1, 4, 2, '#d0beb4'); r(6, 2, 1, 1, '#d0beb4'); r(5, 0, 1, 1, '#e4b8b0'); r(6, 1, 1, 1, '#141018'); r(k ? 2 : 3, 3, 1, 1, '#6a5a58'); r(5, 3, 1, 1, '#6a5a58'); }],
  /** Feuer im Kamin und im Ofen */
  hearthfire: [17, 14, (k) => { poly([[1, 13], [3 + k, 5 - k], [6, 8], [8 + (k - 1), 0], [11, 7], [14 - k, 3 + k], [16, 13]], '#e8401c'); poly([[3, 13], [5 + k * 0.6, 8 - k], [8 + (k - 1), 3], [11, 9], [14, 13]], '#ff9a2a'); poly([[5, 13], [8 + (k - 1), 7], [12, 13]], '#ffe06a'); r(7, 12, 3, 2, '#fff4b0'); }],
  ember: [8, 9, (k) => { r(0, 0, 8, 9, '#7a2410'); poly([[0, 9], [1 + k, 3], [4, 5], [5 - (k - 1), 0], [8, 9]], '#ff7a22'); poly([[2, 9], [4 + (k - 1), 3], [6, 9]], '#ffd84a'); r(3, 8, 2, 1, '#fff4b0'); }],
  smoke: [13, 11, (k) => { const c = ['#c8c4d4', '#d8d4e2', '#e6e4ee', '#f0eef6'][k]; disc(6, 6, 2 + k, c, 2 + k * 0.7); if (k) disc(8, 4, 1 + k * 0.7, '#ffffff', 1 + k * 0.5); }],
  /** steigt an Erzeugern auf, sinkt an Verbrauchern ein */ chevron: [9, 6, (k) => { const c = ['#ffc233', '#ff5a6a', '#3ecf6a', '#2be3a7', '#c48cff', '#ff7ac8'][k % 6], up = k < 6; for (let i = 0; i < 5; i++) { const y = up ? 4 - i : i; r(i, y, 1, 2, c); r(8 - i, y, 1, 2, c); } }],
  /** Wärme, die aufsteigt */ warm: [5, 9, (k) => { for (let i = 0; i < 9; i++) r(1 + Math.round(1 + Math.sin(i * 0.9 + k * 1.6) * 1.2), i, 2, 1, i < 3 ? '#ffd08a' : i < 6 ? '#ff9a4a' : '#ff6a3a'); }],
  volt: [4, 4, (k) => { const c = ['#ffc233', '#ff5a6a', '#3ecf6a', '#2be3a7', '#c48cff', '#ff7ac8'][k]; r(1, 0, 2, 4, c); r(0, 1, 4, 2, c); r(1, 1, 2, 2, '#ffffff'); }],
  bulb: [3, 4, (k) => { r(1, 0, 1, 1, '#2c4a3a'); r(0, 1, 3, 3, k > 4 ? ['#8a3038', '#8a6c28', '#28885a', '#305f8a', '#8a4070'][k - 5] : LIGHTS[k]); if (k < 5) r(1, 1, 1, 1, '#ffffff'); }],
  wreath: [15, 15, () => { disc(7, 7, 7, '#1f4a38'); disc(7, 7, 6, '#3f9058'); disc(7, 7, 3.4, '#1f4a38'); for (const [x, y] of [[2, 5], [5, 1], [10, 2], [12, 7], [10, 12], [3, 11]]) r(x, y, 2, 2, '#ff5a5a'); r(5, 11, 5, 3, '#ffd23f'); r(7, 11, 1, 3, '#c8862a'); }],
  advent: [21, 13, (k) => { disc(10, 9, 10, '#1f4a38', 3.6); disc(10, 8.6, 9, '#3f9058', 2.8); const d = new Date(), eve = new Date(d.getFullYear(), 11, 24), n = d.getMonth() !== 11 ? 4 : Math.max(1, Math.min(4, 4 - Math.floor((+eve - eve.getDay() * 864e5 - +new Date(d.getFullYear(), 11, d.getDate())) / 6048e5))); [3, 8, 12, 17].forEach((x, i) => { r(x - 1, 4 - (i % 2) + 1, 3, 5, '#c8303c'); r(x - 1, 4 - (i % 2) + 1, 1, 5, '#f06a6a'); if (i < n) { r(x, 1 - (i % 2) + k, 1, 3, '#ffcf5a'); r(x, 2, 1, 1, '#ffffff'); } }); }],
  pumpkin: [15, 13, (k) => { const e = k & 1 ? '#ffe06a' : '#3a1c10'; r(6, 0, 3, 3, '#4f7a3a'); disc(7, 7, 7, '#5a2410', 5.4); disc(7, 7, 6, '#e8782a', 4.5); disc(4, 6, 2.4, '#f8a050', 3.4); r(10, 4, 1, 7, '#b8561c'); if (k < 2) { r(4, 5, 2, 2, e); r(9, 5, 2, 2, e); r(4, 9, 7, 1, e); r(5, 10, 2, 1, e); r(8, 10, 2, 1, e); } }],
  egg: [7, 8, (k) => { const [a, b] = [['#ff8ab0', '#ffffff'], ['#5ab4ff', '#ffe27a'], ['#7fd45c', '#ff5a7a'], ['#c48cff', '#ffe27a'], ['#ffc233', '#e8486a']][k]; disc(3, 4, 3.6, '#5a3a50', 4); disc(3, 4, 2.7, a, 3.2); r(1, 3, 5, 1, b); r(1, 5, 1, 1, b); r(3, 5, 1, 1, b); r(5, 5, 1, 1, b); }],
  flag: [9, 9, (k) => { r(0, 0, 1, 9, '#5a3a30'); poly([[1, 0], [9, 2 + k], [1, 5]], '#e8384a'); r(2, 1, 3, 1, '#ff8a90'); }],
  jar: [11, 15, (k) => { r(2, 0, 7, 2, '#c8a060'); r(0, 2, 11, 12, '#4a6a8a'); r(1, 3, 9, 10, '#1c2c44'); r(1, 3, 1, 10, '#a8d8f0'); const n = k >> 1; [[3, 9], [7, 6], [5, 11], [8, 10], [4, 5], [6, 8], [3, 12]].slice(0, n * 2 + 1).forEach(([x, y], i) => r(x, y - ((k + i) & 1), 1, 1, (k + i) & 1 ? '#e8ff8a' : '#a8d840')); r(0, 14, 11, 1, '#4a6a8a'); }],
  confetti: [3, 3, (k) => { r(0, k & 1, k & 1 ? 3 : 2, k & 1 ? 1 : 3, LIGHTS[k >> 1]); }],
  burst: [3, 3, (k) => { r(1, 0, 1, 3, LIGHTS[k]); r(0, 1, 3, 1, LIGHTS[k]); r(1, 1, 1, 1, '#ffffff'); }],
  trophy: [15, 17, () => { r(2, 0, 11, 2, '#6a3c08'); r(3, 1, 9, 7, '#ffc233'); r(4, 1, 2, 6, '#fff4c8'); r(5, 8, 5, 2, '#e0962a'); r(0, 1, 3, 5, '#6a3c08'); r(1, 2, 2, 3, '#ffc233'); r(12, 1, 3, 5, '#6a3c08'); r(12, 2, 2, 3, '#ffc233'); r(7, 10, 2, 3, '#e0962a'); r(3, 13, 9, 4, '#6a3c08'); r(4, 14, 7, 2, '#8a5a30'); }],
  zzz: [10, 10, (k) => letterZ(1, 1, 4 + k * 2)],
  note: [8, 10, (k) => { const c = ['#ffe27a', '#8fd4f4', '#ff90a8'][k]; r(5, 0, 2, 8, '#241830'); r(5, 1, 1, 6, c); r(5, 0, 3, 2, c); disc(3, 7, 2.4, '#241830'); disc(3, 7, 1.4, c); }],
  steam: [11, 9, (k) => { disc(5, 4, 4 - k, '#eef6ff', 3 - k * 0.6); disc(3, 5, 2, '#d8e8f8'); }],
  soapbubble: [7, 7, (k) => { const s = 1 + (k % 3); for (let a = 0; a < 6.28; a += 0.4) r(3 + Math.round(Math.cos(a) * s), 3 + Math.round(Math.sin(a) * s), 1, 1, a < 2 ? '#ff9ad8' : a < 4 ? '#8ae8ff' : '#ffffff'); }],
  drop: [2, 5, () => { r(0, 0, 1, 4, '#8fd4ff'); r(1, 2, 1, 2, '#c8ecff'); }],
  pan: [20, 6, () => { r(0, 1, 12, 4, '#241830'); r(1, 2, 10, 2, '#4c5478'); r(12, 2, 8, 2, '#5a3a30'); }],
  pancake: [12, 6, (k) => { if (k === 1) { disc(5.5, 2.5, 3, '#c8803a', 2.5); disc(5.5, 2.5, 2, '#f2c878', 1.5); } else { disc(5.5, 2.5, 5, '#a8642c', 2); disc(5.5, 2, 4, '#f2c878', 1); } if (k === 2) { r(2, 3, 1, 3, '#e0a850'); r(8, 3, 1, 2, '#e0a850'); } }],
  duckling: [9, 8, () => { disc(3.5, 5, 3.4, '#f2b020', 2.4); disc(3.5, 4.6, 3, '#ffd83f', 2); disc(5.5, 2, 2, '#ffd83f'); r(7, 2, 2, 1, '#f07a2a'); r(6, 1, 1, 1, '#241830'); }],
  apple: [8, 9, (k) => fruitArt('apple', k)], pear: [8, 9, (k) => fruitArt('pear', k)], plum: [8, 9, (k) => fruitArt('plum', k)], cherry: [8, 9, (k) => fruitArt('cherry', k)],
  ball: [9, 9, (k) => { disc(4, 4, 4.2, '#241830'); disc(4, 4, 3.3, '#f4f7ff'); if (k % 2) { r(1, 3, 7, 2, '#e8486a'); r(4, 1, 1, 7, '#3a9ad0'); } else { r(3, 1, 2, 7, '#e8486a'); r(1, 4, 7, 1, '#3a9ad0'); } }],
  boot: [10, 10, (k) => { if (k % 2) { r(0, 2, 9, 5, '#241830'); r(1, 3, 7, 3, '#2fa86a'); r(6, 0, 4, 9, '#241830'); r(7, 1, 2, 7, '#3cc480'); } else { r(1, 0, 5, 9, '#241830'); r(2, 1, 3, 6, '#2fa86a'); r(1, 5, 9, 5, '#241830'); r(2, 6, 7, 2, '#3cc480'); r(2, 8, 7, 1, '#f2b84a'); } }],
  pot: [9, 9, (k) => { if (k % 2) { r(0, 0, 8, 8, '#241830'); r(1, 1, 2, 6, '#e08050'); r(3, 2, 4, 4, '#c4643c'); } else { r(0, 0, 9, 3, '#241830'); r(1, 1, 7, 1, '#e08050'); r(1, 3, 7, 6, '#241830'); r(2, 3, 5, 5, '#c4643c'); r(2, 3, 1, 5, '#e08050'); } }],
  gnome: [11, 18, () => { poly([[5, 0], [9, 7], [1, 7]], '#241830'); poly([[5, 1], [8, 6], [2, 6]], '#e03048'); r(2, 7, 7, 3, '#ffc8a0'); r(3, 7, 1, 1, '#241830'); r(7, 7, 1, 1, '#241830'); r(5, 8, 1, 1, '#f08070'); r(1, 9, 9, 4, '#f4f7ff'); r(2, 12, 7, 2, '#f4f7ff'); r(2, 13, 7, 4, '#3a6ad0'); r(4, 11, 3, 3, '#ffffff'); r(2, 16, 3, 2, '#3a2a26'); r(6, 16, 3, 2, '#3a2a26'); }],
  censor: [37, 11, () => { r(0, 0, 37, 11, '#ffd23f'); r(1, 1, 35, 9, '#141018'); ['111001010100111', '111100110100111', '101111111111101', '111100111001111', '111010010010111', '111100110100111', '110101110101101', '111010010010010'].forEach((g, n) => { for (let q = 0; q < 15; q++) if (g[q] === '1') r(3 + n * 4 + (q % 3), 3 + Math.floor(q / 3), 1, 1, '#ffffff'); }); }],
  seed: [2, 2, (k) => { r(0, 0, 2, 2, ['#f2d08a', '#8a5a34', '#ffe9b0'][k]); }],
  seedbag: [9, 11, () => { r(0, 1, 9, 10, '#241830'); r(1, 2, 7, 8, '#f4ead8'); r(1, 2, 7, 2, '#3cc480'); r(3, 5, 3, 3, '#e8486a'); r(4, 6, 1, 1, '#ffd23f'); r(2, 0, 5, 2, '#d8c8a8'); }],
  sprout: [7, 7, (k) => { if (k) { r(3, 2, 1, 5, '#3f9058'); r(1, 1, 2, 2, '#7fd45c'); r(4, 0, 2, 2, '#9ae870'); r(0, 1, 1, 1, '#5cb060'); r(4, 4, 2, 1, '#5cb060'); } else { r(3, 4, 1, 3, '#5cb060'); r(2, 3, 1, 1, '#9ae870'); r(4, 3, 1, 1, '#9ae870'); } }],
  bumble: [8, 7, (k) => { r(1, 2, 6, 4, '#241830'); r(0, 3, 8, 2, '#241830'); r(2, 2, 1, 4, '#ffc233'); r(5, 2, 1, 4, '#ffc233'); r(0, 3, 1, 2, '#f4f7ff'); r(2, k ? 0 : 1, 3, 2, '#d4ecff'); }],
  ladybird: [5, 4, (k) => { if (k === 2) { r(0, 0, 2, 2, '#e8384a'); r(3, 0, 2, 2, '#e8384a'); r(1, 2, 3, 1, '#d4ecff'); r(2, 1, 1, 3, '#1a1222'); return; } r(0, 1, 4, 3, '#1a1222'); r(0, 0, 4, 3, '#e8384a'); r(1, 1, 1, 1, '#1a1222'); r(3, 0, 1, 1, '#1a1222'); r(4, 1, 1, 2, '#1a1222'); if (k) r(0, 3, 1, 1, '#7a1a2a'); }],
  dragonfly: [13, 9, (k) => { const c = k >> 1 ? '#b06af0' : '#2bc4d8'; r(1, 5, 9, 1, c); r(2, 4, 2, 1, k >> 1 ? '#d8a8ff' : '#8ff0ff'); r(9, 4, 3, 3, c); r(11, 4, 1, 1, '#241830'); if (k & 1) { r(5, 0, 2, 5, '#dff6ff'); r(8, 1, 2, 4, '#dff6ff'); } else { r(4, 2, 3, 2, '#dff6ff'); r(8, 2, 3, 2, '#dff6ff'); r(5, 6, 2, 2, '#b8e4f4'); r(8, 6, 2, 2, '#b8e4f4'); } }],
  moth: [6, 5, (k) => { if (k) { r(2, 0, 2, 4, '#e8dcc4'); } else { r(0, 0, 2, 3, '#e8dcc4'); r(4, 0, 2, 3, '#e8dcc4'); } r(2, 1, 2, 4, '#8a7a64'); }],
  /** Pfeil über der Tonne, dreht sich um die eigene Achse (k = Stellung + 4 × Farbe) */ duearrow: [13, 14, (k) => { const w = [1, 0.7, 0.24, 0.7][k & 3], c = ['#3ecf6a', '#3d8bff', '#f2c230', '#c3cbdd'][k >> 2], X = (l: number[][], c2: string) => poly(l.map(([x, y]) => [6.5 + (x - 6.5) * w, y] as [number, number]), c2); X([[3, 0], [10, 0], [10, 6], [13, 6], [6.5, 14], [0, 6], [3, 6]], '#141018'); if (w > 0.3) { X([[4.4, 1.4], [8.6, 1.4], [8.6, 7.4], [10.6, 7.4], [6.5, 12], [2.4, 7.4], [4.4, 7.4]], (k & 3) === 3 ? '#ffffff' : c); X([[4.4, 1.4], [6, 1.4], [6, 7.4], [4.4, 7.4]], '#ffffff'); } else r(6, 2, 1, 8, c); }],
  /** großer Pfeil über dem gewählten Ding */ pointer: [19, 20, () => { poly([[5, 0], [14, 0], [14, 9], [19, 9], [9.5, 20], [0, 9], [5, 9]], '#141018'); poly([[6.5, 1.5], [12.5, 1.5], [12.5, 10.5], [15.6, 10.5], [9.5, 17.6], [3.4, 10.5], [6.5, 10.5]], '#2be3f0'); r(7, 2, 2, 8, '#c8fbff'); }],
  marker: [9, 7, () => { poly([[0, 0], [9, 0], [4.5, 7]], '#141018'); poly([[1.5, 1], [7.5, 1], [4.5, 5.5]], '#2be3f0'); }],
  grill: [21, 27, (k) => {
    const o = '#1a1622'; line(6, 15, 3, 26, o, 2); line(13, 15, 17, 26, o, 2); line(10, 16, 10, 24, '#4c5478'); line(5, 21, 15, 21, '#6a7290'); disc(17, 24, 2.2, o); disc(17, 24, 1, '#c4cbdc');
    disc(9.5, 11, 9, o, 6.5); disc(9.5, 11, 8, '#c4303c', 5.5); disc(8, 13, 4, '#e8505a', 2); disc(9.5, 9, 9, o, 3.4); disc(9.5, 9, 8, k === 1 ? '#ff7a2a' : '#3a3a48', 2.6); if (k === 1) for (const [x, y] of [[5, 8], [9, 10], [13, 8], [8, 7], [12, 10]]) r(x, y, 2, 1, '#ffe06a'); for (let i = 0; i < 6; i++) r(4 + i * 2, 7, 1, 5, k === 1 ? '#5a2a1c' : '#8a90a4'); if (k === 2) { disc(9.5, 8, 8, '#ffffff', 2.8); disc(9.5, 9, 7, '#dbe6fb', 2); }
    r(18, 11, 3, 2, o); r(19, 13, 2, 7, '#c89058'); // Zange am Haken
  }],
  firebowl: [23, 14, (k) => { const o = '#1a1622'; line(6, 9, 4, 13, o, 2); line(16, 9, 18, 13, o, 2); disc(11, 7, 11, o, 6); disc(11, 7, 10, '#4a4a5c', 5); r(3, 9, 9, 1, '#7a7a90'); disc(11, 4.5, 10.5, o, 3.6); disc(11, 4.5, 9.5, k === 1 ? '#c8401c' : '#2a2430', 2.8); if (k === 2) { disc(11, 4, 9, '#ffffff', 2.6); return; } line(5, 5, 14, 3, '#8a5a38', 2); line(8, 3, 17, 5, '#6a4228', 2); if (k === 1) for (const [x, y] of [[6, 6], [11, 6], [15, 6]]) r(x, y, 2, 1, '#ffd23f'); }],
  flame: [15, 19, (k) => { const t = [[7, 0], [5, 1], [9, 0]][k % 3], s = k % 3; poly([[1 + s, 13], [t[0], t[1]], [13 - (s % 2), 13]], '#e8401c'); disc(7, 13, 6, '#e8401c', 5); poly([[3, 14], [t[0] + (s - 1), t[1] + 5], [11, 14]], '#ff9a2a'); disc(7, 14, 4.4, '#ff9a2a', 3.6); poly([[5, 15], [7 + (s - 1), 8], [9, 15]], '#ffe06a'); disc(7, 15, 2.6, '#fff4b0', 2); }],
  planter: [19, 25, (k) => {
    const v = k % 3, s = Math.floor(k / 3), o = '#241830'; r(3, 15, 13, 3, o); r(4, 16, 11, 1, '#f08a5a'); r(4, 18, 11, 7, o); r(5, 18, 9, 6, '#c4643c'); r(5, 18, 2, 6, '#e08050'); r(5, 21, 9, 1, '#f2c14e');
    if (s === 3) { poly([[9.5, 0], [17, 15], [2, 15]], '#1f4a48'); poly([[9.5, 1], [14, 9], [5, 9]], '#2c6458'); r(8, 0, 3, 2, '#ffffff'); r(5, 7, 5, 1, '#ffffff'); r(9, 11, 6, 1, '#ffffff'); for (const [x, y, c] of [[7, 5, '#ff5a5a'], [11, 8, '#ffd23f'], [5, 12, '#5ac8ff'], [10, 13, '#ff5a5a']] as const) r(x, y, 2, 2, c); return; }
    disc(9.5, 10, 8, '#1f5a40', 6); disc(9, 9, 6.6, '#3f9058', 5); disc(7, 7, 3.4, '#6cc060', 2.4); const C = [['#ff6a8a', '#ffd23f', '#c48cff'], ['#ff4a6a', '#ff9a3c', '#ff7ac8'], ['#c4483a', '#e2a03a', '#9a6ae0']][s];
    for (let i = 0; i < 9; i++) { const x = 2 + rnd(i, k + 3) * 13, y = 3 + rnd(i, k + 9) * 9, c = C[(i + v) % 3]; r(x - 1, y, 4, 2, c); r(x, y - 1, 2, 4, c); r(x, y, 1, 1, '#fff6d8'); } r(2, 13, 1, 5, '#3f9058'); r(16, 13, 1, 4, '#3f9058'); r(1, 17, 2, 2, C[v]); r(16, 16, 2, 2, C[(v + 1) % 3]);
  }],
  sausage: [9, 4, (k) => { const [a, b] = [['#e89a8a', '#ffc4b4'], ['#b0582c', '#e08a4a'], ['#3a2420', '#6a4030']][k]; r(0, 1, 9, 2, '#241018'); r(1, 0, 7, 4, '#241018'); r(1, 1, 7, 2, a); r(2, 1, 5, 1, b); }],
  mallow: [16, 10, (k) => { line(5, 4, 15, 9, '#6a4630', 1.5); r(0, 0, 7, 6, '#4a2a20'); r(1, 1, 5, 4, ['#ffffff', '#f2c078', '#3a2420'][k]); r(1, 1, 5, 1, ['#ffffff', '#ffe0a8', '#6a4030'][k]); }],
  shades: [11, 4, () => { r(0, 0, 11, 2, '#141018'); r(1, 0, 4, 4, '#141018'); r(6, 0, 4, 4, '#141018'); r(2, 1, 1, 1, '#8fd4ff'); r(7, 1, 1, 1, '#8fd4ff'); }],
  worm: [5, 5, (k) => { r(k, 0, 3, 3, '#241830'); r(k + 1, 1, 1, 4, '#9ad65c'); r(k, 1, 2, 1, '#c4f08a'); r(k, 1, 1, 1, '#101018'); }],
  pip: [2, 2, () => { r(0, 0, 2, 2, '#c89858'); r(0, 0, 1, 1, '#f0d8a0'); }],
  star: [6, 6, (k) => { r(2, 0, 2, 6, k ? '#fff4c0' : '#ffd23f'); r(0, 2, 6, 2, k ? '#fff4c0' : '#ffd23f'); r(1, 1, 4, 4, k ? '#ffd23f' : '#ffe890'); }],
  sock: [9, 9, () => { r(2, 0, 4, 6, '#241830'); r(3, 0, 2, 7, '#ff90a8'); r(3, 5, 5, 3, '#241830'); r(3, 5, 4, 2, '#ff90a8'); r(3, 1, 2, 1, '#ffffff'); r(3, 3, 2, 1, '#ffffff'); }],
  letter: [11, 8, () => { r(0, 0, 11, 8, '#241830'); r(1, 1, 9, 6, '#fff6e4'); line(1, 1, 5, 4, '#c8a878'); line(9, 1, 5, 4, '#c8a878'); r(7, 5, 2, 1, '#e2607a'); }],
  bag: [10, 11, () => { disc(4.5, 6, 4.5, '#1c2030', 4); disc(4, 5.5, 3, '#3a4058', 2.5); r(3, 0, 3, 3, '#1c2030'); r(4, 1, 1, 1, '#e8486a'); }],
  can: [16, 11, () => { r(3, 3, 8, 7, '#241830'); r(4, 4, 6, 5, '#3a9ad0'); line(11, 7, 15, 2, '#3a9ad0', 2); line(1, 3, 1, 8, '#241830'); line(1, 3, 4, 2, '#241830'); }],
  treasure: [15, 15, (k) => { const [a, b] = GEMS[k >> 1], s = k % 2; disc(7, 7, 4.5, '#1a1424'); disc(7, 7, 3.6, a); r(5, 5, 3, 2, b); r(5, 5, 1, 3, b); for (const [x, y, w, h] of s ? [[0, 7, 3, 1], [12, 7, 3, 1], [7, 0, 1, 3], [7, 12, 1, 3]] : [[2, 2, 1, 1], [12, 2, 1, 1], [2, 12, 1, 1], [12, 12, 1, 1]]) r(x, y, w, h, '#ffffff'); }],
  firefly: [9, 7, (k) => { disc(4, 4, 2.4, '#a8d840'); r(3, 3, 3, 3, '#d8ff70'); r(4, 4, 1, 1, '#ffffff'); r(1, k ? 1 : 3, 2, 1, '#cfe0ff'); r(6, k ? 1 : 3, 2, 1, '#cfe0ff'); }],
  due: [11, 13, () => { r(1, 0, 9, 10, '#141018'); r(2, 1, 7, 8, '#ffc233'); r(5, 2, 1, 4, '#141018'); r(5, 7, 1, 1, '#141018'); r(4, 10, 3, 1, '#141018'); r(5, 11, 1, 1, '#141018'); }],
  spark: [7, 7, () => { r(3, 0, 1, 7, '#ffffff'); r(0, 3, 7, 1, '#ffffff'); r(2, 2, 3, 3, '#ffe27a'); }],
  scribble: [13, 10, () => { for (let i = 0; i < 5; i++) line(1 + rnd(i, 2) * 10, 1 + rnd(i, 3) * 7, 1 + rnd(i, 4) * 10, 1 + rnd(i, 5) * 7, '#3a2030'); }],
};
export const art = (a: Atlas, name: string, k = 0): Sprite => { const [w, h, d] = ART[name]; return a.add(`${name}:${k}`, w, h, () => d(k)); };

/* ---------- Haltungen der Figur ---------- */
const SITTING = ['......oPPPppppppppo', '......oPPPpppppppppo', '......ooPPPPPooppppo', '.......ooooooo.opppo', '..............oppppo', '..............opppo', '..............opppo', '..............offfo', '..............offFFo', '..............offfffo', '..............ooooooo'];
export type Pose = 'stand' | 'sit' | 'paper' | 'head' | 'foam' | 'shower' | 'cook' | 'read';
export function person(a: Atlas, f: Pick<House['figure'], 'kind' | 'hair'>, pose: Pose, away: boolean, outfit: Outfit, k = 0): Sprite {
  const top = 16, W = FIG_W + 14, H = FIG_H + top, kid = f.kind === 'boy' || f.kind === 'girl';
  return a.add(`p${f.kind}${f.hair}${pose}${away}${outfit}${k}`, W, pose === 'head' || pose === 'foam' ? 20 : H, () => {
    const base = lookOf(f.kind, f.hair, outfit), look: Look = away ? rear(base) : base, X = 7, neck = H - look.legs(Array(17).fill('')).length - look.torso.length + 1;
    const head = (x: number, y: number, eyes: boolean) => { const h = away ? rear({ ...base, outfit: 'mild' }).head : base.bareHead!; map(eyes ? h : closed(h), x, y, base.pal, 1); };
    if (pose === 'head') return head(X, 2, k === 0);
    if (pose === 'foam') { head(X, 4, k === 0); for (const [x, y, s] of [[13, 7, 4], [18, 5, 5], [22, 8, 4], [17, 2, 3]]) disc(x, y, s, x % 2 ? '#ffffff' : '#dcecff', s * 0.8); return; }
    if (pose === 'shower' && !kid) {
      // Unter dem Raster ist nichts gezeichnet: Kopf mit Schaumhaube, darunter nur grobe Kästchen
      head(X, neck - 15, k % 2 === 0); for (const [x, y, s] of [[13, 7, 4], [18, 5, 5], [22, 8, 3]]) disc(x, neck - 16 + y, s, x % 2 ? '#ffffff' : '#dcecff', s * 0.75);
      const c = ['#f6caa6', '#e8b48e', '#ffe0c8', '#f0c0a0', '#ff9cc4', '#8fd4f4', '#ffe27a', '#9ae0b8'];
      // jede Reihe wackelt für sich, wie ein schlecht gelauntes Fernsehraster
      for (let j = 0; neck + j * 6 < H; j++) { const w = Math.round((rnd(j, k + 5) - 0.5) * 3); for (let i = 0; i < 4; i++) r(X - 1 + w + i * 6, neck + j * 6, 6, 6, c[Math.floor(rnd(i + k * 7, j + k * 3) * c.length)]); }
      return;
    }
    const seated = pose === 'sit' || pose === 'paper';
    drawFigureFrame(k % 2, X, top, false, 0, outfit, false, seated ? { ...look, legs: () => (kid ? SITTING.filter((_, i) => i !== 5) : SITTING) } : look);
    const hy = seated ? top + FIG_H - SITTING.length - look.torso.length - 14 : neck - 15;
    if (pose === 'cook') { const x = X + 10, y = hy + (kid ? 1 : 2); r(x - 6, y, 13, 6, '#241830'); r(x - 5, y + 1, 11, 5, '#ffffff'); disc(x - 4, y - 3, 4, '#241830'); disc(x + 4, y - 3, 4, '#241830'); disc(x, y - 5, 5, '#241830'); disc(x - 4, y - 3, 3, '#ffffff'); disc(x + 4, y - 3, 3, '#f0f4fc'); disc(x, y - 4, 4, '#ffffff'); }
    if (pose === 'paper' && !away) { const y = hy + 13; r(X + 4, y, 22, 17, '#241830'); r(X + 5, y + 1, 20, 15, '#f4ead8'); r(X + 14, y + 1, 1, 15, '#c8b89c'); r(X + 6, y + 2, 8, 2, '#4a4058'); for (let i = 0; i < 4; i++) { r(X + 6, y + 6 + i * 2, 7, 1, '#a89c88'); r(X + 16, y + 3 + i * 3, 8, 1, '#a89c88'); } if (k & 2) r(X + 24, y + 1, 1, 6, '#c8b89c'); }
    if (pose === 'read' && !away) { const y = hy + 19; r(X + 8, y, 14, 9, '#241830'); r(X + 9, y + 1, 12, 7, '#e2607a'); r(X + 10, y, 10, 2, '#fff6e4'); }
    if (pose === 'shower') { const cx = X + 11, y = 11; for (let j = 0; j < 9; j++) { const w = Math.round(17 * Math.sqrt(1 - (j * j) / 81)); r(cx - w, y - j, w * 2 + 1, 1, j < 2 ? '#c2305a' : '#ea4a6c'); if (j > 2) r(cx + w * 0.3, y - j, w * 0.3, 1, '#ff86a0'); } r(cx + 7, y + 1, 1, 34, '#e4eaf6'); } // Kinder duschen angezogen unterm Schirm
  });
}
