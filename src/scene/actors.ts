/* Bewegliche Bewohner: Spielfigur, Katze – und das Gras, das auf sie reagiert */
import { GY, HX, HW } from './constants';
import { H } from '../state';
import { config } from '../config/store';
import { bodies, catInside, ch, chosenAt, climbing, headPos, hopHeight, onGround, resting, restTime, type Body } from './moves';
import { memberOf } from './household';
import { hasCat } from '../data/family';
import { drawBathing, drawClimbing, drawSitting, drawSleeping, drawSwinging } from './cozy';
import { g, rnd, r } from './draw';
import { OY, T, cam, light } from './view';
import { WX } from './weather';
import { sprite } from './sprites';
import { ext } from '../data/extras';
import { partying } from '../data/party';
import { CAT_H, CAT_W, FIG_FRAMES, FIG_H, FIG_W, drawCatFrame, drawFigureFrame, drawSleepingCat, heightOf, lookOf, type Look, type Outfit } from './characters';

/** unter einem Dach braucht man keinen Schirm */
const underRoof = (x: number) => (x > HX - 14 && x < HX + HW + 14) || (x > 826 && x < 1050);

function umbrella(cx: number, top: number) {
  for (let y = 0; y < 10; y++) {
    const w = Math.round(22 * Math.sqrt(1 - (y * y) / 100));
    r(cx - w, top - y, w * 2 + 1, 1, y < 2 ? '#c2305a' : '#ea4a6c');
    if (y > 2) r(cx + w * 0.35, top - y, w * 0.3, 1, '#ff86a0');
  }
  for (let i = -2; i <= 2; i++) r(cx + i * 10 - 2, top + 1, 5, 2, '#c2305a');
  r(cx, top - 12, 1, 3, '#e4eaf6');
  r(cx, top + 1, 1, 32, '#e4eaf6');
}

/** Kleidung richtet sich nach Außentemperatur und Schnee */
export function outfit(): Outfit {
  const t = WX.temp;
  if (WX.snow || (t !== null && t < 10)) return 'winter';
  return t !== null && t >= 20 ? 'sommer' : 'mild';
}

const lookFor = (b: Body) => { const m = memberOf(b); return lookOf(m.kind, m.hair, outfit()); };
/** abends auf dem Sofa eingenickt – nur wer nicht gesteuert wird */
export const dozing = (b: Body) => b !== ch && resting(b) === 'sofa' && (H % 24 >= 22 || H % 24 < 6.5);

/** alle, die daheim sind; die gesteuerte Figur steht vorn */
export function figures() {
  const all = bodies.filter((b) => b.present).sort((a, b) => Number(a === ch) - Number(b === ch));
  const inBed = all.filter((b) => resting(b) === 'bed');
  if (inBed.length) drawSleeping(Math.max(...inBed.map((b) => restTime(b))), inBed.map((b) => ({ look: lookFor(b), slot: b.slot })));
  for (const b of all) figure(b);
}
function figure(b: Body) {
  const at = resting(b), look = lookFor(b);
  if (at === 'sofa') return drawSitting(b.x, look, dozing(b));
  if (at === 'bed') return;
  if (at === 'bath') return drawBathing(restTime(b), look);
  if (at === 'swing') return drawSwinging(look);
  if (climbing(b)) return drawClimbing(b.x, GY - b.lift, look);
  // bei einer Siegerehrung hüpfen alle
  const hop = partying() ? Math.round(Math.abs(Math.sin(T * 7 + b.id)) * 12) : hopHeight(b);
  g.save();
  g.translate(0, -hop - Math.round(b.lift));
  drawFigure(b, look);
  g.restore();
}

function drawFigure(b: Body, person: Look) {
  const x = Math.round(b.x), dir = b.dir < 0 ? -1 : 1, moving = Math.abs(b.t - b.x) > 1, { kind } = memberOf(b), small = 48 - heightOf(kind);
  // Schrittfolge hängt an der Strecke, damit die Füße nicht rutschen
  const stride = small ? 8 : 10, pose = moving ? 2 + (((Math.floor(b.x / stride) % 4) + 4) % 4) : (T + b.id * 1.3) % 3.7 > 3.55 ? 1 : 0;
  const look = outfit();
  const img = kind === 'classic' ? sprite(look === 'winter' ? 'figur' : 'figur-' + look) : undefined;
  if (WX.rain && !underRoof(x)) umbrella(x + dir * 6, GY - FIG_H - 4 + small);
  if (img) {
    const w = img.width / FIG_FRAMES;
    g.save();
    g.translate(x, GY);
    g.scale(dir, 1);
    g.drawImage(img, pose * w, 0, w, img.height, -w / 2, -img.height, w, img.height);
    g.restore();
    return;
  }
  const breathe = !moving && Math.sin(T * 2.2 + b.id) > 0.6 ? 1 : 0;
  // flatterndes Schalende, hinter dem Körper
  for (let i = 0; look === 'winter' && i < 15; i++) {
    const sx = x - dir * (5 + i);
    const sy = GY - 29 + small - breathe + Math.sin(T * 7 - i * 0.55) * (1 + WX.wind * 4) * (i / 8) + i * (0.45 - WX.wind * 0.4);
    r(sx, sy, 1, i < 11 ? 4 : 2, i % 5 < 3 ? person.pal.r : person.pal.w);
  }
  const sunny = look === 'sommer' && kind !== 'boy' && kind !== 'girl' && !WX.rain && WX.cloud < 0.6 && light > 0.45;
  drawFigureFrame(pose, x - FIG_W / 2, GY - FIG_H, dir < 0, breathe, look, sunny, person, moving ? 2 + Math.sin(T * 10) : Math.sin(T * 1.6 + b.id) * 0.8);
}

