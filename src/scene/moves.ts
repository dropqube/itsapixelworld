/* Was die Figuren können: laufen, springen, die Leiter nehmen, sitzen, schlafen, baden, schaukeln.
   Jede Person ist ein „Body“; ohne Angabe ist immer die gerade gesteuerte gemeint (ch). */
import { WW, GY, HX, HW } from './constants';
import { T, cam, still } from './view';
import { WX } from './weather';
import { hasCat, playground } from '../data/family';

export type Rest = 'sofa' | 'bed' | 'bath' | 'swing';
interface Goal { x: number; up: boolean; rest: Rest | null; slot: number; leave?: boolean }
export interface Body {
  id: number; x: number; t: number; dir: number;
  hopStart: number; climb: number; goal: Goal | null; rest: Rest | null; since: number; slot: number;
  /** Höhe auf der Leiter bzw. im Obergeschoss */
  lift: number;
  /** zu sehen? leaving: auf dem Weg nach draußen */
  present: boolean; leaving: boolean; nextAt: number; speed: number;
}
export const newBody = (id: number): Body => ({
  id, x: 128, t: 128, dir: 1, hopStart: -9, climb: 0, goal: null, rest: null, since: 0, slot: 0, lift: 0, present: false, leaving: false, nextAt: 0, speed: RUN,
});

/** Höhe des Obergeschosses über dem Boden, Mitte der Leiter */
export const UP = 100, LADDER = HX + 215;
/** Aufhängung und Seillänge der Schaukel */
export const SWING = { x: 1264, y: GY - 86, rope: 62 };
/** großzügig: ein Tastendruck läuft schon 46 Pixel weit */
const REACH = 32, CLIMB_S = 70, SETTLE_S = 0.3, RUN = 140;
const HOP_S = 0.6, HOP_PX = 40;

export const bodies: Body[] = [newBody(0)];
/** die gesteuerte Figur */
export let ch: Body = bodies[0];
export let chosenAt = -99;
export function control(b: Body) {
  if (b === ch) return;
  ch.nextAt = T + 8;
  ch = b;
  b.speed = RUN;
  if (!b.climb) { b.goal = null; b.t = b.x; }
  chosenAt = T;
}

export const climbing = (b = ch) => b.climb !== 0;
/** Sitzt, liegt oder badet sie? Erst nach dem kleinen Hüpfer hinein. */
export const resting = (b = ch) => (b.rest && (still || T - b.since > SETTLE_S) ? b.rest : null);
export const restTime = (b = ch) => (still ? 9 : T - b.since - SETTLE_S);
export const onGround = (b = ch) => b.lift === 0 && !b.climb && !b.rest;

const hop = (b: Body) => { if (T - b.hopStart > HOP_S) b.hopStart = T; };
export const jump = (b = ch) => { if (!b.climb && !b.rest) hop(b); };
/** wie hoch die Figur gerade springt */
export const hopHeight = (b = ch) => { const u = (T - b.hopStart) / HOP_S; return u >= 0 && u < 1 ? Math.round(Math.sin(u * Math.PI) * HOP_PX) : 0; };

export function getUp(b = ch) {
  if (!b.rest) return;
  b.rest = null;
  b.hopStart = T - HOP_S / 2; // aus dem Möbel herunterhüpfen
}

const limit = (x: number, up: boolean) => (up ? Math.max(HX + 28, Math.min(HX + HW - 28, x)) : Math.max(10, Math.min(WW - 10, x)));

/** dorthin gehen, notfalls über die Leiter – und sich dort ausruhen */
export function goTo(x: number, up = false, then: Rest | null = null, b = ch, slot = 0) {
  if (then && then === b.rest && slot === b.slot) return;
  getUp(b);
  b.goal = { x: limit(x, up), up, rest: then, slot };
}
/** das Grundstück nach links verlassen, bis außerhalb des Bildes */
export const edge = () => Math.min(-24, cam - 24);
export function leave(b: Body) {
  getUp(b);
  b.leaving = true;
  b.goal = { x: edge(), up: false, rest: null, slot: 0, leave: true };
}

/* ---------- Plätze ---------- */
/** liegt die Katze bei Regen und Schnee auf dem Sofa? */
export const catInside = () => hasCat() && (WX.rain > 0 || WX.snow > 0);
const places = (where: Rest): number[] =>
  where === 'sofa' ? (catInside() ? [HX + 158, HX + 96] : [HX + 127, HX + 160, HX + 94])
    : where === 'bed' ? [HX + 84, HX + 84] : where === 'bath' ? [HX + 330] : [SWING.x];
const uses = (b: Body, where: Rest, slot: number) => (b.rest === where && b.slot === slot) || (b.goal?.rest === where && b.goal.slot === slot);

