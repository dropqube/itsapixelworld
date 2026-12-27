/* Was die Spielfigur kann: laufen, springen, die Leiter nehmen, sitzen, schlafen, baden */
import { WW, GY, HX, HW } from './constants';
import { T, still } from './view';
import { WX } from './weather';
import { ext } from '../data/extras';

export const ch = { x: 128, t: 128, dir: 1 };

/** Höhe des Obergeschosses über dem Boden, Mitte der Leiter */
export const UP = 100, LADDER = HX + 215;
export type Rest = 'sofa' | 'bed' | 'bath';
interface Goal { x: number; up: boolean; rest: Rest | null }

/** großzügig: ein Tastendruck läuft schon 46 Pixel weit */
const REACH = 32, CLIMB_S = 70, SETTLE_S = 0.3;
const HOP_S = 0.6, HOP_PX = 40;

let hopStart = -9;
let climb = 0;
let goal: Goal | null = null;
let rest: Rest | null = null, since = 0;
/** wie hoch die Figur auf der Leiter bzw. im Obergeschoss ist */
export let lift = 0;

export const climbing = () => climb !== 0;
/** Sitzt, liegt oder badet sie? Erst nach dem kleinen Hüpfer hinein. */
export const resting = () => (rest && (still || T - since > SETTLE_S) ? rest : null);
export const restTime = () => (still ? 9 : T - since - SETTLE_S);
export const onGround = () => lift === 0 && !climb && !rest;

const hop = () => { if (T - hopStart > HOP_S) hopStart = T; };
export const jump = () => { if (!climb && !rest) hop(); };
/** wie hoch die Figur gerade springt */
export const hopHeight = () => { const u = (T - hopStart) / HOP_S; return u >= 0 && u < 1 ? Math.round(Math.sin(u * Math.PI) * HOP_PX) : 0; };

function getUp() {
  if (!rest) return;
  rest = null;
  hopStart = T - HOP_S / 2; // aus dem Möbel herunterhüpfen
}

const limit = (x: number, up: boolean) => (up ? Math.max(HX + 28, Math.min(HX + HW - 28, x)) : Math.max(10, Math.min(WW - 10, x)));

/** dorthin gehen, notfalls über die Leiter – und sich dort ausruhen */
export function goTo(x: number, up = false, then: Rest | null = null) {
  if (then && then === rest) return;
  getUp();
  goal = { x: limit(x, up), up, rest: then };
}

/** in der Mitte – es sei denn, dort liegt bei Regen und Schnee schon die Katze */
const seat = () => (WX.rain || WX.snow ? HX + 158 : HX + 127);
export function relax(where: Rest) {
  if (where === 'sofa') goTo(seat(), false, where);
  else goTo(where === 'bed' ? HX + 84 : HX + 330, true, where);
}
/** Klick auf die Leiter: ins jeweils andere Stockwerk */
export const useLadder = () => goTo(LADDER, lift === 0);

/* ---------- Tasten ---------- */
export function step(dir: number) {
  if (climb) return;
  getUp();
  goal = null;
  ch.t = limit(ch.x + dir * 46, lift > 0);
}
export function pressUp() {
  if (rest) getUp();
  else if (climb) { climb = 1; goal = null; }
  else if (lift === 0 && ext().home && Math.abs(ch.x - LADDER) <= REACH) goTo(LADDER, true);
  else jump();
}
export function pressDown() {
  if (rest) return;
  if (climb) { climb = -1; goal = null; return; }
  const x = ch.x - HX;
  if (lift === 0) { if (x > 66 && x < 190) relax('sofa'); }
  else if (Math.abs(ch.x - LADDER) <= REACH) goTo(LADDER, false);
  else if (x < 134) relax('bed');
  else if (x > 290) relax('bath');
}

/** ein Zeitschritt; meldet, ob sich die Figur bewegt hat */
export function advance(dt: number): boolean {
  if (climb) {
    lift = Math.max(0, Math.min(UP, lift + climb * CLIMB_S * dt));
    if (lift === 0 || lift === UP) climb = 0;
    return true;
  }
  if (goal) {
    const wrongFloor = goal.up !== lift > 0;
    ch.t = wrongFloor ? LADDER : goal.x;
    if (Math.abs(ch.t - ch.x) <= 1) {
      if (wrongFloor) { ch.x = ch.t = LADDER; climb = goal.up ? 1 : -1; return true; }
      if (goal.rest) { rest = goal.rest; since = T; ch.x = ch.t; ch.dir = 1; hopStart = -9; hop(); }
      goal = null;
    }
  }
  const d = ch.t - ch.x;
  if (Math.abs(d) <= 1) return false;
  ch.dir = Math.sign(d);
  ch.x += Math.sign(d) * Math.min(Math.abs(d), dt * 140);
  return true;
}

/** Stelle über dem Kopf, dort sitzt die Sprechblase */
export function headPos(): [number, number] {
  const at = resting();
  if (at === 'sofa') return [ch.x, 329];
  if (at === 'bath') return [HX + 326, 234];
  return [ch.x, GY - 46 - lift];
}
