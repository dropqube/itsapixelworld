/* Eigenleben im Garten: Vögel, Hasen, Igel, Ente, Schmetterlinge, Laub, Schnee, Mähroboter und das Windrad.
   Alles entsteht aus dem, was die Hausdatei ohnehin enthält: Bäume, Rasen, Teich, Vogelhaus. */
import { tr } from './i18n';
import { frost, white, type Atlas, type Season } from './art';
import { CLEAR, type Weather } from './weather';
import { CELL, playRects, areaOf, cellOf, cellPos, findPath, inPoly, innerPoint, itemRect, porch, rectDist, roofZ, type Model } from './model';
import { Frame, type Mesh, type V3 } from './mesh';
import { rnd } from './aus2d/draw';
import { Insects, drawPatch, type Patch } from './meadow';
import { art } from './sprites';
import type { Item, P2 } from './spec';
import { Fruits, type Drop } from './fruit';

const TAU = Math.PI * 2, any = <T>(l: T[]) => l[Math.floor(Math.random() * l.length)], span = (a: number, b: number) => a + Math.random() * (b - a);
/** Himmelsrichtung in Grad (0 = Norden) → Richtung auf dem Plan */
export const compass = (m: Model, deg: number): P2 => { const a = ((m.house.north + deg) * Math.PI) / 180; return [Math.sin(a), -Math.cos(a)]; };
export const seasonOf = (d = new Date()): Season => { const k = d.getMonth() * 100 + 100 + d.getDate(); return k >= 1221 || k < 320 ? 'winter' : k < 621 ? 'spring' : k < 923 ? 'summer' : 'autumn'; };

interface Walker { x: number; y: number; to: P2 | null; dir: P2; wait: number }
interface Rabbit extends Walker { hop: number; from: P2; grey: boolean; fright: number; nibble: boolean; food?: Drop }
interface Bird { at: V3; from: V3; to: V3; t: number; dur: number; wait: number; kind: number; ground: boolean; dir: P2; food: boolean; arc: number }
export interface Beast { name: 'rabbit' | 'bird' | 'hedgehog' | 'duck' | 'owl' | 'mower' | 'mole' | 'frog' | 'fruit' | 'dog' | 'cat'; at: V3; i: number; drop?: Drop }

/** Seerosen: Ecken eines Teichs, zur Mitte gerückt. Hier sitzt auch der Frosch. */
export function lilies(m: Model): P2[] { return m.house.outside.areas.filter((a) => a.type === 'water' && !a.floor && areaOf(a.outline) > 1.2).flatMap((a) => { const o = a.outline, c = o.reduce((s, p) => [s[0] + p[0] / o.length, s[1] + p[1] / o.length], [0, 0]); return o.filter((_, i) => i % 2 === 0).slice(0, 4).map((p): P2 => [p[0] + (c[0] - p[0]) * 0.38, p[1] + (c[1] - p[1]) * 0.38]).filter((p) => inPoly(o, ...p)); }); }

