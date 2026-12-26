/* Maschinenraum als Pixel-Schnitt: Außengerät, Hauswand, Hydraulik, Speicher und Heizkreis (Split-Anlage) */

export type Phase = 'off' | 'heat' | 'dhw' | 'defrost' | 'cool';

export interface PlantState {
  phase: Phase;
  compressor: boolean;
  pump: boolean;
  /** 0 … 1, bestimmt das Tempo */
  speed: number;
  way: 'room' | 'tank';
  backup: boolean;
  booster: boolean;
  tank: number | null;
  night: boolean;
  snow: boolean;
  rain: boolean;
  cold: boolean;
}

export const PW = 480, PH = 260;

type Pt = [number, number];
type Medium = 'gas' | 'liquid' | 'mix' | 'water';

const C = { hot: '#ff5a4f', warm: '#ffa33a', cold: '#3f8cff', suction: '#8fd4ff', supply: '#ff7a48', back: '#8a7cf0', idle: '#4b5474' };

let g: CanvasRenderingContext2D;
const r = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const noise = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
function disc(cx: number, cy: number, rad: number, c: string) {
  for (let y = -rad; y <= rad; y++) { const w = Math.round(Math.sqrt(rad * rad - y * y)); r(cx - w, cy + y, w * 2 + 1, 1, c); }
}

/* ---------- Rohre ---------- */
const length = (p: Pt[]) => p.slice(1).reduce((s, [x, y], i) => s + Math.abs(x - p[i][0]) + Math.abs(y - p[i][1]), 0);
function pointAt(p: Pt[], d: number): Pt {
  for (let i = 1; i < p.length; i++) {
    const [ax, ay] = p[i - 1], [bx, by] = p[i], len = Math.abs(bx - ax) + Math.abs(by - ay);
    if (d <= len) { const t = len ? d / len : 0; return [ax + (bx - ax) * t, ay + (by - ay) * t]; }
    d -= len;
  }
  return p[p.length - 1];
}
function line(p: Pt[], w: number, c: string, dx = 0, dy = 0) {
  for (let i = 1; i < p.length; i++) {
    const [ax, ay] = p[i - 1], [bx, by] = p[i];
    r(Math.min(ax, bx) - (w >> 1) + dx, Math.min(ay, by) - (w >> 1) + dy, Math.abs(bx - ax) + w, Math.abs(by - ay) + w, c);
  }
}
/** Gas fließt als einzelne Blasen, Flüssigkeit als geschlossener Strom, nach dem Expansionsventil beides gemischt */
function pipe(p: Pt[], color: string, medium: Medium, moving: number, t: number, lagged = false) {
  line(p, lagged ? 10 : 8, '#0b0f1e', 1, 1);
  line(p, lagged ? 9 : 7, lagged ? '#2a3050' : '#6d4a3a');
  line(p, 5, moving ? color : C.idle);
  line(p, 1, '#ffffff2e', 0, -1);
  if (!moving) return;
  const total = length(p), gap = medium === 'gas' ? 13 : medium === 'liquid' ? 9 : medium === 'water' ? 16 : 7;
  const speed = (medium === 'gas' ? 46 : medium === 'water' ? 30 : 24) * moving;
  for (let d = (t * speed) % gap, i = 0; d < total; d += gap, i++) {
    const [x, y] = pointAt(p, d);
    if (medium === 'gas') { r(x - 1, y - 1, 3, 3, '#ffffffd0'); r(x - 1, y - 1, 1, 1, color); }
    else if (medium === 'mix') { const s = i % 2 ? 3 : 1; r(x - (s >> 1), y - (s >> 1) + (i % 3) - 1, s, s, '#ffffffc0'); }
    else { r(x - 1, y - 1, 3, 3, '#ffffff8c'); }
  }
}

