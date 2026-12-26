/* Austauschbare Objekte. Liegt src/sprites/<name>.png vor, wird das Bild verwendet,
   sonst die Zeichnung hier. box = [x, y, breite, höhe] in der Szene; ein Bild wird
   unten mittig in dieser Box ausgerichtet. */
import { GY, HX } from './constants';
import { r, poly, disc, line, solid, rnd, conifer, books } from './draw';
import { CAT_H, CAT_W, FIG_FRAMES, FIG_H, FIG_W, drawCatFrame, drawFigureFrame } from './characters';

import { binKind } from '../bins';

export interface SceneObject {
  box: (at: number) => [number, number, number, number];
  draw: (at: number) => void;
}

function bin(color: string, h: number, icon: 'bio' | 'rest' | 'paper' | 'gelb'): SceneObject {
  return {
    box: (x) => [x - 3, GY - h - 17, 38, h + 18],
    draw: (x) => {
      const y = GY - h - 5, dark = sh2(color, 0.7), light = sh2(color, 1.3);
      // Griffbügel hinten, Körper mit Rippen
      r(x + 7, y - 11, 14, 2, '#3a425c'); r(x + 8, y - 10, 2, 4, '#3a425c'); r(x + 18, y - 10, 2, 4, '#3a425c');
      solid(x, y, 24, h, color, 7);
      r(x + 2, y + 4, 1, h - 9, light); r(x + 21, y + 3, 1, h - 7, dark);
      r(x + 1, y + h - 7, 22, 1, dark);
      // Deckel mit Kante
      solid(x - 2, y - 6, 28, 5, sh2(color, 0.82), 7);
      r(x - 2, y - 6, 28, 1, light);
      // Aufkleber
      r(x + 6, y + 6, 12, 11, '#f4f7ff'); r(x + 6, y + 16, 12, 1, '#b9c2da');
      if (icon === 'bio') { disc(x + 12, y + 11, 3, '#2fa556', 4); line(x + 9, y + 15, x + 15, y + 8, '#1c6b38'); }
      if (icon === 'gelb') { line(x + 8, y + 14, x + 12, y + 8, '#a07808'); line(x + 12, y + 8, x + 16, y + 14, '#a07808'); line(x + 8, y + 14, x + 16, y + 14, '#a07808'); r(x + 11, y + 11, 3, 2, '#f2c230'); }
      if (icon === 'paper') { for (let k = 0; k < 3; k++) r(x + 8, y + 8 + k * 3, 8, 1, '#2f68c8'); }
      if (icon === 'rest') { disc(x + 12, y + 11, 4, '#5b6378'); disc(x + 12, y + 11, 2, '#f4f7ff'); }
      for (const wx of [x + 4, x + 20]) { disc(wx, GY - 4, 4, '#10131c'); disc(wx, GY - 4, 2, '#4a5270'); disc(wx, GY - 4, 1, '#c3cbe0'); }
    },
  };
}
// Farbe heller/dunkler – solid() braucht eine Hex-Farbe
const sh2 = (c: string, f: number) =>
  '#' + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(c.substr(i, 2), 16) * f)).toString(16).padStart(2, '0')).join('');

