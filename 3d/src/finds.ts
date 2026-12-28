/* Sammelalbum: Fundstücke und Glühwürmchen. Regeln und Speicherplatz wie in der 2D-Version (src/data/finds.ts, src/scene/game.ts),
   deshalb zählt ein Fund hier auch dort und umgekehrt. Gespeichert wird nur in diesem Browser. */
import { tr } from './i18n';
import { art } from './sprites';
import { cellPos, nearestFree, roomAt, type Model } from './model';
import type { Life } from './life';
import type { Atlas, Season, Sprite } from './art';
import type { Mesh } from './mesh';
import type { P2 } from './spec';

export interface Treasure { id: string; icon: string; name: string; when?: Season | 'rain' | 'night'; where: string }
const WHERE: Record<string, string> = { spring: tr('im Frühling'), summer: tr('im Sommer'), autumn: tr('im Herbst'), winter: tr('im Winter'), rain: tr('bei Regen'), night: tr('nachts'), any: tr('jederzeit') };
const T = (id: string, icon: string, name: string, when?: Treasure['when']): Treasure => ({ id, icon, name, when, where: WHERE[when ?? 'any'] });
export const TREASURES: Treasure[] = [
  T('clover', '🍀', tr('Vierblättriges Kleeblatt'), 'spring'), T('shell', '🐚', tr('Muschel'), 'summer'), T('chestnut', '🌰', tr('Glanzkastanie'), 'autumn'), T('crystal', '❄️', tr('Ewiger Schneekristall'), 'winter'), T('feather', '🪶', tr('Regenbogenfeder'), 'rain'),
  T('stardust', '🌠', tr('Sternsplitter'), 'night'), T('key', '🗝️', tr('Alter Schlüssel')), T('marble', '🔮', tr('Glasmurmel')), T('coin', '🪙', tr('Römische Münze')), T('button', '🔘', tr('Verlorener Knopf')),
];
export const PER_DAY = { treasures: 3, fireflies: 10 };