/* ---------- Kulisse ---------- */
function scenery(s: PlantState, t: number) {
  const sky = s.night ? ['#0d1230', '#151c42', '#202a55'] : s.rain || s.snow ? ['#56648a', '#6b79a0', '#8793b4'] : ['#3f86d8', '#6aaef0', '#a9d8ff'];
  sky.forEach((c, i) => r(0, i * 72, 170, 72, c));
  for (let i = 0; i < 9; i++) { const x = i * 21 - 6, h = 30 + noise(i, 2) * 24; for (let k = 0; k < h; k += 4) r(x + 10 - k / 4, 226 - h + k, 2 + k / 2, 4, s.night ? '#0f2030' : '#2f6b58'); }
  r(0, 222, 170, 5, s.snow ? '#eef4ff' : '#4f9a48'); r(0, 227, 170, 33, '#4a3326');
  for (let i = 0; i < 40; i++) r(noise(i, 3) * 168, 230 + noise(i, 4) * 28, 2, 2, '#66493a');
  // Keller: verputzte Wand und Fliesenboden
  r(184, 0, 296, 248, '#3a3150');
  for (let y = 12; y < 248; y += 24) for (let x = 184 + ((y / 24) % 2) * 14; x < 480; x += 28) r(x, y, 26, 1, '#ffffff0a');
  r(184, 248, 296, 12, '#5a4a62'); for (let x = 184; x < 480; x += 16) r(x, 248, 1, 12, '#3b2f46');
  // Hauswand mit Dämmung
  r(170, 0, 14, 260, '#9a5444'); for (let y = 0; y < 260; y += 7) { r(170, y, 14, 1, '#5f3028'); r(170 + ((y / 7) % 2 ? 4 : 10), y, 1, 7, '#5f3028'); }
  r(181, 0, 3, 260, '#e8c46a');
  // Lampe im Keller
  r(330, 0, 1, 14, '#1b1830'); r(322, 14, 17, 5, '#c9a15a'); r(327, 19, 7, 3, '#fff2b0');
  g.globalAlpha = 0.05; for (let i = 1; i < 6; i++) r(330 - i * 16, 20, i * 32, i * 16, '#ffe9a0'); g.globalAlpha = 1;
  if (s.rain || s.snow)
    for (let i = 0; i < 46; i++) {
      const y = (noise(i, 7) * 222 + t * (s.snow ? 18 : 150)) % 222, x = noise(i, 8) * 166 + (s.snow ? Math.sin(t + i) * 4 : 0);
      r(x, y, s.snow ? 2 : 1, s.snow ? 2 : 5, s.snow ? '#ffffff' : '#a9c8ff');
    }
}

