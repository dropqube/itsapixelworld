/* Verbindung zu Home Assistant über die offizielle Bibliothek */
import { binName } from '../bins';
import {
  Auth, getAuth, createConnection, createLongLivedTokenAuth, subscribeEntities,
  ERR_INVALID_AUTH, ERR_CANNOT_CONNECT, ERR_HASS_HOST_REQUIRED, ERR_INVALID_HTTPS_TO_HTTP,
  type AuthData, type Connection, type HassEntities,
} from 'home-assistant-js-websocket';
import { E, FORECAST, type EntityKey } from '../entities';
import { stateName } from '../format';
import { L, LANG_KEY, lang, locale, toLang } from '../i18n';
import { embedded, wish } from '../ui/embed';
import { CLOUD_KEY, connectCloud, disconnectCloud, syncCloud } from './cloud';
import { setUnitSystem, toC, toKmh, toLmin, toMm, units } from '../units';
import { USER_DATA_KEY, config, isConfigured, sanitize, setConfig, site } from '../config/store';
import { suggest, type Device, type EnergySource, type RegistryEntry, type State } from '../config/suggest';
import type { Dataset, Point, Thermo, Vent } from '../state';
import type { Extras } from './extras';
import { PEOPLE } from './family';

const TOKEN_KEY = 'ipwAuth';

let conn: Connection | null = null;
let auth: Auth | null = null;
let states: HassEntities = {};
let history: { pts: Point[]; day: Dataset['day'] | null } = { pts: [], day: null };
interface DayRow { datetime: string; is_daytime?: boolean; temperature?: number; templow?: number; condition?: string }
/** Tagesvorhersage je Kalendertag (Schlüssel: dayKey) */
let forecast = new Map<string, Omit<DayRow, 'datetime'>>();
let events: { start: string; summary: string }[] = [];
let timer: number | undefined;
let changed = () => {};
export interface HourRow { datetime: string; condition?: string; temperature?: number; precipitation?: number; precipitation_probability?: number; wind_speed?: number }
export let hourly: HourRow[] = [];
export const rawState = (id: string) => states[id];
export const haUrl = () => auth?.data.hassUrl ?? '';
let unsubscribe: (() => void) | undefined;

const loadTokens = () => Promise.resolve(JSON.parse(localStorage.getItem(TOKEN_KEY) || 'null') as AuthData | null);
const saveTokens = (d: AuthData | null) => (d ? localStorage.setItem(TOKEN_KEY, JSON.stringify(d)) : localStorage.removeItem(TOKEN_KEY));

/** Gibt es eine gespeicherte Anmeldung oder kommen wir gerade vom HA-Login zurück? */
export const hasSession = () => !!localStorage.getItem(TOKEN_KEY) || location.search.includes('auth_callback');
export const hasStoredLogin = () => !!localStorage.getItem(TOKEN_KEY);
/** Liegt die Seite direkt auf Home Assistant (/config/www → /local/…)? Dann ist die Adresse bekannt. */
export const onHomeAssistant = location.pathname.startsWith('/local/');

function explain(err: unknown): Error {
  const text: Record<number, string> = {
    [ERR_CANNOT_CONNECT]: L.live.cannotConnect,
    [ERR_INVALID_AUTH]: L.live.invalidAuth,
    [ERR_HASS_HOST_REQUIRED]: L.live.hostRequired,
    [ERR_INVALID_HTTPS_TO_HTTP]: L.live.httpsToHttp,
  };
  return new Error(typeof err === 'number' ? text[err] || L.live.error(err) : String((err as Error)?.message || err));
}

export interface ConnectOptions {
  url?: string;
  token?: string;
  onData: () => void;
  onStatus: (ok: boolean) => void;
}

