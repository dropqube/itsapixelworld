/* Zeitreise: ein vergangener Tag als Datensatz für die Szene */
import { E } from '../entities';
import type { Dataset, Point, Thermo } from '../state';
import type { Extras } from './extras';
import { isConnected, queryHistory, queryStatistics, SERIES, toPoints } from './live';
import { L, locale } from '../i18n';
import { site } from '../config/store';
import { sampleHour } from './stats';

type Rows = Record<string, { start: number | string; mean?: number; change?: number; min?: number; max?: number }[]>;
const time = (s: number | string) => (typeof s === 'number' ? s : Date.parse(s));
const nextDay = (d: Date, n = 1) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** Sonnenauf- und -untergang ungefähr, nach der Breite aus Home Assistant */
function sun(d: Date) {
  const doy = Math.round((+d - +new Date(d.getFullYear(), 0, 1)) / 864e5);
  const rad = Math.PI / 180, decl = -23.44 * Math.cos(rad * (360 / 365) * (doy + 10));
  const half = Math.acos(Math.max(-1, Math.min(1, -Math.tan(site.latitude * rad) * Math.tan(decl * rad)))) / rad / 15 + 0.1;
  const dst = d.getTimezoneOffset() < new Date(d.getFullYear(), 0, 1).getTimezoneOffset() ? 1 : 0;
  return { rise: 12.3 + dst - half, set: 12.3 + dst + half };
}

/** Wetter aus der Sonne geraten, wenn Home Assistant es nicht mehr weiß */
function guess(pts: Point[], rise: number, set: number) {
  const peak = Math.max(...pts.map((p) => p.pv), 0), season = (set - rise - 8) / 8; // 0 Winter … 1 Sommer
  const clear = 4000 + 7000 * Math.max(0, Math.min(1, season));
  return peak > clear * 0.7 ? 'sunny' : peak > clear * 0.35 ? 'partlycloudy' : 'cloudy';
}

const noThermo = (): Thermo => ({ current: null, target: null, mode: 'off', modes: [], min: 7, max: 70, step: 1 });
const quietHouse = (): Extras => ({
  dish: null, dishProgress: null, dishEnd: null, rinseLow: false, dryerW: null, fridgeW: null, wardrobe: false, socket: false, people: [true, false, false, false, false, false], carHome: true,
  machine: { flow: null, ret: null, phe: null, evaIn: null, evaOut: null, litres: null, cop: null, copDay: null, copAvg: null, compressor: null, starts: null },
  curve: null,
});

interface Recorded {
  pts: Point[]; day: { pv: number; imp: number; exp: number }; wx: (h: number) => string;
  hum: number | null; wind: number; fc: Dataset['fc'];
}

