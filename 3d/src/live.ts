/* Verbindung zu Home Assistant. Geschaltet werden hier nur Lampen, und nur auf einen Klick des Nutzers (toggle).
   Heizung, Warmwasser, Lüftung und Heizkurve schalten die eingeblendeten 2D-Fenster, dort mit Sperre.
   Anmeldung und Zuordnung stammen aus der 2D-Version im selben Ordner (gleiche Adresse, also gleicher Browser-Speicher). */
import { pickHouse, type Stored } from './cloud';
import { locale, tr } from './i18n';
import { LAMP_ID } from './lamps';
import { snowCover } from './weather';
import { Auth, createConnection, subscribeEntities, ERR_INVALID_AUTH, type AuthData, type Connection, type HassEntities, type HassEntity } from 'home-assistant-js-websocket';
import { roomAt } from './model';
import type { House, Value } from './spec';
import { BIN_KINDS, binName, detectBinKind, type BinKind } from './aus2d/bins';

const TOKENS = 'ipwAuth', CONFIG = 'ipwConfig', CONFIG_KEY = 'itsapixelworld', HOUSE_KEY = 'itsapixelworld3d', LIFE_KEY = 'itsapixelworld3d-life';
/** file: ohne Server geöffnet · login: in 2D nicht angemeldet · other: 2D ist mit einer anderen Adresse verbunden */
export type Status = 'file' | 'login' | 'other' | 'wait' | 'live' | 'lost' | 'retry';
export interface Reading { x: number | string | null; unit: string; note?: string }
export interface Setup { entities: Record<string, string>; invertGrid: boolean; invertBattery: boolean; binKinds: Record<string, BinKind>; pet: 'cat' | 'dog' | 'both'; showNames: boolean; carName: string; people: { key: string; kind: string; hair: string }[] }
export interface Choice { id: string; name: string; area: string; state: string }

/* ---------- Einheiten ---------- */
const TABLES: Record<string, number>[] = [
  { W: 1, kW: 1e3, MW: 1e6 }, { Wh: 1, kWh: 1e3, MWh: 1e6 }, { 'km/h': 1, 'm/s': 3.6, mph: 1.609344, kn: 1.852, 'ft/s': 1.09728 },
  { mm: 1, cm: 10, in: 25.4 }, { 'mm/h': 1, 'in/h': 25.4 },
];
const toC = (n: number, u: string) => (u === '°F' ? (n - 32) / 1.8 : u === 'K' ? n - 273.15 : n), TEMP = ['°C', '°F', 'K'];
/** rechnet in die Einheit des Schilds um; passt sie nicht dazu, bleibt die der Entität stehen */
export function convert(n: number, from: string, to: string): { x: number; unit: string } {
  if (from === to) return { x: n, unit: to };
  if (TEMP.includes(from) && TEMP.includes(to)) { const c = toC(n, from); return { x: to === '°F' ? c * 1.8 + 32 : to === 'K' ? c + 273.15 : c, unit: to }; }
  const t = TABLES.find((q) => from in q && to in q); return t ? { x: (n * t[from]) / t[to], unit: to } : { x: n, unit: from };
}

/* ---------- Einrichtung der 2D-Version lesen ---------- */
const ID = /^[a-z0-9_]+\.[a-z0-9_]+$/, KIND = ['classic', 'man', 'woman', 'boy', 'girl'], HAIRS = ['brown', 'black', 'blond', 'red', 'grey'];
export function readSetup(raw: unknown): Setup | null {
  const r = raw as { version?: unknown; entities?: Record<string, unknown>; options?: Record<string, unknown> } | null;
  if (!r || typeof r !== 'object' || r.version !== 1 || !r.entities || typeof r.entities !== 'object') return null;
  const out: Setup = { entities: {}, invertGrid: r.options?.invertGrid === true, invertBattery: r.options?.invertBattery === true, binKinds: {}, pet: r.options?.pet === 'dog' || r.options?.pet === 'both' ? r.options.pet : 'cat', showNames: r.options?.showNames === true, carName: typeof r.options?.carName === 'string' ? r.options.carName.slice(0, 40) : '', people: [] };
  for (const [n, k] of Object.entries((r.options?.binKinds ?? {}) as Record<string, unknown>).slice(0, 40)) if (n !== '__proto__' && BIN_KINDS.includes(k as BinKind)) out.binKinds[n] = k as BinKind;
  for (const [k, v] of Object.entries(r.entities)) if (/^\w+$/.test(k) && typeof v === 'string' && ID.test(v)) out.entities[k] = v;
  const looks = Array.isArray(r.options?.people) ? (r.options!.people as { kind?: string; hair?: string }[]) : [];
  ['me', 'p2', 'p3', 'p4', 'p5', 'p6'].forEach((k, i) => { if (!out.entities[k]) return; const l = looks[i]; out.people.push({ key: k, kind: KIND.includes(l?.kind ?? '') ? l.kind! : 'classic', hair: HAIRS.includes(l?.hair ?? '') ? l.hair! : 'brown' }); });
  return out;
}
const parse = (key: string): unknown => { try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return null; } };

