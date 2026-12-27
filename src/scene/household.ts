/* Das Eigenleben der Familie: wer daheim ist, sucht sich eine Beschäftigung; wer geht, verlässt das Grundstück. */
import { H, mode } from '../state';
import { ext } from '../data/extras';
import { isChild, members, playground, type Member } from '../data/family';
import { revision } from '../config/store';
import { HX, WW } from './constants';
import { T, light, still } from './view';
import { WX } from './weather';
import { advance, arrive, bodies, ch, control, edge, goTo, headPos, leave, makeRoom, newBody, relax, resting, type Body } from './moves';
import { heightOf } from './characters';

export let family: Member[] = [];
export const memberOf = (b: Body) => family.find((m) => m.id === b.id) ?? { id: b.id, kind: 'classic' as const, hair: 'brown' as const };
/** um so viel ist die Figur kleiner als ein Erwachsener */
export const smaller = (b: Body) => 48 - heightOf(memberOf(b).kind);

const hour = () => ((H % 24) + 24) % 24;
const night = () => hour() >= 22 || hour() < 6.5;
const wet = () => WX.rain > 0 || WX.snow > 0;

const ROOMS = [36, 236, 284, 330, 385], UPSTAIRS = [150, 190, 246, 286, 398], GARDEN = [150, 250, 332, 1080, 1120, 1176];
/** eine freie Stelle, an der sonst niemand steht oder hinwill */
function stand(b: Body, list: number[], up: boolean) {
  const free = list.filter((x) => !bodies.some((o) => o !== b && o.present && Math.abs((o.goal?.x ?? o.x) - x) < 28 && (o.goal?.up ?? o.lift > 0) === up));
  if (free.length) goTo(free[Math.floor(Math.random() * free.length)], up, null, b);
  return free.length > 0;
}

function choose(b: Body) {
  const child = isChild(memberOf(b).kind), dry = !wet(), day = light > 0.25;
  const inside = ROOMS.map((x) => HX + x), above = UPSTAIRS.map((x) => HX + x);
  const ideas: [number, () => boolean][] = night()
    ? [[8, () => relax('bed', b)], [3, () => relax('sofa', b)]]
    : [
      [3, () => relax('sofa', b)],
      [3, () => stand(b, inside, false)],
      [3, () => stand(b, above, true)],
      [dry && day ? 3 : 0, () => stand(b, GARDEN, false)],
      [playground() && dry && day ? (child ? 9 : 0.5) : 0, () => relax('swing', b)],
      [!child && (hour() < 9 || hour() > 18) ? 2 : 0, () => relax('bath', b)],
    ];
  // der Reihe nach auslosen, bis etwas frei ist
  while (ideas.length) {
    let pick = Math.random() * ideas.reduce((s, [w]) => s + w, 0), i = 0;
    while (i < ideas.length - 1 && (pick -= ideas[i][0]) > 0) i++;
    const [weight, go] = ideas.splice(i, 1)[0];
    if (weight && go()) return;
  }
}
const pause = (b: Body) => T + (night() ? 90 : b.goal?.rest || b.rest ? 24 : 9) + Math.random() * 22;

function think(b: Body) {
  makeRoom(b);
  if (b === ch || b.leaving || b.goal || b.climb) return;
  // bei Regen niemanden draußen stehen lassen
  if (wet() && !b.lift && (b.x < HX || b.x > HX + 440) && b.nextAt > T + 2) b.nextAt = T + Math.random() * 2;
  if (T < b.nextAt) return;
  b.speed = isChild(memberOf(b).kind) ? 115 : 80;
  choose(b);
  b.nextAt = pause(b);
}

let known = '';
/** Anwesenheit abgleichen; nach dem Laden oder Umschalten steht jeder sofort an seinem Platz */
function presence() {
  family = members();
  const key = [mode, revision, family.length].join(), fresh = key !== known;
  known = key;
  while (bodies.length < 6) bodies.push(newBody(bodies.length));
  const home = ext().people;
  for (const b of bodies) {
    const want = family.some((m) => m.id === b.id) && !!home[b.id];
    if (fresh || still) {
      const was = b.present && !b.leaving;
      b.present = want; b.leaving = false;
      if (want && !was && b.id) { b.rest = b.goal = null; choose(b); arrive(b); b.nextAt = pause(b); }
      if (want && b.x < 0) { b.x = b.t = 128; b.lift = b.climb = 0; b.goal = null; }
    } else if (want && b.leaving) { b.leaving = false; b.goal = null; b.nextAt = T; }
    else if (want && !b.present) {
      b.present = true; b.rest = null; b.lift = b.climb = 0; b.x = b.t = edge(); b.speed = 110;
      goTo(HX + 250 + b.id * 24, false, null, b); b.nextAt = T + 14;
    } else if (!want && b.present && !b.leaving) { b.speed = 110; leave(b); }
  }
  if (!ch.present || ch.leaving) { const next = bodies.find((b) => b.present && !b.leaving); if (next) control(next); }
}

/** ein Zeitschritt für alle; meldet, ob sich die gesteuerte Figur bewegt hat */
export function live(dt: number): boolean {
  presence();
  let moved = false;
  for (const b of bodies) {
    if (b !== ch && !b.present) continue;
    think(b);
    if (b.x > WW) b.x = b.t = WW - 10;
    if (advance(dt, b) && b === ch) moved = true;
  }
  return moved;
}

/** Person an dieser Stelle, die gerade nicht gesteuert wird */
export function personAt(x: number, y: number): Body | null {
  return bodies.find((b) => {
    if (b === ch || !b.present || b.leaving) return false;
    const [hx, top] = headPos(b, smaller(b)), at = resting(b);
    const height = at === 'bed' || at === 'bath' ? 24 : at ? 46 : 46 - smaller(b);
    return Math.abs(x - hx) < 13 && y > top - 3 && y < top + height;
  }) ?? null;
}
export function chooseByNumber(n: number): boolean {
  const list = bodies.filter((b) => b.present && !b.leaving), b = list[n - 1];
  if (b) control(b);
  return !!b;
}