/** Maulwurfshügel: wächst beim Graben, schrumpft danach langsam */
export interface Mound { x: number; y: number; size: number; dig: boolean }
export class Life {
  lawn: number[] = []; private mask: Uint8Array; /** Oberkante von Haus, Carport, Hecke … je Zelle, darüber fliegen die Vögel */ tops: Float32Array; private closed: [number, number][] = [];
  mounds: Mound[] = []; mole: { x: number; y: number; state: 'away' | 'dig' | 'peek' | 'down'; t: number } = { x: 0, y: 0, state: 'away', t: span(6, 14) };
  rabbits: Rabbit[] = []; birds: Bird[] = []; hedgehog: (Walker & { home: P2; inside: boolean; ball: number; trips: number }) | null = null;
  duck: (Walker & { pond: P2[] }) | null = null; mowers: { item: Item; x: number; y: number; a: number; home: P2[] | null; rest: number; dock: P2 }[] = [];
  lilies: P2[] = []; frog: { i: number; from: number; t: number; wait: number } | null = null; insects!: Insects; patches: Patch[] = []; private lights: V3[] = [];
  /** Wetter im Bild, setzt die Szene */ wx: Weather = CLEAR;
  fruits: Fruits; /** Bildschirm nach rechts, auf dem Plan */ side: P2 = [1, 0]; bonk: () => void = () => {};
  /** Schneemann: 1 = fertig */ built = 1;
  nest: V3 | null = null; owl: V3 | null = null; pile: P2 | null = null; snowman: P2 | null = null; perches: V3[] = []; trees: Item[]; private shaken = new Map<string, number>(); private feed = 0; private rustle = 0;
  constructor(public m: Model, public season: Season) {
    const h = m.house, lv = m.levels[m.ground], items = h.outside.items, roofed = items.filter((i) => i.type === 'carport').map(itemRect);
    this.mask = new Uint8Array(m.nx * m.ny); this.trees = items.filter((i) => i.type === 'tree');
    for (let k = 0; k < this.mask.length; k++) {
      const [x, y] = cellPos(m, k); if (lv.blocked[k] || m.lane?.[k] || lv.room[k] >= 0 || x < m.x0 + 0.5 || y < m.y0 + 0.5 || x > m.x0 + m.nx * CELL - 0.5 || y > m.y0 + m.ny * CELL - 0.5) continue;
      if (h.outside.areas.some((a) => a.type !== 'sand' && [[0, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]].some(([p, q]) => inPoly(a.outline, x + p * 0.055, y + q * 0.055))) || roofed.some((r) => rectDist(r, x, y) < 0.1)) continue;
      // Abstand zum Haus, auch vor offenen Türen: Tiere bleiben draußen
      let house = false; for (let b = -3; b <= 3 && !house; b++) for (let c = -3; c <= 3; c++) { const n = cellOf(m, x + c * CELL, y + b * CELL); if (n >= 0 && (lv.solid[n] || lv.room[n] >= 0)) { house = true; break; } } if (house) continue;
      this.mask[k] = 1; this.lawn.push(k);
    }
    this.tops = this.heights(); this.fruits = new Fruits(m, season, this.tops); this.populate();
    // Laubhaufen und Schneemann stehen im Weg. Rundherum ist mindestens ein halber Meter Rasen frei, es wird also nie ein Weg versperrt.
    for (const p of [this.pile, this.snowman]) if (p) for (let k = 0; k < this.mask.length; k++) { const q = cellPos(m, k); if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.42) { if (this.mask[k]) this.mask[k] = 2; if (!lv.blocked[k]) { this.closed.push([k, 0]); lv.blocked[k] = 1; } } }
    this.lawn = this.lawn.filter((k) => this.mask[k] === 1);
    const beds = [...items.filter((i) => i.type === 'flowers').map((i): V3 => [...i.at, 0.5]), ...h.outside.areas.filter((a) => a.floor === 'gravel_lawn' || (a.type === 'bed' && !a.floor)).flatMap((a): V3[] => { const p = innerPoint(a.outline), z = a.floor ? 0.3 : 0.5; return [[...p, z], ...a.outline.map((q): V3 => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, z])]; })].filter((p) => this.top(p[0], p[1]) < 0.2);
    this.insects = new Insects(m, season, (x, y) => this.top(x, y), (x, y) => this.grass(x, y), beds); this.lights = items.filter((i) => i.type === 'lantern').map((i): V3 => [...i.at, i.z + i.height - 0.35]);
  }
  /** eigene Hindernisse wieder aus dem Haus nehmen (Jahreszeit wechselt) */
  /** Hier steht nur Deko (Schneemann, Laubhaufen). Sie zieht um, wenn dort etwas aufgestellt wird */
  decor(x: number, y: number) { const k = cellOf(this.m, x, y); return this.closed.some(([c, was]) => c === k && !was); }
  dispose() { for (const [k, v] of this.closed) this.m.levels[this.m.ground].blocked[k] = v; this.closed = []; }
  private heights() {
    const { m } = this, h = m.house, t = new Float32Array(m.nx * m.ny), put = (k: number, z: number) => { if (z > t[k]) t[k] = z; }, solid = h.outside.items.filter((i) => !['tree', 'conifer', 'flowers', 'leaf_pile', 'lantern'].includes(i.type)).flatMap((i) => (i.type === 'play_tower' ? playRects(i).map((r) => ({ r, z: i.height + 0.1 })) : [{ r: i.type === 'parasol' || (i.type === 'garden_table' && i.height > 1.5) ? { ...itemRect(i), hw: Math.max(1, i.size[0] / 2), hd: Math.max(1, i.size[1] / 2) } : itemRect(i), z: i.z + i.height }]));
    for (let k = 0; k < t.length; k++) {
      const [x, y] = cellPos(m, k); for (const l of m.levels) if (l.room[k] >= 0 || l.solid[k]) put(k, l.level.elevation + (l.room[k] >= 0 && l.level.rooms[l.room[k]].open ? 1 : l.level.height));
      for (const r of h.roofs) { const [a, b, w, d] = r.area, o = r.overhang + 0.1; if (x > a - o && y > b - o && x < a + w + o && y < b + d + o) { const z = roofZ(r, Math.max(a + 0.01, Math.min(a + w - 0.01, x)), Math.max(b + 0.01, Math.min(b + d - 0.01, y))); if (z !== null) put(k, z + 0.16); } if (r.porch && rectDist(porch(r).area, x, y) < 0.15) put(k, r.eaves + 0.16); }
      for (const s of solid) if (rectDist(s.r, x, y) < 0.05) put(k, s.z);
    }
    // eine Zelle Rand ringsum, damit an Dachkanten nichts gestreift wird
    const wide = t.slice(); for (let j = 0; j < m.ny; j++) for (let i = 0; i < m.nx; i++) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (i + a >= 0 && i + a < m.nx && j + b >= 0 && j + b < m.ny) wide[j * m.nx + i] = Math.max(wide[j * m.nx + i], t[(j + b) * m.nx + i + a]);
    this.wide = wide; return t;
  }
  private wide!: Float32Array;
  top(x: number, y: number) { const k = cellOf(this.m, x, y); return k < 0 ? 0 : this.tops[k]; }
  /** Rasenfläche in m² */
  get area() { return this.lawn.length * CELL * CELL; }
  /** freier Rasen? home = der Igel darf auch in seinen Laubhaufen */
  grass(x: number, y: number, home = false) { const k = cellOf(this.m, x, y); return k >= 0 && (this.mask[k] === 1 || (home && this.mask[k] === 2)); }
  /** gerader Weg nur über freien Rasen und um Maulwurfshügel herum */
  private way(p: P2, q: P2, home = false) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.ceil(l / 0.05); for (let i = 1; i <= n; i++) { const x = p[0] + ((q[0] - p[0]) * i) / n, y = p[1] + ((q[1] - p[1]) * i) / n; if (!this.grass(x, y, home) || this.mounds.some((h) => Math.hypot(h.x - x, h.y - y) < 0.3 && Math.hypot(h.x - p[0], h.y - p[1]) >= 0.3)) return false; } return true; }
  /** zufällige Stelle auf dem Rasen, gerade erreichbar von p */
  spot(p?: P2, near = 0, far = 99, home = false): P2 | null {
    for (let i = 0; i < 40 && this.lawn.length; i++) { const q = cellPos(this.m, any(this.lawn)); if (!p) return q; const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d >= near && d <= far && this.way(p, q, home)) return q; }
    return null;
  }
  private clearing(at: P2, r0: number, r1: number, need = 0.5): P2 | null {
    for (let r = r0; r <= r1; r += 0.25) for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU + 0.6, x = at[0] + Math.cos(a) * r, y = at[1] + Math.sin(a) * r; let ok = this.grass(x, y); for (let j = 0; ok && j < 8; j++) ok = this.grass(x + Math.cos((j / 8) * TAU) * need, y + Math.sin((j / 8) * TAU) * need); if (ok) return [x, y]; }
    return null;
  }
  private populate() {
    const { m, season: s } = this, h = m.house, items = h.outside.items, warm = s === 'spring' || s === 'summer';
    const tall = [...this.trees].sort((a, b) => b.height - a.height)[0], conifer = items.filter((i) => i.type === 'conifer').sort((a, b) => b.height - a.height)[0];
    // Sitzplätze: Baumkronen, First, Zäune, Carport, Gartenhaus, Laternen
    for (const it of items) {
      const [x, y] = it.at, top = it.z + it.height;
      if (it.type === 'tree' || it.type === 'conifer') this.perches.push([x, y, top * (it.type === 'tree' ? 0.82 : 0.99)]);
      if (it.type === 'carport' || it.type === 'lantern' || it.type === 'mailbox') this.perches.push([x, y, top]);
      if (it.type === 'birdhouse') this.perches.push([x, y, top], [x, y, top]);
      if (it.type === 'fence') for (const k of [-0.35, 0.1, 0.4]) { const r = itemRect(it); this.perches.push([x + r.ux * r.hw * 2 * k, y + r.uy * r.hw * 2 * k, top]); }
    }
    for (const r of h.roofs) if (r.type !== 'flat' && !r.porch) for (const k of [0.25, 0.7]) { const [a, b, w, d] = r.area, x = r.ridge === 'x' ? a + w * k : a + w / 2, y = r.ridge === 'x' ? b + d / 2 : b + d * k, z = roofZ(r, x, y); if (z) this.perches.push([x, y, z + 0.22]); }
    this.perches = this.perches.filter((p) => this.top(p[0], p[1]) <= p[2] + 0.01);
    if (this.lawn.length > 200 || this.perches.length > 2) for (let i = 0; i < (s === 'winter' ? 3 : 4); i++) { const p = any(this.perches) ?? this.ground(); this.birds.push({ at: [...p], from: [...p], to: [...p], t: 1, dur: 1, wait: span(1, 7), kind: i, ground: false, dir: [1, 0], food: false, arc: 0 }); }
    // Hasen: je nach Rasen
    const n = this.area < 25 ? 0 : s === 'winter' ? 1 : this.area < 90 ? 1 : this.area < 220 ? 2 : 3;
    for (let i = 0; i < n; i++) { const p = this.spot(); if (p) this.rabbits.push({ x: p[0], y: p[1], to: null, from: p, dir: [1, 0], wait: span(0.5, 4), hop: 1, grey: i === 1, fright: 0, nibble: false }); }
    // Laubhaufen mit Igel: aus der Datei, sonst unter einem Laubbaum
    const own = items.find((i) => i.type === 'leaf_pile'), host = tall ?? items.find((i) => i.type === 'bush');
    const home = own?.at ?? (host && this.area > 12 ? this.clearing(host.at, 0.9, 3) : null);
    if (home) { if (!warm) this.pile = home; this.hedgehog = { x: home[0], y: home[1], home, to: null, dir: [1, 0], wait: span(2, 5), inside: true, ball: 0, trips: 0 }; }
    if (warm && tall) this.nest = [tall.at[0], tall.at[1], tall.height * 0.6];
    if (tall ?? conifer) { const t = (tall ?? conifer)!; this.owl = [t.at[0], t.at[1], t.height * (t.type === 'tree' ? 0.78 : 0.62)]; }
    const pond = h.outside.areas.filter((a) => a.type === 'water' && areaOf(a.outline) > 1.5).sort((a, b) => areaOf(b.outline) - areaOf(a.outline))[0];
    if (pond && s !== 'winter') { const p = innerPoint(pond.outline); this.duck = { x: p[0], y: p[1], to: null, dir: [1, 0], wait: 1, pond: pond.outline }; }
    if (s !== 'winter') { this.lilies = lilies(m); if (this.lilies.length) this.frog = { i: 0, from: 0, t: 1, wait: span(3, 8) }; }
    if (white(s) && this.area > 20) { const f = m.house.figure.at; let best: P2 | null = null, bd = 1e9; for (let i = 0; i < 60; i++) { const q = this.spot(); if (!q || Math.hypot(q[0] - (home?.[0] ?? 99), q[1] - (home?.[1] ?? 99)) < 1.6) continue; const c = this.clearing(q, 0, 0, 0.6), d = c ? Math.hypot(c[0] - f[0], c[1] - f[1]) - c[1] * 0.4 : 1e9; if (c && d < bd) { bd = d; best = c; } } this.snowman = best; }
    if (s !== 'winter') for (const it of items) if (it.type === 'robot_mower') { const p = this.clearing(it.at, 0.3, 2, 0.2); if (p) this.mowers.push({ item: it, x: p[0], y: p[1], a: rnd(it.at[0]) * TAU, home: null, rest: 2, dock: p }); }
  }
  /** Landeplatz auf dem Rasen mit freiem Himmel darüber */
  private ground(): V3 { for (let i = 0; i < 30; i++) { const p = this.spot(); if (p && this.wide[cellOf(this.m, ...p)] < 0.5) return [p[0], p[1], 0]; } return [...(any(this.perches) ?? [this.m.x0 + 1, this.m.y0 + 1, 0])] as V3; }
  /** Flugbogen, der über Haus und Bäume hinweggeht. false = von hier aus gibt es keinen, der nicht anstößt */
  private fly(b: Bird, to: V3, ground: boolean): boolean {
    const far = Math.hypot(to[0] - b.at[0], to[1] - b.at[1]), n = Math.max(12, Math.ceil(far / 0.05)), sky = (x: number, y: number) => { const k = cellOf(this.m, x, y); return k < 0 ? 0 : this.wide[k]; }; let arc = 0.5 + far * 0.08;
    for (let i = 1; i < n; i++) { const u = i / n, z = b.at[2] + (to[2] - b.at[2]) * u, need = sky(b.at[0] + (to[0] - b.at[0]) * u, b.at[1] + (to[1] - b.at[1]) * u) + 0.25 * Math.min(1, 6 * Math.min(u, 1 - u)) - z; if (need > 0) arc = Math.max(arc, need / Math.sin(u * Math.PI)); }
    if (arc > 7) return false; b.arc = arc; this.go(b, to, ground); return true;
  }
  private go(b: Bird, to: V3, ground: boolean) { b.from = [...b.at]; b.to = to; b.t = 0; b.dur = Math.max(0.6, Math.hypot(to[0] - b.at[0], to[1] - b.at[1], to[2] - b.at[2]) / 4.2); b.ground = ground; const l = Math.hypot(to[0] - b.at[0], to[1] - b.at[1]) || 1; b.dir = [(to[0] - b.at[0]) / l, (to[1] - b.at[1]) / l]; }
  /** Baum geschüttelt: Vögel auf, Laub herunter */
  shake(it: Item, time: number, head: V3 | null = null): number { this.shaken.set(it.id, time); for (const b of this.birds) if (Math.hypot(b.at[0] - it.at[0], b.at[1] - it.at[1]) < 1) this.fly(b, any(this.perches), false); return this.fruits.shake(it, this.side, head); }
  /** Futter im Vogelhaus: alle kommen */
  feedBirds(at: P2, z: number) { this.feed = 14; this.birds.forEach((b, i) => { const a = i * 1.9, x = at[0] + Math.cos(a) * 0.6, y = at[1] + Math.sin(a) * 0.6, down = i > 0 && this.grass(x, y); this.fly(b, down ? [x, y, 0] : [at[0], at[1], z], down); b.food = true; b.wait = span(6, 12); }); }

  get warm() { return this.season === 'spring' || this.season === 'summer'; }
  /** freie Stelle für einen neuen Blumenfleck, gern in der Nähe und nicht hinter dem Haus */
  patchSpot(near: P2 | null): P2 | null {
    if (!this.lawn.length) return null; const q = cellPos(this.m, any(this.lawn)), b = this.side; if (near && Math.hypot(q[0] - near[0], q[1] - near[1]) > 7) return null;
    if (!this.clearing(q, 0, 0, 0.42) || this.patches.some((p) => Math.hypot(p.at[0] - q[0], p.at[1] - q[1]) < 0.95)) return null;
    for (let t = 0.3; t < 16; t += 0.2) if (this.top(q[0] - b[1] * t, q[1] + b[0] * t) > 0.2 + t * 0.577) return null; return q;
  }
  /** säen: keimt nach wenigen Sekunden, blüht nach etwa einer Viertelminute */
  sow(at: P2) { this.patches.push({ at, age: 0, seed: 1 + Math.floor(Math.random() * 90) }); if (this.patches.length > 24) this.patches.shift(); }
  update(dt: number, figure: P2 | P2[] | null, night: boolean) {
    const m = this.m, who = (!figure ? [] : typeof figure[0] === 'number' ? [figure] : figure) as P2[], near = (x: number, y: number) => who.reduce((d, f) => Math.min(d, Math.hypot(f[0] - x, f[1] - y)), 99);
    for (const p of this.patches) { const was = p.age; p.age += dt; if (was < 13 && p.age >= 13) for (let i = 0; i < 3; i++) this.insects.bloom([p.at[0] + (i - 1) * 0.2, p.at[1], 0.45]); } this.insects.update(dt, night);
    this.fruits.update(dt, () => this.bonk()); this.feed = Math.max(0, this.feed - dt); this.rustle = Math.max(0, this.rustle - dt);
    for (const b of this.birds) {
      if (b.t < 1) { b.t = Math.min(1, b.t + dt / b.dur); const u = b.t, arc = Math.sin(u * Math.PI) * b.arc; b.at = [0, 1, 2].map((k) => b.from[k] + (b.to[k] - b.from[k]) * u + (k === 2 ? arc : 0)) as V3; if (b.t === 1) { b.at = [...b.to]; if (!b.food) b.wait = span(2.5, 9); } continue; }
      if (night) continue;
      b.wait -= dt; const scared = b.ground && near(b.at[0], b.at[1]) < 1.3 && !this.feed;
      if (b.wait > 0 && !scared) continue;
      b.food = false; b.wait = 0.4; const kid = this.nest && b === this.birds[0];
      // der erste Vogel füttert im Frühling und Sommer die Jungen
      if (kid && b.ground) this.fly(b, [this.nest![0], this.nest![1], this.nest![2] + 0.35], false); else if (scared || Math.random() < 0.55 || !this.lawn.length) this.fly(b, [...(any(this.perches) ?? this.ground())] as V3, !this.perches.length); else this.fly(b, this.ground(), true);
    }
    for (const q of this.rabbits) {
      const d = near(q.x, q.y); q.fright = Math.max(0, q.fright - dt);
      if (d < 1.5 && !q.fright) { // Haken schlagen: weg von der Figur
        let best: P2 | null = null, bd = d; for (let i = 0; i < 14; i++) { const s = this.spot([q.x, q.y], 1.2, 6); if (s && near(...s) > bd) { bd = near(...s); best = s; } } if (best) { q.to = best; q.fright = 2.2; if (q.hop >= 1) q.wait = 0; } }
      if (q.hop < 1) { q.hop = Math.min(1, q.hop + dt / (q.fright ? 0.2 : 0.3)); const u = q.hop; q.x = q.from[0] + q.dir[0] * u; q.y = q.from[1] + q.dir[1] * u; if (u === 1) q.wait = q.fright ? 0 : span(0.08, 0.3); continue; }
      // Fallobst: hinhoppeln und wegknabbern
      if (q.food) { const e = q.food; if (!this.fruits.drops.includes(e) || e.claimed || q.fright) { q.food = undefined; if (!q.fright) q.wait = 0.4; } else if (Math.hypot(e.at[0] - q.x, e.at[1] - q.y) < 0.3) { q.to = null; q.nibble = true; e.nibble += dt / 4; continue; } }
      q.wait -= dt; if (q.wait > 0) continue;
      if (!q.to && !q.food && !q.fright && !night) { const e = this.fruits.resting.find((e) => e.age > 5 && !this.rabbits.some((o) => o.food === e) && Math.hypot(e.at[0] - q.x, e.at[1] - q.y) < 5 && near(e.at[0], e.at[1]) > 1.8 && this.grass(e.at[0], e.at[1]) && this.way([q.x, q.y], [e.at[0], e.at[1]])); if (e) { q.food = e; const l = Math.hypot(e.at[0] - q.x, e.at[1] - q.y) || 1, s = Math.max(0, l - 0.2) / l; q.to = [q.x + (e.at[0] - q.x) * s, q.y + (e.at[1] - q.y) * s]; } }
      if (!q.to) { q.to = this.spot([q.x, q.y], 0.6, 3.5); if (!q.to) q.wait = 3; continue; }
      const dx = q.to[0] - q.x, dy = q.to[1] - q.y, l = Math.hypot(dx, dy); if (l < 0.12) { q.to = null; q.nibble = Math.random() < 0.6; q.wait = night ? span(5, 12) : span(1.5, 6); continue; }
      const step = Math.min(l, 0.42); q.from = [q.x, q.y]; q.dir = [(dx / l) * step, (dy / l) * step]; q.hop = 0;
    }
    const g = this.hedgehog;
    if (g && this.hedgehogOut(night)) {
      g.ball = Math.max(0, g.ball - dt); if (!g.inside && near(g.x, g.y) < 1.1) g.ball = 1.6;
      if (!g.ball) {
        if (g.wait > 0) { g.wait -= dt; if (g.inside && g.wait < 0.7) this.rustle = 0.3; }
        else if (!g.to) { if (g.inside) { g.inside = false; g.trips = 2 + Math.floor(Math.random() * 3); } g.to = g.trips-- > 0 ? this.spot([g.x, g.y], 0.8, 3, true) : this.way([g.x, g.y], g.home, true) ? g.home : this.spot([g.x, g.y], 0.5, 4, true); if (!g.to) g.wait = 1; }
        else if (this.step(g, dt, 0.42)) { const at = g.to; g.to = null; if (at === g.home) { g.inside = !!this.pile; this.rustle = 0.8; g.wait = this.pile ? span(4, 9) : 1; g.trips = 3; } else g.wait = span(0.4, 2); }
      }
    } else if (g && !g.inside) { g.x = g.home[0]; g.y = g.home[1]; g.inside = true; g.to = null; }
    const k = this.duck;
    if (k && !night) { if (k.wait > 0) k.wait -= dt; else if (!k.to) { const xs = k.pond.map((p) => p[0]), ys = k.pond.map((p) => p[1]); for (let i = 0; i < 20 && !k.to; i++) { const q: P2 = [span(Math.min(...xs), Math.max(...xs)), span(Math.min(...ys), Math.max(...ys))]; if ([0, 0.5, 1].every((u) => [[0, 0], [0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]].every(([a, b]) => inPoly(k.pond, k.x + (q[0] - k.x) * u + a, k.y + (q[1] - k.y) * u + b)) && this.lilies.every((l) => Math.hypot(k.x + (q[0] - k.x) * u - l[0], k.y + (q[1] - k.y) * u - l[1]) > 0.35))) k.to = q; } if (!k.to) k.wait = 2; } else if (this.step(k, dt, 0.35)) { k.to = null; k.wait = span(0.5, 4); } }
    const fr = this.frog; if (fr) { if (fr.t < 1) fr.t = Math.min(1, fr.t + dt / 0.55); else if ((fr.wait -= dt) < 0) { fr.wait = span(4, 12); fr.from = fr.i; fr.i = (fr.i + 1) % this.lilies.length; fr.t = 0; } }
    for (const w of this.mowers) this.mow(w, dt, night); this.burrow(dt, near);
  }
  /** Maulwurf: gräbt irgendwo auf freiem Rasen, schaut kurz heraus und ist wieder weg */
  private burrow(dt: number, near: (x: number, y: number) => number) {
    const w = this.mole;
    // Hügel fallen in etwa anderthalb Minuten zusammen. Wer drauftritt, tritt ihn platt.
    for (const h of this.mounds) { if (h.dig) h.size = Math.min(1, h.size + dt / 1.6); else h.size -= dt / (near(h.x, h.y) < 0.35 ? 0.6 : 90); }
    this.mounds = this.mounds.filter((h) => h.size > 0.04 || h.dig); w.t -= dt;
    if (w.state !== 'away' && near(w.x, w.y) < 0.9 && w.state !== 'down') { w.state = 'down'; w.t = 0.3; }
    if (w.t > 0) return; const own = this.mounds.find((h) => h.dig);
    if (w.state === 'away') {
      w.t = 3; if (this.area < 10 || this.mounds.length > 6) return; const q = this.spot(), c = q && this.clearing(q, 0, 0, 0.4); if (!c || near(...c) < 1.5) return;
      const taken: P2[] = [...this.rabbits.map((r): P2 => [r.x, r.y]), ...this.mowers.map((r): P2 => [r.x, r.y]), ...this.mounds.map((r): P2 => [r.x, r.y]), ...(this.hedgehog ? [[this.hedgehog.x, this.hedgehog.y] as P2, this.hedgehog.home] : []), ...this.birds.filter((b) => b.ground).map((b): P2 => [b.to[0], b.to[1]])];
      if (taken.some((p) => Math.hypot(p[0] - c[0], p[1] - c[1]) < 0.8)) return; w.x = c[0]; w.y = c[1]; w.state = 'dig'; w.t = 1.7; this.mounds.push({ x: c[0], y: c[1], size: 0.05, dig: true });
    } else if (w.state === 'dig') { w.state = 'peek'; w.t = span(2.5, 5); } else if (w.state === 'peek') { w.state = 'down'; w.t = 0.4; } else { w.state = 'away'; w.t = span(9, 24); if (own) own.dig = false; }
  }
  private hedgehogOut(night: boolean) { return this.season === 'autumn' || (this.season !== 'winter' && night); }
  private step(w: Walker, dt: number, v: number) { const dx = w.to![0] - w.x, dy = w.to![1] - w.y, l = Math.hypot(dx, dy); if (l <= v * dt) { [w.x, w.y] = w.to!; return true; } w.dir = [dx / l, dy / l]; w.x += w.dir[0] * v * dt; w.y += w.dir[1] * v * dt; return false; }
  private mow(w: Life['mowers'][number], dt: number, night: boolean) {
    const v = 0.55 * dt, dock = w.dock;
    if (night) { // heim zur Ladestation, um Beete und Bäume herum
      if (!w.home) { const p = findPath(this.m, this.m.ground, [w.x, w.y], { level: this.m.ground, at: dock }); w.home = p?.flatMap((l) => (l.type === 'walk' ? l.points : [])) ?? [dock]; }
      const q = w.home[0]; if (!q) return; const d = Math.hypot(q[0] - w.x, q[1] - w.y); if (d <= v) { [w.x, w.y] = q; w.home.shift(); } else { w.a = Math.atan2(q[1] - w.y, q[0] - w.x); w.x += Math.cos(w.a) * v; w.y += Math.sin(w.a) * v; } return;
    }
    w.home = null; if (w.rest > 0) { w.rest -= dt; return; }
    const x = w.x + Math.cos(w.a) * v, y = w.y + Math.sin(w.a) * v; if (this.grass(x, y) && [-0.7, 0, 0.7].every((d) => { const p = x + Math.cos(w.a + d) * 0.32, q = y + Math.sin(w.a + d) * 0.32; return this.grass(p, q) && !this.mounds.some((h) => Math.hypot(h.x - p, h.y - q) < 0.22); })) { w.x = x; w.y = y; } else { w.a += span(1.9, 4.4); w.rest = 0.25; if (!this.grass(w.x, w.y)) [w.x, w.y] = dock; }
  }

  /** Tiere, die man anklicken kann */
  beasts(night: boolean): Beast[] {
    const l: Beast[] = this.rabbits.map((q, i) => ({ name: 'rabbit', at: [q.x, q.y, 0.2], i })); if (!night) this.birds.forEach((b, i) => l.push({ name: 'bird', at: b.at, i })); if (this.hedgehog && !this.hedgehog.inside) l.push({ name: 'hedgehog', at: [this.hedgehog.x, this.hedgehog.y, 0.15], i: 0 });
    if (this.duck) l.push({ name: 'duck', at: [this.duck.x, this.duck.y, 0.15], i: 0 }); if (night && this.owl) l.push({ name: 'owl', at: this.owl, i: 0 }); if (this.mole.state === 'peek') l.push({ name: 'mole', at: [this.mole.x, this.mole.y, 0.35], i: 0 }); if (this.frog) l.push({ name: 'frog', at: [...this.lilies[this.frog.i], 0.15], i: 0 }); this.fruits.resting.forEach((d, i) => l.push({ name: 'fruit', at: [d.at[0], d.at[1], 0.1], i, drop: d })); this.mowers.forEach((w, i) => l.push({ name: 'mower', at: [w.x, w.y, 0.15], i })); return l;
  }
  /** angeklickt: reagieren und etwas dazu sagen */
  poke(b: Beast): string {
    if (b.name === 'rabbit') { const q = this.rabbits[b.i]; q.to = this.spot([q.x, q.y], 1.5, 6); q.fright = 2.5; q.wait = 0; return tr('Hoppla! Weg ist er.'); }
    if (b.name === 'bird') { this.fly(this.birds[b.i], [...(any(this.perches) ?? this.ground())] as V3, false); return tr('Piep!'); }
    if (b.name === 'hedgehog') { this.hedgehog!.ball = 3; return tr('Autsch, pikst!'); }
    if (b.name === 'mole') { this.mole.state = 'down'; this.mole.t = 0.3; return tr('Huch! Und weg.'); }
    if (b.name === 'frog') { this.frog!.wait = 0; return tr('Quaaak! Platsch.'); }
    if (b.name === 'duck') { this.duck!.wait = 0; this.duck!.to = null; return tr('Quak!'); }
    if (b.name === 'mower') { this.mowers[b.i].a += 2.4; this.mowers[b.i].rest = 0.6; return tr('Brrrm. Bitte wenden.'); }
    return tr('Schuhu!');
  }

  /** hide = liegt vor dem Haus und stört die Innenansicht; indoor = Haus ist aufgeschnitten */
  draw(q: Mesh, a: Atlas, c: number, s: number, time: number, night: boolean, indoor: boolean, animals: boolean, hide: (x: number, y: number, z: number) => boolean) {
    const wx = this.wx;
    const m = this.m, h = m.house, right = (d: P2) => d[0] * c + d[1] * s < 0, S = (at: V3, n: string, k = 0, flip = false, bias = 0.05, e = 0) => { if (!hide(...at)) q.sprite(at, art(a, n, k), flip, bias, e); };
    q.level = m.ground; this.side = [c, s];
    for (const t of this.fruits.trees.values()) for (const o of t.hang) if (o.grow > 0.55) S([t.it.at[0] + c * o.u, t.it.at[1] + s * o.u, o.z], t.kind, o.grow < 1 ? 4 : 0, false, 0.9);
    for (const d of this.fruits.drops) if (this.fruits.shown(d)) S(d.at, d.kind, d.nibble > 0.6 ? 2 : d.nibble > 0.2 ? 1 : 0, d.id % 2 > 0, d.wait > 0 || d.at[2] > 1 ? 0.9 : 0.12);
    this.lilies.forEach((p, i) => { const l = a.lily(i); if (!hide(p[0], p[1], 0)) q.sprite([p[0], p[1], -0.06], l, i % 2 > 0, 0.08); });
    if (this.pile) S([...this.pile, 0], white(this.season) ? 'leafpilesnow' : 'leafpile', this.season === 'winter' ? 0 : this.rustle > 0 ? 1 + (Math.floor(time * 12) % 2) : 0, false, 0.02);
    for (const o of this.mounds) S([o.x, o.y, 0], white(this.season) ? 'moundsnow' : 'mound', Math.max(0, Math.min(6, Math.round(o.size * 6))), false, 0.01);
    if (this.snowman) S([...this.snowman, 0], 'snowman', this.built < 0.35 ? 1 : this.built < 0.7 ? 2 : 0);
    if (this.nest) { S(this.nest, 'nest', 0, false, 0.9); }
    for (const w of this.mowers) { const f = new Frame(q, w.x, w.y, 0, -Math.sin(w.a), Math.cos(w.a)); q.newObj(); f.box(-0.2, -0.28, 0.03, 0.4, 0.56, 0.12, '#3a4058'); q.newObj(); f.box(-0.18, -0.24, 0.14, 0.36, 0.44, 0.09, { all: '#e8803a', top: '#f8a050' }); f.box(-0.05, 0.02, 0.23, 0.1, 0.1, 0.03, { c: '#2be3a7', e: 1 }); }
    for (const p of this.patches) drawPatch(q, a, p, hide);
    if (animals) {
      if (this.nest) { const full = this.birds[0] && this.birds[0].t === 1 && Math.hypot(this.birds[0].at[0] - this.nest[0], this.birds[0].at[2] - this.nest[2] - 0.35) < 0.1; S([this.nest[0], this.nest[1], this.nest[2] + 0.12], 'chicks', night ? 0 : full ? 1 + (Math.floor(time * 9) % 7) : time % 5 < 1 ? 1 + (Math.floor(time * 6) % 7) : 0, false, 0.85); }
      if (!night) for (const b of this.birds) { const air = b.t < 1; S(b.at, 'bird', b.kind * 4 + (air ? 2 + (Math.floor(time * 11 + b.kind) % 2) : b.ground && Math.sin(time * 6 + b.kind * 2) > 0.1 ? 1 : 0), right(b.dir), b.ground || air ? 0.1 : 0.95); }
      for (const b of this.rabbits) { const air = b.hop < 1; S([b.x, b.y, air ? Math.sin(b.hop * Math.PI) * 0.22 : 0], 'rabbit', (air ? 1 : b.nibble && !b.to && Math.sin(time * 5 + b.x) > -0.3 ? 2 : 0) + (b.grey ? 3 : 0), right(b.dir)); }
      const g = this.hedgehog; if (g && !g.inside && this.hedgehogOut(night)) S([g.x, g.y, 0], 'hedgehog', g.ball ? 2 : g.to ? Math.floor(time * 6) % 2 : 0, right(g.dir), 0.08);
      if (g && this.season === 'winter') for (let i = 0; i < 3; i++) { const u = (time * 0.25 + i / 3) % 1; if (u < 0.85) S([g.home[0], g.home[1], 0.75 + u * 0.9], 'zzz', i % 3, false, 0.4, 1); }
      const w = this.mole; if (w.state === 'peek') S([w.x, w.y, 0.3], 'mole', Math.floor(time * 1.3) % 3 === 0 ? 1 : 0, false, 0.12); else if (w.state === 'dig') for (let i = 0; i < 6; i++) { const u = (time * 2.2 + i / 6) % 1, a = i * 1.05; S([w.x + Math.cos(a) * u * 0.45, w.y + Math.sin(a) * u * 0.45, 0.2 + Math.sin(u * Math.PI) * 0.4], 'clod', i % 2, false, 0.2); }
      const fr = this.frog; if (fr) { const p = this.lilies[fr.from], g2 = this.lilies[fr.i], u = fr.t; S([p[0] + (g2[0] - p[0]) * u, p[1] + (g2[1] - p[1]) * u, 0.05 + Math.sin(u * Math.PI) * 0.45], 'frog', u < 1 ? 2 : time % 3.1 < 0.5 ? 1 : 0, right([g2[0] - p[0] + 0.01, g2[1] - p[1]]), 0.2); }
      if (!night) { if (!wx.rain && !wx.snow) this.insects.draw(S, c, s, time); } else if (this.season !== 'winter') this.lights.forEach((p, j) => { for (let i = 0; i < 2; i++) { const w = time * (2.1 + i * 0.7) + j * 2 + i * 3; S([p[0] + Math.cos(w) * 0.32, p[1] + Math.sin(w * 1.3) * 0.32, p[2] + Math.sin(w * 1.9) * 0.18], 'moth', Math.floor(time * 13 + i) % 2, false, 0.4); } });
      if (this.duck) { S([this.duck.x, this.duck.y, Math.sin(time * 2) > 0 ? 0.02 : 0], 'duck', night ? 1 : 0, right(this.duck.dir), 0.1); }
      if (night && this.owl) S(this.owl, 'owl', time % 4 < 0.2 ? 1 : 0, Math.floor(time / 5) % 2 > 0, 0.95), time % 4 >= 0.2 && S([this.owl[0], this.owl[1], this.owl[2]], 'owleyes', 0, Math.floor(time / 5) % 2 > 0, 1, 1);
    }
    // Laub, Blüten und Schnee fallen nach einer festen Formel, das braucht keinen Speicher
    if (this.season === 'autumn' || this.season === 'spring') this.trees.forEach((t, j) => { const wild = Math.max(0, 1 - (time - (this.shaken.get(t.id) ?? -99)) / 5), n = (this.season === 'spring' ? (j % 4 === 3 || wild ? 4 : 0) : 4) + Math.ceil(wild * 14); for (let i = 0; i < n; i++) { const d = 4 + rnd(i, j) * 3, u = (time / (wild ? d * 0.4 : d) + rnd(i, j + 7)) % 1, z = t.height * 0.65 * (1 - u), w = t.height * 0.28; S([t.at[0] + (rnd(i, 3) - 0.5) * w * 2 + Math.sin(time * 1.7 + i) * 0.25, t.at[1] + (rnd(i, 4) - 0.5) * w * 2, z], this.season === 'spring' ? 'petal' : 'leaf', this.season === 'spring' ? i % 2 : (i % 4) + (Math.floor(time * 4 + i) % 2) * 4, false, 0.6); } });
    if (white(this.season)) { // Schneeladung vom geschüttelten Baum
      for (const t of this.trees) { const ago = time - (this.shaken.get(t.id) ?? -99); if (ago < 2.4) for (let i = 0; i < 46; i++) { const u = (ago - rnd(i, 21) * 1.1) / 0.8; if (u < 0 || u > 1) continue; const o = (rnd(i, 22) - 0.5) * t.height * 0.55; S([t.at[0] + c * o, t.at[1] + s * o, t.height * (0.5 + rnd(i, 23) * 0.4) * (1 - u * u)], i % 3 || !frost.lying ? 'flake' : 'steam', i % 3 ? 1 : 2, false, 0.9); } }
}
    if (wx.gale > 0.05) this.tempest(q, a, time, indoor, wx, c, s);
    if (wx.rain || wx.snow || wx.hail) this.fall(q, a, time, indoor, wx, c, s);
  }
  /** Himmelsrichtung, aus der der Wind kommt; null = nicht gemeldet */ windFrom: number | null = null;
  /** Regen und Schnee über dem Grundstück. Wo man in die Räume schaut, bleibt es trocken. */
  private fall(q: Mesh, a: Atlas, time: number, indoor: boolean, wx: Weather, c: number, s: number) {
    // Regen und Schnee treiben in die gemeldete Windrichtung, ohne Angabe nach rechts im Bild
    const wd = this.windFrom === null ? null : compass(this.m, this.windFrom), to: P2 = wd ? [-wd[0], -wd[1]] : [c, s], left = to[0] * c + to[1] * s < 0, slant = Math.abs(to[0] * c + to[1] * s) * wx.wind > 0.4, wrap = (v: number, n: number) => ((v % n) + n) % n;
    const { m } = this, [x, y, w, d] = m.house.plot, room = m.levels[m.ground].room, size = Math.min(1.6, (w * d) / 420), inside = (px: number, py: number) => indoor && room[cellOf(m, px, py)] !== -1, push = wx.wind * 2.2 + wx.gale * 4;
    for (let i = 0, n = Math.round(420 * wx.snow * size * (1 + wx.gale * 1.6)); i < n; i++) { const u = (time * (0.09 + rnd(i, 1) * 0.05) * (1 + wx.gale) + rnd(i, 2)) % 1, go = time * (0.2 + wx.wind * 1.4 + wx.gale * 6), px = x + wrap(rnd(i, 3) * w + go * to[0] + Math.sin(time + i) * 0.2, w), py = y + wrap(rnd(i, 4) * d + go * to[1], d); if (!inside(px, py)) q.sprite([px, py, 8.5 * (1 - u)], wx.gale > 0.3 && i % 3 ? art(a, 'sleet', slant ? 1 : 0) : art(a, 'flake', i % 5 ? (i % 2 ? 1 : 0) : 2), left, 0.1); }
    // Hagelkörner fallen schnell und springen beim Aufprall
    if (wx.hail > 0.05) for (let i = 0, n = Math.round(420 * wx.hail * size); i < n; i++) { const t = time * (0.95 + rnd(i, 41) * 0.3) + rnd(i, 42) * 9, lap = Math.floor(t), u = t - lap, px = x + rnd(i, lap % 983) * w, py = y + rnd(lap % 977, i) * d; if (inside(px, py)) continue; const fall = u / 0.6, hop = (u - 0.6) / 0.4; q.sprite([px + (hop > 0 ? hop * (rnd(i, lap % 53) - 0.5) * 0.7 : 0), py, hop > 0 ? Math.sin(hop * Math.PI) * 0.45 : 9 * (1 - fall)], art(a, 'hail', i % 2), false, 0.1); }
    if (!wx.rain) return;
    for (let i = 0, n = Math.round((160 + 440 * wx.rain) * Math.min(1, wx.rain * 4) * size); i < n; i++) {
      // jeder Tropfen fällt bei jedem Durchgang woanders, unten spritzt es kurz
      const v = 1.05 + rnd(i, 31) * 0.4, t = time * v + rnd(i, 32) * 9, lap = Math.floor(t), u = (t - lap) * 1.12, px = x + rnd(i, lap % 997) * w, py = y + rnd(lap % 991, i) * d; if (inside(px, py)) continue;
      if (u < 1) { const z = 9 * (1 - u), o = (z / 9) * push; q.sprite([px - to[0] * o, py - to[1] * o, z], art(a, 'raindrop', slant ? 1 : 0), left, 0.1); } else q.sprite([px, py, 0.02], art(a, 'rainhit', u < 1.06 ? 0 : 1), false, 0.02);
    }
  }
  /** Sturm: Böen ziehen über das Grundstück, mit Schnee als Schneefegen am Boden, sonst mit Laub */
  private tempest(q: Mesh, a: Atlas, time: number, indoor: boolean, wx: Weather, c: number, s: number) {
    const wd = this.windFrom === null ? null : compass(this.m, this.windFrom), t: P2 = wd ? [-wd[0], -wd[1]] : [c, s], { m } = this, [x, y, w, d] = m.house.plot, room = m.levels[m.ground].room, cx = x + w / 2, cy = y + d / 2, reach = Math.hypot(w, d) / 2, snow = wx.snow > 0.1; q.level = -1;
    const put = (px: number, py: number, z: number, name: string, k: number, e = 0.3) => { if (px < x || py < y || px > x + w || py > y + d || room[cellOf(m, px, py)] !== -1 && (indoor || z < 6)) return; q.sprite([px, py, z], art(a, name, k), t[0] * c + t[1] * s < 0, 0.3, e); };
    for (let i = 0, n = Math.round(6 + 16 * wx.gale); i < n; i++) { const u = time * (0.3 + 0.35 * wx.gale) * (0.8 + rnd(i, 81) * 0.4) + rnd(i, 82) * 5, lap = Math.floor(u) % 983, h = (u - Math.floor(u)) * 2 * reach * 1.15 - reach, side = (rnd(i, lap + 83) - 0.5) * 2 * reach, z = snow && i % 2 ? 0.12 + rnd(i, lap) * 0.25 : 0.7 + rnd(i, lap + 84) * 4.5, len = 1.4 + wx.gale * 2.2; for (let o = 0; o < len; o += 0.075) put(cx + t[0] * (h - o) - t[1] * side, cy + t[1] * (h - o) + t[0] * side, z + Math.sin((h - o) * 1.7 + i) * 0.1, 'gust', o > len * 0.6 || o < 0.2 ? 0 : 1, 0.5); }
    if (!snow) for (let i = 0, n = Math.round(16 + 70 * wx.gale); i < n; i++) { const u = time * (0.22 + rnd(i, 85) * 0.22) * (0.6 + wx.gale) + rnd(i, 86) * 5, lap = Math.floor(u) % 983, h = (u - Math.floor(u)) * 2 * reach - reach, side = (rnd(i, lap + 87) - 0.5) * 2 * reach + Math.sin(time * 1.4 + i) * 0.4; put(cx + t[0] * h - t[1] * side, cy + t[1] * h + t[0] * side, 0.3 + rnd(i, lap + 88) * 3.4 + Math.sin(time * 3.1 + i * 1.7) * 0.5, i % 9 ? 'gale' : 'twig', i % 9 ? (i % 4) + (Math.floor(time * 9 + i) % 2) * 4 : Math.floor(time * 6 + i) % 4); }
  }
  /** Glühwürmchen und Lämpchen */
  glow(time: number): number[] { if (this.season !== 'summer' || !this.lawn.length) return []; const l: number[] = []; for (let i = 0; i < 9; i++) { const o = cellPos(this.m, this.lawn[Math.floor(rnd(i, 95) * this.lawn.length)]), b = Math.sin(time * 1.4 + i * 1.7); if (b > 0) l.push(o[0] + Math.sin(time * 0.4 + i) * 0.7, o[1] + Math.cos(time * 0.33 + i * 2) * 0.7, 0.6 + Math.sin(time * 0.7 + i) * 0.3, 5, 0.8, 1, 0.4, b * 0.9); } return l; }
}

