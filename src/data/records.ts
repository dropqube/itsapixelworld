/* Tageswerte und daraus die Erfolge: Stufen, Rekorde und Geheimnisse */
import { keep } from './cloud';
import { E } from '../entities';
import { L, locale } from '../i18n';
import { realData } from '../config/features';
import { revision } from '../config/store';
import { D } from '../state';
import { money as price, currencySign, savings } from '../config/money';
import { isConnected, queryStatistics } from './live';
import { fmtTemp, tempValue, units } from '../units';
import { range, sampleStats } from './stats';

export interface Day {
  t: number; pv: number; imp: number; exp: number; chg: number; dis: number;
  wp: number | null; heat: number | null; tMin: number | null;
}
export interface Trophy {
  id: string; icon: string; title: string; value: string; detail: string;
  /** 0 = noch nichts, 1 Bronze, 2 Silber, 3 Gold */
  level: number;
  /** Fortschritt zur nächsten Stufe, 0 … 1 */
  progress: number; next: string;
  /** Vergleichszahl für „neuer Rekord“; null = zählt nur die Stufe */
  record: number | null;
  secret?: boolean;
}

export const dayUse = (d: Day) => Math.max(0, d.pv - d.exp - d.chg) + d.dis + d.imp;
export const dayOwn = (d: Day) => Math.max(0, dayUse(d) - d.imp);
export const daySaved = (d: Day) => savings(dayOwn(d), d.exp);
export const dayAutarky = (d: Day) => (dayUse(d) > 0 ? 100 * Math.max(0, 1 - d.imp / dayUse(d)) : null);
export const midnight = (d: Date) => +new Date(d.getFullYear(), d.getMonth(), d.getDate());

/* ---------- Laden ---------- */
type Rows = Record<string, { start: number | string; change?: number; min?: number }[]>;
const time = (s: number | string) => (typeof s === 'number' ? s : Date.parse(s));

async function liveDays(now: Date): Promise<Day[]> {
  const start = new Date(now.getFullYear() - 3, now.getMonth(), 1).toISOString();
  const ids = [E.total, E.totImp, E.totExp, E.chgTot, E.disTot, E.wpTot, E.heatTot];
  const [sums, temps] = await Promise.all([
    queryStatistics<Rows>({ start_time: start, statistic_ids: ids, period: 'day', types: ['change'], units: { energy: 'kWh' } }),
    queryStatistics<Rows>({ start_time: start, statistic_ids: [E.tout], period: 'day', types: ['min'], units: { temperature: '°C' } }),
  ]);
  const days = new Map<number, Day>();
  const day = (t: number) => days.get(t) || days.set(t, { t, pv: 0, imp: 0, exp: 0, chg: 0, dis: 0, wp: null, heat: null, tMin: null }).get(t)!;
  const put = (id: string, key: 'pv' | 'imp' | 'exp' | 'chg' | 'dis' | 'wp' | 'heat') => {
    for (const r of sums[id] || []) if (r.change !== undefined) day(time(r.start))[key] = Math.max(0, r.change);
  };
  put(E.total, 'pv'); put(E.totImp, 'imp'); put(E.totExp, 'exp'); put(E.chgTot, 'chg'); put(E.disTot, 'dis'); put(E.wpTot, 'wp'); put(E.heatTot, 'heat');
  for (const r of temps[E.tout] || []) if (r.min !== undefined) day(time(r.start)).tMin = r.min;
  // nur Tage mit Netzzähler, sonst gäbe es geschenkte Autarkie
  const known = new Set((sums[E.totImp || E.total] || []).map((r) => time(r.start)));
  return [...days.values()].filter((d) => known.has(d.t)).sort((a, b) => a.t - b.t);
}

function sampleDays(now: Date): Day[] {
  const list: Day[] = [];
  for (let offset = -11; offset <= 0; offset++) {
    const r = range('month', offset, now);
    for (const b of sampleStats('month', r, now).buckets)
      if (b.pv !== null) list.push({ t: b.start, pv: b.pv, imp: b.imp ?? 0, exp: b.exp ?? 0, chg: b.chg ?? 0, dis: b.dis ?? 0, wp: b.wp, heat: b.heat, tMin: b.tMin });
  }
  // der heutige Tag passt zu dem, was die Szene gerade zeigt
  const today = midnight(now), d = D.day;
  const entry = { t: today, pv: d.pv, imp: d.imp, exp: d.exp, chg: Math.min(6, d.pv * 0.15), dis: Math.min(5, d.pv * 0.12), wp: 6.5, heat: 27, tMin: 14 };
  return [...list.filter((x) => x.t < today), entry];
}

