/* Szene: hält Kamera, Ansicht, Netze und Figur zusammen */
import { locale, tr } from './i18n';
import { Atlas, frost, type Season } from './art';
import { CLEAR, type Weather } from './weather';
import { kindOf } from './acts';
import { parts } from './play';
import { PATIO, settle } from './patio';
import { Crew, type Person } from './crew';
import { Drive, carRect, findRoute, laneOf, mainCar } from './drive';
import { art } from './sprites';
import { Life, compass, seasonOf, gusts, windmill, type Beast } from './life';
import { Finds, type Find } from './finds';
import { binTop, dome, type Due } from './warn';
import type { BinKind } from './aus2d/bins';
import { bounds } from './check';
import { Mesh, PZ, type V3 } from './mesh';
import { P, Renderer, type Cam, type Gpu } from './gl';
import { paintFloors, paintLight } from './ground';
import { isLamp } from './lamps';
import { Pets, type PetChoice } from './pets';
import { Flow, type FlowStyle, type Power } from './flow';
import { Hearths } from './hearth';
import { Feast, type Occasion } from './feast';
import { moonPhase, Meteors } from './night';
import { lampsOf as lampSpots, setback } from './car';
import { vehicle } from './vehicle';
import { furniture, hands, rotor } from './furniture';
import { treeShade } from './sun';
import { Clouds } from './clouds';
import { STUB, chimneys, floor, items, leaf, onCutWall, railings, roof, shell, stairs, terrain, type Leaf, type WallMode } from './build';
import { findPath, free, inPoly, inPlot, inRoof, innerPoint, isFlat, isMounted, itemRect, nearestFree, porch, reaches, rectDist, roofZ, roomAt, wallAt, type Model, hangs, posts, VEC } from './model';
import { HOSTS, ITEMS, nameOf, type House, type Item, type ItemType, type P2, type Side, type Value } from './spec';