/** sich ausruhen, wenn noch Platz ist; die gesteuerte Figur darf jemanden verscheuchen */
export function relax(where: Rest, b = ch): boolean {
  if (b.rest === where || (where === 'swing' && !playground())) return false;
  const all = places(where), others = bodies.filter((o) => o !== b && o.present);
  let slot = all.findIndex((_, i) => !others.some((o) => uses(o, where, i)));
  if (slot < 0) {
    if (b !== ch) return false;
    slot = 0;
    const o = others.find((x) => uses(x, where, 0))!;
    getUp(o);
    const up = where === 'bed' || where === 'bath';
    goTo(all[0] + (where === 'bath' ? -60 : where === 'bed' ? 70 : -56), up, null, o);
    o.nextAt = T + 15;
  }
  goTo(all[slot], where === 'bed' || where === 'bath', where, b, slot);
  return true;
}
/** wer auf dem Stammplatz der Katze sitzt, rückt zur Seite */
export function makeRoom(b: Body) {
  if (b.rest === 'sofa' && !places('sofa').includes(b.x)) { b.rest = null; relax('sofa', b); }
}
/** Klick auf die Leiter: ins jeweils andere Stockwerk */
export const useLadder = () => goTo(LADDER, ch.lift === 0);

/* ---------- Tasten ---------- */
export function step(dir: number) {
  if (ch.climb) return;
  getUp();
  ch.goal = null;
  ch.t = limit(ch.x + dir * 46, ch.lift > 0);
}
export function pressUp() {
  if (ch.rest) getUp();
  else if (ch.climb) { ch.climb = 1; ch.goal = null; }
  else if (ch.lift === 0 && ch.present && Math.abs(ch.x - LADDER) <= REACH) goTo(LADDER, true);
  else jump();
}
export function pressDown() {
  if (ch.rest || !ch.present) return;
  if (ch.climb) { ch.climb = -1; ch.goal = null; return; }
  const x = ch.x - HX;
  if (ch.lift === 0) { if (x > 66 && x < 190) relax('sofa'); else if (Math.abs(ch.x - SWING.x) <= REACH + 8) relax('swing'); }
  else if (Math.abs(ch.x - LADDER) <= REACH) goTo(LADDER, false);
  else if (x < 134) relax('bed');
  else if (x > 290) relax('bath');
}

/** ein Zeitschritt; meldet, ob sich die Figur bewegt hat */
export function advance(dt: number, b = ch): boolean {
  if (b.climb) {
    b.lift = Math.max(0, Math.min(UP, b.lift + b.climb * CLIMB_S * dt));
    if (b.lift === 0 || b.lift === UP) b.climb = 0;
    return true;
  }
  const goal = b.goal;
  if (goal) {
    const wrongFloor = goal.up !== b.lift > 0;
    b.t = wrongFloor ? LADDER : goal.x;
    if (Math.abs(b.t - b.x) <= 1) {
      if (wrongFloor) { b.x = b.t = LADDER; b.climb = goal.up ? 1 : -1; return true; }
      if (goal.rest) settle(b, goal);
      if (goal.leave) { b.present = b.leaving = false; }
      b.goal = null;
    }
  }
  const d = b.t - b.x;
  if (Math.abs(d) <= 1) return false;
  b.dir = Math.sign(d);
  b.x += Math.sign(d) * Math.min(Math.abs(d), dt * b.speed);
  return true;
}
function settle(b: Body, goal: Goal) {
  b.rest = goal.rest; b.slot = goal.slot; b.since = T; b.x = b.t = goal.x; b.dir = 1; b.hopStart = -9; hop(b);
}
/** ohne Weg sofort ans Ziel (beim Laden der Seite) */
export function arrive(b: Body) {
  const goal = b.goal;
  if (!goal) return;
  b.x = b.t = goal.x; b.lift = goal.up ? UP : 0; b.climb = 0;
  if (goal.rest) { settle(b, goal); b.since = T - 5; b.hopStart = -9; }
  b.goal = null;
}

/* ---------- Schaukel ---------- */
export const swinger = () => bodies.find((b) => b.present && resting(b) === 'swing');
export function swingAngle(): number {
  const b = swinger();
  if (!b) return still ? 0 : Math.sin(T * 1.7) * (0.02 + WX.wind * 0.12);
  return still ? 0.3 : Math.sin(restTime(b) * 2.7) * 0.62 * Math.min(1, restTime(b) / 4);
}
export const seatPos = (): [number, number] => { const a = swingAngle(); return [SWING.x + Math.sin(a) * SWING.rope, SWING.y + Math.cos(a) * SWING.rope]; };

/** Stelle über dem Kopf, dort sitzt die Sprechblase; small: so viel kleiner sind Kinder */
export function headPos(b = ch, small = 0): [number, number] {
  const at = resting(b);
  if (at === 'sofa') return [b.x, 329 + small * 0.4];
  if (at === 'bed') return [HX + 60 + b.slot * 5, 243 - b.slot * 12];
  if (at === 'bath') return [HX + 326, 234];
  if (at === 'swing') { const [x, y] = seatPos(); return [x - 3, y - 36 + small * 0.4]; }
  return [b.x, GY - 46 + small - b.lift - hopHeight(b)];
}
