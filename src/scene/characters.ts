/* Figur und Katze als echte Pixel-Art: jedes Zeichen ist ein Pixel, "." ist durchsichtig.
   Zum Weiterentwickeln einfach Buchstaben ändern – oder die Vorlage als PNG übermalen. */
import { r } from './draw';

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

export const LOOKS: Record<Outfit, { head: string[]; torso: string[]; arm: string[]; legs: (rows: string[]) => string[]; pal: Record<string, string> }> = {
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

/** x, y = linke obere Ecke des 24×48-Rahmens */
export function drawFigureFrame(pose: number, x: number, y: number, mirrored: boolean, breathe = 0, outfit: Outfit = 'winter', shades = false) {
  const p = POSES[pose], look = LOOKS[outfit], flip = mirrored ? FIG_W : 0, top = y + 2 - p.lift - breathe;
  let head = pose === 1 ? closed(look.head) : look.head;
  if (shades) head = shaded(head);
  map(look.legs(p.legs), x, y + 31, look.pal, 1, flip);
  map(head, x, top, look.pal, 1, flip);
  map(look.torso, x, top + 15, look.pal, 1, flip);
  map(look.arm, x, top + 18, look.pal, 9 + p.arm, flip);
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