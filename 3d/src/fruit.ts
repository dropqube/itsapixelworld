/* Obst an Laubbäumen: hängt, fällt beim Schütteln, liegt im Gras, wird gegessen und wächst nach. Reine Spielerei ohne Angaben in der Hausdatei;
   wer den echten Baum kennt, trägt "fruit" ein. */
import { tr } from './i18n';
import { rnd } from './aus2d/draw';
import type { Season } from './art';
import { cellOf, inPoly, type Model } from './model';
import type { V3 } from './mesh';
import type { FRUITS, Item, P2 } from './spec';

export type FruitKind = Exclude<keyof typeof FRUITS, 'none'>;
const KINDS: FruitKind[] = ['apple', 'pear', 'plum', 'cherry'];
export const FRUIT_NAME: Record<FruitKind, [string, string]> = { apple: [tr('Apfel'), tr('Äpfel')], pear: [tr('Birne'), tr('Birnen')], plum: [tr('Pflaume'), tr('Pflaumen')], cherry: [tr('Kirsche'), tr('Kirschen')] };
/** Ohne Angabe wechseln sich die Sorten ab */
export function fruitOf(m: Model, it: Item): FruitKind | null { if (it.type !== 'tree' || it.fruit === 'none') return null; if (it.fruit) return it.fruit; return KINDS[m.house.outside.items.filter((i) => i.type === 'tree').indexOf(it) % 4] ?? 'apple'; }
/** Kirschen sind im Herbst schon weg */
export const ripe = (k: FruitKind, s: Season) => s === 'summer' || (s === 'autumn' && k !== 'cherry');

/** hängende Frucht: Lage in der Krone (seitlich, hoch), grow 0 … 1 = reif */
interface Hang { u: number; z: number; grow: number }
interface Leg { to: V3; dur: number; arc: number }
export interface Drop { id: number; kind: FruitKind; at: V3; from: V3; legs: Leg[]; t: number; wait: number; age: number; head: boolean; nibble: number; claimed: boolean }
const REGROW = 80, KEEP = 100;

export class Fruits {
  trees = new Map<string, { it: Item; kind: FruitKind; hang: Hang[] }>(); drops: Drop[] = []; private n = 0;
  constructor(private m: Model, season: Season, private tops: Float32Array) {
    m.house.outside.items.forEach((it, i) => { const kind = fruitOf(m, it); if (!kind || !ripe(kind, season)) return;
      const hang: Hang[] = []; for (let q = 0; q < (kind === 'cherry' ? 12 : 8); q++) { const a = q * 2.4 + i, r = Math.sqrt((q + 0.7) / (kind === 'cherry' ? 12 : 8)); hang.push({ u: Math.cos(a) * it.height * 0.22 * r, z: it.height * (0.62 + Math.sin(a) * 0.2 * r), grow: 1 }); } this.trees.set(it.id, { it, kind, hang }); });
  }
  /** Hier darf Obst liegen: draußen, begehbar, nicht im Wasser, kein Dach darüber */
  lies(x: number, y: number) { const { m } = this, k = cellOf(m, x, y), l = m.levels[m.ground]; return k >= 0 && !l.blocked[k] && l.room[k] < 0 && this.tops[k] < 0.2 && !m.house.outside.areas.some((a) => a.type === 'water' && inPoly(a.outline, x, y)); }
  /** Fallweg frei von Haus, Carport und Hütte? */
  private clear(a: V3, b: V3) { for (let i = 0; i <= 12; i++) { const u = i / 12, k = cellOf(this.m, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u); if (k < 0 || this.tops[k] > a[2] + (b[2] - a[2]) * u * u - 0.05 && this.tops[k] > 0.05) return false; } return true; }
  /** schütteln: ein paar reife Früchte lösen sich. right = Bildschirm nach rechts, head = Kopf der Figur */
  shake(it: Item, right: P2, head: V3 | null): number {
    const t = this.trees.get(it.id); if (!t) return 0; const ready = t.hang.filter((h) => h.grow >= 1).sort(() => Math.random() - 0.5), want = Math.min(ready.length, t.kind === 'cherry' ? 6 : 3 + Math.floor(Math.random() * 2)); let done = 0, hit = head && Math.random() < 0.45;
    for (const h of ready.slice(0, want)) {
      let start: V3 = [it.at[0] + right[0] * h.u, it.at[1] + right[1] * h.u, h.z], land: P2 | null = null;
      for (let i = 0; i < 40 && !land; i++) { const a = Math.atan2(right[0], -right[1]) + (Math.random() - 0.5) * (2.4 + i * 0.12), r = 0.45 + Math.random() * (0.35 + i * 0.03), p: P2 = [it.at[0] + Math.cos(a) * r, it.at[1] + Math.sin(a) * r]; if (!this.lies(...p) || this.drops.some((d) => Math.hypot((d.legs.at(-1)?.to ?? d.at)[0] - p[0], (d.legs.at(-1)?.to ?? d.at)[1] - p[1]) < 0.16)) continue; if (!this.clear(start, [p[0], p[1], 0])) { if (!this.clear([p[0], p[1], h.z], [p[0], p[1], 0])) continue; start = [p[0], p[1], h.z]; } land = p; }
      if (!land) continue; h.grow = 0; done++;
      const bonk = !!hit && !!head && this.clear(start, head); if (bonk) hit = false; const legs: Leg[] = bonk ? [{ to: head!, dur: Math.sqrt(Math.max(0.1, h.z - head![2]) / 4.9), arc: 0 }, { to: [...land, 0], dur: 0.62, arc: 0.45 }] : [{ to: [...land, 0], dur: Math.sqrt(h.z / 4.9), arc: 0 }];
      legs.push({ to: [...land, 0], dur: 0.3, arc: 0.16 }, { to: [...land, 0], dur: 0.18, arc: 0.05 });
      this.drops.push({ id: ++this.n, kind: t.kind, at: [...start], from: [...start], legs, t: 0, wait: 0.25 + done * 0.17 + Math.random() * 0.2, age: 0, head: bonk, nibble: 0, claimed: false });
    }
    return done;
  }
  /** gibt Bescheid, wenn der Figur etwas auf den Kopf fällt */
  update(dt: number, bonk: () => void) {
    for (const t of this.trees.values()) for (const h of t.hang) if (h.grow < 1) h.grow = Math.min(1, h.grow + dt / REGROW);
    for (const d of this.drops) {
      if (d.wait > 0) { d.wait -= dt; continue; } const l = d.legs[0]; if (!l) { d.age += dt; continue; }
      d.t += dt; const u = Math.min(1, d.t / l.dur), fall = l.arc ? u : u * u; d.at = [d.from[0] + (l.to[0] - d.from[0]) * u, d.from[1] + (l.to[1] - d.from[1]) * u, d.from[2] + (l.to[2] - d.from[2]) * (l.arc && l.to[2] < d.from[2] ? u * u : fall) + Math.sin(u * Math.PI) * l.arc];
      if (u === 1) { d.at = [...l.to]; d.from = [...l.to]; d.t = 0; d.legs.shift(); if (d.head) { d.head = false; bonk(); } }
    }
    this.drops = this.drops.filter((d) => d.nibble < 1 && (d.claimed || d.age < KEEP));
  }
  take(d: Drop) { this.drops = this.drops.filter((q) => q !== d); }
  get resting() { return this.drops.filter((d) => !d.legs.length && !d.claimed); }
  /** in den letzten Sekunden blinkt liegen gebliebenes Obst, dann ist es weg */
  shown(d: Drop) { return d.age < KEEP - 3 || d.age % 0.4 < 0.25; }
}
