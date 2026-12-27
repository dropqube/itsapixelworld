/* Kopie aus itsapixelworld 0.3.0, src/scene/characters.ts (MIT). Nur die Importe sind angepasst. */
/* Figur und Katze als echte Pixel-Art: jedes Zeichen ist ein Pixel, "." ist durchsichtig.
   Zum Weiterentwickeln einfach Buchstaben ändern – oder die Vorlage als PNG übermalen. */
import { r } from './draw.ts';
type Hair = 'brown' | 'black' | 'blond' | 'red' | 'grey';
type Kind = 'classic' | 'man' | 'woman' | 'boy' | 'girl';
const isChild = (k: Kind) => k === 'boy' || k === 'girl';

export const PAL: Record<string, string> = {
  o: '#241830', w: '#f4fbff', t: '#2fc4c8', T: '#1f8a94', l: '#8af4ec', h: '#7a4434', H: '#4e2a28',
  s: '#f6caa6', S: '#d99478', e: '#1c1830', b: '#ee8a80', R: '#ac2a54', r: '#ea4a6c', j: '#f59c3c', J: '#c66a2a',
  k: '#ffc470', y: '#6a9a54', Y: '#436c3a', z: '#ffe27a', N: '#5a3a30', p: '#454a86', P: '#2e3060', f: '#53302c', F: '#8a5844', Q: '#96624a',
};
const CAT_PAL: Record<string, string> = { o: '#1a1222', k: '#3e2e42', K: '#5e4866', w: '#ecdccc', n: '#ee90a0', e: '#c8f070' };

/** zeichnet eine Pixelkarte; flip spiegelt innerhalb der Rahmenbreite */
export function map(rows: string[], x: number, y: number, pal: Record<string, string>, ox = 0, flip = 0) {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; ) {
      const c = row[i];
      let n = 1;
      while (row[i + n] === c) n++;
      if (c !== '.') r(flip ? x + flip - ox - i - n : x + ox + i, y + j, n, 1, pal[c]);
      i += n;
    }
  });
}

/* ---------- Figur ---------- */
export const FIG_W = 24, FIG_H = 48;
/** Bilder im Streifen: stehen, blinzeln, vier Schritte */
export const FIG_FRAMES = 6;

const HEAD = [
  '........oooo',
  '.......owwwwo',
  '.......owwwwo',
  '......ooooooooo',
  '.....otttttttllo',
  '....otttttttttllo',
  '...otttttttttttto',
  '...oTTTTTTTTTTTTTo',
  '...ohhhhhhhsssssso',
  '...ohhhhhsssssesso',
  '...oHhhhSsssssesso',
  '...oHhhSsssssssSSo',
  '...oHhhSsssssbbso',
  '....oHhSSsssssSo',
  '.....oooSssssoo',
];
const TORSO = [
  '....oRrrrrrrrrro',
  '...oRrrrrrrrrrro',
  '..ooorrrrRRRrroo',
  '.oyyyoJjjjjjzkjo',
  '.oyyyyoJjjjjzkjjo',
  '.oyyyyoJjjjjzkjjo',
  '.oyyyyoJjjjjzkjjo',
  '.oYyyyoJjjjjzkjjo',
  '.oYYYYoJjjjjzjjjo',
  '.oYYYYoJjjjjzjjjo',
  '..ooooJJjjjjzjjjo',
  '.....oJJJjjjzjjJo',
  '.....oJJJJJJJJJJo',
  '.....oNNNNNNNNNo',
  '.....oPPPPPPPPPo',
];
const ARM = ['.oooo', 'ojjjjo', 'ojjkjo', 'ojjkjo', 'ojjkjo', 'ojjjjo', 'ojjjjo', 'oJJJJo', '.osso', '.osso', '.oSso', '..oo'];

const STAND = [
  '......oPPPpppppo', '......oPPPpppppo', '......oPPPpppppo', '......oPPPoppppo', '......oPPpooppppo',
  ...Array(8).fill('......oPPo..opppo'),
  '......offfo.offfo', '.....offffo.offFFo', '.....offffo.offfffo', '.....oooooo.ooooooo',
];
const STRIDE = [
  '......oPPPpppppo', '......oPPPpppppo', '.....oPPPPpppppo', '.....oPPPPpppppo', '.....oPPPooopppppo',
  '....oPPPo...opppo', '....oPPPo...opppo', '....oPPo.....opppo', '...oPPPo.....opppo', '...oPPPo.....opppo',
  '...oPPo.......opppo', '..oPPPo.......opppo', '..oPPPo........oppo', '..offfo........offfo', '.offffo........offFFo',
  '.offfo.........offfffo', '.ooooo.........ooooooo',
];
const PASS = [
  '......oPPPpppppo', '......oPPPpppppo', '......oPPPpppppo', '......oPPPppppo', '......oPPPppppo',
  '.......oPPpppo', '.......oPPpppo', '.......oPPpppo', '.......oPPpppo', '.....oPPPoppo',
  '....oPPPo.oppo', '....oPPo..oppo', '....offo..oppo', '...offfo..offfo', '...offfo..offFFo',
  '...offo...offfffo', '....oo....ooooooo',
];
const otherLeg = (rows: string[]) => rows.map((row) => row.replace(/[pP]/g, (c) => (c === 'p' ? 'P' : 'p')));

