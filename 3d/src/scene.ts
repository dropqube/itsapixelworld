/* Szene: hält Kamera, Ansicht, Netze und Figur zusammen */
import { Atlas, frost, type Season } from './art';
import { CLEAR, type Weather } from './weather';
import { kindOf } from './acts';
import { parts } from './play';
import { PATIO, settle } from './patio';
import { Crew, type Person } from './crew';
import { art } from './sprites';
import { Life, seasonOf, windmill, type Beast } from './life';
import { Finds, type Find } from './finds';
import { binTop, dome } from './warn';
import type { BinKind } from './aus2d/bins';
import { bounds } from './check';
import { Mesh, PZ } from './mesh';
import { P, Renderer, type Cam, type Gpu } from './gl';
import { paintFloors, paintLight } from './ground';
import { STUB, chimneys, floor, items, leaf, onCutWall, railings, roof, shell, stairs, terrain, type Leaf, type WallMode } from './build';
import { findPath, free, inPoly, inPlot, inRoof, innerPoint, isFlat, isMounted, itemRect, nearestFree, porch, reaches, rectDist, roofZ, roomAt, wallAt, type Model, hangs, posts, VEC } from './model';
import { HOSTS, ITEMS, type Item, type ItemType, type P2, type Side, type Value } from './spec';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
export type View = 'outside' | number;
/** auch auf Dach oder Carport benutzbar: Man schaut von unten hinauf */
const LOOKUP: ItemType[] = ['weather_station', 'warning_light'];
export class Scene {
  r!: Renderer; atlas!: Atlas; m!: Model; crew!: Crew;
  view: View = 'outside'; walls: WallMode = 'auto'; night = false; follow = true;
  turn = 0; private yaw = Math.PI / 4; private yawFrom = 0; private yawT = 1;
  zoom = 1; pan: P2 = [0, 0]; K = 1; cam: Cam = { c: 1, s: 0, ox: 0, oy: 0, W: 1, H: 1 };
  private cache = new Map<string, Gpu>(); private leaves = new Map<string, Leaf[]>(); private open = new Map<string, number>();
  private list: Gpu[] = []; private doors: Leaf[] = []; private dyn = new Mesh(); private ghost = new Mesh(); private halos: number[] = []; private nightF = 0;
  dirty = true; key = ''; cpu = 0; width = 1; height = 1; dpr = 1; buildMs = 0;
  onView: () => void = () => {};
  get lead() { return this.crew.lead; } get fig() { return this.crew.lead.fig; } get acts() { return this.crew.lead.acts; }
  /** Pfeil über der gesteuerten Person, bis zu diesem Zeitpunkt */ private markT = 0;
  life!: Life; season: Season = seasonOf(); animals = true; selfLife = true; private turnW = 0; say: (t: string, who: Person) => void = () => {};
  /** Schild als Satz */ spoken: (v: Value) => string = (v) => v.label;
  /** Wert eines Schilds dieser Art an diesem Ding */ reading: (id: string, kind?: string) => number | string | null = () => null;
  constructor(public canvas: HTMLCanvasElement) { this.start(); }
  start() { this.r = new Renderer(this.canvas); this.atlas = this.fresh(); this.cache.clear(); this.key = ''; }
  setHouse(m: Model) {
    const t = performance.now(); this.life?.dispose(); this.life = new Life(m, this.season); { const a = this.yawAt(this.turn); this.life.side = [Math.cos(a), Math.sin(a)]; } this.r.winter = this.season === 'winter' && frost.lying;
    this.m = m; for (const g of this.cache.values()) this.r.free(g); this.cache.clear(); this.leaves.clear(); this.open.clear();
    this.newActs(); this.finds = new Finds(m, this.life); this.atlas = this.fresh(); this.r.setHouse(m.house.plot, paintFloors(m, this.season), paintLight(m)); this.pan = [0, 0]; this.zoom = 1; this.key = '';
    for (let p = 0; p < 6; p++) for (const a of [false, true]) for (const q of this.crew.people) this.atlas.figure(q.fig.look, p, a);
    if (typeof this.view === 'number' && this.view >= m.levels.length) this.view = 'outside';
    this.compose(); this.buildMs = performance.now() - t; this.dirty = true;
  }
  /** die gesteuerte Person ist mit etwas fertig */ finished: (it: Item) => void = () => {};
  private newActs() {
    this.crew = new Crew(this.m, this.life);
    for (const p of this.crew.people) { const a = p.acts; a.say = (t) => this.say(t, p); a.dark = (d) => { p.off = d; this.r.setLight(paintLight(this.m, this.off())); this.key = ''; this.dirty = true; }; a.values = (id) => this.sentence(id); a.finished = (it) => { if (p === this.lead) this.finished(it); }; }
    this.lead.acts.plugIn();
  }
  /** Räume, in denen jemand schläft */ private off() { return this.crew.people.flatMap((p) => (p.off ? [p.off] : [])); }
  /** gleiche Ansicht, Drehung und Figur, nur das Haus ist neu gelesen (Gerät hinzugefügt) */
  swapHouse(m: Model) {
    const { view, zoom, pan } = this, plug = this.acts.plugged, was = this.crew, sown = this.life.season === this.season ? this.life.patches : []; this.setHouse(m); this.view = view; this.zoom = zoom; this.pan = pan; this.key = ''; if (was.lead.acts.pulled) { this.acts.plugged = null; this.acts.pulled = true; } else if (plug) this.acts.plugged = plug; this.crew.active = Math.min(was.active, this.crew.people.length - 1); this.life.patches = sown.filter((p) => this.life.grass(...p.at));
was.people.forEach(({ fig: f, acts: a }, i) => { const p = this.crew.people[i]; if (!p) return; p.acts.outfit = a.outfit; if (!f.stair && free(m, f.level, f.x, f.y)) { p.fig.level = f.level; p.fig.x = f.x; p.fig.y = f.y; p.fig.z = f.z; } }); this.dirty = true;
  }
  /** lying: liegt im Winter Schnee? */
  setSeason(s: Season, lying = true) { if (s === this.season && lying === frost.lying) return; const same = s === this.season && s !== 'winter'; frost.lying = lying; this.season = s; if (!same) this.swapHouse(this.m); }
  /** Wetter im Bild, wechselt weich */
  weather: Weather = CLEAR; private wx: Weather = { ...CLEAR }; private wet = 0; private drift = 0; private bolt = 0; private nextBolt = 5;
  private blow(dt: number) {
    const w = this.weather, x = this.wx, k = Math.min(1, dt * 0.9), to = (a: number, b: number) => (Math.abs(a - b) < 0.01 ? b : a + (b - a) * k); x.cloud = to(x.cloud, w.cloud); x.rain = to(x.rain, w.rain); x.snow = to(x.snow, w.snow); x.fog = to(x.fog, w.fog); x.wind = to(x.wind, w.wind); x.storm = w.storm; this.life.wx = x;
    this.wet = x.rain ? Math.min(1, this.wet + dt * x.rain * 0.25) : Math.max(0, this.wet - dt / 90); this.drift += dt * (2 + x.wind * 16);
    // Blitze selten und kurz; wer am Gerät „weniger Bewegung“ eingestellt hat, sieht keine
    this.bolt = Math.max(0, this.bolt - dt * 5); if (x.storm && !calm.matches && (this.nextBolt -= dt) < 0) { this.bolt = 1; this.nextBolt = 7 + Math.random() * 12; }
  }
  /** ein Ding benutzen */
  use(it: Item, auto = false, p = this.lead) { const level = this.levelOf(it); p.idle = 0; this.dirty = true; return level >= 0 && p.acts.start(it, level, auto); }
  /** Blumen säen, im Garten */
  sow(auto = false, p = this.lead) { p.idle = 0; this.dirty = true; return p.acts.sow(auto); }
  /** andere Person steuern */
  select(i: number) { this.crew.active = ((i % this.crew.people.length) + this.crew.people.length) % this.crew.people.length; this.lead.idle = 0; this.markT = this.clock + 4; this.dirty = true; }
  private clock = 0;
  /** Person unter dem Finger, die gerade nicht gesteuert wird */
  person(px: number, py: number): number {
    let best = -1, bd = 1e9; this.crew.people.forEach((p, i) => { if (i === this.crew.active || !this.figureVisible(p) || p.acts.hidden) return; const a = p.acts.cur, at = a ? a.at : [p.fig.x, p.fig.y, p.fig.z] as const, q = this.project(at[0], at[1], at[2]), x = px / this.K - q[0] - this.cam.ox, y = q[1] + this.cam.oy - py / this.K, h = a?.pose === 'head' || a?.pose === 'foam' ? 16 : 40; if (Math.abs(x) < 9 && y > -3 && y < h && Math.abs(x) < bd) { bd = Math.abs(x); best = i; } }); return best;
  }
  levelOf(it: Item) { const i = this.m.levels.findIndex((l) => l.level.furniture.includes(it)); return i < 0 && this.m.house.outside.items.includes(it.whole ?? it) ? this.m.ground : i; }
  /** alles, womit die Figur in dieser Ansicht etwas anfangen kann */
  usable(all = false): Item[] { const out = this.view === 'outside'; return [...(all || out || this.view === this.m.ground ? this.m.house.outside.items.flatMap(parts) : []), ...this.m.levels.flatMap((l, i) => (all || i === this.view ? l.level.furniture : []))].filter((i) => kindOf(i) && !(i.on && !LOOKUP.includes(i.type) && !hangs(this.m.house, i))); }
  /** Kleidung: selbst gewählt, sonst nach Jahreszeit und Ort */
  private outfit(p: Person) { return p.acts.outfit ?? (this.season === 'winter' && this.outdoors(p) ? 'winter' : this.season === 'summer' ? 'sommer' : 'mild'); }
  private sentence(id: string) {
    const v = this.m.house.values.filter((q) => q.at === id), n = (k: string) => this.reading(id, k); if (!v.length && this.m.house.outside.items.find((i) => i.id === id)?.type !== 'warning_light') return '';
    const it = this.m.house.outside.items.find((i) => i.id === id); if (it?.type === 'warning_light') return this.alert ? this.alert.text : 'Keine Warnung. Alles ruhig am Himmel.'; if (it?.type !== 'weather_station') return this.reading(id) === null ? `${v[0].label}: Dazu habe ich gerade keinen Wert.` : this.spoken(v[0]);
    const w = n('wind'), d = n('wind_dir'), r = n('rain'), from = typeof d === 'number' ? ['Norden', 'Nordosten', 'Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten'][Math.round(d / 45) % 8] : '';
    return [typeof w === 'number' ? (w < 2 ? 'Windstill.' : `${w < 20 ? 'Leichter Wind' : w < 40 ? 'Frischer Wind' : 'Ganz schön windig,'}${from ? ' aus ' + from : ''}.`) : '', typeof r === 'number' ? (r > 0 ? `Heute ${String(r).replace('.', ',')} mm Regen.` : 'Kein Regen heute.') : ''].filter(Boolean).join(' ') || 'Schönes Wetter!';
  }
  /** Fassade geändert: nur die Wände neu bauen */
  reshell() { for (const [k, g] of this.cache) if (/^(in|out)/.test(k)) { this.r.free(g); this.cache.delete(k); this.leaves.delete(k); } this.key = ''; this.dirty = true; }
  /** Wetterwarnung für die Warnleuchte */ alert: { color: string; level: number; text: string } | null = null; private lampTurn = 0;
  finds!: Finds; private atlasKeep: Pick<Atlas, 'bins' | 'counted' | 'cups'> | null = null; /** Tonne, die bis morgen raus muss */ due = -1;
  /** Tonnen nach Abfallkalender (leer = Vorgabe) und Pokale im Regal */
  stock(bins: BinKind[], cups: number[]) { const d = new Atlas(), k = { bins: bins.length ? bins : d.bins, counted: bins.length > 0, cups }; if (JSON.stringify(k) === JSON.stringify(this.atlasKeep)) return; this.atlasKeep = k; Object.assign(this.atlas, k); for (const [n, g] of this.cache) if (/^(dry|garden|things|open)/.test(n)) { this.r.free(g); this.cache.delete(n); } this.key = ''; this.dirty = true; }
  private fresh() { const a = new Atlas(this.season); if (this.atlasKeep) Object.assign(a, this.atlasKeep); return a; }
  /** Fundstück unter dem Finger */
  find(px: number, py: number): Find | null { let b: Find | null = null, bd = 12; for (const f of this.finds.list) { if (!this.sees(f)) continue; const q = this.finds.pos(f, this.clock), p = this.project(...q), d = Math.hypot(p[0] + this.cam.ox - px / this.K, p[1] + this.cam.oy - 7 - py / this.K); if (d < bd && !this.covered(...q)) { bd = d; b = f; } } return b; }
  private sees(f: Find) { return f.level === this.m.ground && roomAt(this.m.levels[f.level].level, ...f.at) < 0 ? this.gardenShown() : f.level === this.view; }
  restore() { this.start(); this.setHouse(this.m); }
  look() { const a = this.yawAt(this.turn); return { x: -Math.sin(a), y: Math.cos(a) }; }
  private yawAt(t: number) { return -Math.PI / 4 + (t * Math.PI) / 2; }
  rotate(d: number) { this.turn += d; this.yawFrom = this.yaw; this.yawT = 0; this.key = ''; this.dirty = true; }
  setView(v: View) { this.view = v; this.key = ''; this.pan = [0, 0]; this.dirty = true; this.onView(); }
  setWalls(w: WallMode) { this.walls = w; this.key = ''; this.dirty = true; }
  setNight(n: boolean) { this.night = n; this.key = ''; this.dirty = true; }
  /** Ladestand in %, für die Balken am Speicher. Ohne Schild 60, mit Schild ohne Messwert 0 */
  soc() { const v = this.m.house.values.find((q) => q.kind === 'batt' && q.unit === '%'), x = v ? this.reading(v.at, 'batt') : 60; return typeof x === 'number' ? x : v ? 0 : 60; }
  private bars = '';
  /** neue Messwerte: Speicherbalken nur neu bauen, wenn sich einer ändert */
  recharge() { const s = this.soc(), b = `${Math.round((s / 100) * 8)}${s < 20}`; this.dirty = true; if (b === this.bars) return; this.bars = b; for (const [k, g] of this.cache) if (/^(dry|garden|things|open)/.test(k)) { this.r.free(g); this.cache.delete(k); } this.key = ''; }
  /** Ladekabel nach dem echten Zustand */
  setPlug(on: boolean) { const a = this.lead.acts; if (on === !!a.plugged) return; if (on) { a.plugIn(); a.pulled = false; } else { a.plugged = null; a.pulled = true; } this.dirty = true; }