export interface History { days: Day[]; live: boolean }
export let history: History = { days: [], live: false };
let pending: Promise<History> | null = null;
let stamp = '';

/** Tageswerte holen; wiederholte Aufrufe innerhalb weniger Minuten nutzen den Zwischenspeicher */
export function loadDays(force = false): Promise<History> {
  const live = isConnected();
  const key = [live, revision, live ? Math.floor(Date.now() / 600_000) : +D.base + D.stamp].join();
  if (!force && key === stamp && pending) return pending;
  stamp = key;
  const now = live ? new Date() : new Date(+D.base);
  pending = (live ? liveDays(now) : Promise.resolve(sampleDays(now))).then((days) => (history = { days, live }));
  pending.catch(() => { stamp = ''; });
  return pending;
}

/* ---------- Geheimnisse ---------- */
const SECRETS = 'ipwSecrets';
export interface Secrets { cat: number; night: boolean; travel: boolean }
export const secrets = (): Secrets => ({ cat: 0, night: false, travel: false, ...JSON.parse(localStorage.getItem(SECRETS) || '{}') });
export const keepSecret = (change: Partial<Secrets>) => keep(SECRETS, { ...secrets(), ...change });
export const CAT_GOAL = 10;

/* ---------- Erfolge ---------- */
const nf = (v: number, d = 0) => v.toLocaleString(locale, { minimumFractionDigits: d, maximumFractionDigits: d });
const date = (t: number) => new Date(t).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
const month = (t: number) => new Date(t).toLocaleDateString(locale, { month: 'long', year: 'numeric' });
const METAL = L.trophies.metals;

/** Stufe und Fortschritt; bei „lower“ ist kleiner besser */
function rank(v: number | null, goals: number[], unit: string, lower = false, shown = (g: number) => g) {
  if (v === null) return { level: 0, progress: 0, next: L.trophies.from(METAL[0], String(shown(goals[0])), unit) };
  const level = goals.filter((g) => (lower ? v <= g : v >= g)).length;
  if (level === goals.length) return { level, progress: 1, next: L.trophies.top };
  const from = level ? goals[level - 1] : lower ? 10 : 0;
  return { level, progress: Math.max(0, Math.min(1, (v - from) / (goals[level] - from))), next: (lower ? L.trophies.at : L.trophies.from)(METAL[level], nf(shown(goals[level])), unit) };
}

/** längste Kette aufeinanderfolgender Tage, die die Bedingung erfüllen */
function streak(days: Day[], ok: (d: Day) => boolean) {
  let run = 0, longest = 0, end = 0;
  for (let i = 0; i < days.length; i++) {
    const d = days[i], gap = i > 0 && d.t - days[i - 1].t > 26 * 36e5;
    run = ok(d) ? (gap ? 1 : run + 1) : 0;
    if (run > longest) { longest = run; end = d.t; }
  }
  return { longest, end };
}