/** Welche Felder der 2D-Einrichtung zu einem Schild gehören. [] = 2D hat dafür kein Feld. */
export function fields(v: Value, h: House): string[] {
  switch (v.kind) {
    case 'pv': return ['pv'];
    case 'batt': return v.unit === '%' ? ['soc'] : ['batteryPower', 'chg', 'dis'];
    case 'grid': return ['gridPower', 'imp', 'exp'];
    case 'home': return ['pv', 'gridPower', 'imp', 'exp', 'batteryPower', 'chg', 'dis'];
    case 'wp': return /^k?W$/.test(v.unit) ? ['wp'] : [];
    case 'dhw': return ['dhw', 'water'];
    case 'car': return v.unit === '%' ? ['carSoc'] : /^k?W$/.test(v.unit) ? ['car'] : [];
    case 'vent': return v.unit === '%' || !v.unit ? ['fan'] : v.unit === 'ppm' ? ['ventCo2'] : [];
    case 'temp': return ['tout', 'weather'];
    case 'wind': return ['wsWind', 'wind', 'weather'];
    case 'wind_dir': return ['wsDir', 'wdir', 'weather'];
    case 'rain': return v.unit === 'mm/h' ? ['wsRate', 'rain'] : v.unit === 'mm' ? ['wsRainDay'] : []; // „rain“ ist in 2D die Regenrate, keine Tagesmenge
    case 'room': return useOf(v, h) === 'living' ? ['living'] : [];
    default: return [];
  }
}
function useOf(v: Value, h: House): string {
  for (const l of h.levels) { const r = l.rooms.find((q) => q.id === v.at); if (r) return r.use; const f = l.furniture.find((q) => q.id === v.at); if (f) return l.rooms[roomAt(l, ...f.at)]?.use ?? ''; }
  return '';
}

export class Live {
  status: Status = 'file'; states: HassEntities = {}; setup: Setup | null = null; /** letzte Werte */ at = 0;
  /** in Home Assistant abgelegte Hausdatei, die hier gilt */ house: Stored | null = null; /** die gemeinsame, falls es eine gibt */ common: Stored | null = null; /** im Benutzer liegt noch ein früherer, anderer Stand als der gemeinsame */ older = false; /** Administrator? */ admin = false; /** Home Assistant kann für alle Benutzer speichern */ able = false; /** dort hat sich Haus oder „Leben“ geändert */ onStored: () => void = () => {};
  private conn: Connection | null = null; private temp = '°C'; private stop = false; private wait = 0; private areas = new Map<string, string>(); private plan = new Map<string, string>(); private planOf: House | null = null;
  /** Standort des Hauses aus Home Assistant, nur für den Sonnenstand; wird nirgends gespeichert */ place: { lat: number; lon: number } | null = null;
  onChange: (first: boolean) => void = () => {};
  get on() { return this.at > 0 && (this.status === 'live' || this.status === 'lost' || this.status === 'retry'); }
  private set(s: Status) { if (s !== this.status) { this.status = s; this.onChange(false); } }

