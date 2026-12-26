/* Auf dem Dach: Radarschüssel (dreht sich, wenn Regen kommt) und Warnleuchte */
import { rainAhead, warnColor, warnings } from '../data/dwd';
import { has } from '../config/features';
import { HX, HW, roofY } from './constants';
import { g, r, disc, hex, css } from './draw';
import { gv } from './surfaces';
import { OY, cam, T, still } from './view';

const DISH_X = HX + 72, LAMP_X = HX + HW - 62;
const base = (x: number) => Math.round(roofY(x) - 12);

export const roofSpots = () => ({
  ...(has('weather') || has('warnings') ? { radar: [DISH_X - 16, base(DISH_X) - 30, 32, 32] } : {}),
  ...(warnings().length ? { beacon: [LAMP_X - 14, base(LAMP_X) - 30, 28, 32] } : {}),
});

// die Daten ändern sich selten – nicht in jedem Bild neu auswerten
let checked = -1, coming = false, alert: { color: string; level: number } | null = null;
export const refreshRoof = () => { checked = -1; };

function dish() {
  const x = DISH_X, y = base(x), turn = coming && !still ? Math.cos(T * 2.2) : 0.8;
  const w = Math.max(2, Math.round(Math.abs(turn) * 11)), side = turn < 0 ? -1 : 1;
  r(x - 1, y - 12, 3, 14, '#8b97b8');
  r(x - 5, y, 11, 3, '#5e6988');
  disc(x, y - 17, w, '#5e6988', 10);
  disc(x + side, y - 17, Math.max(1, w - 2), turn < 0 ? '#aeb8d0' : '#e4eaf6', 8);
  r(Math.min(x, x + side * w), y - 17, w + 1, 1, '#8b97b8');
  r(x + side * w - 1, y - 19, 3, 3, coming && Math.sin(T * 6) > 0 ? '#3eff9a' : '#c8556a');
}

function beacon(color: string, level: number) {
  const x = LAMP_X, y = base(x), angle = still ? 0.6 : T * (2.4 + level * 0.9), c = hex(color);
  const pulse = still ? 1 : 0.65 + Math.abs(Math.cos(angle)) * 0.35;
  // zwei umlaufende Lichtkegel
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (const a of [angle, angle + Math.PI]) {
    // von der Seite gesehen: der Kegel wird schmal und hell, wenn er nach vorn zeigt
    const dx = Math.cos(a), front = Math.sin(a), len = 46 + Math.abs(dx) * 80, spread = 9 + Math.abs(dx) * 16;
    const beam = g.createLinearGradient(x, y - 14, x + dx * len, y - 14);
    beam.addColorStop(0, css(c, 0.5 + Math.max(0, front) * 0.25));
    beam.addColorStop(1, css(c, 0));
    g.fillStyle = beam;
    g.beginPath();
    g.moveTo(x, y - 17);
    g.lineTo(x + dx * len, y - 15 - spread);
    g.lineTo(x + dx * len, y - 15 + spread);
    g.lineTo(x, y - 11);
    g.fill();
  }
  const halo = g.createRadialGradient(x, y - 14, 2, x, y - 14, 46);
  halo.addColorStop(0, css(c, 0.55 * pulse));
  halo.addColorStop(1, css(c, 0));
  g.fillStyle = halo;
  g.fillRect(x - 46, y - 60, 92, 92);
  g.restore();
  // Sockel und Glaskuppel
  r(x - 9, y - 6, 18, 8, '#2c3454'); r(x - 9, y - 6, 18, 2, '#8b97b8');
  r(x - 7, y - 19, 14, 13, color); r(x - 5, y - 22, 10, 3, color); r(x - 7, y - 19, 14, 1, '#ffffff');
  const shine = Math.round(Math.cos(angle) * 4);
  r(x + shine - 2, y - 18, 4, 11, '#ffffff');
  gv.globalAlpha = pulse;
  gv.fillStyle = color;
  gv.beginPath(); gv.arc(x, y - 14, 17, 0, 7); gv.fill();
  gv.globalAlpha = 1;
}

export function roof() {
  if (T - checked > 1 || T < checked || checked < 0) {
    checked = T;
    coming = !!rainAhead();
    const w = warnings()[0];
    alert = w ? { color: warnColor(w), level: w.level } : null;
  }
  g.save(); gv.save();
  g.translate(-cam, OY); gv.translate(-cam, OY);
  if (has('weather') || has('warnings')) dish();
  if (alert) beacon(alert.color, alert.level);
  g.restore(); gv.restore();
}