/* ---------- Außengerät ---------- */
function outdoorCase() {
  r(10, 54, 152, 168, '#c9cfde'); r(10, 54, 152, 3, '#eef1f8'); r(159, 57, 3, 165, '#8e96ac');
  r(15, 60, 142, 156, '#20263e');
  r(22, 222, 16, 5, '#2b2b35'); r(134, 222, 16, 5, '#2b2b35');
}
function coil(s: PlantState, t: number) {
  const tint = s.phase === 'defrost' ? '#7a4a52' : s.compressor && s.phase !== 'cool' ? '#35507a' : '#3a4262';
  r(20, 72, 26, 116, tint);
  for (let x = 20; x < 46; x += 3) r(x, 72, 1, 116, '#aeb8d2');
  for (let y = 80; y < 184; y += 13) { r(22, y, 22, 3, '#c97a4a'); r(22, y, 22, 1, '#efab77'); r(y % 26 < 13 ? 43 : 20, y, 3, 16, '#c97a4a'); }
  // Reif sitzt beim Heizen bei Kälte auf den Lamellen, beim Abtauen tropft er ab
  if (s.phase === 'defrost' || (s.cold && s.phase !== 'cool')) for (let i = 0; i < 50; i++) r(20 + noise(i, 11) * 24, 72 + noise(i, 12) * 114, 2, 2, '#f2f8ffc0');
  if (s.phase === 'defrost') {
    for (let i = 0; i < 6; i++) { const y = (t * 40 + noise(i, 13) * 30) % 30; r(22 + i * 4, 188 + y, 1, 3, '#8fd4ff'); }
    for (let i = 0; i < 9; i++) { const u = (t * 0.4 + noise(i, 14)) % 1; g.globalAlpha = 0.5 * (1 - u); disc(24 + noise(i, 15) * 30, 68 - u * 44, 3 + Math.round(u * 4), '#e8eefc'); }
    g.globalAlpha = 1;
  }
  r(18, 188, 30, 3, '#8e96ac');
}
function fan(angle: number) {
  disc(80, 108, 30, '#0f1326'); disc(80, 108, 27, '#2b3352');
  for (let i = 0; i < 4; i++) {
    const a = angle + (i * Math.PI) / 2;
    for (let d = 6; d < 26; d += 2) disc(80 + Math.cos(a + d * 0.025) * d, 108 + Math.sin(a + d * 0.025) * d, Math.max(1, Math.round(d / 6)), d > 18 ? '#9aa4c4' : '#7b85a8');
  }
  disc(80, 108, 6, '#e4eaf6'); disc(80, 108, 2, '#5b6484');
  for (let x = 54; x <= 106; x += 13) r(x, 80, 1, 56, '#ffffff14');
}
function compressor(s: PlantState, t: number) {
  const shake = s.compressor && Math.sin(t * 38) > 0 ? 1 : 0;
  r(108 + shake, 148, 36, 56, '#2a2f3e'); r(112 + shake, 143, 28, 5, '#3a4154'); r(112 + shake, 204, 28, 4, '#3a4154');
  r(112 + shake, 150, 4, 52, '#59627c'); r(140 + shake, 150, 4, 54, '#181c28');
  r(118 + shake, 170, 18, 12, '#151a28'); r(121 + shake, 173, 4, 4, s.compressor ? '#54f0a8' : '#5b6484');
  // Sauggas-Sammler vor dem Verdichter
  r(94, 166, 11, 34, '#3a4154'); r(96, 163, 7, 3, '#59627c'); r(96, 168, 2, 30, '#6d7794');
  r(90, 208, 62, 4, '#8e96ac');
}
function fourWay(s: PlantState) {
  const swapped = s.phase === 'defrost' || s.phase === 'cool';
  r(108, 92, 40, 20, '#8a5a30'); r(108, 92, 40, 3, '#d59a5c'); r(108, 109, 40, 3, '#4c301a');
  r(swapped ? 130 : 112, 98, 14, 8, swapped ? '#ffb03a' : '#54f0a8'); r(148, 98, 5, 8, '#3a4154');
}
function expansionValve(s: PlantState) {
  for (let i = 0; i < 6; i++) { r(70 + i, 199 - 6 + i, 1, 12 - i * 2, '#d59a5c'); r(83 - i, 199 - 6 + i, 1, 12 - i * 2, '#d59a5c'); }
  r(75, 186, 4, 9, '#8e96ac'); r(71, 180, 12, 7, s.compressor ? '#54f0a8' : '#5b6484');
}

