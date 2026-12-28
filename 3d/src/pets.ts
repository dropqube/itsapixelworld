/* Hund und Katze: Der Hund folgt der gesteuerten Person, bei Regen und nachts schläft er drinnen. Die Katze macht, was sie will.
   Beide laufen mit derselben Wegsuche wie die Personen, also nie durch Wände oder Möbel, und gehen Personen aus dem Weg. */
import { Figure } from './figure';
import type { Crew } from './crew';
import type { Atlas } from './art';
import type { Mesh, V3 } from './mesh';
import { art } from './sprites';
import { free, nearestFree, segDist, type Model } from './model';
import type { Item, P2 } from './spec';

export type PetChoice = 'none' | 'cat' | 'dog' | 'both';
interface Bed { level: number; at: P2 }
const far = (a: { x: number; y: number }, b: P2) => Math.hypot(a.x - b[0], a.y - b[1]), any = <T>(l: T[]): T => l[Math.floor(Math.random() * l.length)];

export class Pets {
  dog: Figure | null = null; cat: Figure | null = null; /** schlafende Katze aus der Hausdatei */ private item: { it: Item; level: number } | null = null; /** liegt sie gerade dort? */ curled = false;
  private bed: Bed | null = null; private nap: Bed | null = null; private lag = 0; private wait = 6; private walks = 0; private hop = -9; private catHop = -9; private blocked = 0; /** weicht gerade aus */ private dodge: Figure | null = null; dozing = false;
  constructor(private m: Model, which: PetChoice) {
    m.levels.forEach((l, level) => l.level.furniture.forEach((it) => { if (it.type === 'cat' && !this.item) this.item = { it, level }; }));
    if (which === 'dog' || which === 'both') { this.bed = this.cozy(/^(sofa|armchair|coat_rack|dining_table)$/); if (this.bed) { this.dog = this.put(this.bed); this.dozing = true; } }
    if (which === 'cat' || which === 'both') { this.nap = this.item ? this.near(this.item.level, this.item.it.at, 1.2) : this.cozy(/^(armchair|sofa|bed|bookshelf|shelf)$/); if (this.nap) { this.cat = this.put(this.nap); this.curled = !!this.item; } }
  }
  /** ist das Tier aus der Hausdatei gerade unterwegs oder gar nicht da? */
  away(it: Item) { return it === this.item?.it && !this.curled; }
  private near(level: number, at: P2, r: number): Bed | null { const p = nearestFree(this.m, level, ...at, r); return p && { level, at: p }; }
  private cozy(what: RegExp): Bed | null {
    for (let k = 0; k < this.m.levels.length; k++) { const level = (this.m.ground + k) % this.m.levels.length; for (const it of this.m.levels[level].level.furniture) if (what.test(it.type)) { const b = this.near(level, it.at, 1.6); if (b) return b; } }
    const f = this.m.house.figure; return this.near(this.m.ground, f.at, 1.5);
  }
  private put(b: Bed) { const f = new Figure(this.m); f.level = b.level; [f.x, f.y] = b.at; f.z = f.floor(); f.dx = 0.7; f.dy = 0.7; return f; }
  /** ein Schritt; wer im Weg steht, wird abgewartet und notfalls umgangen */
  private step(f: Figure, dt: number, crew: Crew) {
    if (!f.legs.length && !f.stair) { f.moving = false; return; }
    const p = f.rest()[0], d = p ? far(f, p) || 1 : 1, x = p ? f.x + ((p[0] - f.x) / d) * 0.25 : f.x, y = p ? f.y + ((p[1] - f.y) / d) * 0.25 : f.y;
    if (!f.stair && free(this.m, f.level, f.x, f.y) && crew.people.some((q) => crew.body(q) && q.fig.level === f.level && Math.hypot(q.fig.x - x, q.fig.y - y) < 0.3 && Math.hypot(q.fig.x - x, q.fig.y - y) < Math.hypot(q.fig.x - f.x, q.fig.y - f.y))) { f.moving = false; this.blocked += dt; if (this.blocked > 1.5) { this.blocked = 0; if (free(this.m, f.level, f.x, f.y)) f.stop(); } return; }
    f.update(dt, null);
  }
  /** steht die Person noch am Ende der Treppe, wartet der Hund, bis sie Platz macht */
  private crowded(f: Figure, l: Figure) { return f.level !== l.level && this.m.stairs.some((s) => (s.to === l.level && Math.hypot(s.head[0] - l.x, s.head[1] - l.y) < 0.6) || (s.from === l.level && Math.hypot(s.foot[0] - l.x, s.foot[1] - l.y) < 0.6)); }
  /** jemand kommt zu nahe: Platz machen */
  private shy(f: Figure, crew: Crew) {
    if (f.legs.length || f.stair) return;
    if (!free(this.m, f.level, f.x, f.y)) { // am Treppenende stehen geblieben: weiter auf eine freie Stelle
      const b = nearestFree(this.m, f.level, f.x, f.y, 0.7); if (b) { f.legs = [{ type: 'walk', level: f.level, points: [[f.x, f.y], b] }]; f.restart(); } return;
    }
    const q = crew.people.find((o) => crew.body(o) && o.fig.level === f.level && Math.hypot(o.fig.x - f.x, o.fig.y - f.y) < (o.fig.moving ? 0.75 : 0.36)); if (!q) return;
    // dorthin, wo die Person nicht entlangkommt
    const way = [[q.fig.x, q.fig.y] as P2, ...q.fig.rest()], gap = (p: P2) => way.reduce((d, a, i) => Math.min(d, i ? segDist(p[0], p[1], way[i - 1], a) : Math.hypot(a[0] - p[0], a[1] - p[1])), 9), spots: P2[] = [];
    for (let k = 0; k < 14; k++) { const a = k * 2.4 + f.dist, r = 0.5 + (k % 5) * 0.25, b = nearestFree(this.m, f.level, f.x + Math.cos(a) * r, f.y + Math.sin(a) * r, 0.3); if (b) spots.push(b); }
    for (const b of spots.sort((a, c) => gap(c) - gap(a)).slice(0, 5)) if (gap(b) > gap([f.x, f.y]) + 0.1 && f.goTo(f.level, b)) { this.dodge = f; return; }
  }
  update(dt: number, crew: Crew, night: boolean, wet: boolean): boolean {
    if (this.dog && this.bed) {
      const f = this.dog, l = crew.lead, home = night || wet || !crew.people.some((p) => p.here); this.shy(f, crew);
      if (home) { if (!f.legs.length && !f.stair) { if (f.level === this.bed.level && far(f, this.bed.at) < 0.25) this.dozing = true; else f.goTo(this.bed.level, this.bed.at); } }
      else {
        this.dozing = false; const gap = f.level === l.fig.level ? Math.hypot(l.fig.x - f.x, l.fig.y - f.y) : 9;
        if (l.here && gap > 2.1) { this.lag += dt; if (this.lag > 0.5 && !l.fig.stair && !this.crowded(f, l.fig)) { this.lag = 0; const a = Math.atan2(f.y - l.fig.y, f.x - l.fig.x), k = f.level === l.fig.level ? 1 : 0, b = nearestFree(this.m, l.fig.level, l.fig.x + Math.cos(a) * 0.95 * k, l.fig.y + Math.sin(a) * 0.95 * k, 0.7); if (b) f.goTo(l.fig.level, b); } } else { this.lag = 0; if (!f.legs.length) this.dodge = null; if (gap < 0.8 && this.dodge !== f && f.legs.length && !f.stair && free(this.m, f.level, f.x, f.y)) f.stop(); }
        if (!f.legs.length && !f.stair && l.here && f.level === l.fig.level && gap > 0.05) { f.dx = (l.fig.x - f.x) / gap; f.dy = (l.fig.y - f.y) / gap; }
      }
      this.step(f, dt * 1.12, crew);
    }
    if (this.cat && this.nap) {
      const f = this.cat; this.wait -= dt;
      if (!this.curled) this.shy(f, crew);
      if (!f.legs.length && !f.stair && this.wait <= 0) {
        const at = f.level === this.nap.level && far(f, this.nap.at) < 0.3, tired = night || this.walks > 4;
        if (tired && at) { this.curled = true; this.walks = 0; this.wait = night ? 30 : 60 + Math.random() * 90; }
        else if (tired) { f.goTo(this.nap.level, this.nap.at); this.wait = 1; if (!f.legs.length && !f.stair) this.walks = 0; }
        else { this.curled = false; this.walks++; this.wait = 5 + Math.random() * 14; const lv = Math.random() < 0.7 ? f.level : Math.floor(Math.random() * this.m.levels.length), list = this.m.levels[lv].level.furniture.filter((i) => i.type !== 'cat'); if (list.length) { const b = nearestFree(this.m, lv, ...any(list).at, 1.4); if (b) f.goTo(lv, b); } }
      }
      if (f.legs.length || f.stair) this.wait = Math.max(this.wait, 3); this.step(f, dt * 0.62, crew);
    }
    return !!(this.dog?.moving || this.cat?.moving);
  }
  /** antippen */
  pat(who: 'dog' | 'cat', time: number) { if (who === 'dog') this.hop = time; else this.catHop = time; }
  list(): { name: 'dog' | 'cat'; f: Figure }[] { return [...(this.dog ? [{ name: 'dog' as const, f: this.dog }] : []), ...(this.cat && !(this.curled && this.item) ? [{ name: 'cat' as const, f: this.cat }] : [])]; }
  draw(q: Mesh, a: Atlas, c: number, s: number, time: number, warm: boolean, seen: (f: Figure) => boolean) {
    for (const { name, f } of this.list()) {
      if (!seen(f)) continue; const flip = f.dx * c + f.dy * s < 0, h = (time - (name === 'dog' ? this.hop : this.catHop)) / 0.4, up = h >= 0 && h < 1 ? Math.sin(h * Math.PI) * 0.25 : 0, at: V3 = [f.x, f.y, f.z + up]; q.level = f.level;
      const k = f.moving ? Math.floor(f.dist / 0.22) & 1 : 0;
      if (name === 'dog') q.sprite(at, art(a, this.dozing && !f.moving ? 'dogsleep' : f.moving ? 'dogwalk' : 'dogsit', this.dozing && !f.moving ? +(Math.sin(time * 1.5) > 0.2) : f.moving ? k : (Math.floor(time * 5) & 1) + (warm ? 2 : 0)), flip, 0.12);
      else q.sprite(at, this.curled ? a.cat() : art(a, f.moving ? 'catwalk' : 'catsit', f.moving ? k : +(time % 3.7 < 0.16)), flip, 0.12);
      if (up > 0) q.sprite([f.x, f.y, f.z + 0.75 + up], art(a, 'heart'), false, 0.5, 1);
    }
  }
}