/** Pfeil über der gesteuerten Figur (kurz nach dem Wechsel) und auf Wunsch die Namen */
export function tags() {
  const all = bodies.filter((b) => b.present && !b.leaving);
  if (all.length < 2) return;
  const names = config.options.showNames ? ext().names ?? [] : [];
  for (const b of all) {
    const [x, y] = headPos(b, 48 - heightOf(memberOf(b).kind)), px = Math.round(x - cam), py = Math.round(y + OY), name = names[b.id];
    const label = name && resting(b) !== 'bed' ? 9 : 0;
    if (label) {
      g.font = 'bold 8px ui-monospace, Menlo, Consolas, monospace'; g.textAlign = 'center';
      g.lineWidth = 3; g.strokeStyle = '#141a30'; g.lineJoin = 'round';
      g.strokeText(name, px, py - 3); g.fillStyle = b === ch ? '#ffe27a' : '#f4f7ff'; g.fillText(name, px, py - 3);
    }
    if (b === ch && (T - chosenAt < 5 || label)) {
      const ay = py - label - 9 - Math.round(Math.abs(Math.sin(T * 4)) * 3);
      for (let i = 0; i < 5; i++) { r(px - 5 + i, ay + i, 11 - i * 2, 2, '#241830'); if (i < 4) r(px - 4 + i, ay + i, 9 - i * 2, 1, '#ffd24a'); }
    }
  }
}

export function cat() {
  if (!hasCat()) return;
  if (catInside()) {
    // drinnen auf dem Sofa, atmet ruhig
    const breathe = Math.sin(T * 1.6) > 0.3 ? 1 : 0;
    drawSleepingCat(HX + 122, 353 - breathe);
    for (let i = 0; i < 3; i++) {
      const u = (i / 3 + T * 0.25) % 1;
      if (u < 0.85) { const zx = HX + 142 + u * 10, zy = 350 - u * 20; r(zx, zy, 3, 1, '#ffffff'); r(zx + 1, zy + 1, 1, 1, '#ffffff'); r(zx, zy + 2, 3, 1, '#ffffff'); }
    }
    return;
  }
  const x = 1148, base = GY - 33, tail = Math.sin(T * 1.7) * 7, blink = Math.sin(T * 0.8) > 0.96;
  for (let i = 0; i < 16; i++) r(x + 5 + i * 0.45 + tail * (i / 16) ** 2, base - 3 + i, 3, 2, i % 6 === 5 ? '#5e4866' : '#3e2e42');
  const img = sprite('katze');
  if (img) {
    const w = img.width / 2;
    g.drawImage(img, blink ? w : 0, 0, w, img.height, Math.round(x - w / 2), base + 1 - img.height, w, img.height);
  } else drawCatFrame(blink, x - CAT_W / 2, base + 1 - CAT_H);
}

export function meadow(season: string, snow: boolean) {
  const cols = snow ? ['#c3d3f0', '#eef4ff'] : season === 'autumn' ? ['#8a8a3a', '#d0b450'] : season === 'winter' ? ['#4a7a58', '#8aac6a'] : ['#3f9450', '#a4e06a'];
  const walkers = bodies.filter((b) => b.present && onGround(b));
  for (let i = 0; i < 620; i++) {
    const x = -200 + rnd(i, 101) * 1600;
    if (x > 362 && x < 824) continue;
    const h = (snow ? 2 : 3) + rnd(i, 102) * (rnd(i, 104) > 0.9 ? 13 : 7);
    let push = 0;
    for (const b of walkers) { const d = x - b.x; if (Math.abs(d) < 14) push = (d > 0 ? 1 : -1) * (14 - Math.abs(d)) * 0.5; }
    const bend = Math.sin(T * 2.4 + x * 0.045) * (1 + WX.wind * 5) * (h / 10) + push;
    const c = cols[i % 2];
    r(x, GY - h * 0.5, 1, h * 0.5, c);
    r(x + bend * 0.5, GY - h, 1, h * 0.55, c);
    if (!snow && (season === 'summer' || season === 'spring') && i % 13 === 0) {
      const f = ['#ff6a8a', '#ffd23f', '#c48aff', '#ffffff'][i % 4];
      r(x + bend - 1, GY - h - 2, 4, 2, f);
      r(x + bend, GY - h - 3, 2, 4, f);
      r(x + bend, GY - h - 2, 2, 2, '#ffe27a');
    }
  }
}