const json = (key: string): Record<string, unknown> => { try { const v = JSON.parse(localStorage.getItem(key) ?? '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
const keep = (key: string, v: unknown) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* kein Speicher */ } };
export interface Album { found: Record<string, number>; fireflies: number; day: string; today: { treasures: number; fireflies: number } }
export function album(): Album {
  const day = new Date().toDateString(), none = { treasures: 0, fireflies: 0 }, a = { found: {}, fireflies: 0, day, today: none, ...json('ipwFinds') } as Album;
  return a.day === day ? a : { ...a, day, today: { ...none } };
}
function collect(id: string): Album { const a = album(); if (id === 'firefly') { a.fireflies++; a.today.fireflies++; } else { a.found[id] = (a.found[id] ?? 0) + 1; a.today.treasures++; } keep('ipwFinds', a); return a; }
/** geheime Erfolge der 2D-Version: Katze streicheln, nachts vorbeischauen */
export function secret(change: (s: { cat: number; night: boolean; travel: boolean }) => void) { const s = { cat: 0, night: false, travel: false, ...json('ipwSecrets') }; change(s); keep('ipwSecrets', s); }

export interface Find { at: P2; z: number; level: number; seed: number; treasure: Treasure | null }
export class Finds {
  list: Find[] = []; private next = 12; rain = false;
  constructor(private m: Model, private life: Life) {}
  private place(level: number): P2 | null {
    const g = this.m.ground; if (level === g && this.life.lawn.length && Math.random() < 0.7) { const p = cellPos(this.m, this.life.lawn[Math.floor(Math.random() * this.life.lawn.length)]); return nearestFree(this.m, g, p[0], p[1], 0.3); }
    const rooms = this.m.levels[level].level.rooms, r = rooms[Math.floor(Math.random() * rooms.length)], q = r.outline[Math.floor(Math.random() * r.outline.length)], c = r.outline.reduce((s, p) => [s[0] + p[0] / r.outline.length, s[1] + p[1] / r.outline.length], [0, 0]), u = Math.random() * 0.8;
    return nearestFree(this.m, level, c[0] + (q[0] - c[0]) * u, c[1] + (q[1] - c[1]) * u, 0.8);
  }
  private spawn(season: Season, night: boolean, reach: (level: number, at: P2) => boolean) {
    const a = album(), put = (treasure: Treasure | null, level: number) => { for (let i = 0; i < 6; i++) { const at = this.place(level); if (!at || !reach(level, at)) continue; this.list.push({ at, z: treasure ? 0.25 : 0.9, level, seed: Math.random() * 100, treasure }); return; } };
    if (!this.list.some((f) => f.treasure)) {
      if (a.today.treasures >= PER_DAY.treasures) { /* für heute genug */ } else {
        const can = TREASURES.filter((t) => !t.when || (t.when === 'rain' ? this.rain : t.when === 'night' ? night : t.when === season)), fresh = can.filter((t) => !a.found[t.id]), from = fresh.length && Math.random() < 0.75 ? fresh : can;
        put(from[Math.floor(Math.random() * from.length)], Math.random() < 0.6 ? this.m.ground : Math.floor(Math.random() * this.m.levels.length)); return;
      }
    }
    const flies = this.list.filter((f) => !f.treasure).length;
    if (night && !this.rain && flies < 3 && a.today.fireflies + flies < PER_DAY.fireflies && this.life.lawn.length) { const p = cellPos(this.m, this.life.lawn[Math.floor(Math.random() * this.life.lawn.length)]), at = nearestFree(this.m, this.m.ground, ...p, 0.3); if (at && reach(this.m.ground, at)) this.list.push({ at, z: 0.9, level: this.m.ground, seed: Math.random() * 100, treasure: null }); }
  }
  /** gibt zurück, was die Figur dazu sagt */
  update(time: number, who: { x: number; y: number; level: number; stair: unknown }, season: Season, night: boolean, reach: (level: number, at: P2) => boolean): string {
    if (time > this.next) { this.next = time + 25 + Math.random() * 35; this.spawn(season, night, reach); }
    if (!night) this.list = this.list.filter((f) => f.treasure);
    if (who.stair) return '';
    const f = this.list.find((q) => q.level === who.level && Math.hypot(q.at[0] - who.x, q.at[1] - who.y) < 0.5); if (!f) return '';
    this.list = this.list.filter((q) => q !== f); if (!f.treasure) return tr`✨ Glühwürmchen gefangen! Im Glas: ${collect('firefly').fireflies}`;
    const known = album().found[f.treasure.id]; collect(f.treasure.id); return `${f.treasure.icon} ${f.treasure.name} gefunden${known ? '' : tr(' – neu im Album!')}`;
  }
  pos(f: Find, time: number): [number, number, number] { const z = this.floor(f); return f.treasure ? [f.at[0], f.at[1], z + f.z + Math.sin(time * 2 + f.seed) * 0.06] : [f.at[0] + Math.sin(time * 0.9 + f.seed) * 0.35, f.at[1] + Math.cos(time * 0.7 + f.seed) * 0.35, z + f.z + Math.cos(time * 1.3 + f.seed) * 0.2]; }
  private floor(f: Find) { const lv = this.m.levels[f.level]; return f.level === this.m.ground && roomAt(lv.level, ...f.at) < 0 ? 0 : lv.level.elevation; }
  draw(q: Mesh, a: Atlas, time: number, seen: (f: Find) => boolean) {
    for (const f of this.list) { if (!seen(f)) continue; const p = this.pos(f, time), s: Sprite = f.treasure ? art(a, 'treasure', TREASURES.indexOf(f.treasure) * 2 + (Math.sin(time * 5 + f.seed) > 0 ? 1 : 0)) : art(a, 'firefly', Math.sin(time * 25 + f.seed) > 0 ? 1 : 0); q.level = f.level; q.sprite(p, s, false, 0.25, 1); }
  }
}