  /** Netz aus dem Speicher holen oder bauen */
  private net(key: string, build: (m: Mesh) => void) { let g = this.cache.get(key); if (!g) { const m = new Mesh(); build(m); g = this.r.upload(m); this.cache.set(key, g); } return g; }
  private compose() {
    const { m, view, walls } = this, turn = ((this.turn % 4) + 4) % 4, key = [view, walls, turn, this.night].join();
    if (key === this.key) return; this.key = key;
    const L: Gpu[] = [], look = this.look(), h = m.house, soc = this.soc(), out = view === 'outside', cur = out ? m.levels.length : (view as number), e = out ? 0 : m.levels[cur].level.elevation;
    const n = `${this.night}`, doors: Leaf[] = []; this.halos = [];
    const open = !out && h.roofs.some((r) => reaches(r, m.levels[cur].level)); // Dach aufgeschnitten: Wände darunter enden am Fußboden
    const wall = (li: number, inside: boolean) => { const k = inside ? `in${li},${turn},${walls}` : `out${li}${open ? ',' + cur : ''}`; if (!this.leaves.has(k)) this.leaves.set(k, []); const fresh = !this.cache.has(k); L.push(this.net(k, (q) => shell(q, m, li, inside, look, walls, fresh ? this.leaves.get(k)! : [], open && !inside ? e - 0.01 : 99))); return this.leaves.get(k)!; };
    const dig = !out && e < -0.5 ? e + STUB : null;
    L.push(this.net('land' + (dig !== null ? cur : ''), (q) => terrain(q, m, this.atlas, dig)));
    // was unter einem Carport oder Verandadach steht, bleibt schneefrei
    const lids = [...h.outside.items.filter((i) => i.type === 'carport').map(itemRect), ...h.roofs.filter((r) => r.porch).map((r) => porch(r).area)], dry = (it: Item) => it.type !== 'carport' && (!it.on || hangs(h, it)) && lids.some((r) => rectDist(r, ...it.at) < 0);
    if (dig === null) for (const under of [false, true]) L.push(this.net((under ? 'dry' : '') + (out ? 'garden' + n : `garden${n},${turn}`), (q) => { items(q, m, h.outside.items.filter((it) => dry(it) === under), m.ground, 0, this.atlas, soc, (it) => (!!it.on && h.roofs.some((r) => r.id === it.on) && !out) || !out && (this.inFront(it) || (cur === m.ground && isMounted(it) && onCutWall(m, cur, it, look, walls)))); }));
    m.levels.forEach((lm, li) => {
      if (li > cur || (out && lm.level.elevation + lm.level.height < 0.1) || (!out && li < cur && lm.level.elevation + lm.level.height < 0.1 && li < cur - 1)) return;
      const z = lm.level.elevation;
      L.push(this.net('floor' + li, (q) => floor(q, m, li + 1, z, li)));
      L.push(this.net('rail' + li, (q) => railings(q, m, li)));
      const here = !out && li === cur;
      const lv = wall(li, here); if (here || (out && (li === m.ground || lm.level.rooms.some((r) => r.open))) || (li === m.ground && cur > li)) doors.push(...lv.filter((d) => here || d.o.type !== 'door'));
      else doors.push(...lv.filter((d) => d.o.type === 'glass_door'));
      if (here || li === cur - 1) L.push(this.net('stairs' + li, (q) => stairs(q, m, li)));
      if (here) L.push(this.net(`things${li},${turn},${walls},${n}`, (q) => items(q, m, lm.level.furniture, li, z, this.atlas, soc, (it) => isMounted(it) && onCutWall(m, li, it, look, walls), (it) => onCutWall(m, li, it, look, walls))));
      else L.push(this.net(`open${li},${n}`, (q) => items(q, m, lm.level.furniture.filter((it) => { const r = roomAt(lm.level, ...it.at); return r >= 0 && lm.level.rooms[r].open; }), li, z, this.atlas, soc)));
      if (here) this.lamps(lm.level.furniture, z);
      if (!here) this.windows(li, look);
    });
    h.roofs.forEach((r, i) => { const cut = !out && reaches(r, m.levels[cur].level); if (out || r.eaves <= e + 0.3) L.push(this.net(`roof${i}${cut ? ',' + cur : ''}`, (q) => { roof(q, m, r, this.atlas, cut ? e + 0.02 : 99); if (cut) q.clip(e + 0.12); })); });
    if (out) L.push(this.net('chimney', (q) => chimneys(q, m)));
    if (dig === null) { this.lamps(h.outside.items, 0); this.entrance(look); }
    for (const [k, g] of this.cache) g.snow = /^(garden|roof|chimney)/.test(k);
    this.list = L; this.doors = doors; if (this.atlas.dirty) this.r.setAtlas(this.atlas);
  }
  /** hohe Dinge zwischen Kamera und Haus stören die Innenansicht */
  private inFront(it: Item) {
    if (it.z + it.height < 1.45) return false;
    const l = this.look(), [x0, y0, x1, y1] = bounds(this.m.house), side = it.facing === 'left' || it.facing === 'right', rx = it.size[side ? 1 : 0] / 2, ry = it.size[side ? 0 : 1] / 2;
    // deckt das Ding auf dem Bildschirm Grundfläche des Hauses ab?
    for (let t = 0; t < (it.z + it.height) / 0.577; t += 0.25) { const x = it.at[0] - l.x * t, y = it.at[1] - l.y * t; if (x > x0 - rx && x < x1 + rx && y > y0 - ry && y < y1 + ry) return true; }
    return false;
  }
  private lamps(list: Item[], z: number) {
    for (const it of list) {
      if (it.type !== 'lantern' && this.off().some((o) => this.m.levels[o.level].level.furniture.includes(it) && roomAt(this.m.levels[o.level].level, ...it.at) === o.room)) continue;
      if (it.type === 'wall_lamp') this.halos.push(it.at[0], it.at[1], z + it.z + it.height / 2, 24, 1, 0.8, 0.45, 0.6);
      if (it.type === 'floor_lamp') this.halos.push(it.at[0], it.at[1], z + it.height - 0.15, 26, 1, 0.72, 0.35, 0.55);
      if (it.type === 'nightstand') this.halos.push(it.at[0], it.at[1], z + it.height - 0.12, 17, 1, 0.66, 0.4, 0.5);
      if (it.type === 'lantern') this.halos.push(it.at[0], it.at[1], z + it.height - 0.6, 30, 1, 0.8, 0.45, 0.6);
      if (it.type === 'tv') this.halos.push(it.at[0], it.at[1], z + it.height * 0.7, 20, 0.35, 0.6, 1, 0.35);
      if (it.type === 'battery') this.halos.push(it.at[0], it.at[1], z + it.height * 0.4, 13, 0.17, 0.9, 0.65, 0.35);
    }
  }
  private windows(li: number, look: { x: number; y: number }) {
    const lm = this.m.levels[li];
    for (const w of lm.walls) for (const o of w.ops) if ((o.type === 'window' || o.type === 'glass_door') && !inRoof(this.m.house, li, w, o)) for (const k of [1, -1]) {
      const t = w.wall.thickness / 2, p = wallAt(w, o.offset + o.width / 2, (t + 0.1) * k), q = wallAt(w, o.offset + o.width / 2, -(t + 0.1) * k), a = roomAt(lm.level, ...p), b = roomAt(lm.level, ...q);
      if ((a < 0 || lm.level.rooms[a].open) && b >= 0 && (w.nx * look.x + w.ny * look.y) * k > 0) this.halos.push(p[0], p[1], lm.level.elevation + o.sill + o.height / 2, -(20 + o.width * 6), 1, 0.7, 0.35, 0.3);
    }
  }
  private entrance(look: { x: number; y: number }) {
    const lm = this.m.levels[this.m.ground];
    for (const w of lm.walls) for (const o of w.ops) if (o.type === 'entrance') for (const k of [1, -1]) { const p = wallAt(w, o.offset + o.width / 2, (w.wall.thickness / 2 + 0.2) * k); if (roomAt(lm.level, ...p) < 0 && (w.nx * look.x + w.ny * look.y) * k > 0) this.halos.push(p[0], p[1], 2, 28, 1, 0.75, 0.4, 0.5); }
  }