  async start() {
    this.stop = false; if (!/^https?:$/.test(location.protocol)) return this.set('file');
    const data = parse(TOKENS) as AuthData | null; if (!data?.access_token || !data.hassUrl) return this.set('login');
    try { if (new URL(data.hassUrl).origin !== location.origin) return this.set('other'); } catch { return this.set('login'); }
    this.set(this.at ? 'retry' : 'wait');
    // Erneuerte Anmeldung zurückschreiben, aber nur, wenn sich inzwischen niemand in 2D abgemeldet hat. Gelöscht wird hier nie etwas.
    const auth = new Auth(data, (d) => { if (d && (parse(TOKENS) as AuthData | null)?.refresh_token === data.refresh_token) localStorage.setItem(TOKENS, JSON.stringify(d)); });
    let c: Connection; try { c = await createConnection({ auth, setupRetry: 0 }); } catch (e) { if (e === ERR_INVALID_AUTH) return this.set('login'); this.set('retry'); this.wait = Math.min(60, this.wait * 2 || 5); if (!this.stop) setTimeout(() => { if (!this.stop && !this.conn) void this.start(); }, this.wait * 1000); return; }
    if (this.stop) { c.close(); return; } this.wait = 0; this.conn = c;
    c.addEventListener('disconnected', () => this.set('lost')); c.addEventListener('ready', () => { this.set('live'); void this.refresh(); });
    c.addEventListener('reconnect-error', (_, e) => { if (e === ERR_INVALID_AUTH) { this.end(); this.set('login'); } });
    await this.refresh(true); this.watch(c); void this.loadBins(); void this.loadSnow(); if (!this.binTimer) this.binTimer = window.setInterval(() => { void this.loadBins(); void this.loadSnow(); }, 30 * 60_000); let queued = false;
    subscribeEntities(c, (all) => { this.states = all; const first = !this.at; this.at = Date.now(); if (first) { this.status = 'live'; this.onChange(true); return; } if (queued) return; queued = true; setTimeout(() => { queued = false; if (this.conn === c) this.onChange(false); }, 500); });
  }
  end() { this.stop = true; this.conn?.close(); this.conn = null; this.at = 0; this.states = {}; this.bins = []; this.snow = null; }
  /** Beispielwerte zeigen */
  pause() { this.end(); this.set(/^https?:$/.test(location.protocol) ? 'login' : 'file'); }
  private ask<T>(m: { type: string; [k: string]: unknown }, or: T): Promise<T> { return this.conn ? this.conn.sendMessagePromise<T>(m).catch(() => or) : Promise.resolve(or); }
  /** Einrichtung neu lesen: zuerst aus dem Benutzer in Home Assistant, sonst aus dem Browser-Speicher der 2D-Version */
  async refresh(all = false) {
    const [mine, every, core] = await Promise.all([this.ask<{ value?: unknown }>({ type: 'frontend/get_user_data', key: CONFIG_KEY }, {}), this.ask<{ value?: unknown }>({ type: 'frontend/get_system_data', key: CONFIG_KEY }, {}), all ? this.ask<{ unit_system?: { temperature?: string }; latitude?: number; longitude?: number }>({ type: 'get_config' }, {}) : null]);
    // dieselbe Reihenfolge wie in 2D: ausdrücklich eigene, gemeinsame, sonstige eigene
    const own = readSetup(mine.value), s = ((mine.value as { personal?: unknown } | null | undefined)?.personal === true ? own : null) ?? readSetup(every.value) ?? own ?? readSetup(parse(CONFIG)); const changed = JSON.stringify(s) !== JSON.stringify(this.setup); this.setup = s; this.planOf = null;
    if (typeof core?.latitude === 'number' && typeof core.longitude === 'number') this.place = { lat: core.latitude, lon: core.longitude };
    if (core?.unit_system?.temperature) this.temp = core.unit_system.temperature;
    if (changed && this.at) { this.onChange(false); void this.loadBins(); void this.loadSnow(); }
  }
  /** Ablage im angemeldeten Benutzer lesen (dort liegt auch die 2D-Einrichtung). Wirft, wenn Home Assistant nicht antwortet: „nichts da“ und „weiß nicht“ sind zweierlei. */
  private async stored(key: string, kind: 'user' | 'system' = 'user'): Promise<Record<string, unknown> | null> { if (!this.conn) throw new Error('offline'); const r = await this.conn.sendMessagePromise<{ value?: unknown }>({ type: `frontend/get_${kind}_data`, key }), v = r?.value; return v && typeof v === 'object' ? (v as Record<string, unknown>) : null; }
  async readHouse(): Promise<Stored | null> {
    // Ältere Fassungen von Home Assistant kennen den gemeinsamen Ort nicht. Jeder andere Fehler heißt „weiß nicht“ und bricht ab.
    const [user, system, me] = await Promise.all([this.stored(HOUSE_KEY), this.stored(HOUSE_KEY, 'system').then((v) => { this.able = true; return v; }, (e: { code?: unknown }) => { if (e?.code !== 'unknown_command') throw e; this.able = false; return null; }), this.ask<{ is_admin?: boolean }>({ type: 'auth/current_user' }, {})]);
    this.admin = me.is_admin === true; const r = pickHouse(user, system); this.common = r.all; this.older = r.older; return (this.house = r.house);
  }
  /** darf dieser Benutzer für alle speichern? */ get forAll() { return this.admin && this.able; } /** darf er den Stand ändern, der hier gilt? */ get write() { return !this.house?.shared || this.forAll; }
  async readLife(): Promise<{ at: number; prefs: unknown } | null> { const v = await this.stored(LIFE_KEY); return v ? { at: typeof v.at === 'number' ? v.at : 0, prefs: v.prefs } : null; }
  async keepLife(at: number, prefs: unknown) { await this.conn?.sendMessagePromise({ type: 'frontend/set_user_data', key: LIFE_KEY, value: { version: 1, at, prefs } }); }
  /** Änderungen von anderen Geräten sofort hören. Ältere Fassungen von Home Assistant kennen das nicht, dort hilft das Nachsehen beim Öffnen und alle zehn Minuten. */
  private watch(c: Connection) { const on = (kind: 'user' | 'system', key: string, f: () => void) => void c.subscribeMessage(() => { if (this.conn === c) f(); }, { type: `frontend/subscribe_${kind}_data`, key }).catch(() => {}); on('user', HOUSE_KEY, () => this.onStored()); on('system', HOUSE_KEY, () => this.onStored()); on('user', LIFE_KEY, () => this.onStored()); on('user', CONFIG_KEY, () => void this.refresh()); on('system', CONFIG_KEY, () => void this.refresh()); }
  /** all = für alle Benutzer, own = ausdrücklich nur für diesen, user = für diesen, bis es ein gemeinsames gibt. text null löscht dort. */
  async keepHouse(text: string | null, to: 'all' | 'own' | 'user'): Promise<boolean> {
    if (!this.conn) return false; const c = this.conn, put = (kind: 'user' | 'system', value: unknown) => c.sendMessagePromise({ type: `frontend/set_${kind}_data`, key: HOUSE_KEY, value }), value = text === null ? null : { version: 1, auto: true, text };
    try {
      // erst nach dem Schreiben für alle verschwindet das eigene, sonst käme es nach einem späteren Löschen als alter Stand wieder
      if (to === 'all') { await put('system', value); if (value) await put('user', null); } else await put('user', value && { ...value, own: to === 'own' });
      const s: Stored | null = text === null ? null : { text, auto: true, shared: to === 'all', own: to === 'own' }; if (to === 'all') this.common = s; this.older = false; this.house = s ?? (to === 'all' ? null : this.common); return true;
    } catch { return false; }
  }

