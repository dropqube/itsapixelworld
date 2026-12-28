/* Sammelalbum, Erfolge, Hausmeister-Merkzettel und Diagrammstil zusätzlich im Home-Assistant-Benutzer (frontend/user_data),
   damit sie auf jedem Gerät dieselben sind und das Löschen der Browserdaten überstehen. Der Browser bleibt der schnelle Speicher.
   Mehrere Geräte dürfen gleichzeitig schreiben: Stände werden zusammengeführt, gezählt wird nie rückwärts.
   Auch die 3D-Version schreibt ins Sammelalbum. Ihr verborgener Rahmen (view=check) hört das über „storage“ und speichert mit. */

export const CLOUD_KEY = 'itsapixelworld-progress';
type Box = Record<string, unknown>;
type Ask = <T>(message: { type: string; [k: string]: unknown }) => Promise<T>;

const obj = (v: unknown): Box => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Box) : {});
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0);
const ids = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.length < 260).slice(0, 2000) : []);
const keys = (a: Box, b: Box) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => /^[\w-]{1,40}$/.test(k) && k !== '__proto__').sort();
const day = (v: unknown) => (typeof v === 'string' ? Date.parse(v) || 0 : 0);

/** führt zwei Stände zusammen; das Ergebnis hängt nicht von der Reihenfolge ab */
const MERGE = {
  ipwFinds: (x: unknown, y: unknown) => {
    const a = obj(x), b = obj(y), fa = obj(a.found), fb = obj(b.found), da = day(a.day), db = day(b.day), ta = obj(a.today), tb = obj(b.today);
    const now = (k: string) => (da === db ? Math.max(num(ta[k]), num(tb[k])) : num((da > db ? ta : tb)[k]));
    return { found: Object.fromEntries(keys(fa, fb).map((k) => [k, Math.max(num(fa[k]), num(fb[k]))])), fireflies: Math.max(num(a.fireflies), num(b.fireflies)),
      day: (da >= db ? a.day : b.day) ?? '', today: { treasures: now('treasures'), fireflies: now('fireflies') } };
  },
  ipwSecrets: (x: unknown, y: unknown) => {
    const a = obj(x), b = obj(y);
    return { cat: Math.max(num(a.cat), num(b.cat)), night: a.night === true || b.night === true, travel: a.travel === true || b.travel === true };
  },
  ipwTrophies: (x: unknown, y: unknown) => {
    const a = obj(x), b = obj(y);
    return Object.fromEntries(keys(a, b).map((k) => {
      const p = obj(a[k]), q = obj(b[k]), records = [p.record, q.record].filter((r): r is number => typeof r === 'number'), last = Math.max(num(p.day), num(q.day));
      return [k, { level: Math.max(num(p.level), num(q.level)), record: records.length ? Math.max(...records) : null, ...(last ? { day: last } : {}) }];
    }));
  },
};
/** hier zählt der zuletzt geänderte Stand als Ganzes: Was wieder funktioniert, darf nicht zurückkommen */
const LATEST = {
  ipwCaretaker: (v: unknown) => { const m = obj(v); return { known: Array.isArray(m.known) ? ids(m.known) : null, ignored: ids(m.ignored), announced: ids(m.announced) }; },
  ipwReport: (v: unknown) => (typeof v === 'string' && day(v) ? v : null),
  ipwChartStyle: (v: unknown) => (typeof v === 'string' && /^\w{1,20}$/.test(v) ? v : null),
};
type Merged = keyof typeof MERGE;
type Latest = keyof typeof LATEST;
export type CloudKey = Merged | Latest;
const PLAIN: string[] = ['ipwReport', 'ipwChartStyle'];
/** wann dieser Browser etwas aus LATEST zuletzt geändert hat */
const STAMPS = 'ipwCloud';