export async function connectLive({ url, token, onData, onStatus }: ConnectOptions) {
  disconnectLive();
  const hassUrl = url?.replace(/\/+$/, '');
  try {
    if (token) auth = createLongLivedTokenAuth(hassUrl!, token);
    else {
      // ohne Token: normale Anmeldung von Home Assistant (leitet beim ersten Mal weiter)
      auth = await getAuth({ hassUrl, loadTokens, saveTokens });
      if (location.search.includes('auth_callback')) window.history.replaceState(null, '', location.pathname);
    }
    conn = await createConnection({ auth, setupRetry: 0 });
  } catch (err) {
    if (err === ERR_INVALID_AUTH && !token) saveTokens(null);
    throw explain(err);
  }

  await new Promise<void>((ready) => {
    let queued = false, first = true;
    unsubscribe = subscribeEntities(conn!, (all) => {
      states = all;
      if (first) { first = false; ready(); return; }
      if (!queued) { queued = true; window.setTimeout(() => { queued = false; if (conn) onData(); }, 500); }
    });
  });

  const refresh = () => loadHistory().then(() => { if (conn) onData(); });
  changed = refresh;
  conn.addEventListener('disconnected', () => onStatus(false));
  conn.addEventListener('ready', () => { onStatus(true); refresh(); void syncCloud(); });
  await loadSetup(!!token);
  await connectCloud(request);
  watchUser();
  await loadHistory();
  timer = window.setInterval(refresh, 300_000);
}

export const isConnected = () => !!conn;

export function disconnectLive() {
  window.clearInterval(timer);
  disconnectCloud();
  unsubscribe?.();
  unsubscribe = undefined;
  conn?.close();
  conn = null;
}

export async function logout() {
  disconnectLive();
  const stored = await loadTokens();
  // lokal abgemeldet wird immer, auch wenn der Server nicht erreichbar ist
  saveTokens(null);
  auth = null;
  if (stored) await new Auth(stored).revoke().catch((e) => console.warn(e));
}

const request = <T>(message: { type: string; [k: string]: unknown }) =>
  conn ? conn.sendMessagePromise<T>(message) : Promise.reject<T>(new Error(L.live.noConnection));
const optional = <T>(message: { type: string; [k: string]: unknown }, fallback: T) => request<T>(message).catch(() => fallback);

/* Die Einrichtung liegt an bis zu zwei Orten: gemeinsam für alle Benutzer (frontend/system_data, schreiben darf nur ein Administrator) und je Benutzer
   (frontend/user_data). Die eigene gilt nur, wenn sie ausdrücklich als persönlich gekennzeichnet ist. Ältere Fassungen von Home Assistant kennen den
   gemeinsamen Ort nicht, dort bleibt alles je Benutzer. Die Sprache gehört immer zum Benutzer. */
export const scope = { admin: false, /** Home Assistant kann gemeinsam speichern */ able: false, /** es gibt eine gemeinsame Einrichtung */ shared: false, /** hier gilt die eigene */ personal: false, /** gerade erst für alle übernommen */ moved: false, /** im Benutzer liegt eine andere, frühere */ earlier: false, /** der gemeinsame Ort ließ sich nicht lesen */ unsure: false };
type Setup = typeof config;
/** undefined = ließ sich nicht lesen, das ist etwas anderes als „nichts da“ */
const readOwn = () => request<{ value?: unknown }>({ type: 'frontend/get_user_data', key: USER_DATA_KEY }).then((r) => r?.value ?? null, () => undefined);
/** der gemeinsame Ort; ältere Fassungen von Home Assistant kennen den Befehl nicht */
const readShared = () => request<{ value?: unknown }>({ type: 'frontend/get_system_data', key: USER_DATA_KEY }).then(
  (r) => { Object.assign(scope, { able: true, unsure: false }); return r?.value ?? null; },
  (e: { code?: unknown }) => { Object.assign(scope, { able: false, unsure: e?.code !== 'unknown_command' }); return undefined; });
const isPersonal = (raw: unknown) => !!raw && (raw as { personal?: unknown }).personal === true;
const speaking = (c: Setup, language: string): Setup => ({ ...c, options: { ...c.options, language } });
/** übernimmt, was hier gilt; false = nirgends etwas Brauchbares */
function applySetup(user: unknown, system: unknown): boolean {
  const mine = sanitize(user), all = sanitize(system);
  scope.shared = !!all;
  scope.personal = !!mine && isPersonal(user);
  scope.earlier = !!mine && !!all && !scope.personal && JSON.stringify(speaking(mine, 'auto')) !== JSON.stringify(speaking(all, 'auto'));
  const next = scope.personal ? mine! : all ? speaking(all, mine?.options.language ?? 'auto') : mine;
  if (!next) return false;
  if (JSON.stringify(next) !== JSON.stringify(config)) setConfig(next);
  return true;
}
const writeShared = (c: Setup) => request({ type: 'frontend/set_system_data', key: USER_DATA_KEY, value: speaking(c, 'auto') });
const writeOwn = (c: Setup, personal: boolean) => request({ type: 'frontend/set_user_data', key: USER_DATA_KEY, value: { ...c, personal } });