  /* ---------- Werte ---------- */
  private state(id: string | undefined): HassEntity | null { const s = id ? this.states[id] : undefined; return s && s.state !== 'unavailable' && s.state !== 'unknown' ? s : null; }
  private num(k: string, base: string): number | null { const s = this.state(this.setup?.entities[k]), n = parseFloat(s?.state ?? ''); if (!s || !Number.isFinite(n)) return null; const u = String(s.attributes.unit_of_measurement ?? base), c = convert(n, u, base); return c.unit === base ? c.x : null; }
  private attr(k: string, a: string): number | null { const n = this.state(this.setup?.entities[k])?.attributes[a]; return typeof n === 'number' ? n : null; }
  private has(k: string) { return !!this.setup?.entities[k]; }
  /** Leistung mit Vorzeichen, wie in 2D: Netz + = Bezug, Batterie + = Entladen. null = verknüpft, aber ohne Messwert */
  private signed(one: string, plus: string, minus: string, invert: boolean): number | null | undefined {
    if (this.has(plus) || this.has(minus)) { const a = this.has(plus) ? this.num(plus, 'W') : 0, b = this.has(minus) ? this.num(minus, 'W') : 0; return a === null || b === null ? null : a - b; }
    if (!this.has(one)) return undefined; const n = this.num(one, 'W'); return n === null ? null : invert ? -n : n;
  }
  private grid() { return this.signed('gridPower', 'imp', 'exp', !!this.setup?.invertGrid); }
  private battery() { return this.signed('batteryPower', 'dis', 'chg', !!this.setup?.invertBattery); }

