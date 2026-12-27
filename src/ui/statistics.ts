/* Das große Statistik-Fenster: Zeitraum wählen, Kennzahlen, Graphen und Tabelle */
import { D } from '../state';
import { money, priceImport, savings } from '../config/money';
import { has } from '../config/features';
import { L, locale } from '../i18n';
import { isConnected } from '../data/live';
import { $, esc, nf } from '../format';
import { autarky, cop, liveStats, range, sampleStats, selfUse, split, totals, type Bucket, type Period, type Range, type StatsData, type Totals } from '../data/stats';
import { barChart, clearChart, gridChart, type ChartStyle } from './statsCharts';
import { chartStyle, setChartStyle } from './chartStyle';
import { theme } from './theme';
import { tempValue, units } from '../units';

let period: Period = 'month';
let offset = 0;
let style = chartStyle();
let asTable = false;
let data: StatsData | null = null;
let current: Range;
let request = 0;

const dialog = () => $<HTMLDialogElement>('#stats');
const fmt = (t: number, o: Intl.DateTimeFormatOptions) => new Date(t).toLocaleDateString(locale, o);

const labels = (b: Bucket[]) => b.map((x) => {
  const d = new Date(x.start);
  if (current.step === 'hour') return String(d.getHours());
  if (current.step === 'month') return fmt(x.start, { month: 'short' });
  return period === 'week' ? fmt(x.start, { weekday: 'short' }) : String(d.getDate());
});
const titles = (b: Bucket[]) => b.map((x) => {
  if (current.step === 'hour') return L.common.hourRange(new Date(x.start).getHours(), new Date(x.start).getHours() + 1);
  if (current.step === 'month') return fmt(x.start, { month: 'long', year: 'numeric' });
  return fmt(x.start, { weekday: 'short', day: 'numeric', month: 'numeric' });
});

const energy = (v: number) => (v >= 1000 ? [nf(v / 1000, 2), 'MWh'] : [nf(v, v < 100 ? 1 : 0), 'kWh']);
const S2 = L.stats;
const PREVIOUS: Record<Period, string> = S2.previous;

function tiles(now: Totals, before: Totals, hasBefore: boolean) {
  const tile = (label: string, value: string, unit: string, old: string, color?: string) =>
    `<div class="tile"><span>${color ? `<i style="background:${color}"></i>` : ''}${label}</span><b>${value}<em>${unit}</em></b><small>${hasBefore ? `${PREVIOUS[period]}: ${old}` : '&nbsp;'}</small></div>`;
  const amount = (label: string, k: keyof Totals, color?: string) => tile(label, ...(energy(now[k]) as [string, string]), energy(before[k]).join(' '), color);
  const share = (label: string, f: (t: Totals) => number | null) => tile(label, nf(f(now)), '%', nf(f(before)) + ' %');
  const imported = has('imported'), balance = has('balance');
  $('#st-tiles').innerHTML =
    (has('yield') ? amount(S2.pv, 'pv', theme.stats.solar) : '') +
    (has('consumption') ? amount(S2.used, 'use') : '') +
    (imported ? amount(S2.imported, 'imp', theme.stats.grid) : '') +
    (has('exported') ? amount(S2.exported, 'exp') : '') +
    (balance ? share(S2.autarky, autarky) + share(S2.selfUse, selfUse) : '') +
    (has('heatStats') ? tile(S2.cop, nf(cop(now), 1), '', nf(cop(before), 1), theme.stats.heat) : '') +
    (balance ? tile(S2.saved, money(savings(now.use - now.imp, now.exp)), '', money(savings(before.use - before.imp, before.exp))) : '') +
    (imported ? tile(S2.cost, money(now.imp * priceImport()), '', money(before.imp * priceImport())) : '');
}

const legend = (items: [string, string][]) => items.map(([c, n]) => `<span><i style="background:${c}"></i>${n}</span>`).join('');