  /* ---------- Kamera ---------- */
  project(x: number, y: number, z: number, c = this.cam.c, s = this.cam.s): P2 { return [(x * c + y * s) * P, ((-x * s + y * c) * P) / 2 - z * PZ]; }
  resize(w: number, h: number, dpr: number) { this.width = w; this.height = h; this.dpr = dpr; this.dirty = true; }
  /** Bildausschnitt, in den alles passen soll */
  private frameBox(c: number, s: number) {
    if (this.view === 'outside') { const p: P2[] = [], h = this.m.house, [a, b, d, e] = bounds(h); for (const [x, y] of [[a, b], [d, b], [d, e], [a, e]]) p.push(this.project(x + (x === a ? -1.2 : 1.2), y + (y === b ? -1.2 : 1.2), -0.3, c, s)); for (const l of h.levels) for (const [x, y] of [[a, b], [d, b], [d, e], [a, e]]) p.push(this.project(x, y, l.elevation + l.height, c, s)); for (const r of h.roofs) for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { const x = r.area[0] + (r.area[2] * i) / 4, y = r.area[1] + (r.area[3] * j) / 4; p.push(this.project(x + (i === 0 ? -0.5 : i === 4 ? 0.5 : 0), y + (j === 0 ? -0.5 : j === 4 ? 0.5 : 0), (roofZ(r, x, y) ?? r.eaves) + 0.4, c, s)); } return [Math.min(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])) - 26, Math.max(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1]))]; }
    const [x0, y0, x1, y1] = bounds(this.m.house), lv = this.m.levels[this.view as number].level, g = 0.4, p: P2[] = [];
    for (const [x, y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) p.push(this.project(x, y, lv.elevation + lv.height, c, s), this.project(x + (x === x0 ? -g : g), y + (y === y0 ? -g : g), lv.elevation - 0.2, c, s));
    return [Math.min(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1]))];
  }
  private camera() {
    const a = this.yaw, c = Math.cos(a), s = Math.sin(a), sq = Math.SQRT1_2 * 1.0, b0 = this.frameBox(sq, -sq), b1 = this.frameBox(sq, sq); // Größe für alle Drehungen gleich
    const bw = Math.max(b0[2] - b0[0], b1[2] - b1[0]) + 12, bh = Math.max(b0[3] - b0[1], b1[3] - b1[1]) + 14, fit = Math.min(this.width / bw, this.height / bh, 4);
    const q = 4 * this.dpr; this.K = Math.max(0.5, Math.min(8, Math.floor(fit * this.zoom * q + 0.01) / q));
    const W = Math.max(16, Math.ceil(this.width / this.K)), H = Math.max(16, Math.ceil(this.height / this.K)), b = this.frameBox(c, s);
    this.cam = { c, s, W, H, ox: Math.round(W / 2 - (b[0] + b[2]) / 2 + this.pan[0]), oy: Math.round(H / 2 - (b[1] + b[3]) / 2 + this.pan[1]) };
  }
  /** nach dem Hineinzoomen der Figur folgen */
  private track(dt: number) {
    if (!this.fig.moving || this.view === 'outside' && this.zoom <= 1) return;
    const p = this.project(this.fig.x, this.fig.y, this.fig.z + 0.9), x = p[0] + this.cam.ox, y = p[1] + this.cam.oy, mx = this.cam.W * 0.22, my = this.cam.H * 0.24, k = Math.min(1, dt * 4);
    const dx = x < mx ? mx - x : x > this.cam.W - mx ? this.cam.W - mx - x : 0, dy = y < my ? my - y : y > this.cam.H - my ? this.cam.H - my - y : 0;
    this.pan = [this.pan[0] + dx * k, this.pan[1] + dy * k];
  }

  /* ---------- Bild ---------- */
  busy() { return this.dirty || this.yawT < 1 || this.crew.people.some((p) => p.fig.moving || p.fig.legs.length > 0) || this.clock < this.markT || Math.abs(this.nightF - +this.night) > 0.01 || this.swinging || !!this.alert && this.gardenShown() && this.m.house.outside.items.some((i) => i.type === 'warning_light'); }
  private swinging = false;
  /** so viele Bilder je Sekunde braucht das ruhige Bild: Beschäftigung 30, Tiere 15, sonst 9 */
  pace() { return this.crew.people.some((p) => p.acts.busy) || this.finds.list.length ? 33 : this.gardenShown() && (this.animals || this.season !== 'summer' || this.stations().length || this.life.mowers.length) ? 66 : 108; }
  private gardenShown() { return this.view === 'outside' || this.m.levels[this.view].level.elevation > -0.5; }
  private stations() { return this.m.house.outside.items.filter((i) => i.type === 'weather_station'); }
  frame(dt: number, time: number, key: P2 | null) {
    const t0 = performance.now(), f = this.fig, before = f.level;
    this.clock = time; if (key) this.lead.idle = 0; this.crew.update(dt, key, time);
    this.blow(dt); this.life.update(dt, this.crew.people.filter((p) => p.fig.level === this.m.ground && this.outdoors(p)).map((p): P2 => [p.fig.x, p.fig.y]), this.night); for (const p of this.crew.people) this.amuse(p, dt);
    if (f.level !== before && this.follow && this.view !== 'outside') this.setView(f.level);
    if (this.yawT < 1) { this.yawT = Math.min(1, this.yawT + dt / 0.45); const e = 1 - Math.pow(1 - this.yawT, 3); this.yaw = this.yawFrom + (this.yawAt(this.turn) - this.yawFrom) * e; } else this.yaw = this.yawAt(this.turn);
    this.nightF += (+this.night - this.nightF) * Math.min(1, dt * 5); if (Math.abs(this.nightF - +this.night) < 0.01) this.nightF = +this.night;
    this.compose(); this.camera(); this.track(dt); this.camera();
    this.dyn.clear(); this.swinging = false;
    for (const d of this.doors) {
      const p = wallAt(d.w, d.o.offset + d.o.width / 2), near = this.crew.people.some(({ fig: f }) => d.level === f.level && !f.stair && Math.hypot(p[0] - f.x, p[1] - f.y) < 0.75 + d.o.width / 2) ? 1 : 0, was = this.open.get(d.o.id) ?? 0, now = Math.abs(near - was) < 0.02 ? near : was + (near - was) * Math.min(1, dt * 9);
      if (now !== near) this.swinging = true; this.open.set(d.o.id, now); leaf(this.dyn, this.m, d, now);
    }
    this.ghost.clear();
    const { c, s } = this.cam, out = this.view === 'outside';
    if (this.gardenShown()) {
      const low = !out; this.life.draw(this.dyn, this.atlas, c, s, time, this.night, low, this.animals, (x, y, z) => low && z < 9 && this.inTheWay(x, y, z));
      for (const it of this.stations()) if (out || !(this.m.house.roofs.some((r) => r.id === it.on) || this.inFront(it))) { const w = this.reading(it.id, 'wind'), d = this.reading(it.id, 'wind_dir'); this.turnW += dt * Math.min(16, 0.4 + (typeof w === 'number' ? w : 8) * 0.32); windmill(this.dyn, this.m, it, time, this.turnW, (typeof d === 'number' ? d : 225) + Math.sin(time * 0.9) * 7); }
    }
    { const l = this.lead.fig, t = this.finds.update(time, l, this.season, this.night, (lv, at) => !!findPath(this.m, l.level, [l.x, l.y], { level: lv, at })); if (t) { this.say(t, this.lead); this.dirty = true; } }
    this.finds.draw(this.dyn, this.atlas, time, (f) => this.sees(f));
    const flash: number[] = []; if (this.gardenShown()) for (const it of this.m.house.outside.items) { if (it.type === 'warning_light' && (out || !(this.m.house.roofs.some((r) => r.id === it.on) || this.inFront(it)))) { this.lampTurn += this.alert ? dt * (2.4 + this.alert.level * 0.9) : 0; dome(this.dyn, it, this.alert, this.lampTurn, flash); } if (it.type === 'bins' && this.due >= 0 && (out || !this.inFront(it))) this.dyn.sprite(binTop(this.atlas, it, this.due, time), art(this.atlas, 'due'), false, 0.6, 1); }
    this.lead.acts.props(this.dyn, this.atlas, time, this.soc(), (l) => !out && l === this.view || l === this.m.ground && this.gardenShown());
    for (const p of this.crew.people) {
      const wear = this.outfit(p), od = this.outdoors(p), seen = (l: number) => (out ? l === this.m.ground : l === this.view || l === this.m.ground && this.gardenShown() && od);
      const acting = p.acts.cur && (!out || od) ? p.acts.draw(this.dyn, this.ghost, this.atlas, c, s, time, wear, seen) : false;
      if (!acting && this.figureVisible(p)) { p.fig.draw(this.ghost, this.atlas, c, s, time, wear); if (od && this.wx.rain > 0.15 && !this.sheltered(p.fig.x, p.fig.y)) { this.dyn.level = p.fig.level; this.dyn.sprite([p.fig.x, p.fig.y, p.fig.z + (/boy|girl/.test(p.fig.look.kind) ? 1.05 : 1.4)], art(this.atlas, 'brolly', this.crew.people.indexOf(p) % 4), false, 0.7); } }
      if (p === this.lead && time < this.markT && this.figureVisible(p)) { this.dyn.level = p.fig.level; this.dyn.sprite([p.fig.x, p.fig.y, p.fig.z + 1.95 + Math.sin(time * 6) * 0.05], art(this.atlas, 'marker'), false, 1, 1); }
    }
    const glow = this.nightF > 0.05 ? [...this.halos, ...this.crew.people.filter((p) => !out || /fire_bowl|grill/.test(p.acts.cur?.it.type ?? '')).flatMap((p) => p.acts.glow(time)), ...(this.gardenShown() ? this.life.glow(time) : [])] : [];
    if (this.atlas.dirty) this.r.setAtlas(this.atlas);
    this.r.render(this.cam, this.list, this.dyn, this.ghost, glow, this.nightF, time, flash, { cloud: this.wx.cloud, wet: this.season === 'winter' && frost.lying ? 0 : this.wet, fall: Math.max(this.wx.rain, this.wx.snow * 0.4), fog: this.wx.fog * (!this.gardenShown() ? 0 : out ? 1 : 0.35), bolt: this.bolt, drift: this.drift, grey: Math.min(1, Math.max(0, this.wx.cloud - 0.45) * 1.7) });
    this.dirty = false; this.cpu = performance.now() - t0;
  }
  private inTheWay(x: number, y: number, z: number) { if (z < 1.3) return false; const l = this.look(), [x0, y0, x1, y1] = bounds(this.m.house); for (let t = 0; t < z / 0.577; t += 0.25) { const a = x - l.x * t, b = y - l.y * t; if (a > x0 && a < x1 && b > y0 && b < y1) return true; } return false; }
  /** Eigenleben: nach einer Weile ohne Eingabe sucht sich die Figur selbst etwas, immer in der gezeigten Ansicht */
  private amuse(p: Person, dt: number) {
    const f = p.fig, a = p.acts, me = p === this.lead; if (!this.selfLife || f.moving || f.legs.length || f.stair || a.next || p.aside) return; if (a.cur && (!a.cur.auto || a.cur.kind.dur < 1e8)) { p.idle = 0; return; }
    p.idle += dt; if (p.idle < (a.cur ? 45 : me ? 35 : 9)) return; p.idle = me ? 0 : Math.random() * -14; const here = this.view === 'outside' ? this.outdoors(p) || !this.night : !me || f.level === this.view; if (!here) return; // in der Außenansicht kommt sie tagsüber auch aus dem Haus
    if (this.view === 'outside' && this.life.warm && !this.night && !this.weather.rain && Math.random() < 0.25 && this.sow(true, p)) return;
    const list = this.usable().filter((i) => (this.view === 'outside' ? true : !this.m.house.outside.items.includes(i.whole ?? i)) && i !== a.cur?.it && i.type !== 'chair' && i.type !== 'garden_chair' && !(i.type === 'lounger' && (this.night || this.season === 'winter')) && !(this.weather.rain && /^(lounger|garden_|grill|fire_bowl|bench|play_tower)/.test(i.type)) && i.type !== 'wallbox' && i.type !== 'car' && (i.type !== 'bed' || this.night)); for (let k = 0; k < 6 && list.length; k++) if (this.use(list[Math.floor(Math.random() * list.length)], true, p)) return;
  }
  figureVisible(p = this.lead) { const f = p.fig; return this.view === 'outside' ? f.level === this.m.ground && !f.stair && this.outdoors(p) : f.level === this.view || !!f.stair && (this.m.stairs[f.stair.index].to === this.view || this.m.stairs[f.stair.index].from === this.view) || (f.level === this.m.ground && this.outdoors(p) && this.m.levels[this.view].level.elevation >= -0.5); }
  /** Dach über dem Kopf? Carport, Vordach, Veranda */
  private sheltered(x: number, y: number) { const h = this.m.house; return h.outside.items.some((i) => (i.type === 'carport' || i.type === 'canopy') && rectDist(itemRect(i), x, y) < 0.05) || h.roofs.some((r) => !!r.porch && rectDist(porch(r).area, x, y) < 0.05); }
  outdoors(p = this.lead) { const r = p.fig.room(); return r < 0 || this.m.levels[p.fig.level].level.rooms[r].open; }

  /* ---------- Klicken ---------- */
  /** Punkt auf der Höhe z unter einem Bildpunkt (CSS-Pixel) */
  unproject(px: number, py: number, z: number): P2 { const { c, s, ox, oy } = this.cam, rx = (px / this.K - ox) / P, ry = ((py / this.K - oy + z * PZ) * 2) / P; return [rx * c - ry * s, rx * s + ry * c]; }
  /** trifft der Blick einen Quader? Gibt die Tiefe zurück. */
  private hit(px: number, py: number, it: Item, z: number) {
    // der Wasserhahn zählt nicht zur Fläche, sonst verdeckt die Spüle den Herd dahinter
    const r = itemRect(it), top = z + it.z + Math.min(it.height, it.type === 'sink' ? 0.92 : 99); let best = -1;
    for (let k = 0; k <= 12; k++) { const h = z + it.z + ((top - z - it.z) * k) / 12, p = this.unproject(px, py, h); if (rectDist(r, ...p) < 0.03) best = Math.max(best, (-p[0] * this.cam.s + p[1] * this.cam.c) * 0.866 + h * 0.5); }
    return best;
  }
  /** Tier unter dem Finger */
  beast(px: number, py: number): Beast | null {
    if (!this.gardenShown()) return null; let b: Beast | null = null, bd = 13;
    for (const q of this.life.beasts(this.night)) { if (!this.animals && q.name !== 'mower' && q.name !== 'fruit' || this.view !== 'outside' && this.inTheWay(...q.at)) continue; const p = this.project(...q.at), d = Math.hypot((p[0] + this.cam.ox) - px / this.K, (p[1] + this.cam.oy - 5) - py / this.K); if (d < (q.name === 'fruit' ? Math.min(bd, 7) : bd) && !this.covered(...q.at)) { bd = d; b = q; } } return b;
  }
  /** Wandgerät an die sichtbare Seite von Gartenhaus oder Carportpfosten, die dem Finger am nächsten liegt */
  private hang(o: Item, q: P2, z: number, type: ItemType) {
    const l = this.look(), post = o.type === 'carport' ? posts(o).sort((a, b) => Math.hypot(a.cx - q[0], a.cy - q[1]) - Math.hypot(b.cx - q[0], b.cy - q[1]))[0] : null, r = post ?? itemRect(o), hx = Math.abs(r.ux) * r.hw + Math.abs(r.uy) * r.hd, hy = Math.abs(r.uy) * r.hw + Math.abs(r.ux) * r.hd;
    const facing = (['top', 'right', 'bottom', 'left'] as Side[]).filter((s) => VEC[s][0] * l.x + VEC[s][1] * l.y > 0).sort((a, b) => { const d = (s: Side) => (VEC[s][0] ? hx - (q[0] - r.cx) * VEC[s][0] : hy - (q[1] - r.cy) * VEC[s][1]); return d(a) - d(b); })[0], c = ITEMS[type], roof = z > (o.type === 'shed' ? o.height * 0.72 : o.height - 0.2);
    const at: P2 = [Math.round((post ? post.cx : q[0]) * 100) / 100, Math.round((post ? post.cy : q[1]) * 100) / 100]; return { on: o.id, at, facing, z: roof ? ('z' in c ? c.z : 1) : Math.max(0.3, Math.round((z - c.h / 2) * 20) / 20), where: post ? 'am Carportpfosten' : 'an der Wand vom Gartenhaus' };
  }
  /** Worauf zeigt der Finger beim Aufstellen eines Geräts? Von oben nach unten am Blickstrahl entlang. */
  place(px: number, py: number, type: ItemType, old?: { id: string; size?: P2; facing?: Side }): { on?: string; corner?: Item['corner']; at?: P2; z?: number; height?: number; facing?: Side; where: string } | string {
    const h = this.m.house, kind = ITEMS[type].place, r2 = (v: number) => Math.round(v * 20) / 20, gl = this.m.levels[this.m.ground], hang = kind === 'mount' || kind === 'wall', tops = [...h.outside.items.filter((i) => (HOSTS as readonly string[]).includes(i.type))];
    const zmax = Math.max(6, ...h.roofs.map((r) => { let z = r.eaves; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) z = Math.max(z, roofZ(r, r.area[0] + (r.area[2] * i) / 4, r.area[1] + (r.area[3] * j) / 4) ?? 0); return z + 0.5; }));
    for (let z = zmax; z > 0; z -= 0.04) {
      const q = this.unproject(px, py, z);
      for (const r of h.roofs) { const t = roofZ(r, ...q); if (t !== null && z <= t + 0.16 && z > r.eaves - 0.3) return kind === 'mount' ? { on: r.id, at: [r2(q[0]), r2(q[1])], where: 'auf dem Dach' } : 'Auf dem Dach geht das nicht. Tippe auf eine Hauswand' + (kind === 'floor' || kind === 'flat' ? ' oder besser in den Garten.' : '.'); }
      for (const it of tops) if (rectDist(itemRect(it), ...q) < 0.03 && z <= it.z + it.height && z > it.z + it.height - (it.type === 'carport' ? (kind === 'wall' ? 0.2 : 0.35) : it.type === 'fence' ? 0.25 : 99)) {
        if (!hang && it.type === 'fence') continue; // durch die Latten sieht man den Rasen dahinter
        if (!hang) return `Hier steht schon etwas (${ITEMS[it.type].de}). Tippe daneben in den Garten.`;
        const a = itemRect(it), hx = Math.abs(a.ux) * a.hw + Math.abs(a.uy) * a.hd, hy = Math.abs(a.uy) * a.hw + Math.abs(a.ux) * a.hd, u = (q[0] - a.cx) / hx, v = (q[1] - a.cy) / hy, mid = Math.abs(u) < 0.4 && Math.abs(v) < 0.4;
        if (kind === 'wall' && (it.type === 'shed' || it.type === 'carport')) return this.hang(it, q, z, type);
        if (it.type === 'fence') { const t = Math.max(-a.hw + 0.1, Math.min(a.hw - 0.1, (q[0] - a.cx) * a.ux + (q[1] - a.cy) * a.uy)); return { on: it.id, at: [Math.round((a.cx + a.ux * t) * 100) / 100, Math.round((a.cy + a.uy * t) * 100) / 100], where: 'am Zaun' }; }
        return { on: it.id, corner: mid ? 'center' : (`${v < 0 ? 'top' : 'bottom'}_${u < 0 ? 'left' : 'right'}` as Item['corner']), where: `${ITEMS[it.type].de.split(' (')[0]}, ${mid ? 'Mitte' : 'Ecke'}` };
      }
      if (kind === 'wall') for (const it of tops) if (it.type === 'carport' && z < it.height - 0.2 && posts(it).some((p) => rectDist(p, ...q) < 0.05)) return this.hang(it, q, z, type);
      for (const [li, lm] of this.m.levels.entries()) { const lv = lm.level; if (z < lv.elevation || z > lv.elevation + lv.height || lv.elevation + lv.height < 0.3) continue; for (const w of lm.walls) { const dx = q[0] - w.wall.from[0], dy = q[1] - w.wall.from[1], s = dx * w.ux + dy * w.uy, o = dx * w.nx + dy * w.ny, t = w.wall.thickness / 2; if (s < 0 || s > w.len || Math.abs(o) > t + 0.03) continue;
        for (const k of [Math.sign(o) || 1, -(Math.sign(o) || 1)]) { const p = wallAt(w, s, (t + 0.2) * k), n: P2 = [w.nx * k, w.ny * k], l = this.look(); if (roomAt(lv, ...p) >= 0 || roomAt(gl.level, ...p) >= 0 || n[0] * l.x + n[1] * l.y <= 0) continue; void li;
          if (!hang) return 'Das steht auf dem Boden. Tippe in den Garten.'; const d = ITEMS[type].size[1] / 2, a = wallAt(w, s, (t + d) * k); return { at: [Math.round(a[0] * 100) / 100, Math.round(a[1] * 100) / 100], z: Math.max(0.4, r2(z - 0.2)), facing: Math.abs(n[0]) > Math.abs(n[1]) ? (n[0] > 0 ? 'right' : 'left') : n[1] > 0 ? 'bottom' : 'top', where: 'an der Hauswand' }; } } }
    }
    const q = this.unproject(px, py, 0); if (!inPlot(h, ...q)) return 'Das liegt außerhalb des Grundstücks.'; if (kind === 'wall') return 'Das hängt an der Wand. Tippe auf eine Hauswand oder den Carport.';
    if (roomAt(gl.level, ...q) >= 0) return 'Da steht das Haus. Tippe in den Garten.'; if (PATIO.includes(type) || type === 'play_tower') { const l = this.look(), s = settle(this.m, type, q, { id: old?.id, size: old?.size, keep: old?.facing, view: [l.x, l.y] }); return typeof s === 'string' ? s : { ...s, where: this.m.house.outside.areas.some((a) => a.type === 'terrace' && inPoly(a.outline, ...s.at)) ? 'auf der Terrasse' : 'im Garten' }; } if (kind !== 'flat' && !free(this.m, this.m.ground, ...q)) return 'Da steht schon etwas. Tippe daneben.'; return { at: [r2(q[0]), r2(q[1])], where: 'im Garten' };
  }
  pick(px: number, py: number): { level: number; at: P2; stair?: boolean; item?: Item } | 'house' | null {
    const m = this.m, h = m.house, out = this.view === 'outside', li = out ? m.ground : (this.view as number), lv = m.levels[li].level, z = lv.elevation;
    const garden = () => { const q = this.unproject(px, py, 0); return inPlot(h, ...q) && roomAt(m.levels[m.ground].level, ...q) < 0 ? q : null; };
    const beside = (list: Item[], l: number, zz: number) => { let b = -1, it: Item | null = null; for (const i of list) { if (isFlat(i) && i.type !== 'cat') continue; // beim Carport zählt nur das Dach, darunter ist Luft
      const roof = i.type === 'carport' ? Math.max(0, i.height - 0.25) : 0, d = this.hit(px, py, roof ? { ...i, z: i.z + roof, height: 0.25 } : i, zz); if (d > b) { b = d; it = i; } } if (!it) return null;
      if (it.type === 'carport') { const c = itemRect(it); it = list.find((i) => i.type === 'car' && rectDist(c, ...i.at) < 0) ?? it; } /* Dach angetippt: gemeint ist das Auto darunter */ const r = itemRect(it), room = roomAt(m.levels[l].level, ...it.at); const at = nearestFree(m, l, ...it.at, 2.2, (k) => m.levels[l].room[k] === room || room < 0); void r; return at ? { level: l, at, item: it } : null; };
    if (out) {
      // Hauswände: Blickstrahl durch das Haus?
      const b = beside(h.outside.items.flatMap(parts), m.ground, 0), depth = (q: P2, z: number) => (-q[0] * this.cam.s + q[1] * this.cam.c) * 0.866 + z * 0.5, own = b?.item ? this.hit(px, py, b.item, 0) : -1e9, onWall = !!b?.item && !b.item.on && ITEMS[b.item.type].place === 'wall'; let wall = -1e9;
      const [x0, y0, x1, y1] = bounds(h), top = Math.max(...h.levels.map((l) => l.elevation + l.height));
      for (let k = 0; k <= 30; k++) { const q = this.unproject(px, py, (top * k) / 30); if (q[0] > x0 && q[0] < x1 && q[1] > y0 && q[1] < y1 && m.levels.some((l) => roomAt(l.level, ...q) >= 0)) wall = depth(q, (top * k) / 30); }
      // Das Haus gewinnt nur, wenn es vor dem Ding steht. An der Wand sitzt das Gerät genau auf der Kante, darum etwas Spielraum.
      if (wall > -1e8 && !(b && (onWall ? !!kindOf(b.item!) && !this.covered(b.item!.at[0] + VEC[b.item!.facing][0] * 0.25, b.item!.at[1] + VEC[b.item!.facing][1] * 0.25, b.item!.z + b.item!.height / 2) : own > wall))) return 'house';
      const g = garden(); return b ?? (g ? this.near(m.ground, g) : null);
    }
    for (const s of m.stairs) {
      if (s.from === li) for (const t of s.treads) { const q = this.unproject(px, py, t.z); if (rectDist(t, ...q) < 0.02 && t.z - z < 2.4) { const a = nearestFree(m, s.to, ...s.head, 0.45); if (a) return { level: s.to, at: a, stair: true }; } }
      if (s.to === li) { const q = this.unproject(px, py, z); if (s.treads.some((t) => rectDist(t, ...q) < 0.02)) { const a = nearestFree(m, s.from, ...s.foot, 0.45); if (a) return { level: s.from, at: a, stair: true }; } }
    }
    const q = this.unproject(px, py, z), room = roomAt(lv, ...q), thing = beside(lv.furniture, li, z);
    if (thing) return thing;
    if (room >= 0) { if (free(m, li, ...q)) return { level: li, at: q }; const n = nearestFree(m, li, ...q, 1.2, (k) => m.levels[li].room[k] === room); if (n) return { level: li, at: n }; }
    if (lv.elevation > -0.5) { const g = garden(); if (g) return beside(h.outside.items.flatMap(parts), m.ground, 0) ?? this.near(m.ground, g); }
    return room < 0 ? this.near(li, q) : null;
  }
  private near(l: number, q: P2) { const a = nearestFree(this.m, l, ...q, 1.2); return a ? { level: l, at: a } : null; }

  /* ---------- Schilder ---------- */
  /** liegt das Haus zwischen diesem Punkt und der Kamera? */
  private covered(x: number, y: number, z: number, max = 99) { const l = this.look(); for (let t = 0.3; t < 24; t += 0.3) { const a = x + l.x * t, b = y + l.y * t, c = z + t * 0.577; if (this.m.levels.some((q, i) => i <= max && c > q.level.elevation && c < q.level.elevation + q.level.height + 0.3 && roomAt(q.level, a, b) >= 0)) return true; } return false; }
  /** kleine Geräte dürfen von keinem Schild verdeckt werden */
  private small(o: Item) { return ITEMS[o.type].place === 'mount' || ITEMS[o.type].place === 'wall'; }
  /** body = Gerät auf dem Schirm: oben x, y, unten x, y */
  anchor(at: string): { p: P2 | null; behind?: boolean; body?: number[] } {
    const m = this.m, h = m.house, out = this.view === 'outside', S = (x: number, y: number, z: number): P2 => { const q = this.project(x, y, z); return [(q[0] + this.cam.ox) * this.K, (q[1] + this.cam.oy) * this.K]; };
    if (at === 'roof') { if (!out) return { p: null }; const r = h.roofs.find((q) => q.solar) ?? h.roofs[0], [x, y, w, d] = r.area; let b: [number, number, number] = [x + w / 2, y + d / 2, r.eaves]; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) { const z = roofZ(r, x + (w * i) / 8, y + (d * j) / 8) ?? 0; if (z > b[2] + 0.05) b = [x + w / 2, y + (d * j) / 8, z]; } return { p: S(b[0], b[1], b[2] + 0.5) }; }
    const o = h.outside.items.find((q) => q.id === at); if (o) return { p: out || !this.inFront(o) && m.levels[this.view as number].level.elevation > -0.5 && !(this.view !== m.ground && this.covered(o.at[0], o.at[1], o.z + o.height * 0.6, this.view as number)) ? S(o.at[0], o.at[1], o.z + o.height + (o.type === 'weather_station' ? 0.6 : 0.15)) : null, body: this.small(o) ? [...S(o.at[0], o.at[1], o.z + o.height + (o.type === 'weather_station' ? 0.45 : 0)), ...S(o.at[0], o.at[1], Math.max(o.z, o.z + o.height - 1))] : undefined, behind: out && this.covered(o.at[0], o.at[1], o.z + o.height * 0.6) };
    for (let i = 0; i < m.levels.length; i++) { const l = m.levels[i].level; if (this.view !== i) continue; const it = l.furniture.find((q) => q.id === at); if (it) return { p: S(it.at[0], it.at[1], l.elevation + it.z + it.height + 0.15) }; const r = l.rooms.find((q) => q.id === at); if (r) { const p = innerPoint(r.outline); return { p: S(p[0], p[1], l.elevation + 1.7) }; } }
    return { p: null };
  }
}