async function fromHomeAssistant(date: Date, rise: number, set: number): Promise<Recorded> {
  const end = nextDay(date), iso = (d: Date) => d.toISOString();
  const stats = (from: Date, to: Date, ids: string[], period: string, types: string[], units: object = {}) =>
    queryStatistics<Rows>({ start_time: iso(from), end_time: iso(to), statistic_ids: ids, period, types, units });
  // Fünf-Minuten-Werte hebt Home Assistant nur kurz auf, Stundenwerte dauerhaft
  let period = Date.now() - +date < 9 * 864e5 ? '5minute' : 'hour';
  const ids = SERIES.map((k) => E[k]);
  const scale = { power: 'W', temperature: '°C' };
  let s = await stats(date, end, ids, period, ['mean'], scale);
  if (period === '5minute' && !Object.values(s).some((r) => r.length)) { period = 'hour'; s = await stats(date, end, ids, period, ['mean'], scale); }

  const pts = toPoints(s, +date, period === 'hour' ? 0.5 : 0);
  if (!pts.length) throw new Error(L.travel.noRecords);

  const [week, temps, air, history] = await Promise.all([
    stats(date, nextDay(date, 7), [E.total, E.totImp, E.totExp], 'day', ['change'], { energy: 'kWh' }),
    stats(date, nextDay(date, 7), [E.tout], 'day', ['min', 'max'], { temperature: '°C' }),
    stats(date, end, [E.hum, E.wind], 'hour', ['mean'], { speed: 'km/h' }),
    // der Wetterverlauf ist nur etwa zehn Tage lang vorhanden
    queryHistory<Record<string, { s: string; lu: number }[]>>({ start_time: iso(date), end_time: iso(end), entity_ids: [E.weather], minimal_response: true, no_attributes: true }).catch(() => null),
  ]);
  const onDay = (id: string, i: number, from: Rows = week) => from[id]?.find((r) => time(r.start) === +nextDay(date, i));
  const mean = (id: string) => { const v = (air[id] || []).map((r) => r.mean).filter((x): x is number => x !== undefined); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const seen = history?.[E.weather] || [], estimate = guess(pts, rise, set);
  return {
    pts,
    day: { pv: onDay(E.total, 0)?.change || 0, imp: onDay(E.totImp, 0)?.change || 0, exp: onDay(E.totExp, 0)?.change || 0 },
    wx: (h) => {
      const at = (+date + h * 36e5) / 1000;
      const known = seen.filter((e) => e.lu <= at).pop() || seen[0];
      return known && !['unknown', 'unavailable'].includes(known.s) ? known.s : estimate;
    },
    hum: mean(E.hum), wind: mean(E.wind) ?? 5,
    fc: Array.from({ length: 7 }, (_, i) => [onDay(E.total, i)?.change || 0, onDay(E.tout, i, temps)?.max, onDay(E.tout, i, temps)?.min, i ? 'partlycloudy' : estimate]),
  };
}

function invented(date: Date, rise: number, set: number): Recorded {
  const hours = (d: Date) => Array.from({ length: 24 }, (_, h) => sampleHour(+d + h * 36e5));
  const pts: Point[] = hours(date).map((s, h) => ({
    h: h + 0.5, pv: s.pv * 1000, imp: s.imp * 1000, exp: s.exp * 1000, chg: s.chg * 1000, dis: s.dis * 1000, soc: s.soc,
    tout: s.temp, wp: s.wp * 1000, car: 0, carSoc: 70, dhw: 49, room: null,
  }));
  const sum = (d: Date, k: 'pv' | 'imp' | 'exp') => hours(d).reduce((a, s) => a + s[k], 0);
  const estimate = guess(pts, rise, set);
  return {
    pts, day: { pv: sum(date, 'pv'), imp: sum(date, 'imp'), exp: sum(date, 'exp') }, wx: () => estimate, hum: 60, wind: 8,
    fc: Array.from({ length: 7 }, (_, i) => { const t = hours(nextDay(date, i)).map((s) => s.temp); return [sum(nextDay(date, i), 'pv'), Math.max(...t), Math.min(...t), estimate]; }),
  };
}

export async function pastDataset(date: Date, carry: Pick<Dataset, 'bins' | 'total'>): Promise<Dataset> {
  const { rise, set } = sun(date);
  const r = isConnected() ? await fromHomeAssistant(date, rise, set) : invented(date, rise, set);
  const label = date.toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' });
  return {
    pts: r.pts, from: 0, to: 24, now: 24, rise, set, base: date, stamp: label + (isConnected() ? '' : L.travel.invented),
    wx: r.wx, hum: r.hum, wind: r.wind, wdir: null, rain: 0, water: noThermo(), heat: noThermo(), extras: quietHouse(),
    vent: { on: false, profile: '', profiles: [], speed: 0, speeds: { home: null, away: null, boost: null }, paused: null, autoTarget: null, autoMode: null, co2: null, hum: null, rpm: null, tOutdoor: null, tSupply: null, tExtract: null, tExhaust: null, filterDue: null },
    sg1: false, sg2: false, anlage: '–', living: null, carRest: null,
    day: { label: L.common.onDay, ...r.day }, total: carry.total, rest: null, in30: null, in60: null, meteo: null, fc: r.fc, bins: carry.bins,
  };
}