/** Drehkreuz und Pfeil einer Wetterstation. from = Himmelsrichtung, aus der der Wind kommt. Wie bei einer echten Wetterfahne zeigt die rote Spitze dorthin. Ohne gemeldete Richtung (null) gibt es keinen Pfeil statt eines erfundenen. */
export function windmill(q: Mesh, m: Model, it: Item, turn: number, from: number | null) {
  const top = it.z + it.height, f = new Frame(q, it.at[0], it.at[1], top, Math.cos(turn), Math.sin(turn));
  q.level = -1; q.newObj(); f.box(-0.28, -0.025, -0.1, 0.56, 0.05, 0.04, '#5a6480'); f.box(-0.025, -0.28, -0.1, 0.05, 0.56, 0.04, '#5a6480');
  for (const [x, y] of [[0.28, 0], [-0.28, 0], [0, 0.28], [0, -0.28]]) { q.newObj(); f.box(x - 0.07, y - 0.07, -0.15, 0.14, 0.14, 0.14, x + y > 0 ? '#e8486a' : '#f4f7ff'); }
  const d = compass(m, from ?? 0), v = new Frame(q, it.at[0], it.at[1], top, d[0], d[1]); q.newObj(); v.box(-0.05, -0.05, -0.02, 0.1, 0.1, 0.24, '#5a6480'); if (from === null) return;
  // Schaft, gelbe Fahne hinten, rote Spitze vorn in Stufen
  v.box(-0.5, -0.035, 0.2, 1, 0.07, 0.07, '#2a3050'); q.newObj(); v.box(-0.72, -0.03, 0.06, 0.34, 0.06, 0.35, { all: '#ffc233', top: '#ffe48a' });
  q.newObj(); [0.36, 0.26, 0.15, 0.06].forEach((w, i) => v.box(0.36 + i * 0.1, -w / 2, 0.235 - w / 2, 0.11, w, w, { c: '#ff3b5c', e: 0.25 }));
}
/** Windlinien über der Station: ziehen in Windrichtung, bei mehr Wind schneller, länger und dichter. Unter 2 km/h ist Windstille. */
export function gusts(q: Mesh, a: Atlas, m: Model, it: Item, time: number, kmh: number, from: number, snowy: boolean, c: number, s: number) {
  if (kmh < 2) return; const d = compass(m, from), t: P2 = [-d[0], -d[1]], k = Math.min(1, kmh / 50), n = 2 + Math.round(k * 7), z0 = it.z + it.height + 0.55, reach = 2.2 + k * 1.6, len = 0.9 + k * 1.3, far = reach * 2 + len; const tone = snowy ? 2 : 0; q.level = -1;
  const across = Math.abs(t[0] * c + t[1] * s); // von der Kamera weg wird die Linie kürzer, dann stehen die Punkte dichter
  for (let i = 0; i < n; i++) {
    const u = time * (0.16 + k * 0.62) * (0.85 + rnd(i, 71) * 0.3) + rnd(i, 72) * 3, lap = Math.floor(u) % 991, head = -reach + (u - Math.floor(u)) * far, side = (rnd(i, lap + 73) - 0.5) * (1.3 + k), up = z0 + (i % 4) * 0.27 + rnd(i, lap + 74) * 0.2, curl = rnd(i, lap + 75) < 0.45, step = 0.05 + across * 0.02;
    for (let o = 0; o < len; o += step) {
      const along = head - o; if (along < -reach || along > reach) continue; const f = o / len, wave = Math.sin((along + i) * 2.1) * 0.07;
      // vorn rollt sich manche Bö ein
      const w = curl && f < 0.34 ? (1 - f / 0.34) * 4.4 : 0, x = w ? head - len * 0.34 + Math.sin(w) * 0.17 : along, z = up + wave + (w ? 0.17 - Math.cos(w) * 0.17 : 0), edge = Math.min(1, (reach - Math.abs(along)) * 2.2);
      q.sprite([it.at[0] + t[0] * x - t[1] * side, it.at[1] + t[1] * x + t[0] * side, z], art(a, 'gust', f > 0.7 || edge < 0.45 ? tone : tone + 1), false, 0.8, 0.55);
    }
  }
}