  /** Woher ein Schild seinen Wert bekommt: eigene Entität, Felder der 2D-Einrichtung oder nichts */
  source(v: Value, h: House): { own?: string; from2d?: string[]; twice?: boolean } {
    if (v.entity) return { own: v.entity }; if (this.planOf !== h) { this.planOf = h; this.plan.clear(); const n = new Map<string, number>(), key = (q: Value) => `${q.kind}|${fields(q, h).join()}`; for (const q of h.values) if (!q.entity) n.set(key(q), (n.get(key(q)) ?? 0) + 1); for (const q of h.values) this.plan.set(q.id, (n.get(key(q)) ?? 0) > 1 ? 'twice' : ''); }
    const f = fields(v, h).filter((k) => this.has(k)); if (!f.length || (v.kind === 'home' && !f.some((k) => /^(gridPower|imp|exp)$/.test(k)))) return {};
    return this.plan.get(v.id) === 'twice' ? { twice: true } : { from2d: f };
  }
  /** undefined = nicht verknüpft, x null = verknüpft, aber gerade ohne Wert */
  read(v: Value, h: House): Reading | undefined {
    const s = this.source(v, h), to = v.unit, fit = (n: number | null, base: string): Reading => (n === null ? { x: null, unit: to } : convert(n, base, to || base));
    if (s.own) return this.direct(s.own, to); if (!s.from2d) return undefined; const first = <T>(...l: (T | null)[]) => l.find((q) => q !== null) ?? null;
    switch (v.kind) {
      case 'pv': return fit(this.num('pv', 'W'), 'W');
      case 'wp': return fit(this.num('wp', 'W'), 'W');
      case 'batt': { if (to === '%') return fit(this.num('soc', '%'), '%'); const b = this.battery() ?? null; return { ...fit(b === null ? null : Math.abs(b), 'W'), note: b ? (b > 0 ? tr('entlädt') : tr('lädt')) : '' }; }
      case 'grid': { const g = this.grid() ?? null; return { ...fit(g === null ? null : Math.abs(g), 'W'), note: g ? (g > 0 ? tr('Bezug') : tr('Einspeisung')) : '' }; }
      case 'home': { const g = this.grid(), b = this.battery(), p = this.has('pv') ? this.num('pv', 'W') : 0; return fit(typeof g !== 'number' || b === null || p === null ? null : Math.max(0, p + g + (b ?? 0)), 'W'); }
      case 'dhw': return fit(first(this.num('dhw', '°C'), this.warm('water', 'current_temperature')), '°C');
      case 'car': return to === '%' ? fit(this.num('carSoc', '%'), '%') : fit(this.num('car', 'W'), 'W');
      case 'vent': if (to === 'ppm') return fit(this.num('ventCo2', 'ppm'), 'ppm'); return this.direct(this.setup!.entities.fan, to);
      case 'temp': return fit(first(this.num('tout', '°C'), this.warm('weather', 'temperature')), '°C');
      case 'wind': { const w = this.attr('weather', 'wind_speed'), u = this.state(this.setup!.entities.weather)?.attributes.wind_speed_unit ?? 'km/h'; return fit(first(this.num('wsWind', 'km/h'), this.num('wind', 'km/h'), w === null ? null : convert(w, u, 'km/h').x), 'km/h'); }
      case 'wind_dir': return fit(first(this.num('wsDir', '°'), this.num('wdir', '°'), this.attr('weather', 'wind_bearing')), '°');
      case 'rain': return to === 'mm/h' ? fit(first(this.num('wsRate', 'mm/h'), this.num('rain', 'mm/h')), 'mm/h') : fit(this.num('wsRainDay', 'mm'), 'mm');
      case 'room': return fit(this.num('living', '°C'), '°C');
    }
    return undefined;
  }
  /** Klimageräte und Wetterdienste nennen Temperaturen als Attribut, ohne eigene Einheit */
  private warm(k: string, a: string) { const n = this.attr(k, a), u = this.state(this.setup?.entities[k])?.attributes.temperature_unit; return n === null ? null : toC(n, typeof u === 'string' ? u : this.temp); }
  private direct(id: string, to: string): Reading {
    const s = this.state(id); if (!s) return { x: null, unit: to }; const d = id.split('.')[0], a = s.attributes;
    if (d === 'climate' || d === 'water_heater' || d === 'weather') { const n = d === 'weather' ? a.temperature : a.current_temperature; return typeof n === 'number' ? convert(n, d === 'weather' ? a.temperature_unit ?? this.temp : this.temp, to) : { x: null, unit: to }; }
    if (d === 'fan' && to === '%') return { x: s.state === 'off' ? 0 : typeof a.percentage === 'number' ? a.percentage : tr('an'), unit: typeof a.percentage === 'number' || s.state === 'off' ? '%' : '' };
    if (s.state === 'on' || s.state === 'off') return { x: s.state === 'on' ? tr('an') : tr('aus'), unit: '' };
    const u = String(a.unit_of_measurement ?? ''), n = Number(s.state); return s.state.trim() && Number.isFinite(n) ? convert(n, u, to) : { x: s.state.slice(0, 40), unit: '' };
  }
  /** null = in 2D nicht verknüpft oder gerade unbekannt */
  get plugged(): boolean | null { const s = this.state(this.setup?.entities.carPlug)?.state; return s === 'on' ? true : s === 'off' ? false : null; }
  /** zuletzt bekannter Aufenthalt, überbrückt kurze Aussetzer wie in 2D */ private seen = new Map<string, { home: boolean; at: number }>();
  /** nur „home“ zählt als daheim. null = nicht verknüpft oder länger unbekannt */
  private atHome(k: string): boolean | null {
    const id = this.setup?.entities[k]; if (!id) return null; const s = this.state(id)?.state; if (s) { this.seen.set(id, { home: s === 'home', at: Date.now() }); return s === 'home'; }
    const l = this.seen.get(id); return l && Date.now() - l.at < 6e5 ? l.home : null;
  }
  /** Wer wohnt hier laut 2D? null = dort ist niemand verknüpft */
  family(): { key: string; kind: string; hair: string; name: string; home: boolean }[] | null { const l = this.setup?.people ?? []; return l.length ? l.map((p) => ({ ...p, name: this.name(p.key) ?? '', home: this.atHome(p.key) === true })) : null; }
  /** Steht das Auto daheim? Regel wie in 2D: Standort, sonst Ladekabel, sonst ja */
  get carHome(): boolean { return this.atHome('carTracker') ?? (this.has('carPlug') ? this.plugged !== false : true); }
  get dark(): boolean | null { const s = this.states['sun.sun']?.state; return s === 'below_horizon' ? true : s === 'above_horizon' ? false : null; }