/** Einrichtung, Standort und Sprache aus Home Assistant holen */
async function loadSetup(tokenLogin: boolean) {
  const [user, system, me, core, language] = await Promise.all([
    readOwn(), readShared(),
    optional<{ is_admin?: boolean }>({ type: 'auth/current_user' }, {}),
    optional<{ latitude?: number; currency?: string; language?: string; unit_system?: Parameters<typeof setUnitSystem>[0] }>({ type: 'get_config' }, {}),
    optional<{ value?: { language?: string } }>({ type: 'frontend/get_user_data', key: 'language' }, {}),
  ]);
  Object.assign(scope, { admin: me.is_admin === true, moved: false });
  // bisher nur in diesem Browser eingerichtet: jetzt auch im Benutzer ablegen. Konnte nichts gelesen werden, bleibt dort alles, wie es ist.
  if (!applySetup(user, system) && user === null && isConfigured()) await writeOwn(config, false).catch(() => {});
  // Ein Administrator hat schon eingerichtet, gemeinsam liegt noch nichts: einmalig für alle übernehmen. Seine bisherige bleibt in seinem Benutzer liegen.
  if (scope.admin && !embedded && system === null && user !== undefined && !scope.personal && isConfigured())
    await writeShared(config).then(() => { scope.shared = scope.moved = true; }, () => {});
  if (typeof core.latitude === 'number') site.latitude = core.latitude;
  if (core.currency) site.currency = core.currency;
  setUnitSystem(core.unit_system);
  // immer über toLang: ein Kürzel ohne Sprachdatei (etwa „de-DE“ aus einer Importdatei) lüde die Seite sonst endlos neu
  const wanted = toLang(config.options.language === 'auto' ? language.value?.language ?? core.language : config.options.language);
  if (wanted) {
    localStorage.setItem(LANG_KEY, wanted);
    // mit Token würde das Neuladen die Anmeldung verlieren – dort gilt die Sprache ab dem nächsten Start
    // in der 3D-Version gibt diese die Sprache vor
    if (wanted !== lang && !tokenLogin && !wish('lang')) location.reload();
  }
}

/** Ändert ein anderes Gerät etwas, gilt es hier ohne Neuladen. Ältere Fassungen von Home Assistant können das nicht melden, dort zählt der nächste Start. */
function watchUser() {
  const c = conn!, watch = (kind: 'user' | 'system', key: string, fn: () => void) => { let first = true; void c.subscribeMessage(() => { if (first) { first = false; return; } if (conn === c) fn(); }, { type: `frontend/subscribe_${kind}_data`, key }).catch(() => {}); };
  watch('user', CLOUD_KEY, () => void syncCloud());
  const again = async () => {
    const [user, system] = await Promise.all([readOwn(), scope.able ? readShared() : undefined]), before = JSON.stringify(config);
    if (conn !== c || user === undefined || scope.unsure) return;
    if (applySetup(user, system) && JSON.stringify(config) !== before) changed();
  };
  watch('user', USER_DATA_KEY, () => void again());
  if (scope.able) watch('system', USER_DATA_KEY, () => void again());
}

