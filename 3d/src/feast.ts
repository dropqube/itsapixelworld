/* Anlässe wie in 2D: Lichterketten im Advent, Ostereier, Kürbisse, Silvesterfeuerwerk. Dazu Konfetti bei neuen Erfolgen, Briefkastenfähnchen, Glühwürmchenglas und Mäusefamilie.
   Nichts davon steht im Weg: Alles hängt an Dingen, liegt an der Hauswand oder in einer freien Ecke der Wiese. */
import type { Atlas } from './art';
import type { Mesh, V3 } from './mesh';
import type { Life } from './life';
import { art } from './sprites';
import { rnd } from './aus2d/draw';
import { VEC, cellOf, itemRect, porch, wallAt, type Model } from './model';
import { gateOf } from './comings';
import type { Item, P2 } from './spec';

export type Occasion = 'xmas' | 'easter' | 'autumn' | null;
function easter(year: number) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451); return new Date(year, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1);
}
/** Regeln aus der 2D-Version (src/data/extras.ts) */
export function occasionOf(d = new Date()): Occasion {
  const m = d.getMonth(), t = d.getDate(); if (m === 11 || (m === 0 && t <= 6)) return 'xmas'; if (m === 9 || (m === 10 && t <= 5)) return 'autumn';
  const days = (+new Date(d.getFullYear(), m, t) - +easter(d.getFullYear())) / 864e5; return days >= -7 && days <= 1.5 ? 'easter' : null;
}
export const newYear = (d = new Date()) => (d.getMonth() === 11 && d.getDate() === 31 && d.getHours() >= 18) || (d.getMonth() === 0 && d.getDate() === 1 && d.getHours() < 3);