function draw() {
  if (!data) return;
  const b = data.buckets, x = labels(b), t = titles(b), S = theme.stats;
  const known = (v: Bucket) => v.pv !== null || v.imp !== null;
  const now = totals(b);
  tiles(now, totals(data.previous), data.previous.some(known));
  const nothing = !b.some(known);
  $('#st-empty').hidden = !nothing;

  $('#st-table').hidden = !asTable;
  $('#st-charts').hidden = asTable;
  if (asTable) return table(b, t);

  // was es im Haus nicht gibt, bekommt keinen Graphen
  const show = (id: string, visible: boolean) => { $(id).closest('section')!.hidden = !visible; };
  show('#st-balance', has('consumption'));
  show('#st-sun', period === 'day' ? has('batt') : has('yield'));
  show('#st-heat', has('heatStats'));
  show('#st-temp', has('outdoor'));

  // 1 – Energiebilanz: oben woher, unten wohin
  const parts = b.map((v) => (known(v) ? split(v) : null));
  const seg = (from: (s: ReturnType<typeof split>) => number, to: (s: ReturnType<typeof split>) => number) =>
    parts.map((p) => (p ? ([from(p), to(p)] as [number, number]) : null));
  $('#st-balance-legend').innerHTML = legend([[S.solar, S2.solar], [S.battery, S2.battery], [S.grid, S2.grid]]);
  barChart($('#st-balance'), style, {
    labels: x, titles: t, unit: 'kWh', decimals: 1,
    bars: [
      { name: S2.solarDirect, color: S.solar, data: seg(() => 0, (p) => p.solar) },
      { name: S2.fromBattery, color: S.battery, data: seg((p) => p.solar, (p) => p.solar + p.dis) },
      { name: S2.fromGrid, color: S.grid, data: seg((p) => p.solar + p.dis, (p) => p.use) },
      { name: S2.toGrid, color: S.grid, data: seg((p) => -p.exp, () => 0) },
      { name: S2.toBattery, color: S.battery, data: seg((p) => -p.exp - p.chg, (p) => -p.exp) },
    ],
  });

  // 2 – Sonnenraster, beim einzelnen Tag der Batteriestand
  const sunTitle = $('#st-sun-title');
  if (period === 'day') {
    sunTitle.innerHTML = `${S2.socTitle} <span>${S2.socHint}</span>`;
    barChart($('#st-sun'), style, { labels: x, titles: t, unit: '%', decimals: 0, bars: [], lines: [{ name: S2.soc, color: S.battery, data: b.map((v) => v.soc) }] });
  } else {
    sunTitle.innerHTML = `${S2.sunGrid} <span>${period === 'year' ? S2.sunYear : S2.sunDays}</span>`;
    const cols = b.map((v) => v.start);
    const used = data.sun.filter((c) => c.kwh > 0.05);
    const first = used.length ? Math.min(...used.map((c) => c.hour)) : 6, last = used.length ? Math.max(...used.map((c) => c.hour)) : 20;
    const hours = Array.from({ length: last - first + 1 }, (_, i) => first + i);
    gridChart($('#st-sun'), style, {
      labels: x, titles: t, hours, max: Math.max(0, ...used.map((c) => c.kwh)), note: period === 'year' ? S2.onAverage : '',
      cells: data.sun.map((c) => [cols.indexOf(c.col), c.hour - first, c.kwh] as [number, number, number]).filter((c) => c[0] >= 0 && c[1] >= 0 && c[1] < hours.length),
    });
  }

  // 3 – Wärmepumpe: Strom hinein, Wärme heraus
  $('#st-heat-legend').innerHTML = legend([[S.electric, S2.power], [S.heat, S2.heat]]);
  barChart($('#st-heat'), style, {
    labels: x, titles: t, unit: 'kWh', decimals: 1,
    bars: [
      { name: S2.power, color: S.electric, lane: [0, 2], data: b.map((v) => (v.wp === null ? null : [0, v.wp])) },
      { name: S2.heat, color: S.heat, lane: [1, 2], data: b.map((v) => (v.heat === null ? null : [0, v.heat])) },
    ],
  });

  // 4 – Außentemperatur: Spanne und Mittel
  barChart($('#st-temp'), style, {
    labels: x, titles: t, unit: units.temp, decimals: 1, zero: false,
    bars: [{ name: S2.fromTo, color: S.tempRange, data: b.map((v) => (v.tMin === null || v.tMax === null ? null : [tempValue(v.tMin), tempValue(v.tMax)])) }],
    lines: [{ name: S2.mean, color: theme.ink, data: b.map((v) => tempValue(v.tMean)) }],
  });
}

