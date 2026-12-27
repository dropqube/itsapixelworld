/* Wetterstation: aktuelle Werte der eigenen Station und ihre Verläufe */
import { E, WEATHER as W } from '../entities';
import { L, locale } from '../i18n';
import { queryStates, queryStatistics } from '../data/live';
import { sampleHour } from '../data/stats';
import { D, H, at, mode } from '../state';
import { $, nf } from '../format';
import { barChart } from './statsCharts';
import { chartStyle, setChartStyle, type ChartStyle } from './chartStyle';
import { theme } from './theme';
import { fmtPressure, fmtRain, fmtRainRate, fmtSpeed, fmtTemp, pressureDigits, pressureValue, rainDigits, rainValue, speedValue, tempValue, toC, toHpa, toKmh, toMm, units } from '../units';

type Span = '24h' | '7d' | '30d' | 'year';
const S = L.station;
const SPANS = Object.entries(S.spans) as [Span, string][];
SPANS.sort((a, b) => ['24h', '7d', '30d', 'year'].indexOf(a[0]) - ['24h', '7d', '30d', 'year'].indexOf(b[0]));

interface Bucket {
  start: number;
  tMin: number | null; tMean: number | null; tMax: number | null; rain: number | null;
  wind: number | null; gust: number | null; press: number | null; hum: number | null; sun: number | null;
}
type Now = Partial<Record<keyof typeof W | 'temp', number | null>>;
type Convert = (v: number, unit: string | undefined) => number;

let span: Span = '24h', run = 0, timer = 0;
let buckets: Bucket[] = [], now: Now = {}, problem = '';

const dialog = () => $<HTMLDialogElement>('#weather');
const reference = () => (mode === 'live' ? new Date() : new Date(+D.base + (((H % 24) + 24) % 24) * 36e5));

/** leere Abschnitte bis zum Bezugszeitpunkt */
function slots(end: Date): Bucket[] {
  const y = end.getFullYear(), m = end.getMonth(), d = end.getDate();
  const [count, start] = span === '24h' ? [24, (i: number) => new Date(y, m, d, end.getHours() - 23 + i)]
    : span === 'year' ? [12, (i: number) => new Date(y, m - 11 + i, 1)]
    : [span === '7d' ? 7 : 30, (i: number) => new Date(y, m, d - (span === '7d' ? 6 : 29) + i)];
  return Array.from({ length: count as number }, (_, i) => ({
    start: +(start as (i: number) => Date)(i), tMin: null, tMean: null, tMax: null, rain: null, wind: null, gust: null, press: null, hum: null, sun: null,
  }));
}

/* ---------- Home Assistant ---------- */
type Row = { start: number | string; change?: number; mean?: number; min?: number; max?: number };

async function loadLive(list: Bucket[], end: Date) {
  const ids = [E.tout, W.rainDay, W.wind, W.gust, W.press, W.hum, W.sun];
  const [rows, states] = await Promise.all([
    queryStatistics<Record<string, Row[]>>({
      start_time: new Date(list[0].start).toISOString(), end_time: end.toISOString(), statistic_ids: ids,
      period: span === '24h' ? 'hour' : span === 'year' ? 'month' : 'day', types: ['mean', 'min', 'max', 'change'],
      units: { temperature: '°C', speed: 'km/h', distance: 'mm', pressure: 'hPa' },
    }),
    queryStates([E.tout, ...Object.values(W)]),
  ]);
  const byStart = new Map(list.map((b) => [b.start, b]));
  const put = (id: string, f: (b: Bucket, r: Row) => void) => {
    for (const r of rows[id] || []) {
      const b = byStart.get(typeof r.start === 'number' ? r.start : Date.parse(r.start));
      if (b) f(b, r);
    }
  };
  put(E.tout, (b, r) => Object.assign(b, { tMin: r.min ?? null, tMean: r.mean ?? null, tMax: r.max ?? null }));
  put(W.rainDay, (b, r) => { b.rain = r.change === undefined ? null : Math.max(0, r.change); });
  put(W.wind, (b, r) => { b.wind = r.mean ?? null; });
  put(W.gust, (b, r) => { b.gust = r.max ?? null; });
  put(W.press, (b, r) => { b.press = r.mean ?? null; });
  put(W.hum, (b, r) => { b.hum = r.mean ?? null; });
  put(W.sun, (b, r) => { b.sun = r.mean ?? null; });

  const value = (id: string, to: Convert = (v) => v) => {
    const v = parseFloat(states[id]?.state);
    return Number.isFinite(v) ? to(v, states[id].unit) : null;
  };
  const celsius: Convert = (v, u) => toC(v, u ?? units.temp);
  const convert: Partial<Record<keyof typeof W, Convert>> = {
    feels: celsius, dew: celsius, press: toHpa, wind: toKmh, gust: toKmh, gustMax: toKmh,
    rate: toMm, rainDay: toMm, rainWeek: toMm, rainMonth: toMm, rainYear: toMm,
  };
  now = { temp: value(E.tout, celsius) };
  for (const [key, id] of Object.entries(W) as [keyof typeof W, string][]) now[key] = value(id, convert[key]);
}

