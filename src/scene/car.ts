/* Das Auto: steht im Carport, fährt rückwärts hinaus und kommt vorwärts wieder heim */
import { ext } from '../data/extras';
import { has } from '../config/features';
import { revision } from '../config/store';
import { GY } from './constants';
import { g, r, setG } from './draw';
import { mk } from './surfaces';
import { obj } from './sprites';
import { WX } from './weather';
import { T, W, cam, still } from './view';
import { mode } from '../state';

const X = 826, BOX_W = 224, BOX_H = 84, TOP = GY - 80;
/** Abstand vom Stellplatz nach rechts, Geschwindigkeit */
let away = 0, speed = 0, known = '';
const out = () => Math.max(420, cam + W - X + 20);

export const carParked = () => ext().carHome && away === 0;

export function driveCar(dt: number) {
  const key = [mode, revision].join(), home = ext().carHome;
  if (key !== known || still) { known = key; away = home ? 0 : out(); speed = 0; return; }
  if (home && away > 0) {
    away = Math.min(away, out());
    speed = Math.min(300, 14 + away * 1.7);
    away = Math.max(0, away - speed * dt);
  } else if (!home && away < out()) { speed = Math.min(300, speed + 130 * dt); away += speed * dt; }
  else speed = 0;
}

let canvas: HTMLCanvasElement | null = null, drawn = '';
function picture(snow: boolean) {
  const key = [snow, revision].join();
  if (canvas && drawn === key) return canvas;
  drawn = key;
  canvas = mk(BOX_W, BOX_H);
  const before = g;
  setG(canvas.getContext('2d')!);
  g.save(); g.translate(-X, -TOP);
  obj('auto');
  if (snow) { r(934, GY - 69, 44, 3, '#ffffff'); r(860, GY - 44, 24, 2, '#eef4ff'); r(846, GY - 40, 14, 2, '#eef4ff'); }
  g.restore();
  setG(before);
  return canvas;
}
/** geparkt hinter dem Gras, unterwegs vor Vogelhäuschen und Zaun */
export function drawCar(moving: boolean) {
  if (!has('car') || away >= out() || moving !== away > 0) return;
  const bounce = away > 0 && !still && Math.floor(T * 9) % 4 === 0 ? 1 : 0;
  g.drawImage(picture(WX.snow > 0), X + Math.round(away), TOP - bounce);
}
/** Scheinwerfer beim Kommen, Rückfahrlicht beim Gehen */
export function carLights(glow: (x: number, y: number, w: number, h: number, c: string, a?: number, spread?: number) => void) {
  if (!has('car') || away === 0 || away >= out()) return;
  const x = Math.round(away);
  glow(840 + x, 358, 5, 2, '#eef8ff', 1, 5);
  glow(1025 + x, 349, 6, 2, '#ff4a5a', 0.9, 3);
  if (!ext().carHome) glow(1026 + x, 355, 4, 2, '#ffffff', 1, 4);
}
