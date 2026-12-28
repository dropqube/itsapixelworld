/* Was die Figur mit den Dingen im Haus anstellt. Der Typ in der Hausdatei genügt, kein Haus braucht dafür eigene Angaben.
   Nichts hier schaltet ein echtes Gerät. */
import { tr } from './i18n';
import type { Atlas } from './art';
import type { Outfit } from './aus2d/characters';
import type { Figure } from './figure';
import { furniture } from './furniture';
import type { Life } from './life';
import { VEC, cellOf, cellPos, nearestFree, roomAt, type Model } from './model';
import { REACH, route, type Cable } from './cable';
import { FRUIT_NAME, fruitOf, ripe, type Drop, type FruitKind } from './fruit';
import { Frame, type Mesh, type V3 } from './mesh';
import { rnd } from './aus2d/draw';
import { art, person, type Pose } from './sprites';
import type { Item, ItemType, P2 } from './spec';
import { secret } from './finds';
import type { Hearths } from './hearth';
import { RIDE, playAt, rampFoot, ride, seats, slab, slideEnd, swing, swingSeat, type Part } from './play';

interface Kind { verb: string; dur: number; say?: string[]; end?: string[] }
const FOREVER = 1e9;
export const KIND: Partial<Record<ItemType, Kind>> = {
  stove: { verb: tr('Kochen'), dur: 17, say: [tr('Heute gibt es Pfannkuchen!')], end: [tr('Essen ist fertig!'), tr('Nur ein bisschen angebrannt.')] },
  fireplace: { verb: tr('Kaminfeuer'), dur: 3 }, wood_stove: { verb: tr('Ofen einheizen'), dur: 3 },
  kitchen: { verb: tr('Kochen'), dur: 17, say: [tr('Heute gibt es Pfannkuchen!')], end: [tr('Essen ist fertig!')] },
  sink: { verb: tr('Abwaschen'), dur: 10, say: [tr('Immer ich …')], end: [tr('Blitzblank.')] },
  shower: { verb: tr('Duschen'), dur: 18, say: [tr('La la laaa!'), tr('Nicht gucken!')], end: [tr('Herrlich. Wo ist das Handtuch?')] },
  bathtub: { verb: tr('Baden'), dur: FOREVER, say: [tr('Aaah. Bitte nicht stören.')] },
  toilet: { verb: tr('Zeitung lesen (WC)'), dur: 14, say: [tr('Besetzt!')], end: [tr('Hände waschen nicht vergessen.')] },
  washbasin: { verb: tr('Zähne putzen'), dur: 9, say: [tr('Schrubb, schrubb.')], end: [tr('Strahlend!')] },
  fridge: { verb: tr('Kühlschrank plündern'), dur: 6, say: [tr('Nur mal gucken …')], end: [tr('Der Pudding? Das war ich nicht.')] },
  sofa: { verb: tr('Hinsetzen'), dur: FOREVER }, armchair: { verb: tr('Hinsetzen'), dur: FOREVER }, chair: { verb: tr('Hinsetzen'), dur: FOREVER }, bench: { verb: tr('Hinsetzen'), dur: FOREVER },
  tv: { verb: tr('Fernsehen'), dur: FOREVER, say: [tr('Was läuft denn?')] },
  bed: { verb: tr('Schlafen'), dur: FOREVER, say: [tr('Gute Nacht.')] },
  desk: { verb: tr('Arbeiten'), dur: FOREVER, say: [tr('Nur noch eine Mail …')] },
  dining_table: { verb: tr('Essen'), dur: 12, say: [tr('Guten Appetit!')], end: [tr('Pappsatt.')] },
  shelf: { verb: tr('Lesen'), dur: 15, say: [tr('Das wollte ich schon immer lesen.')], end: [tr('Der Gärtner war es.')] },
  wardrobe: { verb: tr('Umziehen'), dur: 1.8, end: [tr('Steht mir, oder?')] }, coat_rack: { verb: tr('Umziehen'), dur: 1.8, end: [tr('Steht mir, oder?')] },
  washing_machine: { verb: tr('Wäsche waschen'), dur: 1.6, end: [tr('Läuft.')] }, dryer: { verb: tr('Wäsche trocknen'), dur: 1.6, end: [tr('Läuft.')] }, dishwasher: { verb: tr('Spülmaschine starten'), dur: 1.6, end: [tr('Läuft.')] },
  plant: { verb: tr('Gießen'), dur: 4, end: [tr('Wachs schön!')] }, cat: { verb: tr('Streicheln'), dur: 4.5 },
  garden_table: { verb: tr('Limo trinken'), dur: 8, say: [tr('Prost!')] }, garden_chair: { verb: tr('Hinsetzen'), dur: FOREVER }, garden_sofa: { verb: tr('Hinsetzen'), dur: FOREVER },
  lounger: { verb: tr('Sonnen'), dur: FOREVER, say: [tr('Endlich Sonne!'), tr('Weckt mich zum Abendessen.'), tr('Zehn Minuten. Höchstens.')] },
  grill: { verb: tr('Grillen'), dur: 17, say: [tr('Wer will eine Wurst?'), tr('Alle Mann zurücktreten!')], end: [tr('Essen ist fertig!'), tr('Außen schwarz, innen auch.'), tr('Einmal mit Senf, bitte.')] },
  fire_bowl: { verb: tr('Marshmallows rösten'), dur: 13, say: [tr('Jetzt wird es gemütlich.')], end: [tr('Klebt überall. Lecker!'), tr('Meiner war leider Kohle.')] }, planter: { verb: tr('Gießen'), dur: 4, end: [tr('Wachs schön!')] },
  car: { verb: tr('Auto laden'), dur: 2 }, wallbox: { verb: tr('Auto laden'), dur: 2 },
  bins: { verb: tr('Müll wegbringen'), dur: 2.2, end: [tr('Getroffen!')] }, mailbox: { verb: tr('Post holen'), dur: 3, end: [tr('Nur Werbung.'), tr('Eine Postkarte!')] },
  tree: { verb: tr('Baum schütteln'), dur: 2.2 }, birdhouse: { verb: tr('Vögel füttern'), dur: 2.5, say: [tr('Kommt, kommt!')] }, weather_station: { verb: tr('Wetter ansehen'), dur: 3.5 }, warning_light: { verb: tr('Warnungen ansehen'), dur: 2.5 },
  heat_pump: { verb: tr('Wärmepumpe loben'), dur: 3, end: [tr('Brav. Weiter so.')] }, battery: { verb: tr('Batterie ablesen'), dur: 3 }, inverter: { verb: tr('Wechselrichter ablesen'), dur: 3 }, hot_water_tank: { verb: tr('Speicher ablesen'), dur: 3 },
  ventilation: { verb: tr('Lüftung ansehen'), dur: 3 },
  shed: { verb: tr('Schuppen aufräumen'), dur: 14, say: [tr('Wo fange ich nur an …'), tr('Das dauert nur fünf Minuten.')], end: [tr('Fertig! Alles wieder drin.'), tr('So. Bis nächstes Jahr.')] }, robot_mower: { verb: tr('Mähroboter besuchen'), dur: 2.5, end: [tr('Fleißig, der Kleine.')] },
};
/** benutzbare Teile vom Spielturm */
const PARTS: Record<Part, Kind> = {
  swing: { verb: tr('Schaukeln'), dur: 17, say: [tr('Höher! Höher!'), tr('Huiii!'), tr('Schubst mich jemand an?')], end: [tr('Mir ist ganz schwindelig.'), tr('Ich bin fast geflogen!')] },
  slide: { verb: tr('Rutschen'), dur: RIDE, say: [tr('Platz da, ich komme!'), tr('Achtung, fertig …')] },
};
export const kindOf = (it: Item): Kind | undefined => (it.part ? PARTS[it.part] : KIND[it.type]);
const EAT: Kind = { verb: tr('Obst essen'), dur: 5.4 };
const SEATS = ['sofa', 'armchair', 'chair', 'bench', 'garden_chair', 'garden_sofa'], pickOne = <T>(l: T[]) => l[Math.floor(Math.random() * l.length)];
interface Act { it: Item; level: number; kind: Kind; t: number; at: V3; dir: P2; pose: Pose; seat?: Item; auto: boolean; done: boolean; spot: P2; /** was aus dem Schuppen fliegt, mit Landeplatz */ junk?: { name: string; to: P2 }[]; eat?: { kind: FruitKind; from: V3; worm: boolean }; /** Mitte des neuen Blumenflecks */ sow?: P2; /** welche Schaukel */ no?: number; /** wievielte Rutschfahrt */ round?: number }
/** was sich alle Personen teilen */
export interface Shared { all: Acts[]; machines: Map<string, { it: Item; level: number; until: number; sock: boolean }>; plugged: { w: string; c: string } | null; cable: Cable | null; victim: Acts | null; /** jemand hat das Kabel absichtlich abgezogen */ pulled?: boolean; /** Auto, das gerade nicht am Stellplatz steht */ absent?: string; /** Ausschlag der Schaukeln, sie pendeln nach */ sway?: Map<string, { amp: number; last: number }> }
const SOW: Kind = { verb: tr('Blumen säen'), dur: 8.5, say: [tr('Hier fehlt noch Farbe!'), tr('Das wird bunt.')], end: [tr('Jetzt heißt es warten.'), tr('Wachst schön!'), tr('Die Bienen werden sich freuen.')] };

