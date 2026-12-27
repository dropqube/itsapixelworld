/* Bewegliche Bewohner: Spielfigur, Katze – und das Gras, das auf sie reagiert */
import { WW, GY, HX, HW } from './constants';
import { ch, climbing, hopHeight, lift, resting, restTime } from './moves';
import { drawBathing, drawClimbing, drawSitting, drawSleeping } from './cozy';
import { g, rnd, r } from './draw';
import { T, light } from './view';
import { WX } from './weather';
import { sprite } from './sprites';
import { ext } from '../data/extras';
import { partying } from '../data/party';
import { CAT_H, CAT_W, FIG_FRAMES, FIG_H, FIG_W, drawCatFrame, drawFigureFrame, drawSleepingCat, type Outfit } from './characters';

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

export function figure() {
  if (!ext().home) return;
  // bei einer Siegerehrung hüpft die Figur
  const at = resting(), look = outfit();
  if (at === 'sofa') return drawSitting(ch.x, look);
  if (at === 'bed') return drawSleeping(restTime());
  if (at === 'bath') return drawBathing(restTime(), look);
  if (climbing()) return drawClimbing(ch.x, GY - lift, look);
  const hop = partying() ? Math.round(Math.abs(Math.sin(T * 7)) * 12) : hopHeight();
  g.save();
  g.translate(0, -hop - Math.round(lift));
  drawFigure();
  g.restore();
}

function drawFigure() {
  const x = Math.round(ch.x), dir = ch.dir < 0 ? -1 : 1, moving = Math.abs(ch.t - ch.x) > 1;
  // Schrittfolge hängt an der Strecke, damit die Füße nicht rutschen
  const pose = moving ? 2 + (((Math.floor(ch.x / 10) % 4) + 4) % 4) : T % 3.7 > 3.55 ? 1 : 0;
  const look = outfit();
  const img = sprite(look === 'winter' ? 'figur' : 'figur-' + look);
  if (WX.rain && !underRoof(x)) umbrella(x + dir * 6, GY - FIG_H - 4);
  if (img) {
    const w = img.width / FIG_FRAMES;
    g.save();
    g.translate(x, GY);
    g.scale(dir, 1);
    g.drawImage(img, pose * w, 0, w, img.height, -w / 2, -img.height, w, img.height);
    g.restore();
    return;
  }
  const breathe = !moving && Math.sin(T * 2.2) > 0.6 ? 1 : 0;
  // flatterndes Schalende, hinter dem Körper
  for (let i = 0; look === 'winter' && i < 15; i++) {
    const sx = x - dir * (5 + i);
    const sy = GY - 29 - breathe + Math.sin(T * 7 - i * 0.55) * (1 + WX.wind * 4) * (i / 8) + i * (0.45 - WX.wind * 0.4);
    r(sx, sy, 1, i < 11 ? 4 : 2, i % 5 < 3 ? '#ea4a6c' : '#ff86a0');
  }
  const sunny = look === 'sommer' && !WX.rain && WX.cloud < 0.6 && light > 0.45;
  drawFigureFrame(pose, x - FIG_W / 2, GY - FIG_H, dir < 0, breathe, look, sunny);
}

export function cat() {
  if (WX.rain || WX.snow) {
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
  for (let i = 0; i < 620; i++) {
    const x = -200 + rnd(i, 101) * (WW + 400);
    if (x > 362 && x < 824) continue;
    const h = (snow ? 2 : 3) + rnd(i, 102) * (rnd(i, 104) > 0.9 ? 13 : 7);
    const push = Math.abs(x - ch.x) < 14 ? (x - ch.x > 0 ? 1 : -1) * (14 - Math.abs(x - ch.x)) * 0.5 : 0;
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