const POSES = [
  { legs: STAND, arm: 0, lift: 0 },
  { legs: STAND, arm: 0, lift: 0 }, // blinzelt
  { legs: STRIDE, arm: -3, lift: 0 },
  { legs: PASS, arm: 0, lift: 1 },
  { legs: otherLeg(STRIDE), arm: 3, lift: 0 },
  { legs: otherLeg(PASS), arm: 0, lift: 1 },
];

/* ---------- Kleidung je nach Wetter ---------- */
export type Outfit = 'winter' | 'mild' | 'sommer';

// Winter: Mütze, Schal, dicke Jacke. Übergang: Haare offen, Kapuzenpulli, Jeans. Sommer: Kappe, T-Shirt, kurze Hose.
const CAP = [
  '', '', '',
  '......ooooooooo',
  '.....occccccccCCo',
  '....occccccccccCCo',
  '...occcccccccccccco',
  '...ohDDDDDDDDDDDDDDDo',
  ...HEAD.slice(8),
];
export const BARE = [
  '', '', '',
  '.......ooooooo',
  '.....ooQQQQQhhoo',
  '....ohhQQQQQhhhho',
  '...ohhhhQQQhhhhhho',
  '...ohhhhhhhhhhhhhho',
  ...HEAD.slice(8),
];
export const closed = (head: string[]) => head.map((row, j) => (j === 9 ? row.replace('e', 's') : j === 10 ? row.replace('sse', 'ooo') : row));
const shaded = (head: string[]) => head.map((row, j) => (j === 9 ? '...ohhhhhoooGMGGGo' : j === 10 ? '...oHhhhSssssGGGso' : row));
const NECK_HOOD = ['....ojjjjossso', '...oJjjjjjjjjjo', '..oooJjjjjjjjjoo'];
const NECK_TEE = ['........osssso', '......ooJssssjo', '..ooojjjJjssjjjoo'];
const SHORT_ARM = ['.oooo', 'ojjjjo', 'ojjkjo', 'oJJJJo', '.osso', '.osso', '.osso', '.osso', '.osso', '.osso', '.oSso', '..oo'];
const bareShins = (rows: string[]) => rows.map((row, j) => (j >= 6 && j < 13 ? row.replace(/p/g, 's').replace(/P/g, 'S') : row));

export interface Look {
  head: string[]; torso: string[]; arm: string[]; legs: (rows: string[]) => string[]; pal: Record<string, string>;
  /** Familie: Kind (kleiner), Rucksack, lange Haare; unbedeckter Kopf fürs Bett und Bad */
  kid?: boolean; pack?: boolean; hair?: 'long' | 'tail'; bareHead?: string[]; top?: string[]; outfit?: Outfit;
}
export const LOOKS: Record<Outfit, Look> = {
  winter: { head: HEAD, torso: TORSO, arm: ARM, legs: (rows) => rows, pal: PAL },
  mild: {
    head: BARE, torso: [...NECK_HOOD, ...TORSO.slice(3)], arm: ARM, legs: (rows) => rows,
    pal: { ...PAL, j: '#7a8ae0', J: '#525aa8', k: '#a4b4f8', z: '#f4fbff', p: '#4a70a4', P: '#324e7a', f: '#c8ccd8', F: '#ffffff' },
  },
  sommer: {
    head: CAP, torso: [...NECK_TEE, ...TORSO.slice(3)], arm: SHORT_ARM, legs: bareShins,
    pal: { ...PAL, c: '#ea4a6c', C: '#ff90a8', D: '#a8284a', G: '#1c2238', M: '#8fd4f4', j: '#f4fbff', J: '#c8d4ec', k: '#ffffff', z: '#ea4a6c', p: '#c9a46a', P: '#a07e4c', f: '#3a9ae0', F: '#ffffff' },
  },
};

