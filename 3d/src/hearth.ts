/* Kamin und Kaminofen: brennen auf Klick oder an kalten Abenden von selbst, dann raucht auch der Schornstein. Reine Dekoration, kein Messwert. */
import type { Atlas } from './art';
import type { Mesh, V3 } from './mesh';
import { VEC, roofZ, type Model } from './model';
import type { Item, ItemType } from './spec';
import { art } from './sprites';

export const HEARTHS: ItemType[] = ['fireplace', 'wood_stove'];
export class Hearths {
  /** von Hand gewählt; sonst entscheidet der Abend */ private chosen = new Map<string, boolean>(); /** kalter Abend? */ cosy = false; readonly list: { it: Item; level: number }[];
  constructor(private m: Model, old?: Hearths) { this.list = m.levels.flatMap((l, level) => l.level.furniture.filter((i) => HEARTHS.includes(i.type)).map((it) => ({ it, level }))); if (old) { this.chosen = old.chosen; this.cosy = old.cosy; } }
  lit(id: string) { return this.chosen.get(id) ?? this.cosy; }
  toggle(id: string) { const on = !this.lit(id); this.chosen.set(id, on); return on; }
  /** neuer Abend, neue Regel */ evening(cosy: boolean) { if (cosy === this.cosy) return; this.cosy = cosy; this.chosen.clear(); }
  get any() { return this.list.some((h) => this.lit(h.it.id)); }
  private mouth({ it, level }: { it: Item; level: number }): V3 { const v = VEC[it.facing], k = it.size[1] / 2 + 0.02; return [it.at[0] + v[0] * k, it.at[1] + v[1] * k, this.m.levels[level].level.elevation + (it.type === 'fireplace' ? 0.17 : 0.36)]; }
  draw(q: Mesh, a: Atlas, time: number, view: number) { for (const h of this.list) if (h.level === view && this.lit(h.it.id)) { const p = this.mouth(h), stove = h.it.type === 'wood_stove', k = Math.floor(time * 7) % 3; q.level = view; q.sprite(p, art(a, stove ? 'ember' : 'hearthfire', k), false, 0.12, 1); if (!stove) for (let i = 0; i < 3; i++) { const u = (time * 0.6 + i * 0.37) % 1; q.sprite([p[0] + Math.sin(i * 9 + time * 2) * 0.12, p[1], p[2] + 0.25 + u * 0.4], art(a, 'volt', u < 0.5 ? 0 : 1), false, 0.14, 1); } } }
  /** Feuerschein im Zimmer */
  glow(time: number, view: number): number[] { return this.list.flatMap((h) => { if (h.level !== view || !this.lit(h.it.id)) return []; const p = this.mouth(h), v = VEC[h.it.facing]; return [p[0] + v[0] * 0.5, p[1] + v[1] * 0.5, p[2] + 0.2, 46 + Math.sin(time * 9) * 3 + Math.sin(time * 23) * 2, 1, 0.55, 0.2, 0.8]; }); }
  /** Rauch aus dem Schornstein, der dem ersten brennenden Kamin am nächsten ist. drift = Windrichtung und Stärke */
  smoke(q: Mesh, a: Atlas, time: number, drift: [number, number]) {
    const done = new Set<number>(); for (const h of this.list) { if (!this.lit(h.it.id)) continue; let n = -1, b = 1e9; this.m.house.chimneys.forEach((c, i) => { const d = Math.hypot(c[0] - h.it.at[0], c[1] - h.it.at[1]); if (d < b) { b = d; n = i; } }); if (n < 0 || done.has(n)) continue; done.add(n);
      const [x, y] = this.m.house.chimneys[n]; let top = 0; for (const r of this.m.house.roofs) top = Math.max(top, roofZ(r, x, y) ?? 0); if (!top) continue; q.level = -1;
      for (let i = 0; i < 7; i++) { const u = (time * 0.16 + i / 7) % 1, s = Math.sin(time * 0.9 + i * 2.1) * 0.1 * u; q.sprite([x + drift[0] * u * u * 2.6 + s, y + drift[1] * u * u * 2.6 - s, top + 1.15 + u * 2.1], art(a, 'smoke', Math.min(3, Math.floor(u * 4))), i % 2 === 0, 0.5); } }
  }
}