  /* ---------- Warnungen, Tonnen, Fakten für Warnleuchte und Tafel ---------- */
  /** Wetterwarnungen, die wichtigste zuerst (Attribute des DWD-Sensors, wie in src/data/dwd.ts der 2D-Version). null = in 2D nicht verknüpft */
  warnings(): Warning[] | null {
    if (!this.has('dwdWarning') && !this.has('dwdAdvance')) return null; const now = Date.now();
    const read = (k: string, advance: boolean) => { const a = this.states[this.setup?.entities[k] ?? '']?.attributes as Record<string, unknown> | undefined, time = (v: unknown) => { const t = Date.parse(String(v)); return Number.isFinite(t) ? t : null; };
      return Array.from({ length: Math.min(20, Number(a?.warning_count) || 0) }, (_, i): Warning => { const g = (q: string) => a![`warning_${i + 1}_${q}`]; return { level: Math.max(1, Math.min(4, Number(g('level')) || 1)), advance, title: String(g('headline') || g('name') || tr('Warnung')), end: time(g('end')) }; }); };
    return [...read('dwdWarning', false), ...read('dwdAdvance', true)].filter((w) => w.end === null || w.end > now).sort((a, b) => +a.advance - +b.advance || b.level - a.level);
  }
  private binTimer = 0; /** Abholtermine: Name ohne Zusatz, Art, Tag (JJJJ-MM-TT) */ bins: Bin[] = [];
  /** Kalender nur lesen, über die Schnittstelle der Kalenderansicht von Home Assistant */
  /** Liegt laut Verlauf Schnee? null = kein Verlauf vorhanden. at = Zeitpunkt der Abfrage */
  snow: { lies: boolean; at: number } | null = null;
  /** Schneefall und Tauwetter der letzten zehn Tage aus dem Verlauf von Home Assistant, nur lesend */
  private async loadSnow() {
    const id = this.setup?.entities.weather, out = this.setup?.entities.tout, now = Date.now(), start = new Date(now - 10 * 864e5).toISOString(); if (!id || !this.conn) { this.snow = null; return; }
    const [h, s] = await Promise.all([
      this.ask<Record<string, { s: string; a?: Record<string, unknown>; lu: number }[]> | null>({ type: 'history/history_during_period', start_time: start, entity_ids: [id], minimal_response: false, no_attributes: false, significant_changes_only: false }, null),
      out ? this.ask<Record<string, { start: number; mean?: number | null }[]>>({ type: 'recorder/statistics_during_period', start_time: start, statistic_ids: [out], period: 'hour', types: ['mean'], units: { temperature: '°C' } }, {}) : Promise.resolve({} as Record<string, { start: number; mean?: number | null }[]>),
    ]);
    const l = h?.[id]; if (!Array.isArray(l) || !l.length) { this.snow = null; return; } let a: Record<string, unknown> = {};
    const past = l.map((p) => { a = p.a ?? a; const t = a.temperature === null || a.temperature === undefined || a.temperature === '' ? NaN : Number(a.temperature), c = convert(t, String(a.temperature_unit ?? '°C'), '°C'); return { at: p.lu * 1000, cond: String(p.s), temp: Number.isFinite(c.x) ? c.x : null }; });
    this.snow = { lies: snowCover(past, (out && Array.isArray(s?.[out]) ? s[out] : []).flatMap((p) => (typeof p.mean === 'number' ? [{ at: Number(new Date(p.start)), temp: p.mean }] : [])), now), at: now }; this.onChange(false);
  }
  private async loadBins() {
    const id = this.setup?.entities.cal, auth = this.conn?.options.auth; if (!id || !auth) { this.bins = []; return; }
    try { if (auth.expired) await auth.refreshAccessToken(); const d = new Date(), q = new URLSearchParams({ start: new Date(d.getFullYear(), d.getMonth(), d.getDate()).toISOString(), end: new Date(+d + 45 * 864e5).toISOString() }), r = await fetch(`/api/calendars/${id}?${q}`, { headers: { authorization: `Bearer ${auth.accessToken}` } }); if (!r.ok) return;
      const l = (await r.json()) as { summary?: string; start?: { date?: string; dateTime?: string } }[]; this.bins = l.map((e) => { const name = binName(e.summary ?? ''); return { name, kind: Object.hasOwn(this.setup!.binKinds, name) ? this.setup!.binKinds[name] : detectBinKind(name), day: String(e.start?.date ?? e.start?.dateTime ?? '').slice(0, 10) }; }).filter((b) => b.name && b.day).sort((a, b) => a.day.localeCompare(b.day)); this.onChange(false); } catch { /* bleibt beim Bisherigen */ }
  }
  /** je Name die nächste Abholung, höchstens fünf wie in 2D */
  get nextBins(): Bin[] { const seen = new Set<string>(); return this.bins.filter((b) => b.day >= dayOf(0) && !seen.has(b.name) && seen.add(b.name)).slice(0, 5); }
  /** Temperatur oder Wind aus der Wetter-Entität, wenn kein eigener Sensor verknüpft ist */
  weatherAttr(k: 'temperature' | 'wind_speed'): number | null { const n = this.attr('weather', k), to = k === 'temperature' ? '°C' : 'km/h'; if (n === null) return null; const c = convert(n, String(this.states[this.setup?.entities.weather ?? '']?.attributes[k + '_unit'] ?? to), to); return c.unit === to ? c.x : null; }
  linked(k: string) { return this.has(k); }
  /** Lampe an? null = nicht erreichbar */
  lit(id: string): boolean | null { const s = this.state(id)?.state; return s === 'on' ? true : s === 'off' ? false : null; }
  title(id: string) { return String(this.states[id]?.attributes.friendly_name ?? ''); }
  /** Lampe umschalten. Gibt '' zurück oder den Grund, warum es nicht ging. */
  async toggle(id: string): Promise<string> {
    if (!LAMP_ID.test(id) || !this.conn || this.status !== 'live') return tr('keine Verbindung');
    try { await this.conn.sendMessagePromise({ type: 'call_service', domain: 'homeassistant', service: 'toggle', service_data: {}, target: { entity_id: id } }); return ''; } catch (e) { return String((e as { message?: string }).message ?? tr('unbekannter Fehler')).slice(0, 200); }
  }
  /** Entitäten, die sich als Lampe eignen */
  lampChoices(): Choice[] { return Object.values(this.states).filter((s) => LAMP_ID.test(s.entity_id)).map((s) => ({ id: s.entity_id, name: String(s.attributes.friendly_name ?? s.entity_id), area: this.areas.get(s.entity_id) ?? '', state: s.state === 'on' ? tr('an') : s.state === 'off' ? tr('aus') : '–' })).sort((a, b) => Number(!a.id.startsWith('light.')) - Number(!b.id.startsWith('light.')) || a.name.localeCompare(b.name, locale)); }
  /** Soll-Temperatur von Heizung oder Warmwasser in °C, null = verknüpft, aber ohne Wert */
  target(k: 'heat' | 'water') { return this.warm(k, 'temperature'); }
  /** Zahl eines 2D-Felds in der gewünschten Einheit */
  number(k: string, base: string) { return this.num(k, base); }
  text(k: string): string | null { return this.state(this.setup?.entities[k])?.state ?? null; }
  name(k: string): string { return String(this.states[this.setup?.entities[k] ?? '']?.attributes.friendly_name ?? ''); }
  get battWatt() { return this.battery(); }