export const OBJECTS: Record<string, SceneObject> = {
  'tonne-bio': bin('#3ecf6a', 36, 'bio'),
  'tonne-rest': bin('#8a93a8', 36, 'rest'),
  'tonne-single': bin('#8a93a8', 26, 'rest'),
  'tonne-papier': bin('#3d8bff', 36, 'paper'),
  'tonne-gelb': bin('#f2c230', 36, 'gelb'),
  // Eigener Entwurf: ein kompaktes E-Auto ohne Vorbild, die Front zeigt nach links
  auto: {
    box: () => [832, GY - 68, 210, 70],
    draw: () => {
      const paint = '#1f8f8a', light = '#46bdb2', dark = '#146462', edge = '#08282c', black = '#10131c';
      const outline = (pts: number[][], c: string) => {
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i], b = pts[(i + 1) % pts.length];
          line(a[0], a[1], b[0], b[1], c);
        }
      };
      // Karosserie
      const body = [[840, GY - 10], [836, GY - 22], [838, GY - 31], [846, GY - 38], [862, GY - 43], [898, GY - 47], [928, GY - 66], [942, GY - 69],
        [1000, GY - 69], [1018, GY - 63], [1029, GY - 47], [1033, GY - 38], [1033, GY - 15], [1026, GY - 8], [846, GY - 8]];
      poly(body, paint);
      // Licht auf Haube und Dach, Schatten unten
      poly([[846, GY - 37], [862, GY - 42], [898, GY - 46], [906, GY - 42], [866, GY - 38]], light);
      r(944, GY - 68, 56, 2, light);
      r(842, GY - 20, 188, 8, dark);
      outline(body, edge);

      // Fenster mit Spiegelung, B-Säule, Türfugen
      poly([[906, GY - 47], [931, GY - 63], [944, GY - 65], [997, GY - 65], [1012, GY - 61], [1021, GY - 47]], '#2a3d63');
      poly([[918, GY - 48], [938, GY - 63], [950, GY - 63], [930, GY - 48]], '#6d93c4');
      poly([[978, GY - 48], [990, GY - 63], [995, GY - 63], [983, GY - 48]], '#47689a');
      r(962, GY - 65, 4, 19, black);
      line(906, GY - 46, 910, GY - 20, dark); line(964, GY - 46, 964, GY - 18, dark); line(1018, GY - 46, 1012, GY - 24, dark);
      r(946, GY - 39, 9, 2, light); r(1000, GY - 39, 9, 2, light);
      // Außenspiegel
      r(900, GY - 50, 9, 6, black); r(901, GY - 50, 7, 2, light);
      // Scheinwerfer, Rücklicht, Ladeklappe, Stoßfänger
      poly([[839, GY - 34], [850, GY - 37], [852, GY - 33], [838, GY - 29]], '#f4fbff');
      r(1025, GY - 45, 7, 9, '#d8243f'); r(1026, GY - 45, 5, 2, '#ff8a96');
      r(842, GY - 28, 7, 5, dark); r(844, GY - 27, 3, 3, black);
      r(838, GY - 16, 16, 6, black); r(1018, GY - 16, 14, 6, black);
      r(886, GY - 12, 96, 4, black);

      // Radkästen und Räder
      for (const x of [870, 998]) {
        disc(x, GY - 14, 18, edge);
        disc(x, GY - 13, 14, black); disc(x, GY - 13, 9, '#8b93ad'); disc(x, GY - 13, 8, '#2c3454');
        for (let i = 0; i < 5; i++) {
          const a = i * 1.2566 - 1.2;
          line(x, GY - 13, x + Math.cos(a) * 8, GY - 13 + Math.sin(a) * 8, '#d5dbee', 2);
        }
        disc(x, GY - 13, 2, '#e8ecf8');
      }
    },
  },
  waermepumpe: {
    box: () => [302, GY - 74, 72, 75],
    draw: () => {
      // Sockel mit Füßen
      solid(304, GY - 6, 56, 6, '#6a728a', 10);
      r(310, GY - 11, 8, 5, '#3a4058'); r(344, GY - 11, 8, 5, '#3a4058');
      solid(308, GY - 66, 48, 55, '#e4eaf8', 10);
      r(310, GY - 64, 44, 1, '#ffffff'); r(309, GY - 15, 46, 1, '#b4bed8');
      // Lüftergitter
      disc(328, GY - 38, 19, '#c3cbe0'); disc(328, GY - 38, 18, '#7a84a4'); disc(328, GY - 38, 16, '#141a30');
      for (let a = 0; a < 6.28; a += 0.22) {
        r(328 + Math.cos(a) * 12, GY - 38 + Math.sin(a) * 12, 1, 1, '#3a4466');
        r(328 + Math.cos(a) * 7, GY - 38 + Math.sin(a) * 7, 1, 1, '#3a4466');
      }
      // Schlitze, Typenschild, Schrauben
      for (let y = GY - 56; y < GY - 20; y += 5) { r(347, y, 7, 2, '#8b97b8'); r(347, y + 2, 7, 1, '#ffffff'); }
      r(311, GY - 63, 12, 3, '#3d8bff'); r(312, GY - 62, 6, 1, '#ffffff');
      for (const [x, y] of [[310, GY - 58], [353, GY - 63], [310, GY - 18], [353, GY - 18]]) r(x, y, 1, 1, '#6a728a');
      // isolierte Leitungen zum Haus
      r(357, GY - 30, 15, 4, '#2a2f44'); r(357, GY - 30, 15, 1, '#6a728a');
      r(357, GY - 22, 15, 4, '#2a2f44'); r(357, GY - 22, 15, 1, '#6a728a');
    },
  },
  laterne: {
    box: (x) => [x - 9, GY - 130, 21, 131],
    draw: (x) => {
      r(x - 4, GY - 5, 11, 5, '#3a3f5a'); r(x, GY - 104, 3, 100, '#4c5478'); r(x + 2, GY - 104, 1, 100, '#8a94bc');
      solid(x - 5, GY - 120, 13, 15, '#3a3f5a'); r(x - 3, GY - 118, 9, 11, '#ffe9a8');
      poly([[x - 8, GY - 120], [x + 1, GY - 129], [x + 11, GY - 120]], '#3a3f5a');
    },
  },
  briefkasten: {
    box: () => [1067, GY - 50, 30, 51],
    draw: () => { r(1076, GY - 28, 4, 28, '#8a6a52'); solid(1068, GY - 46, 21, 18, '#e8b84a', 6); r(1072, GY - 40, 13, 2, '#8a6a2a'); },
  },
  bett: {
    box: () => [HX + 26, 244, 98, 43],
    draw: () => {
      // Kopfteil mit Rundung, Fußteil
      solid(HX + 30, 254, 8, 28, '#8a5a40'); disc(HX + 34, 254, 4, '#a87048'); r(HX + 32, 258, 4, 18, '#a87048');
      solid(HX + 112, 266, 6, 16, '#8a5a40'); disc(HX + 115, 266, 3, '#a87048');
      r(HX + 40, 278, 4, 8, '#5a3a30'); r(HX + 108, 278, 4, 8, '#5a3a30'); r(HX + 38, 275, 74, 5, '#8a5a40');
      // Matratze, Kissen, Flickendecke
      solid(HX + 38, 266, 74, 9, '#f6f0e4', 6);
      solid(HX + 40, 257, 16, 9, '#ffffff'); r(HX + 42, 261, 12, 1, '#d8d4e8'); solid(HX + 52, 260, 12, 7, '#e8e4f8');
      r(HX + 64, 263, 48, 14, '#d96a8c');
      const patch = ['#f08fae', '#8a8ae0', '#f2c14e', '#6fc0bd'];
      for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) r(HX + 65 + i * 8, 265 + j * 6, 7, 5, (i + j) % 2 ? '#d96a8c' : patch[(i * 3 + j) % 4]);
      r(HX + 62, 261, 6, 16, '#f6f0e4'); r(HX + 62, 261, 1, 16, '#d8d4c8');
      // Teddy
      disc(HX + 47, 254, 4, '#b8804a'); disc(HX + 44, 250, 2, '#b8804a'); disc(HX + 50, 250, 2, '#b8804a'); r(HX + 45, 253, 1, 1, '#2a2030'); r(HX + 49, 253, 1, 1, '#2a2030'); disc(HX + 47, 256, 2, '#e8c8a0');
    },
  },
  badewanne: {
    box: () => [HX + 304, 250, 82, 36],
    draw: () => {
      // Armatur
      r(HX + 372, 250, 3, 12, '#f2c14e'); r(HX + 366, 250, 9, 3, '#f2c14e'); r(HX + 376, 256, 4, 3, '#f2c14e');
      // Wanne auf Löwenfüßen
      for (const x of [HX + 316, HX + 366]) { disc(x, 281, 4, '#c9a46a'); r(x - 4, 283, 9, 2, '#a8844a'); }
      poly([[HX + 308, 262], [HX + 376, 262], [HX + 370, 279], [HX + 362, 282], [HX + 322, 282], [HX + 314, 279]], '#f2f6fc');
      r(HX + 306, 259, 72, 5, '#ffffff'); r(HX + 306, 263, 72, 1, '#b8c4dc'); r(HX + 316, 272, 52, 1, '#d4dcee'); r(HX + 322, 279, 40, 2, '#c4cede');
      // Schaum und Ente
      for (let i = 0; i < 20; i++) disc(HX + 312 + rnd(i, 71) * 56, 258 - rnd(i, 72) * 3, 2 + rnd(i, 73) * 2, i % 3 ? '#ffffff' : '#e4f4ff');
      disc(HX + 344, 253, 4, '#ffd23f', 3); disc(HX + 348, 249, 3, '#ffd23f'); r(HX + 350, 249, 3, 2, '#f08030'); r(HX + 348, 248, 1, 1, '#2a2030');
    },
  },
  regal: {
    box: () => [HX + 27, 304, 36, 77],
    draw: () => {
      solid(HX + 28, 318, 34, 62, '#8a5a40'); r(HX + 30, 320, 30, 58, '#5a382c');
      for (const y of [336, 356, 376]) { r(HX + 30, y, 30, 2, '#c4895a'); r(HX + 30, y + 2, 30, 1, '#3a2420'); }
      books(HX + 31, 336, 7, 336); books(HX + 31, 356, 4, 356); books(HX + 31, 376, 7, 376);
      solid(HX + 50, 347, 8, 9, '#6ab0e8'); r(HX + 52, 345, 4, 2, '#4a8ac0');
      // Globus obendrauf
      disc(HX + 52, 310, 6, '#4a8ae0'); r(HX + 48, 308, 5, 3, '#5ac08a'); r(HX + 53, 312, 3, 2, '#5ac08a'); r(HX + 51, 316, 3, 2, '#c9a46a'); r(HX + 48, 317, 9, 1, '#c9a46a');
    },
  },
  sofa: {
    box: () => [HX + 72, 338, 116, 43],
    draw: () => {
      r(HX + 80, 374, 3, 6, '#3a2620'); r(HX + 176, 374, 3, 6, '#3a2620');
      // Rückenlehne mit drei Kissen
      solid(HX + 84, 344, 90, 22, '#3a8c9a', 8);
      for (const x of [HX + 86, HX + 116, HX + 145]) { r(x, 346, 27, 14, '#4aa4ae'); r(x, 346, 27, 1, '#8ad4d8'); r(x, 359, 27, 1, '#2f7482'); }
      // Sitzfläche und Armlehnen
      solid(HX + 84, 361, 90, 13, '#4aa4ae', 6); r(HX + 114, 362, 1, 11, '#2f7482'); r(HX + 144, 362, 1, 11, '#2f7482'); r(HX + 85, 361, 88, 2, '#7ac8cc');
      for (const x of [HX + 74, HX + 172]) { solid(x, 353, 11, 21, '#2f7482', 6); disc(x + 5, 353, 5, '#3a8c9a', 3); r(x + 2, 351, 6, 1, '#8ad4d8'); }
      // Zierkissen
      poly([[HX + 90, 350], [HX + 105, 347], [HX + 108, 361], [HX + 93, 363]], '#f2b84a'); r(HX + 96, 353, 6, 4, '#ffe0a0');
      poly([[HX + 152, 347], [HX + 166, 350], [HX + 163, 363], [HX + 149, 361]], '#e2607a'); r(HX + 155, 353, 6, 4, '#ffb0c0');
      // Strickdecke über der Lehne
      r(HX + 172, 350, 12, 18, '#f4ead8'); for (let y = 353; y < 368; y += 4) r(HX + 172, y, 12, 1, '#c8a888'); for (let x = HX + 173; x < HX + 184; x += 3) r(x, 368, 1, 3, '#f4ead8');
    },
  },  weihnachtsbaum: {
    box: () => [HX + 384, 313, 40, 68],
    draw: () => {
      conifer(HX + 402, 380, 58, ['#1f6a48', '#2b8a58', '#5cc47a'], false);
      for (let i = 0; i < 22; i++) {
        const y = 328 + rnd(i, 81) * 42, w = (y - 322) * 0.24;
        disc(HX + 402 + (rnd(i, 82) - 0.5) * w * 2, y, 1.5, ['#ff5a5a', '#ffd24a', '#5ab4ff'][i % 3]);
      }
      poly([[HX + 402, 314], [HX + 405, 321], [HX + 399, 321]], '#ffe27a');
      for (const [x, c] of [[386, '#e2484e'], [410, '#4a8ae0']] as [number, string][]) {
        solid(HX + x, 370, 11, 10, c); r(HX + x + 4, 370, 2, 10, '#ffe27a');
      }
    },
  },
  waschmaschine: {
    box: () => [HX + 261, 423, 47, 56],
    draw: () => {
      solid(HX + 262, 440, 38, 38, '#e8ecf6', 6); r(HX + 263, 449, 36, 1, '#b8c0d4');
      r(HX + 265, 443, 9, 4, '#4a8ae0'); disc(HX + 292, 445, 3, '#8b97b8'); r(HX + 292, 443, 1, 2, '#ffffff'); r(HX + 278, 443, 8, 4, '#141a30'); r(HX + 279, 444, 4, 1, '#2be3a7');
      disc(HX + 281, 463, 12, '#aeb8d0'); disc(HX + 281, 463, 10, '#5e6988'); disc(HX + 281, 463, 8, '#35508a');
      disc(HX + 278, 466, 4, '#e8486a', 3); disc(HX + 284, 467, 4, '#f4f1ea', 2); line(HX + 276, 460, HX + 280, 457, '#b8d8f8');
      // Wäschekorb
      for (let i = 0; i < 5; i++) r(HX + 268 + i * 5, 425 + (i % 2), 5, 6, ['#f07a8a', '#8fd0f4', '#c9e27a'][i % 3]);
      solid(HX + 266, 429, 28, 11, '#e2b07a'); for (let x = HX + 269; x < HX + 292; x += 4) r(x, 431, 1, 8, '#a87848');
    },
  },
  fahrrad: {
    box: () => [HX + 306, 446, 44, 33],
    draw: () => {
      for (const x of [HX + 316, HX + 339]) {
        disc(x, 468, 9, '#171a26'); disc(x, 468, 7, '#565a78');
        for (let i = 0; i < 8; i++) line(x, 468, x + Math.cos(i * 0.785) * 7, 468 + Math.sin(i * 0.785) * 7, '#aeb8d0');
        disc(x, 468, 1, '#f4f7ff');
      }
      const c = '#ff6a4a';
      line(HX + 316, 468, HX + 324, 456, c, 2); line(HX + 324, 456, HX + 335, 456, c, 2); line(HX + 335, 456, HX + 327, 468, c, 2);
      line(HX + 316, 468, HX + 327, 468, c); line(HX + 324, 456, HX + 327, 468, c, 2); line(HX + 339, 468, HX + 334, 452, c, 2);
      r(HX + 320, 452, 8, 2, '#3a2620'); r(HX + 323, 454, 2, 3, '#aeb8d0'); line(HX + 334, 452, HX + 338, 450, '#3a425c', 2); r(HX + 338, 449, 4, 2, '#3a425c');
      disc(HX + 327, 468, 2, '#c3cbe0');
    },
  },
  // Bildstreifen: 6 Bilder (stehen, blinzeln, 4 Schritte) bzw. 2 Bilder (Augen auf, zu)
  figur: {
    box: () => [0, 0, FIG_W * FIG_FRAMES, FIG_H],
    draw: () => { for (let i = 0; i < FIG_FRAMES; i++) drawFigureFrame(i, i * FIG_W, 0, false); },
  },
  'figur-mild': {
    box: () => [0, 0, FIG_W * FIG_FRAMES, FIG_H],
    draw: () => { for (let i = 0; i < FIG_FRAMES; i++) drawFigureFrame(i, i * FIG_W, 0, false, 0, 'mild'); },
  },
  'figur-sommer': {
    box: () => [0, 0, FIG_W * FIG_FRAMES, FIG_H],
    draw: () => { for (let i = 0; i < FIG_FRAMES; i++) drawFigureFrame(i, i * FIG_W, 0, false, 0, 'sommer'); },
  },
  katze: {
    box: () => [0, 0, CAT_W * 2, CAT_H],
    draw: () => { drawCatFrame(false, 0, 0); drawCatFrame(true, CAT_W, 0); },
  },
};

export const binObject = (name: string) => {
  const kind = binKind(name);
  if (kind !== 'residual') return { organic: 'tonne-bio', paper: 'tonne-papier', packaging: 'tonne-gelb' }[kind];
  return /single|klein|small/i.test(name) ? 'tonne-single' : 'tonne-rest';
};