/* ---------- Beispieldaten (ohne Verbindung) ---------- */
const rnd = (n: number) => (((Math.sin(n * 12.9898) * 43758.5453) % 1) + 1) % 1;

function hourSample(t: number) {
  const n = Math.floor(t / 36e5), day = Math.floor(n / 24), h = new Date(t).getHours();
  const temp = sampleHour(t).temp;
  const wet = rnd(day * 7.3) > 0.62 && rnd(n * 3.1) > 0.55;
  const wind = 1 + rnd(day * 2.1) * 9 + rnd(n) * 4;
  return {
    temp, rain: wet ? rnd(n * 5.7) * 1.1 : 0, wind, gust: wind * (1.8 + rnd(n * 1.7)),
    press: 1015 + Math.sin(n / 90) * 11 + Math.sin(n / 31) * 4, hum: Math.max(30, Math.min(99, 92 - temp * 1.6 + (wet ? 8 : 0))),
    sun: Math.max(0, Math.sin(((h - 7) / 11) * Math.PI)) * (wet ? 90 : 320 + rnd(day) * 260),
  };
}

function loadSample(list: Bucket[], end: Date) {
  list.forEach((b, i) => {
    const until = Math.min(+end + 1, list[i + 1]?.start ?? +end + 1);
    const hours: ReturnType<typeof hourSample>[] = [];
    for (let t = b.start; t < until; t += 36e5) hours.push(hourSample(t));
    if (!hours.length) return;
    const mean = (k: 'temp' | 'wind' | 'press' | 'hum' | 'sun') => hours.reduce((s, x) => s + x[k], 0) / hours.length;
    const temps = hours.map((x) => x.temp);
    Object.assign(b, {
      tMin: Math.min(...temps), tMean: mean('temp'), tMax: Math.max(...temps), rain: hours.reduce((s, x) => s + x.rain, 0),
      wind: mean('wind'), gust: Math.max(...hours.map((x) => x.gust)), press: mean('press'), hum: mean('hum'), sun: mean('sun'),
    });
  });
  const x = hourSample(+end), temp = at(H).tout ?? x.temp, hum = D.hum ?? x.hum;
  const dew = temp - (100 - hum) / 5;
  now = {
    temp, hum, feels: temp - (temp < 10 ? 1.5 : 0), dew, press: x.press, wind: x.wind, gust: x.gust, gustMax: x.gust * 1.6,
    dir: 225, rate: 0, rainDay: 2.4, rainWeek: 18.2, rainMonth: 64, rainYear: 712, sun: x.sun, uv: Math.round(x.sun / 130),
  };
}

/* ---------- Anzeige ---------- */
const COMPASS = S.compass;
const val = (v: number | null | undefined, unit: string, decimals = 0) => (v === null || v === undefined ? '–' : `${nf(v, decimals)} ${unit}`);

function drawNow() {
  const tile = (label: string, value: string, note = '') => `<div class="tile"><span>${label}</span><b>${value}</b><small>${note}</small></div>`;
  const dir = now.dir ?? null;
  $('#wx-now').innerHTML =
    tile(S.outside, fmtTemp(now.temp), S.feels(fmtTemp(now.feels))) +
    tile(S.humidity, val(now.hum, '%'), S.dew(fmtTemp(now.dew))) +
    `<div class="tile wind"><i class="compass"><u style="transform:rotate(${(dir ?? 0) + 180}deg)">${dir === null ? '' : '↑'}</u></i><div><span>${dir === null ? S.wind : S.windFrom(COMPASS[Math.round(dir / 45) % 8])}</span><b>${fmtSpeed(now.wind, 1)}</b><small>${S.gusts(fmtSpeed(now.gust), fmtSpeed(now.gustMax))}</small></div></div>` +
    tile(S.rainToday, fmtRain(now.rainDay), now.rate ? S.raining(fmtRainRate(now.rate)) : now.rate === 0 ? S.dry : '') +
    tile(S.rainWeek, fmtRain(now.rainWeek), S.rainMore(fmtRain(now.rainMonth, 0), fmtRain(now.rainYear, 0))) +
    tile(S.pressure, fmtPressure(now.press), S.seaLevel) +
    tile(S.sun, val(now.sun, 'W/m²'), S.uv(now.uv ?? '–'));
}