/** Einrichtung speichern: für alle, nur für diesen Benutzer oder, wenn beides scheitert, nur in diesem Browser */
export async function saveSetup(next: Setup, personal: boolean): Promise<'all' | 'me' | 'browser'> {
  setConfig(next);
  let where: 'all' | 'me' | 'browser' = 'browser';
  try {
    // erst klären, ob es einen gemeinsamen Ort gibt, sonst ginge das Gespeicherte beim nächsten Start unter
    if (scope.unsure) { const all = sanitize(await readShared()); if (scope.unsure) throw new Error('unsure'); scope.shared = !!all; }
    if (scope.able && scope.admin && !personal) {
      await writeShared(next);
      where = 'all';
      Object.assign(scope, { shared: true, personal: false, earlier: false });
      // die Sprachwahl und ein Rückweg für ältere Fassungen
      await writeOwn(next, false).catch(() => {});
    } else {
      // gibt es eine gemeinsame, muss die eigene als persönlich gelten, sonst wäre sie beim nächsten Start weg
      const own = personal || scope.shared;
      await writeOwn(next, own);
      where = 'me';
      Object.assign(scope, { personal: own, earlier: false });
    }
  } catch { /* where sagt, wie weit es kam */ }
  changed();
  return where;
}
/** zwischen gemeinsamer und eigener Einrichtung wechseln; die eigene bleibt immer liegen, nur ihr Kennzeichen ändert sich */
export async function switchSetup(personal: boolean): Promise<boolean> {
  const [user, system] = await Promise.all([readOwn(), readShared()]), mine = sanitize(user);
  if (user === undefined || !(personal ? mine : sanitize(system))) return false;
  try { if (mine) await writeOwn(mine, personal); } catch { return false; }
  applySetup(mine && { ...mine, personal }, system);
  changed();
  return true;
}

/** alle Namen aus dem Abfallkalender, für die Wahl der Tonnenart in der Einrichtung */
export async function calendarNames(id: string): Promise<string[]> {
  const result = await request<{ response?: Record<string, { events?: { summary: unknown }[] }> }>(
    { type: 'call_service', domain: 'calendar', service: 'get_events', service_data: { duration: { days: 365 } }, target: { entity_id: id }, return_response: true });
  return [...new Set((result?.response?.[id]?.events ?? []).map((e) => binName(e.summary)))];
}

/** alle Entitäten für die Auswahllisten der Einrichtung */
export const allStates = () => request<State[]>({ type: 'get_states' });

export async function suggestSetup(current: typeof config) {
  const [states, registry, devices, energy, user] = await Promise.all([
    allStates(),
    optional<RegistryEntry[]>({ type: 'config/entity_registry/list' }, []),
    optional<Device[]>({ type: 'config/device_registry/list' }, []),
    optional<{ energy_sources?: EnergySource[] }>({ type: 'energy/get_prefs' }, {}),
    optional<{ id?: string }>({ type: 'auth/current_user' }, {}),
  ]);
  return suggest(current, { states, registry, devices, energy: energy.energy_sources ?? [], userId: user.id });
}

export function callService(domain: string, service: string, data: object, entity_id: string) {
  if (!conn || !entity_id) return Promise.reject(new Error(L.live.noConnection));
  return conn.sendMessagePromise({ type: 'call_service', domain, service, service_data: data, target: { entity_id } });
}

/** Langzeitstatistik für die große Ansicht */
export function queryStatistics<T>(query: { statistic_ids: string[]; [k: string]: unknown }): Promise<T> {
  if (!conn) return Promise.reject(new Error(L.live.noConnection));
  // nicht verknüpfte Felder sind leer – ohne sie fragen, ganz ohne gibt es nichts zu holen
  const statistic_ids = query.statistic_ids.filter(Boolean);
  if (!statistic_ids.length) return Promise.resolve({} as T);
  return conn.sendMessagePromise<T>({ type: 'recorder/statistics_during_period', ...query, statistic_ids });
}

/** aktuelle Zustände einzelner Entitäten */
export async function queryStates(ids: string[]): Promise<Record<string, { state: string; unit?: string }>> {
  if (!conn) throw new Error(L.live.noConnection);
  const all = await conn.sendMessagePromise<{ entity_id: string; state: string; attributes: { unit_of_measurement?: string } }[]>({ type: 'get_states' });
  return Object.fromEntries(all.filter((s) => ids.includes(s.entity_id)).map((s) => [s.entity_id, { state: s.state, unit: s.attributes.unit_of_measurement }]));
}

export interface RawState { entity_id: string; state: string; last_changed: string; attributes: { friendly_name?: string; device_class?: string } }
export function queryAll(): Promise<RawState[]> {
  if (!conn) return Promise.reject(new Error(L.live.noConnection));
  return conn.sendMessagePromise<RawState[]>({ type: 'get_states' });
}