  /* ---------- Auswahl für Schilder, die 2D nicht kennt ---------- */
  async loadAreas() {
    if (this.areas.size) return; type R = { entity_id: string; area_id?: string | null; device_id?: string | null };
    const [e, d, a] = await Promise.all([this.ask<R[]>({ type: 'config/entity_registry/list' }, []), this.ask<{ id: string; area_id?: string | null }[]>({ type: 'config/device_registry/list' }, []), this.ask<{ area_id: string; name: string }[]>({ type: 'config/area_registry/list' }, [])]);
    const names = new Map(a.map((q) => [q.area_id, q.name])), dev = new Map(d.map((q) => [q.id, q.area_id])); for (const q of e) { const n = names.get(q.area_id ?? dev.get(q.device_id ?? '') ?? ''); if (n) this.areas.set(q.entity_id, n); }
  }
  /** Entitäten, deren Einheit zum Schild passt */
  choices(v: Value): Choice[] {
    const unit = v.unit, same = (u: string) => u === unit || (TEMP.includes(u) && TEMP.includes(unit)) || TABLES.some((t) => u in t && unit in t);
    return Object.values(this.states).filter((s) => { const d = s.entity_id.split('.')[0], u = s.attributes.unit_of_measurement; if (d === 'climate' || d === 'water_heater') return unit === '°C' || unit === '°F'; if (d === 'fan') return v.kind === 'vent'; if (d === 'binary_sensor') return !unit; return (d === 'sensor' || d === 'input_number' || d === 'number') && (unit ? typeof u === 'string' && same(u) : true); })
      .map((s) => ({ id: s.entity_id, name: String(s.attributes.friendly_name ?? s.entity_id), area: this.areas.get(s.entity_id) ?? '', state: `${s.state} ${s.attributes.unit_of_measurement ?? ''}`.trim() })).sort((a, b) => a.name.localeCompare(b.name, 'de'));
  }
}
export interface Warning { level: number; advance: boolean; title: string; end: number | null }
export interface Bin { name: string; kind: BinKind; day: string }
export const LEVELS = ['', tr('Wetterwarnung'), tr('Markantes Wetter'), tr('Unwetterwarnung'), tr('Extremes Unwetter')];
export const warnColor = (w: { level: number; advance: boolean }) => (w.advance ? '#ff9ac0' : ['#ffe14a', '#ffe14a', '#ff9a2e', '#ff4252', '#c46bff'][w.level] ?? '#ff4252');
export const dayOf = (plus: number) => { const n = new Date(), d = new Date(n.getFullYear(), n.getMonth(), n.getDate() + plus); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const plain = (s: string) => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, ' ').trim();
/** passt der Name der Entität oder ihr Bereich zum Raum? Nur ganze Wörter, damit „Bad“ nicht „Badezimmer Keller“ trifft */
export function matches(c: Choice, name: string) { const n = plain(name); if (n.length < 3) return false; return plain(c.area) === n || ` ${plain(c.name)} `.includes(` ${n} `); }