function drawCharts() {
  const style = chartStyle();
  dialog().querySelectorAll<HTMLElement>('[data-cs]').forEach((b) => b.classList.toggle('on', b.dataset.cs === style));
  const date = (t: number, o: Intl.DateTimeFormatOptions) => new Date(t).toLocaleDateString(locale, o);
  const labels = buckets.map((b) => span === '24h' ? `${new Date(b.start).getHours()}h` : span === 'year' ? date(b.start, { month: 'short' }) : date(b.start, { day: 'numeric', month: 'numeric' }));
  const titles = buckets.map((b) => span === '24h' ? `${date(b.start, { weekday: 'short' })}, ${L.common.hourOfDay(new Date(b.start).getHours())}` : span === 'year' ? date(b.start, { month: 'long', year: 'numeric' }) : date(b.start, { weekday: 'long', day: 'numeric', month: 'numeric' }));
  const chart = (id: string, o: Omit<Parameters<typeof barChart>[2], 'labels' | 'titles'>) => barChart($(id), style, { labels, titles, ...o });
  const shown = { rain: rainValue, sun: (v: number) => v, gust: speedValue, tMean: tempValue, wind: speedValue, press: pressureValue, hum: (v: number) => v };
  const column = (name: string, color: string, k: 'rain' | 'sun' | 'gust') => ({ name, color, data: buckets.map((b) => (b[k] === null ? null : [0, shown[k](b[k]!)] as [number, number])) });
  const line = (name: string, color: string, k: 'tMean' | 'wind' | 'press' | 'hum') => ({ name, color, data: buckets.map((b) => (b[k] === null ? null : (shown[k](b[k]!) as number))) });

  chart('#wx-temp', { unit: units.temp, decimals: 1, zero: false, bars: [{ name: S.range, color: theme.series.temp, data: buckets.map((b) => (b.tMin === null || b.tMax === null ? null : [tempValue(b.tMin), tempValue(b.tMax)])) }], lines: [line(S.mean, theme.ink, 'tMean')] });
  chart('#wx-rain', { unit: units.rain, decimals: rainDigits(), bars: [column(S.rain, '#3987e5', 'rain')] });
  chart('#wx-wind', { unit: units.speed, decimals: 1, bars: [column(S.gustMax, '#2a9d8f', 'gust')], lines: [line(S.windMean, theme.ink, 'wind')] });
  chart('#wx-press', { unit: units.pressure, decimals: pressureDigits(), zero: false, bars: [], lines: [line(S.pressure, '#b48cff', 'press')] });
  chart('#wx-hum', { unit: '%', decimals: 0, zero: false, bars: [], lines: [line(S.humidity, '#4cc9f0', 'hum')] });
  chart('#wx-sun', { unit: 'W/m²', decimals: 0, bars: [column(S.sunMean, '#c98500', 'sun')] });

  const lows = buckets.flatMap((b) => (b.tMin === null ? [] : [b.tMin])), highs = buckets.flatMap((b) => (b.tMax === null ? [] : [b.tMax]));
  $('#wx-range').textContent = lows.length ? `${nf(tempValue(Math.min(...lows)), 1)} … ${fmtTemp(Math.max(...highs))}` : '';
  $('#wx-sum').textContent = S.sum(fmtRain(buckets.reduce((s, b) => s + (b.rain ?? 0), 0)));
}

async function load() {
  const id = ++run, end = reference(), list = slots(end);
  problem = '';
  try {
    if (mode === 'live') await loadLive(list, end);
    else loadSample(list, end);
  } catch {
    problem = S.loadFailed;
    now = {};
  }
  if (id !== run || !dialog().open) return;
  buckets = list;
  $('#wx-note').textContent = problem || (mode === 'live' ? '' : S.sample);
  drawNow();
  drawCharts();
}

export function openWeather() {
  const dlg = dialog();
  if (dlg.open) return;
  dlg.showModal();
  load();
  window.clearInterval(timer);
  timer = window.setInterval(() => (dlg.open ? load() : window.clearInterval(timer)), 60000);
}

export function bindWeather() {
  const dlg = document.createElement('dialog');
  dlg.id = 'weather';
  dlg.className = 'wide';
  const box = (id: string, title: string, extra = '') => `<section><h3>${title} <small id="${extra}"></small></h3><div id="${id}"></div></section>`;
  const C = L.chartStyle;
  dlg.innerHTML = `<header><h2>${S.title}</h2>
    <nav>${SPANS.map(([v, t]) => `<button data-w="${v}" class="${v === span ? 'on' : ''}">${t}</button>`).join('')}</nav>
    <nav title="${C.title}"><button data-cs="dots">${C.dots}</button><button data-cs="pixel">${C.pixel}</button><button data-cs="smooth">${C.smooth}</button></nav>
    <button data-w="close" aria-label="${L.common.close}">✕</button></header>
    <p id="wx-note"></p><div id="wx-now"></div>
    <div class="wx-grid">${box('wx-temp', S.temperature, 'wx-range')}${box('wx-rain', S.rain, 'wx-sum')}${box('wx-wind', S.wind)}${box('wx-press', S.pressure)}${box('wx-hum', S.humidityLong)}${box('wx-sun', S.radiation)}</div>`;
  document.body.appendChild(dlg);
  dlg.addEventListener('click', (e) => {
    const button = (e.target as Element).closest<HTMLElement>('button');
    if (button?.dataset.cs) { setChartStyle(button.dataset.cs as ChartStyle); drawCharts(); return; }
    const w = button?.dataset.w;
    if (!w) return;
    if (w === 'close') { dlg.close(); return; }
    span = w as Span;
    dlg.querySelectorAll<HTMLElement>('nav button').forEach((b) => b.classList.toggle('on', b.dataset.w === span));
    load();
  });
}