type Look = Pick<House['figure'], 'kind' | 'hair'>;
const pickSay = (l: string[]) => l[Math.floor(Math.random() * l.length)];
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
  /** Wind an einer Station (oder allgemein): km/h und Himmelsrichtung, aus der er kommt. null = nicht gemeldet */ wind: (id?: string) => { kmh: number | null; from: number | null } = () => ({ kmh: null, from: null });
  /** Wert eines Schilds dieser Art an diesem Ding */ reading: (id: string, kind?: string) => number | string | null = () => null;
  constructor(public canvas: HTMLCanvasElement) { this.start(); }
  start() { this.r = new Renderer(this.canvas); this.atlas = this.fresh(); this.cache.clear(); this.key = ''; }
  setHouse(m: Model) {
    const t = performance.now(), main = mainCar(m); if (m.lane === undefined) { m.route = main ? findRoute(m, main) : null; m.lane = laneOf(m, m.route); } this.life?.dispose(); this.life = new Life(m, this.season); { const a = this.yawAt(this.turn); this.life.side = [Math.cos(a), Math.sin(a)]; } this.r.winter = this.season === 'winter' && frost.lying;
    this.houseN++; this.m = m; m.dark = this.dead; for (const g of this.cache.values()) this.r.free(g); this.cache.clear(); this.leaves.clear(); this.open.clear();
    this.newActs(); this.finds = new Finds(m, this.life); this.atlas = this.fresh(); this.r.setHouse(m.house.plot, paintFloors(m, this.season), paintLight(m, [], this.dead)); this.pan = [0, 0]; this.zoom = 1; this.key = '';
    for (let p = 0; p < 6; p++) for (const a of [false, true]) for (const q of this.crew.people) this.atlas.figure(q.fig.look, p, a);
    if (typeof this.view === 'number' && this.view >= m.levels.length) this.view = 'outside';
    this.compose(); this.buildMs = performance.now() - t; this.dirty = true;
  }
  /** die gesteuerte Person ist mit etwas fertig */ finished: (it: Item) => void = () => {};
  /** Familie statt der Personen aus der Hausdatei */ folk: Look[] | null = null;
  setFolk(l: Look[] | null) { if (JSON.stringify(l) === JSON.stringify(this.folk)) return; this.folk = l; if (this.m) this.swapHouse(this.m); }
  /** Anwesenheit. now = ohne Weg, etwa beim ersten Laden */
  setHome(i: number, home: boolean, now = false) {
    const c = this.crew, p = c.people[i]; if (!p) return; if (home) c.arrive(p, now); else c.leave(p, now); this.dirty = true;
    if (!c.lead.here && !c.lead.coming) { const n = c.people.findIndex((q) => q.here); if (n >= 0) this.select(n); else if (home) c.active = i; } else if (home && c.lead.gone && !c.people.some((q) => q.here)) c.active = i;
  }
  greet: (p: Person, what: 'in' | 'out') => void = () => {};
  /* ---------- Auto ---------- */
  drive: Drive | null = null; /** Kabel nach der Rückkehr wieder anstecken */ private replug: boolean | null = null; private carNet: Gpu | null = null; /** mit Schnee bedeckt, solange es draußen parkt */ private carSnow = false;
  get carHome() { return this.drive?.home ?? true; } /** das Auto fährt los oder ist angekommen */ onCar: () => void = () => {}; carAway(id: string) { return this.drive?.car.id === id && !(this.drive.parked && this.drive.home); }
  setCar(home: boolean, now = false) {
    const d = this.drive, a = this.acts; if (!d || (d.home === home && !now)) return; const left = d.parked && !home;
    if (left) { this.replug ??= !!a.plugged; for (const p of this.crew.people) if (p.acts.cur?.it.id === d.car.id || p.acts.cur?.it.type === 'wallbox') p.acts.stop(); a.plugged = null; }
    if (now) d.jump(home); else d.home = home; this.space(); if (now && home) this.parked(); this.onCar(); this.dirty = true;
  }
  /** Platz des Autos im Laufraster sperren oder freigeben */
  private space() { const d = this.drive; if (!d) return; const bl = this.m.levels[this.m.ground].blocked; for (const k of this.m.under.get(d.car.id) ?? []) bl[k] = d.parked && d.home ? 1 : 0; this.acts.absent = d.parked && d.home ? undefined : d.car.id; }
  private parked() {
    const a = this.acts, g = this.m.ground; this.space(); if (this.replug) { a.plugIn(); a.pulled = false; } this.replug = null;
    for (const p of this.crew.people) { const f = p.fig; if (p.gone || f.level !== g || f.stair) continue; if (!free(this.m, g, f.x, f.y)) { const q = nearestFree(this.m, g, f.x, f.y, 1.6); if (q) [f.x, f.y] = q; } if (f.legs.length && f.goal && !p.aside) f.goTo(f.goal.level, f.goal.at); }
  }
  private roll(dt: number) {
    const d = this.drive, c = this.crew; c.car = null; if (!d?.moving) return; let stop = false; const g = this.m.ground;
    if (d.route) {
      const near = d.ahead(1.3).map((p) => carRect(d.car, p)), far = d.ahead(99).map((p) => carRect(d.car, p)), hit = (l: typeof near, q: P2, r: number) => l.some((e) => rectDist(e, ...q) < r);
      for (const p of c.people) { const f = p.fig, at: P2 = [f.x, f.y]; if (p.gone || f.level !== g || f.stair || p.acts.hidden) continue; if (hit(near, at, 0.3)) stop = true; if (hit(far.slice(0, 16), at, 0.45)) c.dodge(p, (q) => !hit(far, q, 0.5), () => !d.moving); }
      const now = near[0]; if (now) c.car = (x, y, ax, ay) => rectDist(now, ax, ay) < Math.min(0.32, rectDist(now, x, y) - 0.004);
    }
    d.update(dt, stop); if (d.parked && d.home) { this.parked(); this.onCar(); }
  }
  /** Licht am Auto: auto = nur beim Fahren im Dunkeln */ private carLight: 'auto' | 'on' | 'off' = 'auto';
  get lit() { return this.carLight === 'on' || this.carLight === 'auto' && this.night && !!this.drive?.moving; }
  /** Autofenster offen: Das Carportdach über dem Auto ist ausgeblendet */ showroom = false;
  /** Auto groß neben das Fenster rücken, damit man sieht, was man ändert. Gibt zurück, wie es vorher war */
  showCar(x: number) { const c = this.drive?.car, was = { zoom: this.zoom, pan: [...this.pan] as P2, view: this.view }; if (!c) return was; this.zoom = Math.max(this.zoom, 2.4); this.camera(); const [px, py] = this.project(c.at[0], c.at[1], 0.6); this.pan = [this.pan[0] + x / this.K - px - this.cam.ox, this.pan[1] + this.canvas.clientHeight / 2 / this.K - py - this.cam.oy]; this.dirty = true; return was; }
  setCarLight(to: 'auto' | 'on' | 'off') { this.carLight = to; this.dirty = true; }
  /** Lichter des Autos bei Nacht, Lage der Leuchten aus der Autodatei */
  private beams(): number[] {
    const d = this.drive; if (!d || d.gone || !this.lit || !this.carNet) return []; const w = VEC[d.car.facing], p = d.pose() ?? { x: d.car.at[0], y: d.car.at[1], a: Math.atan2(w[1], w[0]) }; const r = carRect(d.car, p), f = d.moving ? d.fade : 1, at = (u: number, v: number): P2 => [r.cx + r.ux * u * r.hw + Math.cos(p.a) * v * r.hd, r.cy + r.uy * u * r.hw + Math.sin(p.a) * v * r.hd], out: number[] = [];
    const v = vehicle(d.car.look), side = Math.sign((at(1, 0)[0] - r.cx) * Math.sin(p.a) - (at(1, 0)[1] - r.cy) * Math.cos(p.a)) || 1;
    for (const l of lampSpots(v)) { const u = (l.x / (v.width / 2)) * side * (l.front ? 1 : -1), z = (l.z * d.car.height) / v.height, q = setback(v, l.x) + 0.015, eye = this.look(), seen = (Math.cos(p.a) * eye.x + Math.sin(p.a) * eye.y) * (l.front ? 1 : -1) > 0 ? 1 : 0.25; if (l.front) { out.push(...at(u, q), z, 13, 1, 0.95, 0.8, 0.8 * f * seen); for (const [k, s, a] of [[1.45, 24, 0.42], [1.95, 34, 0.3], [2.6, 44, 0.18]]) out.push(...at(u * 0.95, k), 0.08, s, 1, 0.92, 0.7, a * f); } else out.push(...at(u, -q), z, 11, 1, 0.2, 0.2, 0.7 * f * seen); }
    if (d.back) for (const u of [-0.58, 0.58]) out.push(...at(u, -1.04), 0.6, 9, 1, 1, 1, 0.7 * f); return out;
  }
  private newActs() {
    this.crew = new Crew(this.m, this.life, this.folk ?? undefined); const car = mainCar(this.m); this.drive = car ? new Drive(this.m, car, this.m.route ?? null) : null; this.crew.greet = (p, w) => this.greet(p, w); this.newborn();
    if (this.drive) this.drive.honk = () => { const p = this.crew.people.find((q) => !q.gone && q.fig.level === this.m.ground && this.drive!.hits(q.fig.x, q.fig.y, 1.4, 0.36)); if (p) this.say(pickSay([tr('Huch! Ich geh ja schon.'), tr('Ist ja gut, ich mache Platz!')]), p); };
    for (const p of this.crew.people) { const a = p.acts; a.say = (t) => this.say(t, p); a.dark = (d) => { p.off = d; this.r.setLight(paintLight(this.m, this.off(), this.dead)); this.key = ''; this.dirty = true; }; a.values = (id) => this.sentence(id); a.device = (t) => this.device(t); a.finished = (it) => { if (p === this.lead) this.finished(it); }; }
    this.lead.acts.plugIn();
  }
  /** Räume, in denen jemand schläft */ private off() { return this.crew.people.flatMap((p) => (p.off ? [p.off] : [])); }
  /** gleiche Ansicht, Drehung und Figur, nur das Haus ist neu gelesen (Gerät hinzugefügt) */
  swapHouse(m: Model) {
    const { view, zoom, pan } = this, plug = this.acts.plugged, was = this.crew, car = this.drive, sown = this.life.season === this.season ? this.life.patches : []; this.setHouse(m); this.view = view; this.zoom = zoom; this.pan = pan; this.key = ''; if (was.lead.acts.pulled) { this.acts.plugged = null; this.acts.pulled = true; } else if (plug) this.acts.plugged = plug; this.crew.active = Math.min(was.active, this.crew.people.length - 1); if (car && !(car.parked && car.home) && this.drive) { const r = this.replug; this.setCar(car.home, true); if (!car.home) this.replug = r; } this.life.patches = sown.filter((p) => this.life.grass(...p.at));
was.people.forEach(({ fig: f, acts: a }, i) => { const p = this.crew.people[i]; if (!p) return; p.acts.outfit = a.outfit; if (!f.stair && free(m, f.level, f.x, f.y)) { p.fig.level = f.level; p.fig.x = f.x; p.fig.y = f.y; p.fig.z = f.z; } });
    was.people.forEach((o, i) => { const p = this.crew.people[i]; if (!p) return; if (o.coming) { p.gone = p.coming = true; } else if (o.gone) p.gone = true; else if (o.trip === 'out') this.crew.leave(p); }); this.dirty = true;
  }
  /** lying: liegt im Winter Schnee? */
  setSeason(s: Season, lying = true) { if (s === this.season && lying === frost.lying) return; const same = s === this.season && s !== 'winter'; frost.lying = lying; this.season = s; if (!same) this.swapHouse(this.m); }
  /** Wetter im Bild, wechselt weich */
  weather: Weather = CLEAR; private wx: Weather = { ...CLEAR }; private wet = 0; private drift = 0; private bolt = 0; private nextBolt = 5; private clouds = new Clouds(); /** räumliches Wetter: ziehende Wolken mit Schatten, Bodennebel */ depth = false;
  /** Gibt es gerade etwas räumlich zu zeichnen? Für die Messung, ob das Gerät schnell genug ist */ spacious() { return this.depth && this.view === 'outside' && (this.wx.fog > 0.1 || this.wx.cloud > 0.03); }
  private blow(dt: number) {
    const w = this.weather, x = this.wx, k = Math.min(1, dt * 0.9), to = (a: number, b: number) => (Math.abs(a - b) < 0.01 ? b : a + (b - a) * k); x.cloud = to(x.cloud, w.cloud); x.rain = to(x.rain, w.rain); x.snow = to(x.snow, w.snow); x.fog = to(x.fog, w.fog); x.wind = to(x.wind, w.wind); x.gale = to(x.gale, w.gale); x.hail = to(x.hail, w.hail); x.storm = w.storm; this.life.wx = x;
    this.wet = x.rain ? Math.min(1, this.wet + dt * x.rain * 0.25) : Math.max(0, this.wet - dt / 90); this.drift += dt * (2 + x.wind * 16 + x.gale * 40); if (this.depth) { const f = this.wind(this.stations()[0]?.id).from, d = f === null ? null : compass(this.m, f); this.clouds.move(dt, d ? [-d[0], -d[1]] : [-0.8, 0.6], 0.12 + x.wind * 0.9 + x.gale * 2); }
    // Blitze selten und kurz; wer am Gerät „weniger Bewegung“ eingestellt hat, sieht keine
    this.bolt = Math.max(0, this.bolt - dt * 5); if (x.storm && !calm.matches && (this.nextBolt -= dt) < 0) { this.bolt = 1; this.clouds.strike(); this.nextBolt = 7 + Math.random() * 12; }
  }
  /** ein Ding benutzen */
  use(it: Item, auto = false, p = this.lead) { const level = this.levelOf(it); p.idle = 0; this.dirty = true; return level >= 0 && p.here && p.acts.start(it, level, auto); }
  /** Blumen säen, im Garten */
  sow(auto = false, p = this.lead) { p.idle = 0; this.dirty = true; return p.here && p.acts.sow(auto); }
  /** andere Person steuern */
  select(i: number) { const n = this.crew.people.length, d = i < this.crew.active && !(this.crew.active === n - 1 && i === 0) ? -1 : 1; i = ((i % n) + n) % n; for (let k = 0; k < n && !this.crew.people[i].here; k++) i = (i + d + n) % n; this.crew.active = i; this.lead.idle = 0; this.markT = this.clock + 4; this.dirty = true; }
  private clock = 0;
  /** Person unter dem Finger, die gerade nicht gesteuert wird */
  person(px: number, py: number): number {
    let best = -1, bd = 1e9; this.crew.people.forEach((p, i) => { if (i === this.crew.active || !this.figureVisible(p) || p.acts.hidden) return; const a = p.acts.cur, at = a ? a.at : [p.fig.x, p.fig.y, p.fig.z] as const, q = this.project(at[0], at[1], at[2]), x = px / this.K - q[0] - this.cam.ox, y = q[1] + this.cam.oy - py / this.K, h = a?.pose === 'head' || a?.pose === 'foam' ? 16 : 40; if (Math.abs(x) < 9 && y > -3 && y < h && Math.abs(x) < bd) { bd = Math.abs(x); best = i; } }); return best;
  }
  levelOf(it: Item) { const i = this.m.levels.findIndex((l) => l.level.furniture.includes(it)); return i < 0 && this.m.house.outside.items.includes(it.whole ?? it) ? this.m.ground : i; }
  /** alles, womit die Figur in dieser Ansicht etwas anfangen kann */
  usable(all = false): Item[] { const out = this.view === 'outside'; return [...(all || out || this.view === this.m.ground ? this.m.house.outside.items.flatMap(parts) : []), ...this.m.levels.flatMap((l, i) => (all || i === this.view ? l.level.furniture : []))].filter((i) => kindOf(i) && !this.absent(i) && !(i.on && !LOOKUP.includes(i.type) && !hangs(this.m.house, i))); }
  private absent(i: Item) { return this.carAway(i.id) || i.type === 'cat' && this.pets.away(i); }
  /** Außentemperatur in °C, null = unbekannt */ temp: number | null = null; /** Schlafenszeit */ late = false;
  pets!: Pets; private pet: PetChoice = 'cat'; private curled = false; flow!: Flow; /** Energiefluss zeigen */ power: Power | null = null; flowStyle: FlowStyle = 'dots'; /** PV-Leistung in Watt, lässt die Module glänzen */ pvWatt = 0; hearths!: Hearths; feast!: Feast; occasion: Occasion = null; fire = false; /** gesammelte Glühwürmchen */ jar = 0; /** Monatsbericht liegt im Briefkasten */ letter = false; private meteors = new Meteors(); clockAt = () => new Date();
  setPet(p: PetChoice) { if (p === this.pet) return; this.pet = p; if (this.m) { this.pets = new Pets(this.m, p); this.curlUp(); } }
  /** die schlafende Katze steckt im festen Bild: neu bauen, wenn sie aufsteht oder sich hinlegt */
  private curlUp() { const c = this.pets.curled; if (c === this.curled) return; this.curled = c; this.atlas.catAway = !c; for (const [n, g] of this.cache) if (/^(dry|garden|things|open|due)/.test(n)) { this.r.free(g); this.cache.delete(n); } this.key = ''; this.dirty = true; }
  private newborn() { this.pets = new Pets(this.m, this.pet); this.curled = this.pets.curled; this.atlas.catAway = !this.curled; this.flow = new Flow(this.m); this.hearths = new Hearths(this.m, this.hearths); for (const p of this.crew.people) p.acts.fires = this.hearths; this.feast = new Feast(this.m, this.life); }
  cheer() { const f = this.lead.fig; this.feast.cheer([f.x, f.y, f.z]); this.trophyT = this.clock + 4; this.dirty = true; } private trophyT = -9;
  /** Kleidung: selbst gewählt, sonst wie in 2D nach der Temperatur; ohne Messwert nach Jahreszeit und Ort */
  private outfit(p: Person) {
    const t = this.temp, out = this.outdoors(p); if (p.acts.outfit) return p.acts.outfit; if (t === null) return this.season === 'winter' && out ? 'winter' : this.season === 'summer' ? 'sommer' : 'mild';
    return out && (t < 10 || this.wx.snow > 0.1) ? 'winter' : t >= 20 ? 'sommer' : 'mild';
  }
  /** Sonnenbrille: draußen, am Tag, bei klarem Himmel und Wärme */
  private shades(p: Person) { return !this.night && this.wx.cloud < 0.35 && this.outdoors(p) && this.outfit(p) === 'sommer'; }
  private sentence(id: string) {
    const v = this.m.house.values.filter((q) => q.at === id), n = (k: string) => this.reading(id, k); if (!v.length && this.m.house.outside.items.find((i) => i.id === id)?.type !== 'warning_light') return '';
    const it = this.m.house.outside.items.find((i) => i.id === id); if (it?.type === 'warning_light') return this.alert ? this.alert.text : tr('Keine Warnung. Alles ruhig am Himmel.'); if (it?.type !== 'weather_station') return this.reading(id) === null ? tr`${v[0].label}: Dazu habe ich gerade keinen Wert.` : this.spoken(v[0]);
    const w = n('wind'), d = n('wind_dir'), r = n('rain'), from = typeof d === 'number' ? [tr('Norden'), tr('Nordosten'), tr('Osten'), tr('Südosten'), tr('Süden'), tr('Südwesten'), tr('Westen'), tr('Nordwesten')][Math.round(d / 45) % 8] : '';
    return [typeof w === 'number' ? (w < 2 ? tr('Windstill.') : `${w < 20 ? tr('Leichter Wind') : w < 40 ? tr('Frischer Wind') : tr('Ganz schön windig,')}${from ? tr(' aus ') + from : ''}.`) : '', typeof r === 'number' ? (r > 0 ? tr`Heute ${r.toLocaleString(locale)} mm Regen.` : tr('Kein Regen heute.')) : ''].filter(Boolean).join(' ') || tr('Schönes Wetter!');
  }
  /** Fassade geändert: nur die Wände neu bauen */
  reshell() { for (const [k, g] of this.cache) if (/^(in|out)/.test(k)) { this.r.free(g); this.cache.delete(k); this.leaves.delete(k); } this.key = ''; this.dirty = true; }
  /** Wetterwarnung für die Warnleuchte */ alert: { color: string; level: number; text: string } | null = null; private lampTurn = 0;
  finds!: Finds; private atlasKeep: Pick<Atlas, 'bins' | 'counted' | 'cups'> | null = null; /** Tonnen, die bald abgeholt werden */ due: Due[] = [];
  /** Tonnen nach Abfallkalender (leer = Vorgabe) und Pokale im Regal */
  stock(bins: BinKind[], cups: number[]) { const d = new Atlas(), k = { bins: bins.length ? bins : d.bins, counted: bins.length > 0, cups }; if (JSON.stringify(k) === JSON.stringify(this.atlasKeep)) return; this.atlasKeep = k; Object.assign(this.atlas, k); for (const [n, g] of this.cache) if (/^(dry|garden|things|open|due)/.test(n)) { this.r.free(g); this.cache.delete(n); } this.key = ''; this.dirty = true; }
  private fresh() { const a = new Atlas(this.season); a.dead = this.dead; a.catAway = !!this.pets && !this.curled; if (this.atlasKeep) Object.assign(a, this.atlasKeep); return a; }
  /** Fundstück unter dem Finger */
  find(px: number, py: number): Find | null { let b: Find | null = null, bd = 12; for (const f of this.finds.list) { if (!this.sees(f)) continue; const q = this.finds.pos(f, this.clock), p = this.project(...q), d = Math.hypot(p[0] + this.cam.ox - px / this.K, p[1] + this.cam.oy - 7 - py / this.K); if (d < bd && !this.covered(...q)) { bd = d; b = f; } } return b; }
  private sees(f: Find) { return f.level === this.m.ground && roomAt(this.m.levels[f.level].level, ...f.at) < 0 ? this.gardenShown() : f.level === this.view; }
  restore() { this.start(); this.setHouse(this.m); }
  look() { const a = this.yawAt(this.turn); return { x: -Math.sin(a), y: Math.cos(a) }; }
  private yawAt(t: number) { return -Math.PI / 4 + (t * Math.PI) / 2; }
  rotate(d: number) { this.turn += d; this.yawFrom = this.yaw; this.yawT = 0; this.key = ''; this.dirty = true; }
  setView(v: View) { this.view = v; this.key = ''; this.pan = [0, 0]; this.dirty = true; this.onView(); }
  setWalls(w: WallMode) { this.walls = w; this.key = ''; this.dirty = true; }
  /** ausgeschaltete Lampen und Deckenlichter (id) */ dead = new Set<string>();
  setDead(d: Set<string>) {
    if (d.size === this.dead.size && [...d].every((k) => this.dead.has(k))) return; this.dead = d; this.atlas.dead = d; this.m.dark = d; this.r.setLight(paintLight(this.m, this.off(), d));
    for (const [n, g] of this.cache) if (/^(dry|garden|things|open|in\d|out\d)/.test(n)) { this.r.free(g); this.cache.delete(n); this.leaves.delete(n); } this.key = ''; this.dirty = true;
  }
  /** echter Zustand eines Geräts als Satz */ device: (t: ItemType) => string = () => '';
  /** Geräte, die laut Home Assistant gerade laufen */ running: Partial<Record<ItemType, boolean>> = {};
  setNight(n: boolean) { this.night = n; this.key = ''; this.dirty = true; }
  /** Ladestand in %, für die Balken am Speicher. Ohne Schild 60, mit Schild ohne Messwert 0 */
  soc() { const v = this.m.house.values.find((q) => q.kind === 'batt' && q.unit === '%'), x = v ? this.reading(v.at, 'batt') : 60; return typeof x === 'number' ? x : v ? 0 : 60; }
  private bars = '';
  /** neue Messwerte: Speicherbalken nur neu bauen, wenn sich einer ändert */
  recharge() { const s = this.soc(), b = `${Math.round((s / 100) * 8)}${s < 20}`; this.dirty = true; if (b === this.bars) return; this.bars = b; for (const [k, g] of this.cache) if (/^(dry|garden|things|open|due)/.test(k)) { this.r.free(g); this.cache.delete(k); } this.key = ''; }
  /** Ladekabel nach dem echten Zustand */
  setPlug(on: boolean) { const a = this.lead.acts; if (this.drive && !(this.drive.parked && this.drive.home)) { this.replug = on; return; } if (on === !!a.plugged) return; if (on) { a.plugIn(); a.pulled = false; } else { a.plugged = null; a.pulled = true; } this.dirty = true; }

  /** Netz aus dem Speicher holen oder bauen */
  private net(key: string, build: (m: Mesh) => void) { let g = this.cache.get(key); if (!g) { const m = new Mesh(); build(m); g = this.r.upload(m); this.cache.set(key, g); } return g; }
  private compose() {
    const { m, view, walls } = this, turn = ((this.turn % 4) + 4) % 4, key = [view, walls, turn, this.night, this.lit, this.showroom].join();
    if (key === this.key) return; this.key = key;
    const L: Gpu[] = [], look = this.look(), h = m.house, soc = this.soc(), out = view === 'outside', cur = out ? m.levels.length : (view as number), e = out ? 0 : m.levels[cur].level.elevation;
    const n = `${this.night}`, doors: Leaf[] = []; this.halos = [];
    const open = !out && h.roofs.some((r) => reaches(r, m.levels[cur].level)); // Dach aufgeschnitten: Wände darunter enden am Fußboden
    const wall = (li: number, inside: boolean) => { const k = inside ? `in${li},${turn},${walls}` : `out${li}${open ? ',' + cur : ''}`; if (!this.leaves.has(k)) this.leaves.set(k, []); const fresh = !this.cache.has(k); L.push(this.net(k, (q) => shell(q, m, li, inside, look, walls, fresh ? this.leaves.get(k)! : [], open && !inside ? e - 0.01 : 99))); return this.leaves.get(k)!; };
    const dig = !out && e < -0.5 ? e + STUB : null;
    L.push(this.net('land' + (dig !== null ? cur : ''), (q) => terrain(q, m, this.atlas, dig)));
    // was unter einem Carport oder Verandadach steht, bleibt schneefrei
    const lids = [...h.outside.items.filter((i) => i.type === 'carport').map(itemRect), ...h.roofs.filter((r) => r.porch).map((r) => porch(r).area)], dry = (it: Item) => it.type !== 'carport' && (!it.on || hangs(h, it)) && lids.some((r) => rectDist(r, ...it.at) < 0);
    const covers = this.showroom && this.drive ? h.outside.items.filter((i) => i.type === 'carport' && rectDist(itemRect(i), ...this.drive!.car.at) < 0) : [], veil = (it: Item) => covers.some((r) => r === it || it.on === r.id);
    if (dig === null) for (const under of [false, true]) L.push(this.net((this.showroom ? 'auto' : '') + (under ? 'dry' : '') + (out ? 'garden' + n : `garden${n},${turn}`), (q) => { items(q, m, h.outside.items.filter((it) => dry(it) === under && it !== this.drive?.car && !veil(it)), m.ground, 0, this.atlas, soc, (it) => (!!it.on && h.roofs.some((r) => r.id === it.on) && !out) || !out && (this.inFront(it) || (cur === m.ground && isMounted(it) && onCutWall(m, cur, it, look, walls)))); }));
    { // das Auto der Familie steht in einem eigenen Netz, damit es fahren kann
      const car = this.drive?.car, yard = !!car && h.outside.items.includes(car), base = m.levels[m.ground].level.elevation; this.carNet = null;
      if (car && dig === null && (yard || out || cur === m.ground)) { const g = this.net(`${yard && !dry(car) ? 'garden' : 'dry'}car${this.lit}`, (q) => items(q, m, [{ ...car, lit: this.lit }], m.ground, yard ? 0 : base, this.atlas, soc)); this.carNet = g; this.carSnow = yard && !dry(car); L.push(g); }
    }
    m.levels.forEach((lm, li) => {
      if (li > cur || (out && lm.level.elevation + lm.level.height < 0.1) || (!out && li < cur && lm.level.elevation + lm.level.height < 0.1 && li < cur - 1)) return;
      const z = lm.level.elevation;
      L.push(this.net('floor' + li, (q) => floor(q, m, li + 1, z, li)));
      L.push(this.net('rail' + li, (q) => railings(q, m, li)));
      const here = !out && li === cur;
      const lv = wall(li, here); if (here || (out && (li === m.ground || lm.level.rooms.some((r) => r.open))) || (li === m.ground && cur > li)) doors.push(...lv.filter((d) => here || d.o.type !== 'door'));
      else doors.push(...lv.filter((d) => d.o.type === 'glass_door'));
      if (here || li === cur - 1) L.push(this.net('stairs' + li, (q) => stairs(q, m, li)));
      if (here) L.push(this.net(`things${li},${turn},${walls},${n}`, (q) => items(q, m, lm.level.furniture.filter((it) => it !== this.drive?.car), li, z, this.atlas, soc, (it) => isMounted(it) && onCutWall(m, li, it, look, walls), (it) => onCutWall(m, li, it, look, walls))));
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
      if (this.dead.has(it.id)) continue;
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
      if ((a < 0 || lm.level.rooms[a].open) && b >= 0 && !this.dead.has(lm.level.rooms[b].id) && (w.nx * look.x + w.ny * look.y) * k > 0) this.halos.push(p[0], p[1], lm.level.elevation + o.sill + o.height / 2, -(20 + o.width * 6), 1, 0.7, 0.35, 0.3);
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
  private alive = false;
  busy() { return this.dirty || this.alive || !!this.drive?.moving || this.crew.people.some((p) => p.coming) || this.yawT < 1 || this.crew.people.some((p) => p.fig.moving || p.fig.legs.length > 0) || this.clock < this.markT || !!this.spot || Math.abs(this.nightF - +this.night) > 0.01 || this.swinging || !!this.alert && this.gardenShown() && this.m.house.outside.items.some((i) => i.type === 'warning_light'); }
  private swinging = false;
  /** so viele Bilder je Sekunde braucht das ruhige Bild: Beschäftigung 30, Tiere 15, sonst 9 */
  pace() { return this.crew.people.some((p) => !p.gone && p.acts.busy) || this.finds.list.length ? 33 : this.gardenShown() && (this.animals || this.season !== 'summer' || this.stations().length || this.life.mowers.length) ? 66 : 108; }
  private gardenShown() { return this.view === 'outside' || this.m.levels[this.view].level.elevation > -0.5; }
  private stations() { return this.m.house.outside.items.filter((i) => i.type === 'weather_station'); }
  frame(dt: number, time: number, key: P2 | null) {
    const t0 = performance.now(), f = this.fig, before = f.level;
    this.clock = time; if (key) this.lead.idle = 0; this.roll(dt); this.crew.update(dt, key, time); const wheels = this.drive?.pose();
    this.blow(dt); this.life.update(dt, [...this.crew.people.filter((p) => !p.gone && p.fig.level === this.m.ground && this.outdoors(p)).map((p): P2 => [p.fig.x, p.fig.y]), ...(wheels ? [[wheels.x, wheels.y] as P2] : [])], this.night); for (const p of this.crew.people) this.amuse(p, dt);
    const petsMove = this.pets.update(dt, this.crew, this.night, this.weather.rain > 0.1 || this.weather.snow > 0.1), fire = this.fire && this.night; this.curlUp(); this.feast.update(dt, time, fire); this.meteors.update(time, this.nightF > 0.5 && this.wx.cloud < 0.6);
    if (this.life.snowman && this.life.built < 1) this.life.built = Math.min(1, this.life.built + (this.wx.snow > 0.2 ? dt / 40 : 0)); this.alive = petsMove || this.feast.moving(fire) || !!this.meteors.now || !!this.power && this.flow.active(this.power) || this.pvWatt > 20 && this.view === 'outside' && this.m.house.roofs.some((r) => r.solar) || this.hearths.any || this.wx.gale > 0.05; this.hearths.evening(this.night && (this.season === 'winter' || this.season === 'autumn'));
    if (f.level !== before && this.follow && this.lead.fig === f && this.lead.here && this.view !== 'outside') this.setView(f.level);
    if (this.yawT < 1) { this.yawT = Math.min(1, this.yawT + dt / 0.45); const e = 1 - Math.pow(1 - this.yawT, 3); this.yaw = this.yawFrom + (this.yawAt(this.turn) - this.yawFrom) * e; } else this.yaw = this.yawAt(this.turn);
    this.nightF += (+this.night - this.nightF) * Math.min(1, dt * 5); if (Math.abs(this.nightF - +this.night) < 0.01) this.nightF = +this.night;
    this.compose(); this.camera(); this.track(dt); this.camera();
    this.dyn.clear(); this.swinging = false;
    for (const d of this.doors) {
      const p = wallAt(d.w, d.o.offset + d.o.width / 2), near = d.o.type === 'garage_door' && d.level === this.m.ground && !!this.drive?.moving && this.drive.hits(p[0], p[1], 3.4, 0.3) || this.crew.people.some(({ fig: f, gone }) => !gone && d.level === f.level && !f.stair && Math.hypot(p[0] - f.x, p[1] - f.y) < 0.75 + d.o.width / 2) ? 1 : 0, was = this.open.get(d.o.id) ?? 0, now = Math.abs(near - was) < 0.02 ? near : was + (near - was) * Math.min(1, dt * 9);
      if (now !== near) this.swinging = true; this.open.set(d.o.id, now); leaf(this.dyn, this.m, d, now);
    }
    this.ghost.clear();
    const { c, s } = this.cam, out = this.view === 'outside';
    if (this.gardenShown()) {
      const low = !out; if (this.wx.rain || this.wx.snow || this.wx.gale || this.wx.hail) this.life.windFrom = this.wind(this.stations()[0]?.id).from; this.life.draw(this.dyn, this.atlas, c, s, time, this.night, low, this.animals && this.wx.gale < 0.4, (x, y, z) => low && z < 9 && this.inTheWay(x, y, z));
      for (const it of this.stations()) if (out || !(this.m.house.roofs.some((r) => r.id === it.on) || this.inFront(it))) { const w = this.wind(it.id), k = w.kmh ?? 0, sway = Math.min(7, k * 0.4) * Math.sin(time * 0.9); this.turnW += dt * Math.min(16, k * 0.36); windmill(this.dyn, this.m, it, this.turnW, w.from === null ? null : w.from + sway); if (w.from !== null) gusts(this.dyn, this.atlas, this.m, it, time, k, w.from + sway, this.season === 'winter' && frost.lying && !this.night, c, s); }
    }
    if (!this.lead.gone) { const l = this.lead.fig, t = this.finds.update(time, l, this.season, this.night, (lv, at) => !!findPath(this.m, l.level, [l.x, l.y], { level: lv, at })); if (t) { this.say(t, this.lead); this.dirty = true; } }
    this.finds.draw(this.dyn, this.atlas, time, (f) => this.sees(f));
    const flash: number[] = []; if (this.gardenShown()) for (const it of this.m.house.outside.items) { if (it.type === 'warning_light' && (out || !(this.m.house.roofs.some((r) => r.id === it.on) || this.inFront(it)))) { this.lampTurn += this.alert ? dt * (2.4 + this.alert.level * 0.9) : 0; dome(this.dyn, it, this.alert, this.lampTurn, flash); } if (it.type === 'bins' && (out || !this.inFront(it))) for (const d of this.due) { const t = calm.matches ? 0 : time, p = binTop(this.atlas, it, d.i, t), k = 'organic paper packaging residual'.split(' ').indexOf(this.atlas.bins[d.i] ?? 'residual'), [R, G, B] = [1, 3, 5].map((n) => parseInt(d.color.slice(n, n + 2), 16) / 255); this.dyn.sprite([p[0], p[1], p[2] + 0.05], art(this.atlas, 'duearrow', Math.floor(t * 6) % 4 + 4 * k), false, 0.6, 1); flash.push(p[0], p[1], it.z + it.height * 0.6, 20, R, G, B, (0.2 + 0.18 * Math.sin(t * 3)) * (d.days < 2 ? 1.4 : 1)); } }
    this.lead.acts.props(this.dyn, this.atlas, time, this.soc(), (l) => !out && l === this.view || l === this.m.ground && this.gardenShown(), out ? [] : this.m.levels[this.view as number].level.furniture.filter((it) => /^(dryer|dishwasher)$/.test(it.type) && this.running[it.type]).map((it) => ({ it, level: this.view as number })));
    if (this.gardenShown() && this.running.heat_pump) for (const it of this.m.house.outside.items) if (it.type === 'heat_pump' && (out || !this.inFront(it))) { this.dyn.level = this.m.ground; rotor(this.dyn, it, 0, time); }
    const soft: { mesh: Mesh; fade: number }[] = [];
    for (const p of this.crew.people) {
      if (p.gone) continue; const wear = this.outfit(p), od = this.outdoors(p), seen = (l: number) => (out ? l === this.m.ground : l === this.view || l === this.m.ground && this.gardenShown() && od);
      const acting = p.acts.cur && (!out || od) ? p.acts.draw(this.dyn, this.ghost, this.atlas, c, s, time, wear, seen) : false;
      if (!acting && this.figureVisible(p) && p.fade < 1) { const q = (this.fading[soft.length] ??= new Mesh()); q.clear(); p.fig.draw(q, this.atlas, c, s, time, wear, this.shades(p)); soft.push({ mesh: q, fade: p.fade }); } else if (!acting && this.figureVisible(p)) { p.fig.draw(this.ghost, this.atlas, c, s, time, wear, this.shades(p)); if (od && this.wx.rain > 0.15 && !this.sheltered(p.fig.x, p.fig.y)) { this.dyn.level = p.fig.level; this.dyn.sprite([p.fig.x, p.fig.y, p.fig.z + (/boy|girl/.test(p.fig.look.kind) ? 1.05 : 1.4)], art(this.atlas, 'brolly', this.crew.people.indexOf(p) % 4), false, 0.7); } }
      if (p === this.lead && time < this.markT && this.figureVisible(p)) { this.dyn.level = p.fig.level; this.dyn.sprite([p.fig.x, p.fig.y, p.fig.z + 1.95 + Math.sin(time * 6) * 0.05], art(this.atlas, 'marker'), false, 1, 1); }
    }
    const hide = (x: number, y: number, z: number) => !out && this.inTheWay(x, y, z), lv = out ? null : this.m.levels[this.view as number].level, now = this.clockAt();
    this.pets.draw(this.dyn, this.atlas, c, s, time, (this.temp ?? 0) > 18, (f) => { const od = f.room() < 0 || this.m.levels[f.level].level.rooms[f.room()].open; return out ? f.level === this.m.ground && !f.stair && od : f.level === this.view || f.level === this.m.ground && this.gardenShown() && od && !this.inTheWay(f.x, f.y, 0); });
    if (out && this.pvWatt && !(this.season === 'winter' && frost.lying)) this.flow.shine(this.dyn, dt, this.pvWatt);
    if (out) { const w = this.wind(this.stations()[0]?.id), t = w.from === null ? [c, s] : compass(this.m, w.from).map((v) => -v), k = 0.25 + this.wx.wind; this.hearths.smoke(this.dyn, this.atlas, time, [t[0] * k, t[1] * k]); } else this.hearths.draw(this.dyn, this.atlas, time, this.view as number);
    if (this.power) this.flow.show(this.dyn, this.atlas, dt, time, this.power, this.flowStyle, out ? null : this.view as number, ([, , z]) => !lv || z > lv.elevation - 0.1 && z < lv.elevation + 2.7);
    this.feast.draw(this.dyn, this.atlas, c, s, time, { what: this.occasion, night: this.night, out, garden: this.gardenShown(), view: out ? -1 : this.view as number, jar: this.jar, letter: this.letter, mice: this.animals && this.night, hide });
    if (time < this.trophyT && this.figureVisible(this.lead)) { const f = this.lead.fig; this.dyn.level = f.level; this.dyn.sprite([f.x, f.y, f.z + 1.95 + Math.abs(Math.sin(time * 5)) * 0.15], art(this.atlas, 'trophy'), false, 1, 1); }
    if (lv) for (const it of lv.furniture) if (it.type === 'clock') { const v = VEC[it.facing]; if (v[0] * this.look().x + v[1] * this.look().y > 0.05) { this.dyn.level = this.view as number; hands(this.dyn, it, lv.elevation, now.getHours() * 60 + now.getMinutes()); } }
    const glow = this.nightF > 0.05 ? [...(out ? [] : this.hearths.glow(time, this.view as number)), ...this.feast.glow(time, this.occasion, this.night, out), ...this.halos, ...this.beams(), ...this.crew.people.filter((p) => !p.gone && !out || /fire_bowl|grill/.test(p.acts.cur?.it.type ?? '')).flatMap((p) => p.acts.glow(time)), ...(this.gardenShown() ? this.life.glow(time) : [])] : [];
    if (this.atlas.dirty) this.r.setAtlas(this.atlas);
    if (this.carNet && this.drive) {
      const d = this.drive, g = this.carNet, w = d.pose(), at = d.route?.poses[0]; g.snow = this.carSnow && !w; g.fade = d.moving || d.gone ? d.fade : undefined; g.move = undefined;
      if (w && at) { const a = w.a - at.a, c = Math.cos(a), s = Math.sin(a); g.move = [w.x - at.x * c + at.y * s, w.y - at.x * s - at.y * c, c, s]; } if (!out && this.inFront(w ? { ...d.car, at: [w.x, w.y] } : d.car)) g.fade = 0; }
    const beam = this.sunlight(), spot = this.spotNet(time); if (this.atlas.dirty) this.r.setAtlas(this.atlas);
    this.r.render(this.cam, this.list, this.dyn, this.ghost, soft, glow, this.nightF, time, flash, { cloud: this.wx.cloud, wet: this.season === 'winter' && frost.lying ? 0 : this.wet, fall: Math.max(this.wx.rain, this.wx.snow * 0.4), fog: this.wx.fog * (!this.gardenShown() ? 0 : out ? 1 : 0.35), bolt: this.bolt, drift: this.drift, grey: Math.min(1, Math.max(0, this.wx.cloud - 0.45) * 1.7), moon: this.moon ?? moonPhase(now), orion: now.getMonth() >= 10 || now.getMonth() <= 2, meteor: this.meteors.at(time, this.cam.W, this.cam.H), ...beam, space: this.depth && out ? this.clouds.space(this.m.house.plot, this.tallest(), this.wx, this.cam, beam.sun) : undefined }, spot, this.dueNet(time));
    this.dirty = false; this.cpu = performance.now() - t0;
  }
  /** Sonnenstand in Grad; clear = Tageslauf zum Ausprobieren, dann zählen Wolken nicht */ sun = { el: 40, az: 200, clear: false }; private houseN = 0;
  setSun(el: number, az: number, clear = false) { const s = this.sun; if (Math.abs(s.el - el) < 0.12 && Math.abs(s.az - az) < 0.12 && s.clear === clear) return; this.sun = { el, az, clear }; this.dirty = true; }
  /** Schatten messen und Farbe des Sonnenlichts */
  private sunlight(): { sun: [number, number, number, number]; warm: V3; blow: number } {
    const { m } = this, { el, az, clear } = this.sun, soft = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, f = (1 - this.nightF) * soft(0, 6, el) * (clear ? 1 : 1 - soft(0.45, 0.9, this.wx.cloud)) * (this.depth && !clear ? 1 - 0.75 * this.wx.fog : 1), low = 1 - soft(4, 26, el);
    const e = (Math.max(3, el) * Math.PI) / 180, h = compass(m, az), d: V3 = [h[0] * Math.cos(e), h[1] * Math.cos(e), Math.sin(e)], warm: V3 = [1.03 + 0.09 * low, 1.01 - 0.07 * low, 0.96 - 0.22 * low];
    if (f > 0.01) {
      const car = this.carNet && this.drive && !this.drive.gone ? [{ ...this.carNet, fade: 1 }] : [], b = m.house.plot;
      const cast = this.net('cast', (q) => {
        const items0 = m.house.outside.items.filter((i) => i !== this.drive?.car);
        m.levels.forEach((lm, li) => { if (lm.level.elevation + lm.level.height < 0.1) return; const doors: Leaf[] = []; shell(q, m, li, false, { x: 0, y: 1 }, 'full', doors); doors.forEach((l) => leaf(q, m, l, 0)); floor(q, m, li + 1, lm.level.elevation, li); railings(q, m, li); });
        m.house.roofs.forEach((r) => roof(q, m, r, this.atlas)); chimneys(q, m); items(q, m, items0, m.ground, 0, this.atlas, 50); items0.forEach((i) => treeShade(q, i, this.season === 'winter'));
      });
      this.r.measure([this.houseN, el.toFixed(1), az.toFixed(1), car[0]?.move?.map((v) => v.toFixed(2)).join() ?? car.length].join('|'), d, [b[0], b[1], b[2], b[3], this.tallest()], [cast, ...car]);
    }
    return { sun: [...d, f], warm, blow: calm.matches ? 0 : Math.max(0, this.wx.wind - 0.35) * 0.6 + this.wx.gale };
  }
  private tallest() { const h = this.m.house; return 1 + Math.max(3, ...h.levels.map((l) => l.elevation + l.height), ...h.outside.items.map((i) => i.z + i.height), ...h.roofs.map((r) => r.eaves + Math.tan(((r.pitch ?? 0) * Math.PI) / 180) * Math.min(...r.area.slice(2) as [number, number]))); }
  /** leuchtet auf: das Ding, um das es gerade geht (id), bis zu diesem Zeitpunkt */ private spot: { id: string; until: number } | null = null;
  highlight(id: string | null, seconds = 1e9) {
    this.dirty = true; if (!id) { this.spot = null; return; } this.spot = { id, until: this.clock + seconds }; const it = this.marked(); if (!it) return;
    // liegt es außerhalb des Bildes, wird es hereingeholt
    const [x, y] = this.project(it.at[0], it.at[1], it.z + it.height / 2), px = x + this.cam.ox, py = y + this.cam.oy; if (px < 20 || py < 30 || px > this.cam.W - 20 || py > this.cam.H - 20) { this.pan = [0, 0]; this.zoom = Math.min(this.zoom, 1); }
  }
  private marked() { return this.spot && (this.view === 'outside' ? this.m.house.outside.items : this.m.levels[this.view].level.furniture).find((i) => i.id === this.spot!.id); }
  private arrow = new Mesh();
  private spotNet(time: number): { net: Gpu; pulse: number; arrow: Mesh } | undefined {
    const it = this.marked(); if (!it) return; if (time > this.spot!.until) { this.spot = null; return; }
    const li = this.view === 'outside' ? this.m.ground : this.view, base = this.view === 'outside' ? 0 : this.m.levels[li].level.elevation, top = base + it.z + it.height + 0.35 + Math.abs(Math.sin(time * 4)) * 0.25; this.arrow.clear(); this.arrow.level = -1; this.arrow.sprite([it.at[0], it.at[1], top], art(this.atlas, 'pointer'), false, 3, 1);
    return { arrow: this.arrow, net: this.net('spot' + it.id, (q) => items(q, this.m, [it], li, base, this.atlas, this.soc())), pulse: 0.5 + 0.5 * Math.sin(time * 6) };
  }
  private dueNet(time: number) {
    const it = this.due.length && this.gardenShown() ? this.m.house.outside.items.find((i) => i.type === 'bins') : null; if (!it || this.view !== 'outside' && this.inFront(it)) return;
    const only = this.due.map((d) => d.i); return { net: this.net('due' + only.join(), (q) => furniture(q, it, 0, { atlas: this.atlas, soc: 0, seed: 0, only, snow: this.season === 'winter' && frost.lying })), pulse: calm.matches ? 0.5 : 0.5 + 0.5 * Math.sin(time * 3) };
  }
  /** Punkt über den Tonnen für den Hinweis, in Bildpunkten der Ansicht */
  dueAt(i: number): P2 | null {
    const it = this.m.house.outside.items.find((q) => q.type === 'bins'); if (!it || !this.gardenShown() || this.view !== 'outside' && this.inFront(it)) return null;
    const [x, y, z] = binTop(this.atlas, it, i, 0), p = this.project(x, y, z + 0.3); return [(p[0] + this.cam.ox) * this.K, (p[1] + this.cam.oy) * this.K - 15 * this.K];
  }
  /** Mondphase von Hand, null = echte */ moon: number | null = null;
  private fading: Mesh[] = [];
  private inTheWay(x: number, y: number, z: number) { if (z < 1.3) return false; const l = this.look(), [x0, y0, x1, y1] = bounds(this.m.house); for (let t = 0; t < z / 0.577; t += 0.25) { const a = x - l.x * t, b = y - l.y * t; if (a > x0 && a < x1 && b > y0 && b < y1) return true; } return false; }
  /** Eigenleben: nach einer Weile ohne Eingabe sucht sich die Figur selbst etwas, immer in der gezeigten Ansicht */
  private amuse(p: Person, dt: number) {
    const f = p.fig, a = p.acts, me = p === this.lead; if (this.late && a.cur?.auto && a.cur.it.type === 'bed') { p.idle = 0; return; } if (!this.selfLife || p.gone || p.trip || f.moving || f.legs.length || f.stair || a.next || p.aside) return; if (a.cur && (!a.cur.auto || a.cur.kind.dur < 1e8)) { p.idle = 0; return; }
    p.idle += dt; if (p.idle < (a.cur ? 45 : me ? 35 : 9)) return; p.idle = me ? 0 : Math.random() * -14; const here = this.view === 'outside' ? this.outdoors(p) || !this.night : !me || f.level === this.view; if (!here) return; // in der Außenansicht kommt sie tagsüber auch aus dem Haus
    if (this.late && !me) { const beds = this.usable(true).filter((i) => i.type === 'bed'); for (const b of beds.sort(() => Math.random() - 0.5)) if (this.use(b, true, p)) return; }
    if (this.view === 'outside' && this.life.warm && !this.night && !this.weather.rain && Math.random() < 0.25 && this.sow(true, p)) return;
    const list = this.usable().filter((i) => (this.view === 'outside' ? true : !this.m.house.outside.items.includes(i.whole ?? i)) && i !== a.cur?.it && i.type !== 'chair' && i.type !== 'garden_chair' && !(i.type === 'lounger' && (this.night || this.season === 'winter')) && !((this.weather.rain || this.weather.hail || this.weather.gale > 0.4) && /^(lounger|garden_|grill|fire_bowl|bench|play_tower)/.test(i.type)) && i.type !== 'wallbox' && i.type !== 'car' && (i.type !== 'bed' || this.night)); for (let k = 0; k < 6 && list.length; k++) if (this.use(list[Math.floor(Math.random() * list.length)], true, p)) return;
  }
  figureVisible(p = this.lead) { const f = p.fig; return !p.gone && (this.view === 'outside' ? f.level === this.m.ground && !f.stair && this.outdoors(p) : f.level === this.view || !!f.stair && (this.m.stairs[f.stair.index].to === this.view || this.m.stairs[f.stair.index].from === this.view) || (f.level === this.m.ground && this.outdoors(p) && this.m.levels[this.view].level.elevation >= -0.5)); }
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
    let b: Beast | null = null, bd = 13;
    for (const { name, f } of this.pets.list()) { const od = f.room() < 0; if (this.view === 'outside' ? !od || f.level !== this.m.ground : f.level !== this.view && !(od && this.gardenShown())) continue; const p = this.project(f.x, f.y, f.z + 0.2), d = Math.hypot(p[0] + this.cam.ox - px / this.K, p[1] + this.cam.oy - 3 - py / this.K); if (d < bd && !this.covered(f.x, f.y, f.z + 0.2)) { bd = d; b = { name, at: [f.x, f.y, f.z + 0.2], i: 0 } as Beast; } } if (!this.gardenShown()) return b;
    for (const q of this.life.beasts(this.night)) { if (!this.animals && q.name !== 'mower' && q.name !== 'fruit' || this.view !== 'outside' && this.inTheWay(...q.at)) continue; const p = this.project(...q.at), d = Math.hypot((p[0] + this.cam.ox) - px / this.K, (p[1] + this.cam.oy - 5) - py / this.K); if (d < (q.name === 'fruit' ? Math.min(bd, 7) : bd) && !this.covered(...q.at)) { bd = d; b = q; } } return b;
  }
  /** Wandgerät an die sichtbare Seite von Gartenhaus oder Carportpfosten, die dem Finger am nächsten liegt */
  private hang(o: Item, q: P2, z: number, type: ItemType) {
    const l = this.look(), post = o.type === 'carport' ? posts(o).sort((a, b) => Math.hypot(a.cx - q[0], a.cy - q[1]) - Math.hypot(b.cx - q[0], b.cy - q[1]))[0] : null, r = post ?? itemRect(o), hx = Math.abs(r.ux) * r.hw + Math.abs(r.uy) * r.hd, hy = Math.abs(r.uy) * r.hw + Math.abs(r.ux) * r.hd;
    const facing = (['top', 'right', 'bottom', 'left'] as Side[]).filter((s) => VEC[s][0] * l.x + VEC[s][1] * l.y > 0).sort((a, b) => { const d = (s: Side) => (VEC[s][0] ? hx - (q[0] - r.cx) * VEC[s][0] : hy - (q[1] - r.cy) * VEC[s][1]); return d(a) - d(b); })[0], c = ITEMS[type], roof = z > (o.type === 'shed' ? o.height * 0.72 : o.height - 0.2);
    const at: P2 = [Math.round((post ? post.cx : q[0]) * 100) / 100, Math.round((post ? post.cy : q[1]) * 100) / 100]; return { on: o.id, at, facing, z: roof ? ('z' in c ? c.z : 1) : Math.max(0.3, Math.round((z - c.h / 2) * 20) / 20), where: post ? tr('am Carportpfosten') : tr('an der Wand vom Gartenhaus') };
  }
  /** Worauf zeigt der Finger beim Aufstellen eines Geräts? Von oben nach unten am Blickstrahl entlang. */
  /** freie Wand im gezeigten Zimmer für Kamin oder Ofen */
  placeInside(px: number, py: number, type: ItemType, old?: string): { level: number; at: P2; facing: Side } | string {
    if (this.view === 'outside') return tr('Wechsle zuerst in eine Ebene.'); const li = this.view, lm = this.m.levels[li], lv = lm.level, q = this.unproject(px, py, lv.elevation), room = roomAt(lv, ...q); if (room < 0 || lv.rooms[room].open) return tr('Tippe in ein Zimmer, vor eine Wand.');
    const [w, d] = ITEMS[type].size; let best: { at: P2; facing: Side; d: number } | null = null, why = tr('Hier ist keine freie Wand in der Nähe.');
    for (const l of lm.walls) { if (Math.abs(l.nx * l.ny) > 0.01) continue; const s0 = (q[0] - l.wall.from[0]) * l.ux + (q[1] - l.wall.from[1]) * l.uy, off = (q[0] - l.wall.from[0]) * l.nx + (q[1] - l.wall.from[1]) * l.ny, k = Math.sign(off) || 1; if (Math.abs(off) > 2.2 || s0 < -0.3 || s0 > l.len + 0.3) continue;
      // so nah wie möglich an der getippten Stelle, sonst ein Stück daneben
      for (let t = 0; t < 14; t++) { const s = s0 + Math.ceil(t / 2) * 0.1 * (t % 2 ? 1 : -1), a = wallAt(l, s, (l.wall.thickness / 2 + d / 2 + 0.03) * k), n: P2 = [l.nx * k, l.ny * k], f: Side = Math.abs(n[0]) > 0.5 ? (n[0] > 0 ? 'right' : 'left') : n[1] > 0 ? 'bottom' : 'top', it = { type, at: a, size: [w, d], facing: f } as Item, r = itemRect(it);
        const edge: P2[] = [-1, 0, 1].flatMap((u) => [-1, 1].map((v): P2 => [a[0] + l.ux * u * (w / 2) + n[0] * v * (d / 2), a[1] + l.uy * u * (w / 2) + n[1] * v * (d / 2)])); if (s - w / 2 < 0 || s + w / 2 > l.len || edge.some((p) => roomAt(lv, ...p) !== room)) continue;
        if (l.ops.some((o) => o.sill < 1.3 && s + w / 2 > o.offset - 0.05 && s - w / 2 < o.offset + o.width + 0.05)) { why = tr('Da ist eine Tür oder ein Fenster. Tippe etwas daneben.'); continue; }
        if (lv.furniture.some((i) => i.id !== old && i.type !== 'rug' && !(isMounted(i) && i.z > 1.2) && [...edge, a].some((p) => rectDist(itemRect(i), ...p) < 0.02) || i.id !== old && i.type !== 'rug' && !(isMounted(i) && i.z > 1.2) && rectDist(r, ...i.at) < 0.02)) { why = tr('Da steht schon etwas. Tippe daneben.'); continue; }
        const far = Math.hypot(a[0] - q[0], a[1] - q[1]); if (!best || far < best.d) best = { at: [Math.round(a[0] * 100) / 100, Math.round(a[1] * 100) / 100], facing: f, d: far }; break; } }
    return best ? { level: li, at: best.at, facing: best.facing } : why;
  }
  place(px: number, py: number, type: ItemType, old?: { id: string; size?: P2; facing?: Side }): { on?: string; corner?: Item['corner']; at?: P2; z?: number; height?: number; facing?: Side; where: string } | string {
    const h = this.m.house, kind = ITEMS[type].place, r2 = (v: number) => Math.round(v * 20) / 20, gl = this.m.levels[this.m.ground], hang = kind === 'mount' || kind === 'wall', tops = [...h.outside.items.filter((i) => (HOSTS as readonly string[]).includes(i.type))];
    const zmax = Math.max(6, ...h.roofs.map((r) => { let z = r.eaves; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) z = Math.max(z, roofZ(r, r.area[0] + (r.area[2] * i) / 4, r.area[1] + (r.area[3] * j) / 4) ?? 0); return z + 0.5; }));
    for (let z = zmax; z > 0; z -= 0.04) {
      const q = this.unproject(px, py, z);
      for (const r of h.roofs) { const t = roofZ(r, ...q); if (t !== null && z <= t + 0.16 && z > r.eaves - 0.3) return kind === 'mount' ? { on: r.id, at: [r2(q[0]), r2(q[1])], where: tr('auf dem Dach') } : tr('Auf dem Dach geht das nicht. Tippe auf eine Hauswand') + (kind === 'floor' || kind === 'flat' ? tr(' oder besser in den Garten.') : '.'); }
      for (const it of tops) if (rectDist(itemRect(it), ...q) < 0.03 && z <= it.z + it.height && z > it.z + it.height - (it.type === 'carport' ? (kind === 'wall' ? 0.2 : 0.35) : it.type === 'fence' ? 0.25 : 99)) {
        if (!hang && it.type === 'fence') continue; // durch die Latten sieht man den Rasen dahinter
        if (!hang) return tr`Hier steht schon etwas (${nameOf(it.type)}). Tippe daneben in den Garten.`;
        const a = itemRect(it), hx = Math.abs(a.ux) * a.hw + Math.abs(a.uy) * a.hd, hy = Math.abs(a.uy) * a.hw + Math.abs(a.ux) * a.hd, u = (q[0] - a.cx) / hx, v = (q[1] - a.cy) / hy, mid = Math.abs(u) < 0.4 && Math.abs(v) < 0.4;
        if (kind === 'wall' && (it.type === 'shed' || it.type === 'carport')) return this.hang(it, q, z, type);
        if (it.type === 'fence') { const t = Math.max(-a.hw + 0.1, Math.min(a.hw - 0.1, (q[0] - a.cx) * a.ux + (q[1] - a.cy) * a.uy)); return { on: it.id, at: [Math.round((a.cx + a.ux * t) * 100) / 100, Math.round((a.cy + a.uy * t) * 100) / 100], where: tr('am Zaun') }; }
        return { on: it.id, corner: mid ? 'center' : (`${v < 0 ? 'top' : 'bottom'}_${u < 0 ? 'left' : 'right'}` as Item['corner']), where: `${nameOf(it.type)}, ${mid ? tr('Mitte') : tr('Ecke')}` };
      }
      if (kind === 'wall') for (const it of tops) if (it.type === 'carport' && z < it.height - 0.2 && posts(it).some((p) => rectDist(p, ...q) < 0.05)) return this.hang(it, q, z, type);
      for (const [li, lm] of this.m.levels.entries()) { const lv = lm.level; if (z < lv.elevation || z > lv.elevation + lv.height || lv.elevation + lv.height < 0.3) continue; for (const w of lm.walls) { const dx = q[0] - w.wall.from[0], dy = q[1] - w.wall.from[1], s = dx * w.ux + dy * w.uy, o = dx * w.nx + dy * w.ny, t = w.wall.thickness / 2; if (s < 0 || s > w.len || Math.abs(o) > t + 0.03) continue;
        for (const k of [Math.sign(o) || 1, -(Math.sign(o) || 1)]) { const p = wallAt(w, s, (t + 0.2) * k), n: P2 = [w.nx * k, w.ny * k], l = this.look(); if (roomAt(lv, ...p) >= 0 || roomAt(gl.level, ...p) >= 0 || n[0] * l.x + n[1] * l.y <= 0) continue; void li;
          if (!hang) return tr('Das steht auf dem Boden. Tippe in den Garten.'); const d = ITEMS[type].size[1] / 2, a = wallAt(w, s, (t + d) * k); return { at: [Math.round(a[0] * 100) / 100, Math.round(a[1] * 100) / 100], z: Math.max(0.4, r2(z - 0.2)), facing: Math.abs(n[0]) > Math.abs(n[1]) ? (n[0] > 0 ? 'right' : 'left') : n[1] > 0 ? 'bottom' : 'top', where: tr('an der Hauswand') }; } } }
    }
    const q = this.unproject(px, py, 0); if (!inPlot(h, ...q)) return tr('Das liegt außerhalb des Grundstücks.'); if (kind === 'wall') return tr('Das hängt an der Wand. Tippe auf eine Hauswand oder den Carport.');
    if (roomAt(gl.level, ...q) >= 0) return tr('Da steht das Haus. Tippe in den Garten.'); if (PATIO.includes(type) || type === 'play_tower') { const l = this.look(), s = settle(this.m, type, q, { id: old?.id, size: old?.size, keep: old?.facing, view: [l.x, l.y] }); return typeof s === 'string' ? s : { ...s, where: this.m.house.outside.areas.some((a) => a.type === 'terrace' && inPoly(a.outline, ...s.at)) ? tr('auf der Terrasse') : tr('im Garten') }; } if (kind !== 'flat' && !free(this.m, this.m.ground, ...q) && !this.life.decor(...q)) return tr('Da steht schon etwas. Tippe daneben.'); return { at: [r2(q[0]), r2(q[1])], where: tr('im Garten') };
  }
  pick(px: number, py: number): { level: number; at: P2; stair?: boolean; item?: Item } | 'house' | null {
    const m = this.m, h = m.house, out = this.view === 'outside', li = out ? m.ground : (this.view as number), lv = m.levels[li].level, z = lv.elevation;
    const garden = () => { const q = this.unproject(px, py, 0); return inPlot(h, ...q) && roomAt(m.levels[m.ground].level, ...q) < 0 ? q : null; };
    const beside = (list: Item[], l: number, zz: number) => { let b = -1, it: Item | null = null; for (const i of list) { if (isFlat(i) && i.type !== 'cat' || this.absent(i)) continue; // beim Carport zählt nur das Dach, darunter ist Luft
      const top = i.type === 'carport' ? 0.25 : i.type === 'lantern' ? 0.8 : i.type === 'floor_lamp' ? 0.5 : 0, roof = top && Math.max(0, i.height - top), d = this.hit(px, py, roof ? { ...i, z: i.z + roof, height: top } : i, zz); // bei Laterne und Stehlampe zählt nur der Kopf, damit niemand am Pfosten aus Versehen schaltet
      if (d > b) { b = d; it = i; } } if (!it) return null;
      if (it.type === 'carport') { const c = itemRect(it); it = list.find((i) => i.type === 'car' && !this.absent(i) && rectDist(c, ...i.at) < 0) ?? it; } /* Dach angetippt: gemeint ist das Auto darunter */ const r = itemRect(it), room = roomAt(m.levels[l].level, ...it.at); const at = nearestFree(m, l, ...it.at, 2.2, (k) => m.levels[l].room[k] === room || room < 0); void r; return at ? { level: l, at, item: it } : null; };
    if (out) {
      // Hauswände: Blickstrahl durch das Haus?
      const b = beside(h.outside.items.flatMap(parts), m.ground, 0), depth = (q: P2, z: number) => (-q[0] * this.cam.s + q[1] * this.cam.c) * 0.866 + z * 0.5, own = b?.item ? this.hit(px, py, b.item, 0) : -1e9, onWall = !!b?.item && !b.item.on && ITEMS[b.item.type].place === 'wall'; let wall = -1e9;
      const [x0, y0, x1, y1] = bounds(h), top = Math.max(...h.levels.map((l) => l.elevation + l.height));
      for (let k = 0; k <= 30; k++) { const q = this.unproject(px, py, (top * k) / 30); if (q[0] > x0 && q[0] < x1 && q[1] > y0 && q[1] < y1 && m.levels.some((l) => roomAt(l.level, ...q) >= 0)) wall = depth(q, (top * k) / 30); }
      // Das Haus gewinnt nur, wenn es vor dem Ding steht. An der Wand sitzt das Gerät genau auf der Kante, darum etwas Spielraum.
      if (wall > -1e8 && !(b && (onWall ? (!!kindOf(b.item!) || isLamp(b.item!)) && !this.covered(b.item!.at[0] + VEC[b.item!.facing][0] * 0.25, b.item!.at[1] + VEC[b.item!.facing][1] * 0.25, b.item!.z + b.item!.height / 2) : own > wall))) return 'house';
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