export class Acts {
  cur: Act | null = null; next: { it: Item; level: number; spot: P2; auto: boolean; drop?: Drop; sow?: P2; round?: number } | null = null; private treats = 0; private dizzy = -9; outfit: Outfit | null = null; private now = 0; /** ein neuer Auftrag kam herein */ onCommand: () => void = () => {};
  get plugged() { return this.shared.plugged; } set plugged(p) { this.shared.plugged = p; this.shared.cable = null; } get pulled() { return !!this.shared.pulled; } set pulled(v) { this.shared.pulled = v; } private get cable() { return this.shared.cable; } private set cable(c) { this.shared.cable = c; } private get machines() { return this.shared.machines; }
  /** Kamine im Haus */ fires: Hearths | null = null;
  say: (t: string) => void = () => {}; /** Zimmerlicht aus: Ebene und Raum */ dark: (d: { level: number; room: number } | null) => void = () => {};
  /** Werte, die an einem Ding hängen, als Satz */ values: (id: string) => string = () => ''; /** echter Zustand eines Geräts als Satz */ device: (t: ItemType) => string = () => '';
  constructor(public m: Model, public fig: Figure, public life: Life, private shared: Shared = { all: [], machines: new Map(), plugged: null, cable: null, victim: null }) { shared.all.push(this); life.bonk = () => { const v = shared.victim ?? this; v.dizzy = v.now; v.say(tr('Aua! Volltreffer.')); }; }
  /** steht gerade nicht auf dem Boden herum: sitzt, liegt, duscht oder steckt im Schuppen */
  get away() { const a = this.cur; return !!a && (a.pose !== 'stand' && a.pose !== 'cook' && a.pose !== 'read' || !!a.junk && a.t > 1.4 && a.t < 9.4); }
  /** was die anderen gerade benutzen oder ansteuern */
  private others() { return this.shared.all.filter((a) => a !== this).flatMap((a): { it: Item; seat?: Item; at?: V3; spot: P2; level: number; away: boolean; no?: number }[] => [...(a.cur && !a.cur.eat && !a.cur.sow ? [{ ...a.cur, away: a.away }] : []), ...(a.next && !a.next.drop && !a.next.sow ? [{ ...a.next, away: false }] : [])]); }
  /** Plätze: auf dem Sofa und im Doppelbett ist Platz für zwei */
  private room4(it: Item) { return it.part === 'swing' ? 2 : (it.type === 'sofa' || it.type === 'garden_sofa' || it.type === 'bench' ? it.size[0] / 2 - 0.55 >= 0.3 : it.type === 'bed' && it.size[0] > 1.3) ? 2 : 1; }
  private full(it: Item) { return this.shared.all.length > 1 && !['tv', 'dining_table', 'garden_table', 'fire_bowl'].includes(it.type) && this.others().filter((o) => o.it.id === it.id || o.seat?.id === it.id).length >= this.room4(it); }
  /** zu einer Frucht im Gras laufen und sie essen */
  eat(d: Drop, auto = false): boolean {
    const g = this.m.ground, spot = nearestFree(this.m, g, d.at[0], d.at[1], 0.4), tree = this.m.house.outside.items.find((i) => i.type === 'tree'); if (!spot || !tree || !this.life.fruits.resting.includes(d)) return false;
    if (Math.hypot(this.fig.x - spot[0], this.fig.y - spot[1]) >= 0.12 || this.fig.level !== g || this.fig.stair) { if (!this.fig.goTo(g, spot)) return false; } this.stop(); d.claimed = true; this.next = { it: tree, level: g, spot, auto, drop: d }; return true;
  }
  private bite(n: NonNullable<Acts['next']>) {
    const d = n.drop!; this.life.fruits.take(d); const l = Math.hypot(this.fig.dx, this.fig.dy) || 1;
    this.cur = { it: n.it, level: n.level, kind: EAT, t: 0, at: [this.fig.x, this.fig.y, this.fig.z], dir: [this.fig.dx / l, this.fig.dy / l], pose: 'stand', auto: n.auto, done: false, spot: n.spot, eat: { kind: d.kind, from: [...d.at], worm: (d.kind === 'apple' || d.kind === 'plum') && Math.random() < 0.16 } };
  }
  get busy() { return !!this.cur || this.machines.size > 0; }
  /** Wo stellt man sich hin? */
  spot(it: Item, level: number): P2 | null {
    const { m } = this, v = VEC[it.facing], room = roomAt(m.levels[level].level, ...it.at), rest = this.others().filter((o) => o.level === level && !o.away), same = (k: number) => { if (room >= 0 && m.levels[level].room[k] !== room) return false; if (!rest.length) return true; const p = cellPos(m, k); return rest.every((o) => Math.hypot(o.spot[0] - p[0], o.spot[1] - p[1]) > 0.5); }, f: P2 = [it.at[0] + v[0] * (it.size[1] / 2 + 0.35), it.at[1] + v[1] * (it.size[1] / 2 + 0.35)];
    if (it.part === 'slide') return nearestFree(m, level, ...rampFoot(it.whole!), 0.4, same);
    if (it.part === 'swing') { const w = it.whole!, l = seats(w).flatMap((x) => [2.35, -0.35].map((y) => nearestFree(m, level, ...playAt(w, x, y), 0.45, same))).filter((p): p is P2 => !!p), d = (p: P2) => Math.hypot(p[0] - this.fig.x, p[1] - this.fig.y); return l.sort((a, b) => d(a) - d(b))[0] ?? null; }
    const round = ['fire_bowl', 'planter', 'parasol', 'tree', 'plant', 'cat', 'car', 'garden_table', 'dining_table', 'heat_pump', 'weather_station', 'warning_light', 'birdhouse', 'robot_mower'].includes(it.type);
    // unter dem Baum lieber auf der Seite stehen, die man sieht
    if (it.type === 'tree') { const b = this.life.side, seen = (p: P2) => { for (let t = 0.4; t < 16; t += 0.2) if (this.life.top(p[0] - b[1] * t, p[1] + b[0] * t) > 0.5 + t * 0.577) return false; return true; }; let first: P2 | null = null;
      for (const w of [0, 0.7, -0.7, 1.3, -1.3]) { const u = b[0] * Math.sin(w) - b[1] * Math.cos(w), v = b[1] * Math.sin(w) + b[0] * Math.cos(w), p = nearestFree(m, level, it.at[0] + u * 0.6, it.at[1] + v * 0.6, 0.35, same); if (p && seen(p)) return p; first ??= p; } if (first) return first; }
    return (round ? null : nearestFree(m, level, ...f, 0.8, same)) ?? nearestFree(m, level, ...it.at, 2.6, same);
  }
  /** irgendwo auf der Wiese Blumen säen. Nur im Frühling und Sommer. */
  sow(auto = false): boolean {
    const g = this.m.ground, b = this.life.side, f = this.fig; if (!this.life.warm) return false;
    for (let i = 0, paths = 0; i < 1500 && paths < 12; i++) { const c = this.life.patchSpot(i < 1000 && f.level === g ? [f.x, f.y] : null); if (!c) continue; const w = (Math.random() - 0.5) * 1.6, u: P2 = [b[0] * Math.sin(w) * 1 + b[1] * Math.cos(w), b[1] * Math.sin(w) - b[0] * Math.cos(w)], spot = nearestFree(this.m, g, c[0] + u[0] * 0.62, c[1] + u[1] * 0.62, 0.15); if (!spot || this.others().some((o) => o.level === g && Math.hypot(o.spot[0] - spot[0], o.spot[1] - spot[1]) < 0.7)) continue;
      const it = { id: 'sow', type: 'flowers', at: c, size: [0.9, 0.9], facing: 'bottom', height: 0.4, z: 0 } as unknown as Item;
      paths++; if (!f.goTo(g, spot)) continue; this.stop(); this.next = { it, level: g, spot, auto, sow: c }; return true; }
    return false;
  }
  start(it: Item, level: number, auto = false): boolean {
    if (kindOf(it) && this.full(it)) { if (auto) return false; this.say(it.part ? tr('Erst mal anstellen.') : /sofa|chair|bench/.test(it.type) ? tr('Da sitzt schon jemand.') : it.type === 'bed' ? tr('Das Bett ist belegt.') : /shower|toilet|bathtub/.test(it.type) ? tr('Besetzt! Ich warte lieber.') : tr('Da ist gerade schon jemand dran.')); return true; }
    const spot = this.spot(it, level); if (!kindOf(it) || !spot) return false;
    if (Math.hypot(this.fig.x - spot[0], this.fig.y - spot[1]) < 0.12 && this.fig.level === level && !this.fig.stair) { this.stop(); this.next = null; this.begin(it, level, spot, auto); return true; }
    if (!this.fig.goTo(level, spot)) return false; this.stop(); this.next = { it, level, spot, auto }; return true;
  }
  /** selbst angestoßene Tätigkeit ist zu Ende */ finished: (it: Item) => void = () => {};
  stop() { this.onCommand(); const a = this.cur; this.cur = null; if (this.next?.drop) this.next.drop.claimed = false; this.next = null; if (a?.pose === 'head') this.dark(null); }
  private nearest(level: number, at: P2, types: string[], max: number) { const lv = this.m.levels[level].level, room = roomAt(lv, ...at), l = [...lv.furniture, ...(level === this.m.ground ? this.m.house.outside.items : [])].filter((i) => types.includes(i.type) && roomAt(lv, ...i.at) === room && !(/sofa|chair|bench/.test(i.type) && this.full(i))), d = (i: Item) => Math.hypot(i.at[0] - at[0], i.at[1] - at[1]); return l.filter((i) => d(i) < max).sort((a, b) => d(a) - d(b))[0]; }
  /** linke oder rechte Hälfte? Sitzt dort schon jemand, dann die andere. */
  private beside(seat: Item, u: P2, want: number) { const o = this.others().find((q) => q.at && (q.seat ?? q.it).id === seat.id); return o ? -(Math.sign((o.at![0] - seat.at[0]) * u[0] + (o.at![1] - seat.at[1]) * u[1]) || 1) : Math.sign(want) || 1; }
  private begin(it0: Item, level: number, spot: P2, auto: boolean) {
    const kind = kindOf(it0)!, z0 = this.m.levels[level].level.rooms[roomAt(this.m.levels[level].level, ...it0.at)] ? this.m.levels[level].level.elevation : 0;
    let it = it0, at: V3 = [spot[0], spot[1], this.fig.z], pose: Pose = 'stand', seat: Item | undefined, dir: P2 = [it.at[0] - spot[0], it.at[1] - spot[1]];
    if (it.type === 'kitchen') { const s = this.nearest(level, it.at, ['stove'], 9); if (s) { const p = this.spot(s, level); if (p && this.start(s, level, auto)) return; } }
    if (SEATS.includes(it.type)) seat = it; else if (it.type === 'tv') seat = this.nearest(level, it.at, ['sofa', 'armchair'], 7); else if (it.type === 'dining_table' || it.type === 'desk') seat = this.nearest(level, it.at, ['chair'], it.type === 'desk' ? 1.6 : 2.2); else if (it.type === 'garden_table' || it.type === 'fire_bowl') seat = this.nearest(level, it.at, ['garden_chair', 'chair', 'bench', 'garden_sofa'], 2.2);
    if (seat) {
      const v = VEC[seat.facing], u: P2 = [v[1], -v[0]], w = Math.max(0, seat.size[0] / 2 - 0.55), free = Math.max(-w, Math.min(w, (spot[0] - seat.at[0]) * u[0] + (spot[1] - seat.at[1]) * u[1])), side = this.beside(seat, u, free), k = this.shared.all.length > 1 && w >= 0.3 ? side * w : free, fwd = /sofa|armchair/.test(seat.type) ? 0.12 : 0.02;
      at = [seat.at[0] + u[0] * k + v[0] * fwd, seat.at[1] + u[1] * k + v[1] * fwd, z0 + 0.02]; dir = ['desk', 'dining_table', 'garden_table', 'fire_bowl'].includes(it.type) ? [it.at[0] - seat.at[0], it.at[1] - seat.at[1]] : v; pose = 'sit';
    } else if (it.part) { dir = VEC[it.facing]; pose = 'sit'; }
    else if (it.type === 'lounger' && this.life.season !== 'winter') { const v = VEC[it.facing], b = it.size[1] / 2 - 0.3; at = [it.at[0] - v[0] * b, it.at[1] - v[1] * b, z0 + it.height - 0.3]; dir = v; pose = 'head'; }
    else if (it.type === 'grill') pose = 'cook';
    else if (it.type === 'toilet') { const v = VEC[it.facing]; at = [it.at[0] + v[0] * 0.12, it.at[1] + v[1] * 0.12, z0 + 0.02]; dir = v; pose = 'paper'; }
    else if (it.type === 'shower') { at = [...it.at, z0 + 0.09]; dir = VEC[it.facing]; pose = 'shower'; }
    else if (it.type === 'bathtub') { const v = VEC[it.facing], u: P2 = [v[1], -v[0]]; at = [it.at[0] - u[0] * (it.size[0] / 2 - 0.42), it.at[1] - u[1] * (it.size[0] / 2 - 0.42), z0 + it.height - 0.12]; dir = [u[0], u[1]]; pose = 'foam'; }
    else if (it.type === 'bed') { const v = VEC[it.facing], u: P2 = [v[1], -v[0]], k = it.size[0] > 1.3 ? 0.36 * this.beside(it, u, (spot[0] - it.at[0]) * u[0] + (spot[1] - it.at[1]) * u[1]) : 0, b = it.size[1] / 2 - 0.42; at = [it.at[0] - v[0] * b + u[0] * k, it.at[1] - v[1] * b + u[1] * k, z0 + 0.56]; dir = v; pose = 'head'; this.dark({ level, room: roomAt(this.m.levels[level].level, ...it.at) }); }
    else if (it.type === 'stove') pose = 'cook'; else if (it.type === 'shelf') { pose = 'read'; dir = VEC[it.facing]; }
    const l = Math.hypot(...dir) || 1; dir = [dir[0] / l, dir[1] / l]; this.fig.dx = dir[0]; this.fig.dy = dir[1];
    this.cur = { it, level, kind, t: 0, at, dir, pose, seat, auto, done: false, spot };
    const val = this.values(it.id), dev = auto ? '' : this.device(it.type); if (dev) { this.cur.kind = { ...kind, end: undefined }; this.say(dev); } else if (kind.say) this.say(pickOne(kind.say)); else if (val && ['weather_station', 'warning_light', 'battery', 'inverter', 'hot_water_tank', 'heat_pump', 'ventilation'].includes(it.type)) this.say(val);
    if (it.type === 'tv' && !auto) this.finished(it);
    if (it.type === 'tree') { this.shared.victim = this; this.treats = 0; const n = this.life.shake(it, this.now, [at[0], at[1], at[2] + 1.62]), k = fruitOf(this.m, it), s = this.life.season; this.cur.kind = { ...kind, dur: n ? 3 : 2.6, end: n ? undefined : [s === 'winter' ? tr('Brrr! Alles in den Kragen.') : !k ? tr('Nur Blätter.') : s === 'spring' ? tr('Erst Blüten. Obst gibt es im Sommer.') : !ripe(k, s) ? tr('Die Kirschen haben schon die Amseln geholt.') : tr('Alles geerntet. Das wächst wieder nach.')] }; } if (it.type === 'birdhouse') this.life.feedBirds(it.at, it.z + it.height);
    if (it.type === 'shed') this.unpack(this.cur);
    if (it.type === 'lounger' && this.life.season === 'winter') { this.cur.kind = { ...kind, dur: 2.6 }; this.say(tr('Sonnen? Bei dem Schnee? Brrr!')); }
    if (it.part === 'swing') { const o = this.others().filter((q) => q.it.id === it.id && q.no !== undefined).map((q) => q.no), want = this.kid ? 0 : 1; this.cur.no = o.includes(want) ? 1 - want : want; if (!want && this.cur.no === 1) this.say(tr('Ich nehme die Große!')); if (want && !this.cur.no) this.say(tr('Hups, ganz schön eng im Korb.')); }
    if (it.part === 'slide') { if (!nearestFree(this.m, level, ...slideEnd(it.whole!), 0.6)) { this.cur.kind = { verb: '', dur: 2, end: [tr('Unten an der Rutsche steht etwas im Weg.')] }; this.cur.pose = 'stand'; } else if (!this.kid && Math.random() < 0.4) this.say(tr('Hoffentlich passe ich da durch.')); }
    if (this.life.wx.rain > 0.15 && !auto && (it.type === 'lounger' || it.type === 'grill' || it.type === 'fire_bowl' || it.type === 'garden_table')) { this.cur.kind = { ...kind, dur: 2.6, end: undefined }; this.say(it.type === 'lounger' ? tr('Sonnen? Es regnet doch!') : it.type === 'garden_table' ? tr('Bei dem Regen? Da wird die Limo dünn.') : tr('Bei Regen geht das Feuer aus.')); }
    if (it.type === 'cat' && !auto) secret((s) => { s.cat++; });
    if (it.type === 'cat') this.say(Math.random() < 0.7 ? tr('Schnurrr.') : tr('Pff. Dafür stehe ich nicht auf.'));
  }
  /** Schuppen: freie Landeplätze vor der Tür suchen. Kommt man nicht an die Tür, wird nur geseufzt. */
  private unpack(a: Act) {
    const it = a.it, v = VEC[it.facing], u: P2 = [v[1], -v[0]], b = it.size[1] / 2, P = (x: number, y: number): P2 => [it.at[0] + u[0] * x + v[0] * (b + y), it.at[1] + u[1] * x + v[1] * (b + y)], door = P(0, 0.4);
    if (Math.hypot(a.spot[0] - door[0], a.spot[1] - door[1]) > 0.75) { a.kind = { ...a.kind, dur: 2.5, end: [tr('Die Tür ist zugestellt. Pech gehabt.')] }; return; }
    a.junk = []; const F = this.life.fruits; for (const name of ['ball', 'can', 'boot', 'gnome', 'pot']) for (let i = 0; i < 30; i++) { const to = P((Math.random() - 0.5) * 3, 0.55 + Math.random() * 1.5); if (!F.lies(...to) || [0.25, 0.5, 0.75].some((t) => !F.lies(door[0] + (to[0] - door[0]) * t, door[1] + (to[1] - door[1]) * t)) || Math.hypot(to[0] - a.spot[0], to[1] - a.spot[1]) < 0.35 || a.junk.some((j) => Math.hypot(j.to[0] - to[0], j.to[1] - to[1]) < 0.4)) continue; a.junk.push({ name, to }); break; }
  }
  /** weicht gerade jemandem aus, der Auftrag wartet so lange */ waiting = false;
  private scatter(n: NonNullable<Acts['next']>) {
    const f = this.fig, c = n.sow!, l = Math.hypot(c[0] - f.x, c[1] - f.y) || 1, dir: P2 = [(c[0] - f.x) / l, (c[1] - f.y) / l]; f.dx = dir[0]; f.dy = dir[1];
    this.cur = { it: n.it, level: n.level, kind: SOW, t: 0, at: [f.x, f.y, f.z], dir, pose: 'stand', auto: n.auto, done: false, spot: n.spot, sow: c }; this.say(pickOne(SOW.say!));
  }
  private get kid() { return /boy|girl/.test(this.fig.look.kind); }
  private machine(id: string) { return this.machines.get(id); }
  update(dt: number, time: number) {
    this.now = time; const f = this.fig;
    if (this.shared.all[0] === this) for (const [k, w] of this.machines) if (time > w.until) { if (w.sock || w.it.type !== 'washing_machine') this.machines.delete(k); else { w.sock = true; w.until = time + 7; this.say(tr('Fertig! Eine Socke fehlt. Wie immer.')); } }
    if (this.next && !this.waiting && !f.moving && !f.legs.length && !f.stair) { const n = this.next; this.next = null; if (n.drop && (f.level !== n.level || Math.hypot(f.x - n.spot[0], f.y - n.spot[1]) >= 0.35)) n.drop.claimed = false; else if (n.drop) this.bite(n); else if (n.sow) { if (Math.hypot(f.x - n.spot[0], f.y - n.spot[1]) < 0.35) this.scatter(n); } else if (f.level === n.level && Math.hypot(f.x - n.spot[0], f.y - n.spot[1]) < 0.35) { this.begin(n.it, n.level, n.spot, n.auto); if (this.cur && n.round) (this.cur as Act).round = n.round; } }
    const a = this.cur; if (!a) return; if (f.legs.length || f.stair || Math.hypot(f.x - a.spot[0], f.y - a.spot[1]) > 0.4) { this.stop(); return; }
    a.t += dt;
    if (!a.done && a.t > 0.9 && /wardrobe|coat_rack/.test(a.it.type)) { a.done = true; const l: Outfit[] = ['mild', 'sommer', 'winter']; this.outfit = l[(l.indexOf(this.outfit ?? 'mild') + 1) % 3]; }
    if (a.junk) { if (!a.done && a.t > 5.6) { a.done = true; this.say(pickOne([tr('Ach, DA ist der!'), tr('Wem gehört denn das?'), tr('Hatschi! Ist das staubig.')])); } if (a.t > 9.4) a.dir = VEC[a.it.facing]; }
    if (a.sow && !a.done && a.t > 1.6) { a.done = true; this.life.sow(a.sow); }
    if (a.eat && a.eat.worm && !a.done && a.t > 2.2) { a.done = true; this.say(tr('Huch, da wohnt schon jemand!')); }
    if (a.t < a.kind.dur) return;
    if (a.it.type === 'tree' && (a.eat || !a.kind.end)) { // nach dem Schütteln eine Frucht holen, manchmal noch eine
      const [one, many] = a.eat ? FRUIT_NAME[a.eat.kind] : FRUIT_NAME[fruitOf(this.m, a.it) ?? 'apple'], left = this.life.fruits.resting.filter((d) => Math.hypot(d.at[0] - f.x, d.at[1] - f.y) < 3).sort((p, q) => Math.hypot(p.at[0] - f.x, p.at[1] - f.y) - Math.hypot(q.at[0] - f.x, q.at[1] - f.y)), more = !a.eat || (++this.treats < 3 && Math.random() < 0.5);
      const auto = a.auto, was = a.eat; this.stop(); const go = more && left.some((d) => this.eat(d, auto)); this.say(!was ? (go ? pickOne([tr`Oh, ${many}!`, tr('Mmh, die sehen gut aus.')]) : tr('Da komme ich nicht dran.')) : go ? (was.kind === 'apple' ? tr('Einer geht noch.') : tr('Eine geht noch.')) : was.worm ? tr('Den Rest darf der Wurm behalten.') : pickOne([tr`Lecker, so ${was.kind === 'apple' ? tr('ein') : tr('eine')} ${one}!`, tr('Schmeckt nach Sommer.'), tr('Direkt vom Baum schmeckt es am besten.')])); return;
    }
    if (/washing_machine|dryer|dishwasher/.test(a.it.type) && !this.machine(a.it.id)) this.machines.set(a.it.id, { it: a.it, level: a.level, until: time + 9, sock: false });
    if (a.it.part === 'slide' && a.pose === 'sit') { // unten aufstehen und gleich noch einmal, höchstens dreimal
      const p = nearestFree(this.m, a.level, ...slideEnd(a.it.whole!), 0.6), v = VEC[a.it.facing], n = a.round ?? 1; if (p) { f.x = p[0]; f.y = p[1]; f.z = f.floor(); f.dx = v[0]; f.dy = v[1]; } this.stop();
      if (n < 3 && this.start(a.it, a.level, a.auto) && this.next) { (this.next as NonNullable<Acts['next']>).round = n + 1; this.say(pickOne([tr('Nochmal!'), tr('Und gleich wieder hoch!')])); } else this.say(pickOne([tr('Das reicht. Mir brennt der Hosenboden.'), tr('Rutschen macht hungrig.')])); return;
    }
    if ((a.it.type === 'fireplace' || a.it.type === 'wood_stove') && this.fires) { const on = a.auto || this.fires.toggle(a.it.id), it = a.it, auto = a.auto; this.stop(); this.say(on ? pickOne([tr('Jetzt wird es gemütlich.'), tr('Knister, knister.')]) : tr('Aus. Die Glut lasse ich ausgehen.')); if (!auto) this.finished(it); return; }
    let end = a.kind.end ? pickOne(a.kind.end) : ''; if (a.it.type === 'car' || a.it.type === 'wallbox') end = this.plug(a.it);
    const { it, auto } = a; this.stop(); if (end) this.say(end); if (!auto) this.finished(it);
  }
  private things(t: ItemType) { return [...this.m.house.outside.items, ...this.m.levels[this.m.ground].level.furniture].filter((i) => i.type === t && i.id !== this.shared.absent); }
  set absent(id: string | undefined) { this.shared.absent = id; }
  /** zu Beginn hängt das Auto schon am Kabel, wenn die Wallbox in der Nähe ist */
  plugIn() { const all = this.things('wallbox').flatMap((w) => this.things('car').map((c) => route(this.m, w, c))).filter((r) => r !== null).sort((a, b) => a.length - b.length)[0]; if (all && all.length <= 15) { this.plugged = { w: all.w.id, c: all.c.id }; this.cable = all; } }
  /** unsichtbar, weil im Schuppen */ get hidden() { const a = this.cur; return !!a?.junk && a.t > 1.4 && a.t < 9.4; }
  /** an- oder abstecken. Gibt zurück, was die Figur dazu sagt. */
  private plug(it: Item): string {
    if (this.plugged && (this.plugged.w === it.id || this.plugged.c === it.id)) { this.plugged = null; this.pulled = true; return tr('Abgesteckt.'); }
    const car = it.type === 'car', other = this.things(car ? 'wallbox' : 'car'); if (!other.length && this.shared.absent) return tr('Das Auto ist unterwegs.'); if (!other.length) return car ? tr('Brumm! Und wo ist die Wallbox?') : tr('Und wo ist das Auto?');
    const best = other.map((o) => (car ? route(this.m, o, it) : route(this.m, it, o))).filter((r) => r !== null).sort((a, b) => a.length - b.length)[0];
    if (!best) return tr('Da komme ich mit dem Kabel nicht hin.'); if (best.length > REACH) return tr`So lang ist das Kabel nicht. Das wären ${Math.round(best.length)} Meter.`;
    this.plugged = { w: best.w.id, c: best.c.id }; this.cable = best; this.pulled = false; return best.length > 12 ? tr('Steckt. Puh, ist das Kabel lang!') : tr('Steckt. Volle Ladung!');
  }
  /** Kabelweg, nach einer Änderung am Haus neu gesucht */
  private line(): Cable | null {
    if (!this.plugged) return null; if (this.cable) return this.cable; const { w, c } = this.plugged, a = this.things('wallbox').find((i) => i.id === w), b = this.things('car').find((i) => i.id === c), r = a && b ? route(this.m, a, b) : null;
    if (!r || r.length > REACH) { this.plugged = null; return null; } return (this.cable = r);
  }