/* ---------- Familie: Körperbau, Haare und Farben ---------- */
const HAIR_PAL: Record<Hair, Record<string, string>> = {
  brown: {}, black: { h: '#3a3240', H: '#221c2a', Q: '#565064' }, blond: { h: '#e0b04c', H: '#a87a2c', Q: '#f6d684' },
  red: { h: '#c8562c', H: '#8a3420', Q: '#ea8448' }, grey: { h: '#a8a8b8', H: '#74748a', Q: '#d4d4e0' },
};
type Colors = Record<Outfit, Record<string, string>>;
const COLORS: Record<Exclude<Kind, 'classic'>, Colors> = {
  man: {
    winter: { j: '#4a8a64', J: '#2e5e46', k: '#74b48a', t: '#c4485a', T: '#8a2c40', l: '#ee8090', r: '#f2c14e', R: '#b8862c', p: '#4a4a5e', P: '#32324a' },
    mild: { j: '#c4574a', J: '#8a3a34', k: '#e2806e', z: '#f4e6d4', p: '#4a5470', P: '#323a54' },
    sommer: { j: '#4a8ae0', J: '#2e62b0', k: '#7ab0f4', z: '#ffffff', c: '#3a4668', C: '#5a6a94', D: '#262e48', p: '#8a8a9a', P: '#64647a', f: '#f4f7ff' },
  },
  woman: {
    winter: { j: '#8a5ac4', J: '#5e3a90', k: '#b088e0', t: '#f4e6d4', T: '#c8b498', l: '#ffffff', r: '#3fc4b0', R: '#26887c', p: '#4a4060', P: '#322a48' },
    mild: { j: '#e0789a', J: '#ac4c70', k: '#f4a4bc', z: '#fff4e0', p: '#4a70a4', P: '#324e7a' },
    sommer: { j: '#ffd24a', J: '#d8a02c', k: '#ffe88a', z: '#ff8a5a', p: '#3a9ad0', P: '#2670a4', f: '#f07a84', F: '#ffffff' },
  },
  boy: {
    winter: { j: '#3a7ae0', J: '#2654a8', k: '#6aa4f4', t: '#ff7a3a', T: '#c4502a', l: '#ffb07a', r: '#8ad04a', R: '#5a9a30', p: '#5a4a3a', P: '#40342a' },
    mild: { j: '#4aaa5a', J: '#2e7a42', k: '#7ad084', z: '#ffffff', p: '#4a5470', P: '#323a54', f: '#e8486a' },
    sommer: { j: '#ff7a3a', J: '#c8522a', k: '#ffa46a', z: '#ffffff', c: '#4aaa5a', C: '#7ad084', D: '#2e7a42', p: '#4a70a4', P: '#324e7a', f: '#f4f7ff' },
  },
  girl: {
    winter: { j: '#f078a8', J: '#b84a7c', k: '#ffa8c8', t: '#ffd24a', T: '#d09a2c', l: '#fff0b0', r: '#8a7ae8', R: '#5e4eb8', p: '#6a5a9a', P: '#4a3e74' },
    mild: { j: '#b48cff', J: '#8460cc', k: '#d4b8ff', z: '#ffd24a', p: '#3f6a9a', P: '#2c4a72', f: '#f078a8' },
    sommer: { j: '#4ad0b0', J: '#2c9c84', k: '#8af0d8', z: '#ffffff', p: '#f078a8', P: '#b84a7c', f: '#ffd24a', F: '#ffffff' },
  },
};
/** ohne Rucksack */
export const noPack = (row: string, j: number) => (j < 2 ? row : j === 2 ? row.replace(/^\.\.ooo/, '....o') : row.replace(/^\.[.o][oyY]+(?=[jJ])/, (m) => '.'.repeat(m.length - 1) + 'o'));
const drop = (rows: string[], out: number[]) => rows.filter((_, j) => !out.includes(j));
const beard = (head: string[]) => head.map((row, j) => (j === 12 ? '...oHhhHhhhhbbho' : j === 13 ? '....oHhHHhhhhhHo' : j === 14 ? '.....oooHhhhhoo' : row));
/** so groß ist die Figur in Pixeln */
export const heightOf = (kind: Kind) => (isChild(kind) ? 38 : 48);