export function queryHistory<T>(query: { entity_ids: string[]; [k: string]: unknown }): Promise<T> {
  if (!conn) return Promise.reject(new Error(L.live.noConnection));
  const entity_ids = query.entity_ids.filter(Boolean);
  if (!entity_ids.length) return Promise.resolve({} as T);
  return conn.sendMessagePromise<T>({ type: 'history/history_during_period', ...query, entity_ids });
}

type Stats = Record<string, { start: number | string; mean?: number; change?: number }[]>;

/** die Messgrößen, aus deren Verlauf die Punkte entstehen */
export const SERIES = ['pv', 'imp', 'exp', 'gridPower', 'chg', 'dis', 'batteryPower', 'soc', 'tout', 'wp', 'car', 'carSoc', 'dhw'] as const;

export const emptyPoint = (h: number): Point =>
  ({ h, pv: 0, imp: 0, exp: 0, chg: 0, dis: 0, soc: 0, tout: null, wp: null, car: null, carSoc: null, dhw: null, room: null });

/** ein Sensor mit Vorzeichen ersetzt das Paar: Netz positiv = Bezug, Batterie positiv = Entladen */
export function splitSigned(p: Point, grid: number | undefined, battery: number | undefined) {
  if (grid !== undefined && !E.imp && !E.exp) {
    const v = config.options.invertGrid ? -grid : grid;
    p.imp = Math.max(0, v); p.exp = Math.max(0, -v);
  }
  if (battery !== undefined && !E.chg && !E.dis) {
    const v = config.options.invertBattery ? -battery : battery;
    p.dis = Math.max(0, v); p.chg = Math.max(0, -v);
  }
}

/** Statistikzeilen → Punkte; origin = Zeitpunkt der Stunde 0 */
export function toPoints(s: Stats, origin: number, shift = 0): Point[] {
  const rows = new Map<number, Point>(), signed = new Map<number, Record<string, number>>();
  for (const k of SERIES)
    for (const r of s[E[k]] || []) {
      if (r.mean === undefined || r.mean === null) continue;
      const t = typeof r.start === 'number' ? r.start : Date.parse(r.start);
      if (!rows.has(t)) rows.set(t, emptyPoint((t - origin) / 36e5 + shift));
      if (k === 'gridPower' || k === 'batteryPower') signed.set(t, { ...signed.get(t), [k]: r.mean });
      else (rows.get(t) as unknown as Record<string, number>)[k] = r.mean;
    }
  for (const [t, v] of signed) splitSigned(rows.get(t)!, v.gridPower, v.batteryPower);
  return [...rows.entries()].sort((a, b) => a[0] - b[0]).map((e) => e[1]);
}

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/** Vorhersage nach Kalendertagen: Dienste beginnen mal mit heute, mal mit morgen, und manche liefern Tag und Nacht getrennt */
function byDay(rows: DayRow[], unit: string | null) {
  const days: typeof forecast = new Map();
  for (const f of rows) {
    // ein reines Datum meint den örtlichen Tag, nicht Mitternacht UTC
    const key = dayKey(new Date(/^\d{4}-\d\d-\d\d$/.test(f.datetime) ? f.datetime + 'T00:00:00' : f.datetime));
    const known = days.get(key), temperature = toC(f.temperature, unit), templow = toC(f.templow, unit);
    if (f.is_daytime === false) days.set(key, { ...known, templow: temperature, condition: known?.condition ?? f.condition });
    else if (f.is_daytime) days.set(key, { ...known, temperature, condition: f.condition });
    else if (!known) days.set(key, { temperature, templow, condition: f.condition });
  }
  return days;
}

