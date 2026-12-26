/* Daten für die große Statistik: Zeiträume, Langzeitstatistik aus Home Assistant und Beispieldaten */
import { E } from '../entities';
import { locale } from '../i18n';
import { queryStatistics } from './live';

export type Period = 'day' | 'week' | 'month' | 'year';

/** ein Balken: Stunde, Tag oder Monat. null = für diesen Abschnitt gibt es keinen Wert */
export interface Bucket {
  start: number;
  pv: number | null; imp: number | null; exp: number | null; chg: number | null; dis: number | null;
  wp: number | null; heat: number | null;
  tMin: number | null; tMean: number | null; tMax: number | null;
  soc: number | null;
}
/** PV-Ertrag einer Stunde, für das Sonnenraster */
export interface SunCell { col: number; hour: number; kwh: number }
export interface StatsData { buckets: Bucket[]; previous: Bucket[]; sun: SunCell[] }
export interface Range { start: Date; end: Date; prevStart: Date; label: string; step: 'hour' | 'day' | 'month' }

const METER_KEYS = ['pv', 'imp', 'exp', 'chg', 'dis', 'wp', 'heat'] as const;
type Meter = (typeof METER_KEYS)[number];
const meterIds = (): Record<Meter, string> => ({ pv: E.total, imp: E.totImp, exp: E.totExp, chg: E.chgTot, dis: E.disTot, wp: E.wpTot, heat: E.heatTot });

const add = (d: Date, days: number, months = 0) => new Date(d.getFullYear(), d.getMonth() + months, d.getDate() + days, d.getHours());

/** offset 0 = aktueller Zeitraum, -1 = der davor */
export function range(period: Period, offset: number, now: Date): Range {
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString(locale, o);
  if (period === 'day') {
    const start = add(day, offset);
    return { start, end: add(start, 1), prevStart: add(start, -1), step: 'hour', label: fmt(start, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) };
  }
  if (period === 'week') {
    const start = add(day, -((day.getDay() + 6) % 7) + offset * 7);
    return { start, end: add(start, 7), prevStart: add(start, -7), step: 'day', label: `${fmt(start, { day: 'numeric', month: 'numeric' })} – ${fmt(add(start, 6), { day: 'numeric', month: 'numeric', year: 'numeric' })}` };
  }
  if (period === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    return { start, end: add(start, 0, 1), prevStart: add(start, 0, -1), step: 'day', label: fmt(start, { month: 'long', year: 'numeric' }) };
  }
  const start = new Date(now.getFullYear() + offset, 0, 1);
  return { start, end: add(start, 0, 12), prevStart: add(start, 0, -12), step: 'month', label: String(start.getFullYear()) };
}

/** alle Abschnitte eines Zeitraums, noch ohne Werte */
function slots(start: Date, end: Date, step: Range['step']): Bucket[] {
  const list: Bucket[] = [];
  for (let d = start; d < end; d = step === 'hour' ? new Date(+d + 36e5) : step === 'day' ? add(d, 1) : add(d, 0, 1))
    list.push({ start: +d, pv: null, imp: null, exp: null, chg: null, dis: null, wp: null, heat: null, tMin: null, tMean: null, tMax: null, soc: null });
  return list;
}

/* ---------- Home Assistant ---------- */
type Rows = Record<string, { start: number | string; change?: number; mean?: number; min?: number; max?: number }[]>;
const time = (s: number | string) => (typeof s === 'number' ? s : Date.parse(s));

export async function liveStats(period: Period, r: Range): Promise<StatsData> {
  const query = (start: Date, end: Date, ids: string[], step: string, types: string[], units = {}) =>
    queryStatistics<Rows>({ start_time: start.toISOString(), end_time: end.toISOString(), statistic_ids: ids, period: step, types, units });
  const [meters, values, hours] = await Promise.all([
    query(r.prevStart, r.end, Object.values(meterIds()), r.step, ['change'], { energy: 'kWh' }),
    query(r.start, r.end, [E.tout, E.soc], r.step, ['mean', 'min', 'max'], { temperature: '°C' }),
    period === 'day' ? null : query(r.start, r.end, [E.total], 'hour', ['change'], { energy: 'kWh' }),
  ]);

  const fill = (list: Bucket[]) => {
    const at = new Map(list.map((b) => [b.start, b]));
    for (const [key, id] of Object.entries(meterIds()) as [Meter, string][])
      for (const row of meters[id] || []) {
        const b = at.get(time(row.start));
        if (b && row.change !== undefined) b[key] = Math.max(0, row.change);
      }
    return list;
  };
  const buckets = fill(slots(r.start, r.end, r.step));
  const at = new Map(buckets.map((b) => [b.start, b]));
  for (const row of values[E.tout] || []) {
    const b = at.get(time(row.start));
    if (b) Object.assign(b, { tMin: row.min ?? null, tMean: row.mean ?? null, tMax: row.max ?? null });
  }
  for (const row of values[E.soc] || []) {
    const b = at.get(time(row.start));
    if (b) b.soc = row.mean ?? null;
  }
  const raw = (hours?.[E.total] || []).map((row) => ({ t: time(row.start), kwh: Math.max(0, row.change || 0) }));
  return { buckets, previous: fill(slots(r.prevStart, r.start, r.step)), sun: sunGrid(period, raw) };
}