const parse = (text: string | null): unknown => { try { return JSON.parse(text ?? 'null'); } catch { return null; } };
const read = (key: string): unknown => { const text = localStorage.getItem(key); return PLAIN.includes(key) ? text : parse(text); };
const write = (key: string, value: unknown) => { const text = PLAIN.includes(key) ? String(value) : JSON.stringify(value); if (localStorage.getItem(key) !== text) localStorage.setItem(key, text); };
/** Vergleich unabhängig von der Reihenfolge der Schlüssel */
const same = (v: unknown): string => JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));

export interface Progress { version: 1; data: Box; at: Record<string, number> }
export function combine(mine: Progress, there: Progress): Progress {
  const data: Box = {}, at: Record<string, number> = {};
  for (const k of Object.keys(MERGE) as Merged[]) if (mine.data[k] != null || there.data[k] != null) data[k] = MERGE[k](mine.data[k], there.data[k]);
  for (const k of Object.keys(LATEST) as Latest[]) {
    const a = LATEST[k](mine.data[k] ?? null), b = LATEST[k](there.data[k] ?? null), has = (p: Progress) => p.data[k] != null, ta = num(mine.at[k]), tb = num(there.at[k]);
    const pick = has(mine) && (!has(there) || ta > tb) ? [a, ta] as const : has(there) ? [b, tb] as const : null;
    if (pick && pick[0] !== null) { data[k] = pick[0]; at[k] = pick[1]; }
  }
  return { version: 1, data, at };
}
const local = (): Progress => ({ version: 1, data: Object.fromEntries([...Object.keys(MERGE), ...Object.keys(LATEST)].map((k) => [k, read(k)])), at: obj(parse(localStorage.getItem(STAMPS))) as Record<string, number> });

/* ---------- Verbindung ---------- */
let ask: Ask | null = null, timer = 0, running: Promise<void> | null = null, again = false;
/** null = noch nicht versucht, sonst ob der letzte Abgleich geklappt hat */
export let cloudOk: boolean | null = null;
let told = () => {};
export const onCloud = (fn: () => void) => { told = fn; };

async function exchange(go: Ask) {
  const reply = await go<{ value?: unknown }>({ type: 'frontend/get_user_data', key: CLOUD_KEY }), v = reply?.value;
  // von einer neueren Fassung geschrieben: lieber nichts anfassen
  if (v != null && obj(v).version !== 1) return;
  const there: Progress = { version: 1, data: obj(obj(v).data), at: obj(obj(v).at) as Record<string, number> }, next = combine(local(), there);
  localStorage.setItem(STAMPS, JSON.stringify(next.at));
  for (const [k, value] of Object.entries(next.data)) write(k, value);
  if (same(next) !== same(there)) await go({ type: 'frontend/set_user_data', key: CLOUD_KEY, value: next });
}
/** abgleichen; läuft schon einer, folgt danach noch einer */
export function syncCloud(): Promise<void> {
  window.clearTimeout(timer);
  if (running) { again = true; return running; }
  const go = ask;
  if (!go) return Promise.resolve();
  return (running = exchange(go).then(() => { cloudOk = true; }, (err) => { if (ask) { console.warn(err); cloudOk = false; } }).finally(() => { running = null; told(); if (again) { again = false; void syncCloud(); } }));
}
const soon = () => { window.clearTimeout(timer); if (ask) timer = window.setTimeout(syncCloud, 1500); };

/** merken: sofort im Browser, kurz darauf auch in Home Assistant */
export function keep(key: CloudKey, value: unknown) {
  const text = PLAIN.includes(key) ? String(value) : JSON.stringify(value);
  if (localStorage.getItem(key) === text) return;
  if (key in LATEST) localStorage.setItem(STAMPS, JSON.stringify({ ...obj(parse(localStorage.getItem(STAMPS))), [key]: Date.now() }));
  localStorage.setItem(key, text);
  soon();
}

export async function connectCloud(request: Ask) { ask = request; await syncCloud(); }
export function disconnectCloud() { ask = null; cloudOk = null; window.clearTimeout(timer); }
window.addEventListener('storage', (e) => { if (e.key && (e.key in MERGE || e.key in LATEST)) soon(); });