interface Rocket { x: number; y: number; top: number; t: number; c: number; seed: number }
export class Feast {
  private lights: { at: V3; c: number }[] = []; private pumpkins: V3[] = []; private eggs: P2[] = []; private wreath: { at: V3 } | null = null; private advent: { at: V3; level: number } | null = null; private jar: { at: V3; level: number } | null = null; private box: Item | undefined; private hole: { at: P2; dir: P2 } | null = null;
  private rockets: Rocket[] = []; private next = 0; private papers: { at: V3; v: V3; c: number; t: number }[] = [];
  constructor(private m: Model, life: Life) {
    const h = m.house, g = m.levels[m.ground];
    for (const r of h.roofs) { const [x, y, w, d] = r.area, o = r.overhang + 0.03, z = r.eaves - (r.type === 'flat' ? 0 : Math.tan((r.pitch * Math.PI) / 180) * r.overhang) - 0.06, sides: [P2, P2, number?][] = []; const gabled = r.type === 'gable' || r.type === 'half_hip'; if (!gabled || r.ridge === 'x') sides.push([[x, y - o], [x + w, y - o]], [[x, y + d + o], [x + w, y + d + o]]); if (!gabled || r.ridge === 'y') sides.push([[x - o, y], [x - o, y + d]], [[x + w + o, y], [x + w + o, y + d]]); if (r.type === 'shed') sides.splice(0, 4, ...sides.filter(([a, b]) => { const n = { top: a[1] < y && b[1] < y, bottom: a[1] > y + d && b[1] > y + d, left: a[0] < x && b[0] < x, right: a[0] > x + w && b[0] > x + w }; return !n[r.high]; }).slice(0, 1)); if (r.porch) { // Veranda: die Lichter hängen an ihrer Außenkante
      const q = porch(r).area, px = q.cx - q.hw, py = q.cy - q.hd, pw = q.hw * 2, pd = q.hd * 2, s = r.porch.side, e = 0.05, on = { top: (p: P2) => p[1] < y, bottom: (p: P2) => p[1] > y + d, left: (p: P2) => p[0] < x, right: (p: P2) => p[0] > x + w }[s]; sides.splice(0, 9, ...sides.filter(([a, b]) => !(on(a) && on(b))));
      sides.push([...({ top: [[px, py - e], [px + pw, py - e]], bottom: [[px, py + pd + e], [px + pw, py + pd + e]], left: [[px - e, py], [px - e, py + pd]], right: [[px + pw + e, py], [px + pw + e, py + pd]] } as Record<string, [P2, P2]>)[s], r.porch.height - 0.02]);
    }
      for (const [a, b, own] of sides) { const zz = own ?? z; const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 0.55); for (let i = 0; i <= n; i++) this.lights.push({ at: [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, zz - (i % 2) * 0.09], c: this.lights.length % 5 }); } }
    for (const it of h.outside.items) if (it.type === 'conifer') for (let i = 0; i < 22; i++) { const u = 0.12 + (i / 22) * 0.8, a = i * 2.4, r = (1 - u) * it.height * 0.24; this.lights.push({ at: [it.at[0] + Math.cos(a) * r, it.at[1] + Math.sin(a) * r, it.height * u], c: i % 5 }); }
    const gate = gateOf(m), clear = (p: P2, need: number) => { const k = cellOf(m, ...p); return k >= 0 && !g.blocked[k] && (!gate || gate.way.every((q, i) => { const a = gate.way[Math.max(0, i - 1)]; for (let t = 0; t <= 1; t += 0.1) if (Math.hypot(a[0] + (q[0] - a[0]) * t - p[0], a[1] + (q[1] - a[1]) * t - p[1]) < need) return false; return true; })); };
    for (const w of g.walls) for (const o of w.ops) if (o.type === 'entrance' && !this.wreath) for (const s of [1, -1]) { const t = w.wall.thickness / 2, out = wallAt(w, o.offset + o.width / 2, (t + 0.3) * s), k = cellOf(m, ...out); if (k < 0 || g.room[k] >= 0 && !g.level.rooms[g.room[k]].open) continue; const c = wallAt(w, o.offset + o.width / 2, (t + 0.05) * s); this.wreath = { at: [c[0], c[1], g.level.elevation + 1.35] }; for (const e of [-1, 1]) for (let j = 0; j < 2; j++) { const q = wallAt(w, o.offset + o.width / 2 + e * (o.width / 2 + 0.32 + j * 0.36), (t + 0.22) * s); if (cellOf(m, ...q) >= 0) this.pumpkins.push([q[0], q[1], 0]); } break; }
    for (let i = 0; i < 60 && this.eggs.length < 9; i++) { const p = life.spot(); if (p && clear(p, 0.5) && this.eggs.every((e) => Math.hypot(e[0] - p[0], e[1] - p[1]) > 1)) this.eggs.push(p); }
    const top = (types: RegExp): { at: V3; level: number } | null => { for (let i = 0; i < m.levels.length; i++) { const l = m.levels[i].level, it = l.furniture.find((f) => types.test(f.type)); if (it) return { at: [it.at[0], it.at[1], l.elevation + it.z + it.height], level: i }; } return null; };
    this.advent = top(/^dining_table$/) ?? top(/^coffee_table$/); const j = top(/^(dresser|desk)$/) ?? top(/^coffee_table$/); this.jar = j; this.box = h.outside.items.find((i) => i.type === 'mailbox');
    const shed = h.outside.items.find((i) => i.type === 'shed'); if (shed) { const r = itemRect(shed), v = VEC[shed.facing]; this.hole = { at: [r.cx + v[0] * (r.hd + 0.08) - v[1] * r.hw * 0.9, r.cy + v[1] * (r.hd + 0.08) + v[0] * r.hw * 0.9], dir: [v[1], -v[0]] }; }
  }
  /** Konfetti über einer Person */
  cheer(at: V3) { for (let i = 0; i < 46; i++) this.papers.push({ at: [at[0], at[1], at[2] + 1.9], v: [(Math.random() - 0.5) * 2.6, (Math.random() - 0.5) * 2.6, 1.4 + Math.random() * 2.6], c: i % 5, t: 2 + Math.random() * 1.6 }); }
  moving(fire: boolean) { return fire || this.papers.length > 0; }
  update(dt: number, time: number, fire: boolean) {
    for (const p of this.papers) { p.t -= dt; p.v[2] -= dt * 4.5; if (p.v[2] < -0.9) p.v[2] = -0.9; for (const i of [0, 1]) p.v[i] *= 1 - dt * 1.4; for (const i of [0, 1, 2]) p.at[i] += p.v[i] * dt; } this.papers = this.papers.filter((p) => p.t > 0);
    if (fire && time > this.next) { this.next = time + 0.35 + Math.random() * 1.1; const [x, y, w, d] = this.m.house.plot; this.rockets.push({ x: x + Math.random() * w, y: y + Math.random() * d * 0.5, top: 9 + Math.random() * 5, t: 0, c: Math.floor(Math.random() * 5), seed: Math.random() * 99 }); }
    for (const r of this.rockets) r.t += dt; this.rockets = this.rockets.filter((r) => r.t < 2.6);
  }
  draw(q: Mesh, a: Atlas, c: number, s: number, time: number, o: { what: Occasion; night: boolean; out: boolean; garden: boolean; view: number; jar: number; letter: boolean; mice: boolean; hide: (x: number, y: number, z: number) => boolean }) {
    const S = (at: V3, n: string, k = 0, bias = 0.3, e = 0, flip = false) => q.sprite(at, art(a, n, k), flip, bias, e);
    for (const p of this.papers) S(p.at, 'confetti', p.c * 2 + (Math.floor(time * 9 + p.c) & 1), 1, 1);
    if (o.what === 'xmas' && this.advent && o.view === this.advent.level) { q.level = this.advent.level; S(this.advent.at, 'advent', Math.floor(time * 6) & 1, 0.6); }
    if (o.jar > 0 && this.jar && o.view === this.jar.level) { q.level = this.jar.level; S([this.jar.at[0] + 0.28, this.jar.at[1], this.jar.at[2]], 'jar', Math.min(3, Math.ceil(o.jar / 5)) * 2 + (Math.floor(time * 2) & 1), 0.6, 1); }
    if (!o.garden) return; q.level = this.m.ground;
    if (o.what === 'xmas') { for (const l of this.lights) if (o.out || l.at[2] < 9 && this.m.house.outside.items.some((i) => i.type === 'conifer' && Math.hypot(i.at[0] - l.at[0], i.at[1] - l.at[1]) < 1.4) && !o.hide(...l.at)) S(l.at, 'bulb', l.c + (Math.sin(time * 2.4 + l.at[0] * 5 + l.at[1] * 3) > -0.2 ? 0 : 5), 0.5, 1); if (this.wreath && o.out) S([this.wreath.at[0], this.wreath.at[1], this.wreath.at[2] - 0.2], 'wreath', 0, 0.12); }
    if (o.what === 'autumn') this.pumpkins.forEach((p, i) => { if (o.out) S(p, 'pumpkin', (i % 2) * 2 + (o.night ? 1 : 0), 0.15, o.night && i % 2 === 0 ? 1 : 0); });
    if (o.what === 'easter') this.eggs.forEach((e, i) => { if (!o.hide(e[0], e[1], 0.1)) S([e[0], e[1], 0], 'egg', i % 5, 0.05); });
    if (o.letter && this.box) { const b = this.box; if (!o.hide(b.at[0], b.at[1], 1)) S([b.at[0], b.at[1], b.height - 0.1], 'flag', Math.floor(time * 2) & 1, 0.3); }
    if (o.mice && this.hole) { const t = time % 46; if (t < 14 && !o.hide(...this.hole.at, 0.1)) for (let i = 0; i < 4; i++) { const u = Math.max(0, Math.min(1, t < 7 ? (t - i * 0.55) / 2.4 : 1 - (t - 9.5 - i * 0.45) / 2.2)), x = u * (0.95 - i * 0.2); if (u > 0) S([this.hole.at[0] + this.hole.dir[0] * x, this.hole.at[1] + this.hole.dir[1] * x, 0], i ? 'mousekid' : 'mouse', u > 0 && u < 1 ? Math.floor(time * 12 + i) & 1 : 0, 0.08, 0, (this.hole.dir[0] * c + this.hole.dir[1] * s < 0) !== t > 9); } }
    if (o.out) for (const r of this.rockets) {
      if (r.t < 0.8) { const u = r.t / 0.8; S([r.x, r.y, r.top * (1 - (1 - u) * (1 - u))], 'burst', 4, 0.2, 1); continue; } const u = (r.t - 0.8) / 1.8, R = (1 - Math.pow(1 - u, 3)) * (1.6 + (r.seed % 1) * 1.2);
      for (let i = 0; i < 34; i++) { if (u > 0.55 && rnd(i, Math.floor(time * 12)) < u - 0.4) continue; const n = i / 34, phi = i * 2.39996, y = 1 - 2 * n, ring = Math.sqrt(1 - y * y), dx = Math.cos(phi) * ring * R; S([r.x + dx * c, r.y + dx * s, r.top + y * R - u * u * 1.3], 'burst', (r.c + (i % 3 ? 0 : 1)) % 5, 0.2, 1); }
    }
  }
  glow(time: number, what: Occasion, night: boolean, out: boolean): number[] { return what === 'autumn' && night && out ? this.pumpkins.filter((_, i) => i % 2 === 0).flatMap((p) => [p[0], p[1], 0.25, 15, 1, 0.6, 0.2, 0.5 + Math.sin(time * 7 + p[0]) * 0.08]) : []; }
}