/* ---------- Hydraulik im Haus ---------- */
function exchanger(s: PlantState, t: number) {
  r(228, 82, 40, 122, '#8e96ac'); r(228, 82, 40, 3, '#d5dcee'); r(265, 85, 3, 119, '#5b6484');
  const flow = s.compressor ? (s.phase === 'heat' || s.phase === 'dhw' ? 1 : -1) : 0;
  for (let i = 0; i < 6; i++) {
    const x = 231 + i * 6, ref = i % 2 === 0;
    for (let y = 88; y < 198; y += 4) {
      const k = (y - 88) / 110;
      r(x, y, 4, 4, !flow ? '#4b5474' : ref ? (flow > 0 ? (k < 0.55 ? C.hot : C.warm) : k > 0.45 ? C.cold : C.suction) : flow > 0 ? (k < 0.5 ? C.supply : C.back) : k < 0.5 ? C.cold : C.back);
    }
  }
  // Wärme wandert Platte für Platte vom Kältemittel ins Wasser (beim Kühlen und Abtauen umgekehrt)
  if (flow && s.pump)
    for (let i = 0; i < 10; i++) {
      const u = (t * 1.3 + noise(i, 21)) % 1, pair = Math.floor(noise(i, 22) * 3), y = 94 + noise(i, 23) * 96;
      r(231 + pair * 12 + (flow > 0 ? 2 + u * 6 : 8 - u * 6), y, 2, 2, '#fff6c0');
    }
  r(232, 204, 6, 6, '#3a4154'); r(258, 204, 6, 6, '#3a4154');
}
function pumpUnit(s: PlantState, angle: number) {
  disc(296, 184, 13, '#1d6f57'); disc(296, 184, 9, '#d5dcee');
  for (let i = 0; i < 3; i++) for (let d = 2; d < 9; d++) r(296 + Math.cos(angle + i * 2.1 + d * 0.12) * d, 184 + Math.sin(angle + i * 2.1 + d * 0.12) * d, 2, 2, s.pump ? '#1d6f57' : '#5b6484');
  disc(296, 184, 2, '#10241f');
}
function flowSensor() { r(316, 178, 12, 12, '#c9a15a'); r(318, 172, 8, 6, '#3a4154'); r(320, 174, 2, 2, '#54f0a8'); }
function heatingRod(x: number, y: number, on: boolean, t: number) {
  r(x, y - 8, 30, 16, '#59627c'); r(x, y - 8, 30, 2, '#aeb8d2');
  for (let i = 0; i < 22; i += 3) r(x + 4 + i, y - 3 + (i % 2) * 4, 3, 3, on ? (Math.sin(t * 8 + i) > 0 ? '#ffd24a' : '#ff5a4f') : '#2a3050');
}
function threeWay(s: PlantState) {
  r(352, 96, 18, 18, '#8a5a30'); r(352, 96, 18, 2, '#d59a5c'); r(357, 86, 8, 10, '#3a4154');
  const tank = s.way === 'tank';
  r(tank ? 363 : 359, tank ? 103 : 108, tank ? 7 : 5, tank ? 5 : 6, '#54f0a8'); r(357, 103, 5, 5, '#54f0a8');
}
function tankBack(s: PlantState) {
  const temp = s.tank ?? 40;
  r(402, 24, 60, 150, '#b8bfd2'); r(406, 18, 52, 6, '#d5dcee'); r(406, 174, 52, 6, '#8e96ac');
  r(407, 29, 50, 140, '#22304e');
  // warmes Wasser schichtet oben
  const level = Math.max(0.15, Math.min(1, (temp - 20) / 40));
  for (let y = 0; y < 140; y += 4) { const k = y / 140; r(407, 29 + y, 50, 4, k < level * 0.75 ? '#c2503f' : k < level ? '#96507c' : '#3d55a8'); }
  r(402, 24, 3, 150, '#eef1f8'); r(410, 180, 6, 10, '#3a4154'); r(448, 180, 6, 10, '#3a4154');
}
function floorLoop(s: PlantState, t: number) {
  r(330, 210, 150, 38, '#6a5560'); r(330, 210, 150, 4, '#c4895a'); for (let x = 330; x < 480; x += 22) r(x, 210, 1, 4, '#8a5a40');
  if (s.pump && s.way === 'room' && s.phase !== 'cool' && s.phase !== 'defrost')
    for (let i = 0; i < 9; i++) { const u = (t * 0.45 + noise(i, 31)) % 1; g.globalAlpha = 1 - u; r(376 + i * 12 + Math.sin(u * 9 + i) * 2, 208 - u * 22, 2, 4, '#ffb680'); g.globalAlpha = 1; }
}