const looks = new Map<string, Look>();
/** Aussehen einer Person bei diesem Wetter */
export function lookOf(kind: Kind, hair: Hair, outfit: Outfit): Look {
  const key = kind + hair + outfit, known = looks.get(key);
  if (known) return known;
  const base = LOOKS[outfit], kid = isChild(kind), female = kind === 'woman' || kind === 'girl', man = kind === 'man';
  // Frauen und Mädchen tragen im Sommer keine Kappe, damit man die Haare sieht
  const bare = outfit === 'mild' || (outfit === 'sommer' && female), face = (head: string[]) => (man ? beard(head) : head);
  const torso = kind === 'classic' ? base.torso : base.torso.map(noPack);
  const look: Look = {
    head: face(bare ? BARE : base.head), bareHead: face(BARE), outfit, kid, pack: kind === 'classic',
    torso: kid ? drop(torso, [5, 7, 9, 12]) : torso, arm: kid ? drop(base.arm, [4, 6, 9]) : base.arm,
    legs: kid ? (rows) => drop(base.legs(rows), [2, 4, 6, 8, 10, 12]) : base.legs,
    pal: { ...base.pal, ...(kind === 'classic' ? {} : COLORS[kind][outfit]), ...HAIR_PAL[hair] },
    hair: kind === 'woman' ? 'long' : kind === 'girl' ? 'tail' : undefined,
    top: bare ? [...BARE.slice(0, 7), '...ohhhhhhhhhhhhho'] : outfit === 'winter' ? HEAD.slice(0, 8)
      : ['', '', '', '......ooooooooo', '.....occcccccccCo', '....occccccccccCo', '...occcccccccccccCo', '...oDDDDDDDDDDDDDo'],
  };
  looks.set(key, look);
  return look;
}
export const LONG_HAIR = ['..oh', '..ohh', '.ohhh', '.ohhhh', '.ohQhhh', '.ohQhhh', '.ohhhhh', '.oHhhhh', '.oHhhhH', '.oHhhhH', '..oHhH', '..oHHo', '...oo'];

/** x, y = linke obere Ecke des 24×48-Rahmens */
export function drawFigureFrame(pose: number, x: number, y: number, mirrored: boolean, breathe = 0, outfit: Outfit = 'winter', shades = false, look: Look = LOOKS[outfit], sway = 0) {
  const p = POSES[pose], flip = mirrored ? FIG_W : 0;
  const legs = look.legs(p.legs), hip = y + FIG_H - legs.length, body = hip + 1 - look.torso.length - p.lift - breathe, top = body - 15;
  let head = pose === 1 ? closed(look.head) : look.head;
  if (shades) head = shaded(head);
  map(legs, x, hip, look.pal, 1, flip);
  map(head, x, top, look.pal, 1, flip);
  map(look.torso, x, body, look.pal, 1, flip);
  if (look.hair) drawHair(look, x, top, flip, sway);
  map(look.arm, x, body + 3, look.pal, 9 + p.arm, flip);
}
/** Haare, die über den Rücken fallen; der Pferdeschwanz schwingt mit */
export function drawHair(look: Look, x: number, top: number, flip: number, sway = 0) {
  if (look.hair === 'long') return map(LONG_HAIR, x, top + 9, look.pal, 0, flip);
  const { h, H, o } = look.pal, px = (dx: number, w: number) => (flip ? x + flip - dx - w : x + dx);
  for (let i = 0; i < 11; i++) {
    const dx = Math.round(1 - Math.sin(i / 4) * 1.5 - (sway * i) / 5), w = i < 2 ? 3 : i > 8 ? 2 : 4;
    r(px(dx - 1, w + 2), top + 9 + i, w + 2, 1, o); r(px(dx, w), top + 9 + i, w, 1, i % 4 === 3 ? H : h);
  }
  r(px(2, 3), top + 8, 3, 3, '#ff5a8a');
}
/* ---------- Katze ---------- */
export const CAT_W = 16, CAT_H = 17;
const CAT = [
  '..o.......o',
  '.oko.....oko',
  '.onkooooonko',
  '.okkkkkkkkko',
  'okeekkkkeekko',
  'okeokkkkeokko',
  'okkkkknkkkkko',
  '.okkkwwwkkko',
  '..ooowwwooo',
  '...okwwwkko',
  '..okkkwwkkKo',
  '..okkkwkkkKKo',
  '.okkokwkkokKo',
  '.okkokkkkokKo',
  '.okkokkkkokko',
  '.owwokkkkowwo',
  '.ooooooooooooo',
];
const CAT_BLINK = CAT.map((row, j) => (j === 4 ? 'okkkkkkkkkkko' : j === 5 ? 'okoookkkoooko' : row));

export function drawCatFrame(blink: boolean, x: number, y: number) {
  map(blink ? CAT_BLINK : CAT, x, y, CAT_PAL, 1);
}

const CAT_SLEEP = [
  '...........o...o',
  '..........okoooko',
  '....ooooooonkkkno',
  '..ookKKKKkokkkkkko',
  '.okKKkkkkkokookooko',
  'okKkkkkkkkokkknkkko',
  'okkkkkkkkkkowwwwko',
  '.ooKKKKKKKooooooo',
  '...ooooooooo',
];
export const drawSleepingCat = (x: number, y: number) => map(CAT_SLEEP, x, y, CAT_PAL);