async function loadHistory() {
  if (!conn) return;
  const c = conn;
  const midnight = new Date();
  midnight.setHours(0, 0, 0, 0);
  const origin = midnight.getTime() - 864e5;
  const safe = <T>(p: Promise<T>) => p.catch((e) => (console.warn(e), null));
  const stats = (start: number, ids: string[], period: string, types: string[], units: object) =>
    safe(queryStatistics<Stats>({ start_time: new Date(start).toISOString(), statistic_ids: ids, period, types, units }));
  const response = <T>(domain: string, service: string, data: object, entity_id: string) =>
    safe(c.sendMessagePromise<{ response?: Record<string, T> }>({ type: 'call_service', domain, service, service_data: data, target: { entity_id }, return_response: true }));

  const [s, day, fc, ev, hr] = await Promise.all([
    stats(Date.now() - 864e5, SERIES.map((k) => E[k]), '5minute', ['mean'], { power: 'W', temperature: '°C' }),
    stats(midnight.getTime(), [E.total, E.totImp, E.totExp], 'day', ['change'], { energy: 'kWh' }),
    // manche Dienste (etwa NWS in den USA) kennen keine Tageswerte, nur Tag und Nacht getrennt
    E.weather ? response<{ forecast?: DayRow[] }>('weather', 'get_forecasts', { type: 'daily' }, E.weather)
      .then((r) => (r?.response?.[E.weather]?.forecast?.length ? r : response<{ forecast?: DayRow[] }>('weather', 'get_forecasts', { type: 'twice_daily' }, E.weather))) : null,
    E.cal ? response<{ events?: typeof events }>('calendar', 'get_events', { duration: { days: 45 } }, E.cal) : null,
    E.weather ? response<{ forecast?: HourRow[] }>('weather', 'get_forecasts', { type: 'hourly' }, E.weather) : null,
  ]);
  const tu = weatherUnit('temperature_unit');
  hourly = (hr?.response?.[E.weather]?.forecast || []).map((h) => ({
    ...h, temperature: toC(h.temperature, tu),
    precipitation: toMm(h.precipitation, weatherUnit('precipitation_unit')), wind_speed: toKmh(h.wind_speed, weatherUnit('wind_speed_unit')),
  }));
  history = { pts: s ? toPoints(s, origin) : [], day: day ? { label: L.common.today, pv: day[E.total]?.[0]?.change || 0, imp: day[E.totImp]?.[0]?.change || 0, exp: day[E.totExp]?.[0]?.change || 0 } : null };
  forecast = byDay(fc?.response?.[E.weather]?.forecast || [], tu);
  events = ev?.response?.[E.cal]?.events || [];
}

/* ---------- HA-Zustände → Datensatz der Oberfläche ---------- */
const st = (k: EntityKey) => states[E[k]];
const num = (k: EntityKey) => { const v = parseFloat(st(k)?.state); return Number.isFinite(v) ? v : null; };
const attr = <T = number>(k: EntityKey, a: string) => (st(k)?.attributes?.[a] ?? null) as T | null;
const unit = (k: EntityKey) => attr<string>(k, 'unit_of_measurement');
const watts = (k: EntityKey) => { const v = num(k); return v === null ? 0 : unit(k) === 'kW' ? v * 1000 : unit(k) === 'MW' ? v * 1e6 : v; };
/** wie watts, aber ohne Messwert null statt 0 */
const wattsOrNull = (k: EntityKey) => (num(k) === null ? null : watts(k));
/** verknüpft, liefert aber gerade keine Zahl */
const silent = (k: EntityKey) => !!E[k] && num(k) === null;
/** Restzeit in Minuten */
const minutes = (k: EntityKey) => { const v = num(k), u = unit(k); return v === null ? null : u === 'h' ? v * 60 : u === 's' ? v / 60 : v; };
const kwh = (k: EntityKey) => { const v = num(k); return v === null ? 0 : unit(k) === 'MWh' ? v * 1000 : unit(k) === 'Wh' ? v / 1000 : v; };
/** Tageswert einer Prognose in kWh */
const energyOf = (id: string) => {
  const s = states[id], v = parseFloat(s?.state ?? '');
  return !Number.isFinite(v) ? 0 : s.attributes.unit_of_measurement === 'Wh' ? v / 1000 : s.attributes.unit_of_measurement === 'MWh' ? v * 1000 : v;
};
/** Messwert als °C; ohne Einheit gilt die von Home Assistant */
const celsius = (k: EntityKey) => toC(num(k), unit(k) ?? units.temp);
/** Klima- und Warmwassergeräte melden in der Einheit von Home Assistant */
const climate = (k: 'water' | 'heat', a: string) => toC(attr(k, a), units.temp);
const weatherUnit = (a: string) => attr<string>('weather', a);