function table(b: Bucket[], t: string[]) {
  const cell = (v: number | null) => `<td>${nf(v, 1)}</td>`;
  $('#st-table').innerHTML =
    `<table><thead><tr><th></th>${S2.columns.map((c) => `<th>${c.replace('°C', units.temp)}</th>`).join('')}</tr></thead><tbody>` +
    b.map((v, i) => {
      const s = v.pv === null && v.imp === null ? null : split(v);
      return `<tr><th>${esc(t[i])}</th>${cell(v.pv)}${cell(s && has('consumption') ? s.use : null)}${cell(v.imp)}${cell(v.exp)}${cell(v.chg)}${cell(v.dis)}${cell(v.wp)}${cell(v.heat)}${cell(tempValue(v.tMean))}</tr>`;
    }).join('') + `</tbody></table><p>${S2.inKwh}</p>`;
}

async function load() {
  const id = ++request;
  const online = isConnected();
  const now = online ? new Date() : new Date(+D.base);
  current = range(period, offset, now);
  $('#st-label').textContent = current.label;
  $<HTMLButtonElement>('#st-next').disabled = offset >= 0;
  dialog().querySelectorAll<HTMLElement>('[data-p]').forEach((e) => e.classList.toggle('on', e.dataset.p === period));
  dialog().querySelectorAll<HTMLElement>('[data-s]').forEach((e) => e.classList.toggle('on', e.dataset.s === style));
  const source = $('#st-source');
  source.textContent = online ? S2.loading : S2.sample;
  source.classList.toggle('sample', !online);
  try {
    const result = online ? await liveStats(period, current) : sampleStats(period, current, now);
    if (id !== request) return;
    data = result;
    if (online) source.textContent = S2.source;
    draw();
  } catch (err) {
    if (id !== request) return;
    data = null;
    ['#st-balance', '#st-sun', '#st-heat', '#st-temp'].forEach((s) => clearChart($(s)));
    $('#st-tiles').innerHTML = '';
    source.textContent = S2.failed((err as { message?: string }).message || String(err));
  }
}

export function openStats() {
  if (dialog().open) return;
  offset = 0;
  // der Stil kann inzwischen in der Wetterstation geändert worden sein
  style = chartStyle();
  dialog().querySelectorAll<HTMLElement>('[data-s]').forEach((b) => b.classList.toggle('on', b.dataset.s === style));
  dialog().showModal();
  load();
}

export function bindStats() {
  $('#st-open').addEventListener('click', openStats);
  dialog().addEventListener('click', (e) => {
    const t = (e.target as Element).closest<HTMLElement>('button');
    if (!t) return;
    if (t.dataset.p) { period = t.dataset.p as Period; offset = 0; load(); }
    else if (t.dataset.s) {
      style = t.dataset.s as ChartStyle;
      setChartStyle(style);
      dialog().querySelectorAll<HTMLElement>('[data-s]').forEach((b) => b.classList.toggle('on', b.dataset.s === style));
      draw();
    }
    else if (t.id === 'st-prev') { offset--; load(); }
    else if (t.id === 'st-next' && offset < 0) { offset++; load(); }
    else if (t.id === 'st-as-table') { asTable = !asTable; t.classList.toggle('on', asTable); draw(); }
    else if (t.id === 'st-close') dialog().close();
  });
}
