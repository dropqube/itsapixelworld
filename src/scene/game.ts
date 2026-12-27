/* Sammelspiel: Glühwürmchen und Fundstücke erscheinen in der Szene, die Figur holt sie */
import { mode, season } from '../state';
import { PER_DAY, TREASURES, album, collect, type Treasure } from '../data/finds';
import { L } from '../i18n';
import { GY, HX } from './constants';
import { g, r, disc } from './draw';
import { gv } from './surfaces';
import { OY, cam, T, light } from './view';
import { WX } from './weather';
import { smaller } from './household';
import { ch, hopHeight, jump, onGround } from './moves';

interface Item { x: number; y: number; seed: number; test: boolean; treasure: Treasure | null }
let items: Item[] = [];
let nextAt = 8;
/** angeklicktes Ding: dorthin laufen und notfalls springen */
let target: Item | null = null;
let announce: (text: string) => void = () => {};
export const onFind = (f: (text: string) => void) => { announce = f; };

const fits = (t: Treasure) => !t.when || (t.when === 'rain' ? WX.rain > 0 : t.when === 'night' ? light < 0.25 : t.when === season());

function create(treasure: Treasure | null, test: boolean): Item {
  // nicht direkt vor die Füße legen
  let x = 0;
  do { x = 40 + Math.random() * 1130; } while (Math.abs(x - ch.x) < 90);
  const high = Math.random() < 0.45;
  return { x, y: treasure ? GY - (high ? 68 : 8) : GY - 18 - Math.random() * 55, seed: Math.random() * 100, test, treasure };
}

function pick(test: boolean) {
  const possible = TREASURES.filter(fits), known = album().found;
  // Neues kommt häufiger als Doppeltes
  const fresh = possible.filter((t) => !known[t.id]);
  const from = fresh.length && Math.random() < 0.75 ? fresh : possible;
  return create(from[Math.floor(Math.random() * from.length)], test);
}

/** zum Ausprobieren: zählt nicht fürs Album */
export function spawnTest() {
  items = items.filter((i) => !i.test);
  items.push(pick(true), create(null, true), create(null, true));
}

function spawn() {
  const a = album(), real = items.filter((i) => !i.test);
  if (!real.some((i) => i.treasure) && a.today.treasures < PER_DAY.treasures) { items.push(pick(false)); return; }
  const flies = real.filter((i) => !i.treasure).length;
  const warm = season() !== 'winter' || light < 0.3;
  if (light < 0.35 && warm && !WX.rain && flies < 3 && a.today.fireflies + flies < PER_DAY.fireflies) items.push(create(null, false));
}

/** Klick in die Szene: trifft er ein Ding, merken wir es uns */
export function aimAt(x: number, y: number): number | null {
  target = items.find((i) => Math.abs(i.x - x) < 16 && Math.abs(position(i)[1] - y) < 18) ?? null;
  return target ? target.x : null;
}

function position(i: Item): [number, number] {
  return i.treasure
    ? [i.x, i.y + Math.sin(T * 2 + i.seed) * 2]
    : [i.x + Math.sin(T * 0.9 + i.seed) * 12, i.y + Math.cos(T * 1.3 + i.seed) * 7];
}

function caught(i: Item) {
  items = items.filter((x) => x !== i);
  if (target === i) target = null;
  const test = i.test ? L.finds.test : '';
  if (!i.treasure) {
    const a = i.test ? album() : collect('firefly');
    announce(L.finds.firefly(a.fireflies) + test);
    return;
  }
  const known = album().found[i.treasure.id];
  if (!i.test) collect(i.treasure.id);
  announce((known ? L.finds.found : L.finds.foundNew)(i.treasure.icon, i.treasure.name) + test);
}

export function loot() {
  if (mode === 'past') return;
  if (T > nextAt) { nextAt = T + 25 + Math.random() * 35; spawn(); }
  const inside = ch.present && onGround();
  for (const i of [...items]) {
    const [x, y] = position(i), sx = x - cam, sy = y + OY;
    const [a, b] = i.treasure ? i.treasure.colors : ['#d8ff70', '#ffffff'];
    const pulse = 0.6 + 0.4 * Math.sin(T * 5 + i.seed);
    gv.globalAlpha = 0.35 + 0.45 * pulse; gv.fillStyle = a; gv.fillRect(sx - 6, sy - 6, 13, 13); gv.globalAlpha = 1;
    if (i.treasure) {
      disc(sx, sy, 4, a); r(sx - 2, sy - 2, 3, 2, b);
      const s = Math.round(pulse * 3);
      r(sx - 8 - s, sy, 3, 1, '#ffffff'); r(sx + 6 + s, sy, 3, 1, '#ffffff'); r(sx, sy - 9 - s, 1, 3, '#ffffff');
    } else {
      r(sx - 1, sy - 1, 3, 3, a); r(sx, sy, 1, 1, b);
      const w = Math.sin(T * 25 + i.seed) > 0 ? 2 : 1;
      r(sx - 3, sy - w, 2, 1, '#cfe0ff'); r(sx + 2, sy - w, 2, 1, '#cfe0ff');
    }
    // eingesammelt: die Figur ist da und reicht hoch genug
    if (inside && Math.abs(ch.x - x) < 14) {
      if (y >= GY - 52 + smaller(ch) - hopHeight()) caught(i);
      else if (target === i) jump();
    }
  }
  jar();
}

/** Einmachglas über dem Pokalregal */
function jar() {
  const n = album().fireflies;
  if (!n) return;
  const x = HX + 238 - cam, y = 308 + OY;
  g.globalAlpha = 0.35; r(x, y + 2, 12, 12, '#bfe4ff'); g.globalAlpha = 1;
  r(x, y + 2, 1, 12, '#8ab0d0'); r(x + 11, y + 2, 1, 12, '#8ab0d0'); r(x, y + 13, 12, 1, '#8ab0d0'); r(x + 2, y, 8, 2, '#c9a46a');
  for (let i = 0; i < Math.min(9, n); i++) {
    const fx = x + 2 + ((i * 3) % 8), fy = y + 11 - Math.floor(i / 3) * 3 + (Math.sin(T * 2 + i * 2) > 0 ? 0 : 1);
    r(fx, fy, 2, 2, '#d8ff70');
    gv.globalAlpha = 0.5 + 0.4 * Math.sin(T * 3 + i); gv.fillStyle = '#d8ff70'; gv.fillRect(fx - 2, fy - 2, 5, 5); gv.globalAlpha = 1;
  }
}