function thermo(k: 'water' | 'heat', modesAttr: string): Thermo {
  return {
    current: climate(k, 'current_temperature'), target: climate(k, 'temperature'), mode: st(k)?.state || 'unavailable',
    modes: attr<string[]>(k, modesAttr) || [], min: climate(k, 'min_temp') ?? 7, max: climate(k, 'max_temp') ?? 35, step: attr(k, 'target_temp_step') ?? 1,
  };
}

function vent(): Vent {
  const on = st('fan')?.state === 'on', pause = st('ventPause')?.state;
  const due = st('ventFilter')?.state;
  return {
    on, profile: attr<string>('fan', 'preset_mode') || '', profiles: attr<string[]>('fan', 'preset_modes') || [],
    speed: on ? attr('fan', 'percentage') || 0 : 0,
    speeds: { home: num('ventHome'), away: num('ventAway'), boost: num('ventBoost') },
    paused: pause === 'on' ? true : pause === 'off' ? false : null,
    autoTarget: num('ventTarget'), autoMode: st('ventModus')?.state ?? null,
    co2: num('ventCo2'), hum: num('ventHum'), rpm: num('ventRpm'),
    tOutdoor: celsius('ventOutdoor'), tSupply: celsius('ventSupply'), tExtract: celsius('ventExtract'), tExhaust: celsius('ventExhaust'),
    filterDue: due && !isNaN(Date.parse(due)) ? due : null,
  };
}

/** zuletzt bekannter Aufenthalt je Entität: überbrückt kurze Aussetzer */
const lastSeen = new Map<string, { home: boolean; at: number }>();
const GAP_MS = 10 * 60_000;
/** nur „home“ zählt als daheim; null, wenn es auch nach der Überbrückung niemand weiß */
function atHome(k: EntityKey): boolean | null {
  const id = E[k], state = id ? st(k)?.state : undefined;
  if (!id) return null;
  if (state && state !== 'unknown' && state !== 'unavailable') { lastSeen.set(id, { home: state === 'home', at: Date.now() }); return state === 'home'; }
  const last = lastSeen.get(id);
  return last && Date.now() - last.at < GAP_MS ? last.home : null;
}

function extras(): Extras {
  const flag = (k: EntityKey) => (st(k)?.state === 'on' ? true : st(k)?.state === 'off' ? false : null);
  const run = st('dishState')?.state;
  const done = run === 'finished' || st('dishDone')?.state === 'present';
  const end = Date.parse(st('dishEnd')?.state);
  const d = new Date(end);
  const curve = [celsius('kCold'), celsius('kWarm'), celsius('kVlCold'), celsius('kVlWarm')];
  return {
    dish: run === 'run' ? 'run' : done ? 'done' : run && run !== 'unavailable' ? 'idle' : null,
    dishProgress: num('dishProgress'), dishEnd: run === 'run' && !isNaN(end) ? d.getHours() + d.getMinutes() / 60 : null,
    rinseLow: st('dishRinse')?.state === 'present',
    dryerW: wattsOrNull('dryer'), fridgeW: wattsOrNull('fridge'),
    wardrobe: flag('lampWardrobe'), socket: flag('lampSocket'),
    people: PEOPLE.map((k) => (E[k] ? atHome(k) === true : k === 'me')), names: PEOPLE.map((k) => String(st(k)?.attributes?.friendly_name ?? '')),
    carHome: atHome('carTracker') ?? (E.carPlug ? st('carPlug')?.state !== 'off' : true),
    machine: {
      flow: celsius('mFlow'), ret: celsius('mReturn'), phe: celsius('mPhe'), evaIn: celsius('mEvaIn'), evaOut: celsius('mEvaOut'),
      litres: toLmin(num('mLitres'), unit('mLitres')), cop: num('copLive'), copDay: num('copDay'), copAvg: num('copAvg'),
      compressor: flag('compressor'), starts: num('starts'),
      air: celsius('mAir'), hz: num('mHz'), discharge: celsius('mDischarge'), eev: num('mEev'), fanRpm: num('mFanRpm'),
      pumpPct: num('mPumpPct'), pump: flag('mPump'), target: celsius('mTarget'), defrosts: num('mDefrosts'),
      way: /tank|dhw/i.test(st('mWay')?.state ?? '') ? 'tank' : 'room',
      defrost: !/^(no defrost|off|0|unknown|unavailable|$)/i.test(st('mDefrost')?.state ?? ''),
      cooling: /cool/i.test(st('mMode')?.state ?? ''),
      backup: !/^(off|0|unknown|unavailable|$)/i.test(st('mBackup')?.state ?? ''),
      booster: flag('mBooster') === true,
    },
    curve: curve.every((v) => v !== null) ? { cold: curve[0]!, warm: curve[1]!, vCold: curve[2]!, vWarm: curve[3]! } : null,
  };
}