  /** Winkel einer Schaukel. step = einmal je Bild den Schwung nachführen */
  private angle(it: Item, k: number, time: number, step = false) {
    const all = (this.shared.sway ??= new Map()), key = `${it.id}:${k}`, s = all.get(key) ?? { amp: 0, last: time }; all.set(key, s);
    if (step) { const dt = Math.max(0, Math.min(0.2, time - s.last)), a = this.shared.all.map((p) => p.cur).find((c) => c?.it.part === 'swing' && c.it.whole!.id === it.id && c.no === k), want = a && a.t < a.kind.dur - 2.5 ? 0.6 : 0; s.amp += (want - s.amp) * Math.min(1, dt * (want ? 0.35 : a ? 1 : 0.5)); if (s.amp < 0.01) s.amp = 0; s.last = time; }
    return Math.sin(time * 2.47 + k * 1.9) * s.amp;
  }

  /** laufende Maschinen und das Ladekabel, für alle gemeinsam */
  props(q: Mesh, atlas: Atlas, time: number, soc: number, shown: (level: number) => boolean, running: { it: Item; level: number }[] = []) {
    const S = (at: V3, n: string) => q.sprite(at, art(atlas, n, 0), false, 0.3);
    for (const w of [...this.machines.values(), ...running.filter((r) => !this.machines.has(r.it.id)).map((r) => ({ ...r, sock: false }))]) if (shown(w.level)) {
      const z = this.m.levels[w.level].level.elevation, k = Math.floor(time * 16), v = VEC[w.it.facing]; q.level = w.level;
      if (!w.sock) furniture(q, { ...w.it, at: [w.it.at[0] + ((k % 3) - 1) * 0.012 + v[0] * 0.02, w.it.at[1] + ((k % 2) - 0.5) * 0.024 + v[1] * 0.02], size: [w.it.size[0] + 0.05, w.it.size[1] + 0.05], height: w.it.height + 0.02 + (k % 2) * 0.03 }, z, { atlas, soc, seed: 0, bare: false });
      else S([w.it.at[0] + v[0] * 0.55, w.it.at[1] + v[1] * 0.55, z], 'sock');
    }
    if (shown(this.m.ground)) for (const it of this.things('play_tower')) { q.level = this.m.ground; for (const k of [0, 1]) swing(q, it, 0, k, this.angle(it, k, time, true), this.life.season === 'winter'); }
    const line = shown(this.m.ground) ? this.line() : null;
    if (line) { q.level = this.m.ground; q.newObj(); const z0 = this.m.levels[this.m.ground].level.elevation; line.points.forEach(([x, y, z], i) => { const lit = (i - Math.floor(time * 9)) % 8 === 0, up = this.m.levels[this.m.ground].room[cellOf(this.m, x, y)] >= 0 ? z0 : 0; new Frame(q, x, y, z + up).box(-0.045, -0.045, 0, 0.09, 0.09, 0.07, lit ? { c: '#2be3a7', e: 1 } : i === line.points.length - 1 ? '#e8edf8' : '#22283c'); }); }
  }
  /** zeichnet Zubehör in q und die Figur in g; false = die Figur steht ganz normal da */
  draw(q: Mesh, g: Mesh, atlas: Atlas, c: number, s: number, time: number, outfit: Outfit, shown: (level: number) => boolean): boolean {
    const h = { figure: this.fig.look }, S = (at: V3, n: string, k = 0, bias = 0.3, flip = false) => q.sprite(at, art(atlas, n, k), flip, bias, /zzz|note|heart|spark/.test(n) ? 1 : 0);
    const a = this.cur; if (!a) return false; if (!shown(a.level)) return true;
    const rx = a.dir[0] * c + a.dir[1] * s, ry = -a.dir[0] * s + a.dir[1] * c, away = ry < -0.25, flip = rx < 0, t = a.t, it = a.it, z0 = a.at[2], floor = this.m.levels[a.level].level.elevation, P = (pose: Pose, k = 0, at: V3 = a.at, bias = 0.18) => { /* wer sitzt oder duscht, den darf Lehne oder Stange einfach verdecken, ohne Umriss */ const t = pose === 'shower' || (away && (pose === 'sit' || pose === 'paper')) ? q : g; t.level = a.level; t.sprite(at, person(atlas, h.figure, pose, away, outfit, k), flip, bias); }, side = flip ? -1 : 1;
    q.level = a.level; const blink = time % 4.2 < 0.14 ? 1 : 0, up = (n: string, x: number, y: number, z: number, rise: number, speed: number, count: number, kinds: number, sway = 0.12, bias = 0.35) => { for (let i = 0; i < count; i++) { const u = (t * speed + i / count) % 1, k = Math.floor(t * speed + i / count); if (t * speed + i / count < 1 && i) continue; S([x + Math.sin(t * 2 + i * 2) * sway, y + Math.cos(t * 1.7 + i) * sway, z + u * rise], n, (k + i) % kinds, bias); } };
    // seitlich auf dem Schirm versetzen, damit Pfanne und Kanne neben der Figur liegen
    const beside = (d: number, z: number): V3 => [a.at[0] + c * d * side, a.at[1] + s * d * side, z], quad = this.m.levels[a.level].level;
    if (time - this.dizzy < 1.8) for (let i = 0; i < 4; i++) { const w = time * 5 + i * 1.57; S([a.at[0] + Math.cos(w) * 0.27, a.at[1] + Math.sin(w) * 0.27, z0 + 1.72], 'star', i % 2, 0.35 + Math.sin(w) * 0.1); }
    if (a.sow) { // säen, gießen, staunen
      const hand = beside(0.24, z0 + 0.95), m = a.sow; P('stand', blink);
      if (t < 3.4) { for (let i = 0; i < 9; i++) { const u = (t * 1.3 + i / 9) % 1, k = Math.floor(t * 1.3 + i / 9), w = rnd(i, k) * 6.28, r = Math.sqrt(rnd(k, i + 3)) * 0.42; if (t * 1.3 + i / 9 < 1 && i) continue; S([hand[0] + (m[0] + Math.cos(w) * r - hand[0]) * u, hand[1] + (m[1] + Math.sin(w) * r - hand[1]) * u, hand[2] * (1 - u * u) + Math.sin(u * Math.PI) * 0.3], 'seed', i % 3, 0.4); } S(hand, 'seedbag', 0, 0.5, flip); }
      else if (t < 7) { S(beside(0.3, z0 + 0.85), 'can', 0, 0.5, flip); for (let i = 0; i < 10; i++) { const u = (t * 1.8 + i / 10) % 1, w = i * 2.4, r = 0.1 + (i % 4) * 0.1; S([hand[0] + (m[0] + Math.cos(w) * r - hand[0]) * u, hand[1] + (m[1] + Math.sin(w) * r - hand[1]) * u, 0.9 * (1 - u * u)], 'drop', 0, 0.4); } }
      else up('heart', a.at[0], a.at[1], z0 + 1.65, 0.7, 0.5, 2, 1);
      return true;
    }
    if (a.eat) { // aufheben, dreimal abbeißen, Rest wegwerfen
      const e = a.eat, hand = beside(0.2, z0 + 1.02), up1 = Math.min(1, t / 0.7), chew = t > 0.9 && t < 4.4 && t % 1.15 > 0.8, m2 = beside(0.12, z0 + 1.14), stage = t < 1.9 ? 0 : t < 3.05 ? 1 : t < 4.2 ? 2 : 3; P('stand', chew ? 1 : blink);
      if (t < 4.6) S(up1 < 1 ? [e.from[0] + (hand[0] - e.from[0]) * up1, e.from[1] + (hand[1] - e.from[1]) * up1, hand[2] * up1] : chew ? m2 : hand, e.kind, stage, 0.5, flip);
      else if (e.kind !== 'cherry') { const u = Math.min(1, (t - 4.6) / 0.7); S([hand[0] + c * side * u * 0.9, hand[1] + s * side * u * 0.9, hand[2] * (1 - u * u) + Math.sin(u * Math.PI) * 0.5], e.kind, 3, 0.4, u > 0.5); }
      if (chew) for (let i = 0; i < 3; i++) S(beside(0.18 + i * 0.05, z0 + 1.1 - ((t * 2 + i / 3) % 1) * 0.5), 'pip', 0, 0.45);
      if (e.kind === 'cherry' && t > 1.9) for (let i = 0; i < 3; i++) { const u = (t - 2.1 - i * 1.1) / 0.7; if (u > 0 && u < 1) S(beside(0.15 + u * 1.2, z0 + 1.15 * (1 - u * u) + Math.sin(u * Math.PI) * 0.35), 'pip', 0, 0.4); }
      if (e.worm && t > 2.1 && t < 4.6) S([hand[0], hand[1], hand[2] + 0.26], 'worm', Math.floor(t * 4) % 2, 0.6); else if (t > 3) up('heart', a.at[0], a.at[1], z0 + 1.65, 0.7, 0.5, 2, 1);
      return true;
    }
    if (it.part === 'swing') { const w = this.angle(it.whole!, a.no ?? 1, time), p = swingSeat(it.whole!, a.no ?? 1, w, floor); P('sit', blink, [p[0], p[1], p[2] - 0.43], away ? 0.12 : 0.4); if (t > 6 && t < a.kind.dur - 2.5) up('note', p[0], p[1], p[2] + 1, 0.8, 0.35, 2, 3, 0.3, 0.6); return true; }
    if (it.part === 'slide' && a.pose === 'sit') {
      const w = ride(it.whole!, t), x = w.dir[0] * c + w.dir[1] * s, y = -w.dir[0] * s + w.dir[1] * c, back = y < -0.25, climb = t > 0.4 && t < 3.2, k = !w.sit && climb ? Math.floor(t * 7) % 2 : blink;
      g.level = a.level; g.sprite([w.at[0], w.at[1], floor + w.at[2]], person(atlas, h.figure, w.sit ? 'sit' : 'stand', back, outfit, k), x < 0, w.sit ? 0.5 : 0.4);
      if (t > 4 && t < 5.1) for (let i = 0; i < 3; i++) S([w.at[0] - w.dir[0] * 0.25 * (i + 1), w.at[1] - w.dir[1] * 0.25 * (i + 1), w.at[2] + 0.9 + i * 0.12], 'steam', i, 0.3); if (t > 5) up('star', w.at[0], w.at[1], w.at[2] + 0.3, 0.7, 0.9, 3, 2, 0.35); return true;
    }
    switch (it.type) {
      case 'grill': {
        const n = Math.floor(t / 1.9), u = (t % 1.9) / 1.9, top = floor + it.height * 0.66, done = t < 5 ? 0 : t < 13.5 ? 1 : 2; P('cook', blink); S([it.at[0], it.at[1], floor], 'grill', 1, 0.32);
        for (let i = 0; i < 4; i++) { const fly = n > 0 && n % 4 === i && u < 0.6 ? Math.sin((u / 0.6) * Math.PI) * 0.6 : 0, o = (i - 1.5) * 0.12; S([it.at[0] + c * o, it.at[1] + s * o, top + fly + (i % 2) * 0.05], 'sausage', done, 0.6, fly > 0.3); }
        up('steam', it.at[0], it.at[1], top + 0.15, 1.3, 0.4, 5, 3, 0.18); if (t > 9 && t < 10.2) { S([it.at[0], it.at[1], top - 0.05], 'flame', Math.floor(t * 9) % 3, 0.7); if (!a.done) { a.done = true; this.say(tr('Huch! Stichflamme!')); } } break;
      }
      case 'fire_bowl': {
        P(a.pose, blink, a.at, away ? 0.12 : 0.5); S([it.at[0], it.at[1], floor], 'firebowl', 1, 0.2); S([it.at[0], it.at[1], floor + 0.28], 'flame', Math.floor(time * 8) % 3, 0.35); up('spark', it.at[0], it.at[1], floor + 0.7, 1.1, 0.6, 3, 1, 0.15);
        const l = Math.hypot(it.at[0] - a.at[0], it.at[1] - a.at[1]) || 1, r0 = Math.max(0.2, l - 0.3) / l, k = t < 4 ? 0 : t < 9 ? 1 : 2; if (t < 11.5) S([a.at[0] + (it.at[0] - a.at[0]) * r0, a.at[1] + (it.at[1] - a.at[1]) * r0, floor + 0.85 + Math.sin(t * 2) * 0.03], 'mallow', k, 0.55, (it.at[0] - a.at[0]) * c + (it.at[1] - a.at[1]) * s > 0); if (k === 2 && t < 10.6) { S([a.at[0] + (it.at[0] - a.at[0]) * r0, a.at[1] + (it.at[1] - a.at[1]) * r0, floor + 0.95], 'flame', Math.floor(t * 9) % 3, 0.6); if (!a.done) { a.done = true; this.say(tr('Oh nein, er brennt!')); } } break;
      }
      case 'lounger': {
        if (a.pose !== 'head') { P('stand', blink); break; } const v = a.dir, B = -it.size[1] / 2, br = Math.sin(t * 1.4) > 0 ? 0.02 : 0, f = new Frame(q, it.at[0], it.at[1], floor, v[1], -v[0]); P('head', 1, a.at, 0.35); S([a.at[0], a.at[1], a.at[2] + 0.36], 'shades', 0, 0.6, flip);
        q.newObj(); slab(f, -0.22, 0.22, [[B + 0.26, it.height - 0.1 + br, it.height - 0.2], [B + 0.6, 0.56 + br, 0.4], [-B - 0.32, 0.5, 0.4]], ['fabric', '#ff7a9c'], '#c8486c'); for (const y of [0.05, 0.4]) slab(f, -0.225, 0.225, [[y, 0.545 + br * 0.5, 0.4], [y + 0.12, 0.54 + br * 0.5, 0.4]], '#fff4d8', '#d8c8a8'); q.newObj(); for (const x of [-0.14, 0.04]) f.box(x, -B - 0.32, 0.4, 0.1, 0.09, 0.15, '#f6caa6');
        const w = t % 5; if (t > 4) for (let i = 0; i < 3; i++) if (w > i * 0.7) S([a.at[0], a.at[1], a.at[2] + 0.75 + i * 0.28], 'zzz', i % 3, 0.6); break;
      }
      case 'stove': {
        P('cook', blink); const top = floor + it.height, n = Math.floor(t / 2.4), u = (t % 2.4) / 2.4, stick = n % 4 === 2, roof = floor + quad.height - 0.12; let z = top + 0.08, k = 0;
        const x = it.at[0], y = it.at[1]; S([x, y, top + (u < 0.12 ? 0.06 : 0)], 'pan', 0, 0.45, flip);
        if (stick) { if (u < 0.18) z = top + 0.1 + (roof - top - 0.1) * (u / 0.18); else if (u < 0.78) { z = roof; k = 2; } else z = roof - (roof - top - 0.1) * ((u - 0.78) / 0.22) ** 2; if (u > 0.2 && u < 0.26 && !a.done) { a.done = true; this.say(tr('Ups. Der klebt.')); } } else if (u < 0.7) { const w = u / 0.7; z = top + 0.1 + Math.sin(w * Math.PI) * 0.95; k = Math.floor(t * 9) % 2; }
        S([x, y, z], 'pancake', k, 0.55); up('steam', x, y, top + 0.2, 0.8, 0.5, 3, 3); break;
      }
      case 'shower': P('shower', Math.floor(t * 5) % 8, a.at, 0.3); if (!/boy|girl/.test(h.figure.kind)) { const y = 0.5 + Math.sin(t * 2.3) * 0.05, x = Math.sin(t * 3.1) * 0.06; S([a.at[0] + c * x, a.at[1] + s * x, z0 + y], 'censor', 0, 0.45); S([a.at[0] + c * (x + Math.sin(t * 0.9) * 0.45), a.at[1] + s * (x + Math.sin(t * 0.9) * 0.45), z0 + y + 0.44], 'duckling', 0, 0.5, Math.cos(t * 0.9) < 0); } for (let i = 0; i < 9; i++) { const u = (t * 1.7 + i * 0.23) % 1; S([a.at[0] + Math.sin(i * 2.4) * 0.3, a.at[1] + Math.cos(i * 3.1) * 0.3, floor + it.height - 0.15 - u * (it.height - 0.3)], 'drop', 0, 0.4); }
        up('steam', a.at[0], a.at[1], floor + 1.3, 1.2, 0.35, 5, 3, 0.35); up('note', a.at[0], a.at[1], floor + 1.7, 1, 0.4, 2, 3, 0.4, 0.6); S([it.at[0] + VEC[it.facing][0] * (it.size[1] / 2 + 0.25), it.at[1] + VEC[it.facing][1] * (it.size[1] / 2 + 0.25), floor + Math.abs(Math.sin(t * 5)) * 0.06], 'duckling', 0, 0.2); break;
      case 'bathtub': { const b = Math.sin(t * 1.3) > 0 ? 0.03 : 0; P('foam', blink, [a.at[0], a.at[1], z0 + b], 0.3); S([it.at[0] + a.dir[0] * (0.15 + Math.sin(t * 0.5) * 0.25), it.at[1] + a.dir[1] * (0.15 + Math.sin(t * 0.5) * 0.25), floor + it.height + b], 'duckling', 0, 0.3); up('soapbubble', it.at[0], it.at[1], floor + it.height, 1.4, 0.3, 7, 3, 0.4); break; }
      case 'toilet': P('paper', blink + (Math.floor(t) % 3 === 0 ? 2 : 0), a.at, away ? 0.12 : 0.5); break;
      case 'bed': {
        const v = a.dir, u: P2 = [v[1], -v[0]], br = Math.sin(t * 1.5) > 0 ? 0.03 : 0, len = it.size[1] - 0.95, y0 = -it.size[1] / 2 + 0.66, k = (a.at[0] - it.at[0]) * u[0] + (a.at[1] - it.at[1]) * u[1]; P('head', 1, a.at, 0.12);
        const f = new Frame(q, it.at[0], it.at[1], floor, v[1], -v[0]); q.newObj(); f.box(k - 0.25, y0, 0.5, 0.5, len, 0.16 + br, { all: '#c85a7c', top: ['fabric', '#e07a9a'] }); f.box(k - 0.3, y0 - 0.12, 0.5, 0.6, 0.14, 0.14 + br, '#f6f0e4');
        const w = t % 4.6; for (let i = 0; i < 4; i++) if (w > i * 0.6) S([a.at[0], a.at[1], z0 + 0.55 + i * 0.3 + Math.sin(t * 2 + i) * 0.03], 'zzz', i % 3, 0.6); break;
      }
      case 'garden_chair': case 'garden_sofa': case 'tv': case 'sofa': case 'armchair': case 'chair': case 'bench': case 'dining_table': case 'desk': case 'garden_table': {
        P(a.pose, blink, a.at, away ? 0.12 : 0.5);
        const tv = it.type === 'tv' ? it : a.seat && /sofa|armchair/.test(a.seat.type) ? this.nearest(a.level, a.seat.at, ['tv'], 7) : undefined; if (tv) this.screen(q, tv, floor, time);
        if (it.type === 'desk') { if (Math.floor(t * 5) % 3 === 0) S([it.at[0], it.at[1], floor + 1.3], 'spark', 0, 0.4); } if (it.type === 'dining_table') up('steam', it.at[0], it.at[1], floor + 0.85, 0.7, 0.5, 3, 3); if (it.type === 'garden_table' && t % 3 < 0.6) S(beside(0.3, z0 + 1.2), 'spark', 0, 0.4); break;
      }
      case 'shelf': P('read', blink); break;
      case 'fridge': { P('stand', blink, a.at, 0.45); const v = VEC[it.facing], f = new Frame(q, it.at[0], it.at[1], floor, v[1], -v[0]), w = it.size[0], d = it.size[1]; q.newObj(); f.box(-w / 2 + 0.05, d / 2 + 0.005, 0.12, w - 0.1, 0.02, it.height - 0.24, { c: '#fff4c8', e: 1 }); for (const [x, y, k] of [[-0.18, 0.4, '#e8486a'], [0.02, 0.9, '#2fa86a'], [-0.14, 1.3, '#f2b84a']] as const) f.box(x, d / 2 + 0.02, y, 0.14, 0.02, 0.16, k); q.newObj(); f.box(w / 2 - 0.02, d / 2, 0.06, 0.05, w * 0.95, it.height - 0.1, { all: '#e8eef8', left: '#fff8e0' }); break; }
      case 'washbasin': case 'sink': P('stand', blink); up('soapbubble', it.at[0], it.at[1], floor + it.height, 0.8, 0.45, 5, 3, 0.2); if (it.type === 'washbasin') S(beside(0.12, z0 + 1.28 + (Math.floor(t * 8) % 2) * 0.04), 'spark', 0, 0.4); break;
      case 'wardrobe': case 'coat_rack': P('stand', blink); for (let i = 0; i < 7; i++) S([a.at[0] + Math.sin(i * 2 + t * 5) * 0.4, a.at[1] + Math.cos(i * 1.7 + t * 4) * 0.4, z0 + 0.2 + ((i * 0.27 + t) % 1.6)], i % 2 ? 'steam' : 'spark', i % 2 ? i % 3 : 0, 0.5); break;
      case 'plant': case 'planter': P('stand', blink); S(beside(0.42, z0 + 1), 'can', 0, 0.4, !flip); for (let i = 0; i < 4; i++) S(beside(0.72, z0 + 1 - ((t * 1.6 + i / 4) % 1) * 0.6), 'drop', 0, 0.4); break;
      case 'cat': P('stand', blink); up('heart', it.at[0], it.at[1], floor + 0.45, 0.9, 0.5, 3, 1, 0.12); break;
      case 'bins': { P('stand', blink); const u = Math.min(1, Math.max(0, (t - 0.4) / 0.9)); if (u < 1) S([a.at[0] + (it.at[0] - a.at[0]) * u, a.at[1] + (it.at[1] - a.at[1]) * u, 0.9 + Math.sin(u * Math.PI) * 1.1 + u * 0.2], 'bag', 0, 0.4); else S([it.at[0], it.at[1], it.height + 0.2], 'spark', 0, 0.5); break; }
      case 'mailbox': P('stand', blink); S([it.at[0], it.at[1], it.height + Math.min(0.5, t * 0.4)], 'letter', 0, 0.4); break;
      case 'tree': P('stand', 0, [a.at[0] + (t < 1.4 ? Math.sin(t * 22) * 0.03 : 0), a.at[1], z0]); break;
      case 'birdhouse': P('stand', blink); for (let i = 0; i < 5; i++) S([a.at[0] + (it.at[0] - a.at[0]) * ((t * 0.9 + i / 5) % 1), a.at[1] + (it.at[1] - a.at[1]) * ((t * 0.9 + i / 5) % 1), 1 + Math.sin(((t * 0.9 + i / 5) % 1) * Math.PI) * 0.6], 'leaf', 2, 0.4); break;
      case 'shed': {
        if (!a.junk) { P('stand', blink); break; }
        // 0 Tür auf, 0,7 hinein, ab 1,8 rumpelt es und Sachen fliegen heraus, 9,4 wieder heraus, 10,6 fliegt alles zurück, 13 Tür zu
        const v = VEC[it.facing], f = new Frame(q, it.at[0], it.at[1], 0, v[1], -v[0]), D = it.size[1] / 2, H = it.height * 0.72 * 0.92, ease = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
        const bang = t > 13.2 ? 0 : ease(t / 0.6) - ease((t - 12.7) / 0.35), th = bang * 1.9, hinge = f.p(0.45, D + 0.035, 0), dx = f.dir(-Math.cos(th), Math.sin(th));
        q.newObj(); f.box(-0.45, D + 0.031, 0, 0.9, 0.004, H, '#1c1420'); q.newObj(); new Frame(q, hinge[0], hinge[1], 0, dx[0], dx[1]).box(0, -0.02, 0, 0.9, 0.04, H, { all: '#8a5a40', front: { d: 'door' }, back: { d: 'door' } });
        const inn = f.p(0, D + 0.06, 0), out = a.at, step = ease((t - 0.7) / 0.9) - ease((t - 9.4) / 0.8), hop = Math.abs(Math.sin(t * 9)) * 0.04;
        if (step < 0.97) P('stand', step > 0.02 ? 0 : blink, [out[0] + (inn[0] - out[0]) * step, out[1] + (inn[1] - out[1]) * step, step > 0.02 ? hop : 0], 0.3);
        const busy = t > 1.8 && t < 9.2, puff = busy ? Math.max(0, Math.sin(t * 5.2)) : 0;
        if (busy) { for (let i = 0; i < 4; i++) { const w = (t * 0.8 + i / 4) % 1, p = f.p((rnd(i, Math.floor(t * 0.8 + i / 4)) - 0.5) * 0.7, D + 0.1 + w * 0.6, 0.1 + w * 1.1); S(p, 'steam', Math.floor(w * 3), 0.4); } if (puff > 0.8) { S(f.p(-0.5, 0, it.height + 0.05), 'star', Math.floor(t * 8) % 2, 0.6); S(f.p(0.4, 0.2, it.height + 0.2), 'steam', 1, 0.6); } if (Math.floor(t / 1.6) % 2 && t % 2.3 > 0.12) for (const x of [-0.09, 0.07]) f.box(x, D + 0.038, 1.12, 0.06, 0.004, 0.07, { c: '#ffffff', e: 1 }); }
        a.junk.forEach((j, i) => {
          const go = 2.2 + i * 1.25, back = 10.6 + i * 0.32, fly = Math.max(0, Math.min(1, (t - go) / 0.75)), home = Math.max(0, Math.min(1, (t - back) / 0.55)); if (!fly || home === 1) return;
          const o = f.p(0, D + 0.1, 0.8), s1 = (t - go - 0.75) / 0.35, bounce = s1 > 0 && s1 < 1 ? Math.sin(s1 * Math.PI) * 0.18 : 0, k = home ? 1 - home : fly, z = home ? Math.sin(home * Math.PI) * 0.9 + 0.5 * home : 0.8 * (1 - fly) + Math.sin(fly * Math.PI) * 0.9 + bounce;
          S([o[0] + (j.to[0] - o[0]) * k, o[1] + (j.to[1] - o[1]) * k, z], j.name, /gnome|can/.test(j.name) ? 0 : (fly < 1 || home) ? Math.floor(t * 9) % 2 : 0, 0.3, i % 2 > 0);
        }); break;
      }
      case 'heat_pump': P('stand', blink); up('heart', it.at[0], it.at[1], it.height + 0.1, 0.9, 0.5, 3, 1); break;
      default: P('stand', blink);
    }
    return true;
  }
  /** buntes Fernsehbild */
  private screen(q: Mesh, tv: Item, floor: number, time: number) {
    const v = VEC[tv.facing], f = new Frame(q, tv.at[0], tv.at[1], floor + tv.z, v[1], -v[0]), h = tv.height, w = Math.min(tv.size[0] * 0.78, (h - 0.45) * 1.75) - 0.08, H = h - 0.6, k = Math.floor(time * 1.4), C = ['#4a8ae0', '#e8486a', '#f2c14e', '#2fa86a', '#b48cff', '#f4f7ff'], e = (x: number, z: number, a: number, b: number, c: string, y = 0.036) => f.box(x, y, z, a, 0.008, b, { c, e: 1 });
    q.newObj(); e(-w / 2, 0.54, w, H, C[k % 6]); e(-w / 2, 0.54, w, H * 0.35, C[(k * 2 + 3) % 6], 0.042); e(-w / 2 + ((time * 0.4) % 1) * (w - 0.2), 0.54 + H * 0.25, 0.2, H * 0.4, C[(k + 4) % 6], 0.048);
  }
  /** Licht, das nur nachts zu sehen ist */
  glow(time: number): number[] {
    const a = this.cur, l: number[] = []; if (!a) return l; const z = this.m.levels[a.level].level.elevation, v = VEC[a.it.facing];
    if (a.it.type === 'fridge') l.push(a.at[0] - v[0] * 0.1, a.at[1] - v[1] * 0.1, z + 1.3, 34, 1, 0.95, 0.7, 0.8);
    if (a.it.type === 'fire_bowl' || a.it.type === 'grill') l.push(a.it.at[0], a.it.at[1], z + 0.6, 44 + Math.sin(time * 11) * 4, 1, 0.55, 0.2, 0.75);
    const tv = a.it.type === 'tv' ? a.it : a.seat && /sofa|armchair/.test(a.seat.type) ? this.nearest(a.level, a.seat.at, ['tv'], 7) : undefined; if (tv) { const k = Math.floor(time * 1.4) % 3, w = VEC[tv.facing]; l.push(tv.at[0] + w[0] * 0.5, tv.at[1] + w[1] * 0.5, z + 0.9, 46, [0.4, 1, 0.6][k], [0.6, 0.5, 1][k], [1, 0.6, 0.6][k], 0.4); }
    return l;
  }
}