/** Stundenwerte zu Rasterzellen: je Tag eine Spalte, im Jahr je Monat (Mittel pro Tag) */
function sunGrid(period: Period, raw: { t: number; kwh: number }[]): SunCell[] {
  const cells = new Map<string, SunCell & { n: number }>();
  for (const { t, kwh } of raw) {
    const d = new Date(t);
    const col = +(period === 'year' ? new Date(d.getFullYear(), d.getMonth(), 1) : new Date(d.getFullYear(), d.getMonth(), d.getDate()));
    const key = col + '-' + d.getHours();
    const c = cells.get(key) || { col, hour: d.getHours(), kwh: 0, n: 0 };
    c.kwh += kwh;
    c.n++;
    cells.set(key, c);
  }
  return [...cells.values()].map((c) => ({ col: c.col, hour: c.hour, kwh: period === 'year' ? c.kwh / c.n : c.kwh }));
}

/* ---------- Beispieldaten (Modi ohne Verbindung) ---------- */
const rnd = (n: number) => (((Math.sin(n * 12.9898) * 43758.5453) % 1) + 1) % 1;

/** eine Stunde eines ausgedachten Jahres – gleiche Zeit ergibt immer gleiche Werte */
export function sampleHour(t: number) {
  const d = new Date(t), h = d.getHours(), doy = Math.floor((t - +new Date(d.getFullYear(), 0, 1)) / 864e5);
  const summer = 0.5 - 0.5 * Math.cos(((doy + 10) / 365) * 6.283);
  const day = Math.floor(t / 864e5);
  const sky = 0.15 + 0.85 * rnd(day * 3 + 1) ** 0.6;
  const half = 4 + 4 * summer;
  const rel = (h + 0.5 - 13) / half, sun = Math.abs(rel) < 1 ? Math.cos(rel * 1.5708) : 0;
  const pv = sun ** 1.3 * (2.5 + 9.5 * summer) * sky * (0.85 + 0.3 * rnd(t / 36e5));
  const temp = -1 + 20 * summer + 5 * Math.sin(((h - 9) / 24) * 6.283) * (0.5 + sky / 2) + (rnd(day * 7) - 0.5) * 7;
  const wp = (0.25 + Math.max(0, 15 - temp) * 0.055) * (0.6 + 0.8 * rnd(t / 36e5 + 5));
  const use = 0.3 + 0.7 * rnd(t / 36e5 + 9) * (h > 6 && h < 23 ? 1 : 0.3) + wp;
  const rest = pv - use;
  const chg = rest > 0 ? Math.min(rest, 3) * (h < 15 ? 0.8 : 0.3) : 0;
  const dis = rest < 0 && (h > 15 || h < 7) ? Math.min(-rest, 1.4) * summer : 0;
  return {
    pv, chg, dis, wp, heat: wp * (2.3 + temp * 0.05), temp,
    exp: Math.max(0, rest - chg), imp: Math.max(0, -rest - dis),
    soc: Math.max(5, Math.min(100, 10 + summer * 80 * Math.max(0, Math.sin(((h - 7) / 24) * 6.283)) + rnd(day) * 8)),
  };
}

export function sampleStats(period: Period, r: Range, now: Date): StatsData {
  const raw: { t: number; kwh: number }[] = [];
  const fill = (start: Date, end: Date, collect: boolean) => {
    const list = slots(start, end, r.step);
    list.forEach((b, i) => {
      const until = Math.min(i + 1 < list.length ? list[i + 1].start : +end, +now);
      let n = 0, tSum = 0, socSum = 0;
      for (let t = b.start; t < until; t += 36e5) {
        const s = sampleHour(t);
        for (const k of METER_KEYS) b[k] = (b[k] ?? 0) + s[k];
        b.tMin = b.tMin === null ? s.temp : Math.min(b.tMin, s.temp);
        b.tMax = b.tMax === null ? s.temp : Math.max(b.tMax, s.temp);
        tSum += s.temp;
        socSum += s.soc;
        n++;
        if (collect) raw.push({ t, kwh: s.pv });
      }
      if (n) { b.tMean = tSum / n; b.soc = socSum / n; }
    });
    return list;
  };
  const buckets = fill(r.start, r.end, period !== 'day');
  return { buckets, previous: fill(r.prevStart, r.start, false), sun: sunGrid(period, raw) };
}

/* ---------- Kennzahlen ---------- */
export interface Totals {
  pv: number; use: number; imp: number; exp: number; chg: number; dis: number; wp: number; heat: number;
}
/** Verbrauch aufgeteilt nach Herkunft */
export function split(b: Bucket) {
  const pv = b.pv ?? 0, imp = b.imp ?? 0, exp = b.exp ?? 0, chg = b.chg ?? 0, dis = b.dis ?? 0;
  const solar = Math.max(0, pv - exp - chg);
  return { solar, dis, imp, exp, chg, use: solar + dis + imp };
}
export function totals(list: Bucket[]): Totals {
  const t: Totals = { pv: 0, use: 0, imp: 0, exp: 0, chg: 0, dis: 0, wp: 0, heat: 0 };
  for (const b of list) {
    const s = split(b);
    t.use += s.use; t.imp += s.imp; t.exp += s.exp; t.chg += s.chg; t.dis += s.dis;
    t.pv += b.pv ?? 0;
    // Arbeitszahl nur dort, wo Strom und Wärme beide bekannt sind
    if (b.wp !== null && b.heat !== null) { t.wp += b.wp; t.heat += b.heat; }
  }
  return t;
}
export const autarky = (t: Totals) => (t.use > 0 ? 100 * Math.max(0, 1 - t.imp / t.use) : null);
export const selfUse = (t: Totals) => (t.pv > 0 ? 100 * Math.max(0, Math.min(1, 1 - t.exp / t.pv)) : null);
export const cop = (t: Totals) => (t.wp > 0 && t.heat > 0 ? t.heat / t.wp : null);