/** Solcast liefert die Vorhersage für heute und morgen als Attribut */
function forecastSlots(): [number, number, number][] {
  return [0, 1].flatMap((day) =>
    (states[FORECAST[day]]?.attributes?.detailedForecast || []).map((r: { period_start: string; pv_estimate: number }) => {
      const d = new Date(r.period_start);
      return [day, d.getHours() + d.getMinutes() / 60, r.pv_estimate] as [number, number, number];
    }));
}

export function liveDataset(): Dataset {
  const now = new Date(), h = now.getHours() + now.getMinutes() / 60 + 24;
  const current: Point = {
    h, pv: watts('pv'), imp: watts('imp'), exp: watts('exp'), chg: watts('chg'), dis: watts('dis'), soc: num('soc') ?? 0, tout: celsius('tout') ?? toC(attr('weather', 'temperature'), weatherUnit('temperature_unit')),
    wp: wattsOrNull('wp'), car: wattsOrNull('car'), carSoc: num('carSoc'), dhw: celsius('dhw') ?? climate('water', 'current_temperature'), room: climate('heat', 'current_temperature'),
  };
  splitSigned(current, E.gridPower && num('gridPower') !== null ? watts('gridPower') : undefined, E.batteryPower && num('batteryPower') !== null ? watts('batteryPower') : undefined);
  const clock = (k: EntityKey, fallback: number) => { const d = new Date(st(k)?.state); return isNaN(+d) ? fallback : d.getHours() + d.getMinutes() / 60; };
  const condition = st('weather')?.state || 'cloudy';
  const stationWind = num('wind');
  const wind = stationWind === null ? toKmh(attr('weather', 'wind_speed') || 0, weatherUnit('wind_speed_unit')) : toKmh(stationWind, unit('wind'));
  const bins = events.map((e) => [binName(e.summary), String(e.start).slice(0, 10)] as [string, string]);

  const grid = silent('imp') || silent('exp') || silent('gridPower');
  const days = FORECAST.map((_, i) => forecast.get(dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + i))));

  return {
    silent: { pv: silent('pv'), grid, batt: silent('soc'), home: grid },
    pts: [...history.pts.filter((p) => p.h < h - 0.05), current], from: h - 24, to: h, now: h,
    rise: clock('rise', 7), set: clock('set', 18), base: now,
    stamp: L.live.stamp(now.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })),
    wx: () => condition, hum: num('hum') ?? attr('weather', 'humidity'), wind, wdir: num('wdir') ?? attr('weather', 'wind_bearing'), rain: toMm(num('rain'), unit('rain')) || 0,
    water: thermo('water', 'operation_list'), heat: thermo('heat', 'hvac_modes'),
    vent: vent(), extras: extras(),
    sg1: st('sg1')?.state === 'on', sg2: st('sg2')?.state === 'on', anlage: stateName(st('power')?.state), living: celsius('living'), carRest: minutes('carRest'),
    day: history.day || { label: L.common.today, pv: 0, imp: 0, exp: 0 }, total: kwh('total'), rest: E.rest && num('rest') !== null ? kwh('rest') : null, in30: wattsOrNull('in30'), in60: wattsOrNull('in60'), meteo: num('meteo') === null ? null : kwh('meteo'),
    fc: FORECAST.map((id, i) => [energyOf(id), days[i]?.temperature, days[i]?.templow, days[i]?.condition || '']),
    bins,
    slots: forecastSlots(),
  };
}