export function trophies(days: Day[], total: number): Trophy[] {
  const best = (list: Day[], f: (d: Day) => number) => (list.length ? list.reduce((a, b) => (f(b) > f(a) ? b : a)) : null);
  const months = new Map<number, { pv: number; wp: number; heat: number }>();
  for (const d of days) {
    const x = new Date(d.t), key = +new Date(x.getFullYear(), x.getMonth(), 1);
    const m = months.get(key) || { pv: 0, wp: 0, heat: 0 };
    m.pv += d.pv;
    if (d.wp !== null && d.heat !== null) { m.wp += d.wp; m.heat += d.heat; }
    months.set(key, m);
  }
  const list: Trophy[] = [];
  const add = (id: string, icon: string, title: string, v: number | null, value: string, detail: string, goals: number[], unit: string, record = false, lower = false, shown?: (g: number) => number) =>
    list.push({ id, icon, title, value: v === null ? '–' : value, detail: v === null ? L.trophies.noValues : detail, ...rank(v, goals, unit, lower, shown), record: record ? v : null });

  const T = L.trophies;
  const sun = best(days, (d) => d.pv);
  add('sunday', '☀️', T.sunday, sun?.pv ?? null, nf(sun?.pv ?? 0, 1) + ' kWh', sun ? date(sun.t) : '', [30, 55, 70], 'kWh', true);
  const self = best(days.filter((d) => dayUse(d) > 5), (d) => dayAutarky(d) ?? 0);
  const selfValue = self ? dayAutarky(self) : null;
  add('autarky', '🛡️', T.autarkyDay, selfValue, nf(selfValue ?? 0) + ' %', self ? date(self.t) : '', [60, 80, 95], '%', true);
  const strong = streak(days, (d) => dayUse(d) > 0 && (dayAutarky(d) ?? 0) >= 80);
  add('streak', '🔥', T.streak, days.length ? strong.longest : null, T.daysCount(strong.longest), strong.longest ? T.until(date(strong.end)) : T.noStreak, [3, 10, 30], T.daysUnit, true);
  const plus = days.filter((d) => d.exp > d.imp).length;
  add('plus', '➕', T.plus, days.length ? plus : null, String(plus), T.plusDetail, [30, 100, 200], T.daysUnit);
  const feed = best(days, (d) => d.exp);
  add('feed', '📤', T.feed, feed?.exp ?? null, nf(feed?.exp ?? 0, 1) + ' kWh', feed ? date(feed.t) : '', [20, 40, 55], 'kWh', true);
  const sunny = months.size ? [...months].reduce((a, b) => (b[1].pv > a[1].pv ? b : a)) : null;
  add('month', '🌞', T.month, sunny?.[1].pv ?? null, nf(sunny?.[1].pv ?? 0) + ' kWh', sunny ? month(sunny[0]) : '', [500, 1000, 1400], 'kWh');
  const cops = [...months].filter(([, m]) => m.wp > 50);
  const cop = cops.length ? cops.reduce((a, b) => (b[1].heat / b[1].wp > a[1].heat / a[1].wp ? b : a)) : null;
  const copValue = cop ? cop[1].heat / cop[1].wp : null;
  add('cop', '♨️', T.cop, copValue, nf(copValue ?? 0, 1), cop ? month(cop[0]) : '', [3, 4, 5], '');
  add('yield', '⚡', T.total, total > 0 ? total / 1000 : null, nf(total / 1000, 2) + ' MWh', T.sinceStart, [10, 25, 50], 'MWh');
  const money = days.reduce((s, d) => s + daySaved(d), 0);
  add('money', '💶', T.money, days.length ? money : null, price(money, 0), T.sinceRecords, [250, 1000, 2500], currencySign());
  const cold = best(days.filter((d) => d.tMin !== null), (d) => -d.tMin!);
  add('cold', '🥶', T.cold, cold?.tMin ?? null, fmtTemp(cold?.tMin ?? 0), cold ? date(cold.t) : '', [0, -5, -10], units.temp, false, true, tempValue);

  // Geheimnisse: erst sichtbar, wenn erreicht
  const s = secrets();
  const hidden = (id: string, icon: string, title: string, detail: string, earned: boolean) =>
    list.push({ id, icon, title, value: earned ? T.done : '???', detail: earned ? detail : T.hidden, level: earned ? 3 : 0, progress: earned ? 1 : 0, next: '', record: null, secret: true });
  const frost = days.some((d) => d.tMin !== null && d.tMin < 0 && d.wp !== null && d.heat !== null && d.wp > 3 && d.heat / d.wp > 4);
  hidden('frost', '🧊', T.frost, T.frostDetail, frost);
  hidden('cat', '🐈', T.cat, T.catDetail(CAT_GOAL), s.cat >= CAT_GOAL);
  hidden('night', '🦉', T.night, T.nightDetail, s.night);
  hidden('travel', '⏳', T.traveller, T.travellerDetail, s.travel);
  if (!realData()) return list;
  // ohne den passenden Zähler wäre der Erfolg geschenkt oder leer
  const balance = E.total && E.totImp && E.totExp;
  const needs: Record<string, string> = {
    sunday: E.total, month: E.total, yield: E.total, autarky: balance, streak: balance, money: balance, feed: E.totExp,
    plus: E.totImp && E.totExp, cop: E.wpTot && E.heatTot, frost: E.wpTot && E.heatTot, cold: E.tout,
  };
  return list.filter((t) => !(t.id in needs) || needs[t.id]);
}