export function drawPlant(ctx: CanvasRenderingContext2D, s: PlantState, t: number) {
  g = ctx;
  const reverse = s.phase === 'defrost' || s.phase === 'cool';
  const ref = s.compressor ? 0.6 + s.speed : 0, water = s.pump ? 1 : 0;
  scenery(s, t);
  outdoorCase();
  coil(s, t);
  fan(s.compressor && s.phase !== 'defrost' ? t * (7 + s.speed * 8) : 0.6);

  // Außenluft gibt Wärme an die Lamellen ab (beim Kühlen nimmt sie welche auf)
  if (s.compressor && s.phase !== 'defrost')
    for (let i = 0; i < 16; i++) {
      const u = (t * 0.55 + noise(i, 41)) % 1, y = 76 + noise(i, 42) * 108;
      r(s.phase === 'cool' ? 44 - u * 44 : u * 30, y, 3, 2, s.phase === 'cool' ? '#ffb680' : u < 0.7 ? '#ffe08a' : '#8fd4ff');
    }

  // Kältekreis; jede Leitung steht in Fließrichtung beim Heizen und wird beim Abtauen umgedreht
  const way = (p: Pt[]) => (reverse ? [...p].reverse() : p);
  pipe([[126, 143], [126, 112]], C.hot, 'gas', ref, t);
  pipe(way([[140, 92], [140, 78], [214, 78], [214, 98], [229, 98]]), reverse ? C.suction : C.hot, 'gas', ref, t, true);
  pipe(way([[229, 192], [214, 192], [214, 232], [160, 232], [160, 214], [99, 214], [99, 199], [84, 199]]), reverse ? C.cold : C.warm, reverse ? 'mix' : 'liquid', ref, t, true);
  pipe(way([[70, 199], [56, 199], [56, 178], [44, 178]]), reverse ? C.warm : C.cold, reverse ? 'liquid' : 'mix', ref, t);
  pipe(way([[33, 72], [33, 64], [116, 64], [116, 92]]), reverse ? C.hot : C.suction, 'gas', ref, t);
  pipe([[114, 112], [114, 130], [99, 130], [99, 163]], C.suction, 'gas', ref, t);
  pipe([[105, 190], [108, 190]], C.suction, 'gas', ref, t);
  compressor(s, t);
  fourWay(s);
  expansionValve(s);

  // Wasserkreis: Rücklauf → Pumpe → Plattentauscher → Heizstab → Dreiwegeventil
  const supply = reverse ? C.cold : C.supply, tankWay = s.way === 'tank';
  const toTank = tankWay ? water : 0, toRoom = tankWay ? 0 : water;
  floorLoop(s, t);
  tankBack(s);
  pipe([[370, 105], [386, 105], [386, 70], [446, 70], [446, 82], [418, 82], [418, 96], [446, 96], [446, 110], [418, 110], [418, 124], [446, 124], [446, 138], [392, 138], [392, 184], [344, 184]], supply, 'water', toTank, t);
  pipe([[361, 114], [361, 224], [466, 224], [466, 232], [376, 232], [376, 240], [466, 240]], supply, 'water', toRoom, t);
  pipe([[466, 240], [344, 240], [344, 184]], C.back, 'water', toRoom, t);
  pipe([[344, 184], [268, 184]], C.back, 'water', water, t);
  pipe([[268, 105], [352, 105]], supply, 'water', water, t);
  exchanger(s, t);
  pumpUnit(s, s.pump ? t * 9 : 0.4);
  flowSensor();
  heatingRod(292, 105, s.backup, t);
  threeWay(s);
  // Elektro-Heizpatrone im Speicher
  r(462, 46, 8, 10, '#3a4154'); for (let x = 430; x < 462; x += 5) r(x, 49 + (x % 2) * 3, 4, 3, s.booster ? '#ffd24a' : '#7b85a8');
  // Zapfleitungen am Speicher
  r(430, 4, 5, 14, '#c97a4a'); r(412, 180, 3, 14, '#3f8cff');
}
