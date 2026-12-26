/* Die Graphen der großen Statistik. Alle zeichnen im gewählten Stil: Punkte, Pixel oder glatt. */
import * as echarts from 'echarts/core';
import { CustomChart, LineChart } from 'echarts/charts';
import { GridComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import { nf } from '../format';
import { L } from '../i18n';
import { theme } from './theme';

echarts.use([CustomChart, LineChart, GridComponent, TooltipComponent, CanvasRenderer]);

import type { ChartStyle } from './chartStyle';
export type { ChartStyle };

/** ein Balkensegment je Abschnitt von .. bis (null = nichts zeichnen) */
export interface Bars {
  name: string;
  color: string;
  data: ([number, number] | null)[];
  /** Spalte und Spaltenzahl, wenn Balken nebeneinander stehen */
  lane?: [number, number];
}
export interface Line { name: string; color: string; data: (number | null)[] }

const charts = new Map<HTMLElement, ReturnType<typeof echarts.init>>();
function chart(el: HTMLElement) {
  let c = charts.get(el);
  if (!c) {
    c = echarts.init(el);
    charts.set(el, c);
    new ResizeObserver(() => c!.resize()).observe(el);
  }
  c.resize();
  return c;
}
// Vor jedem Zeichnen leeren: ECharts behält sonst bei Punkte -> Pixel die alten Kreise
function fresh(el: HTMLElement) {
  const c = chart(el);
  c.clear();
  return c;
}
export const clearChart = (el: HTMLElement) => charts.get(el)?.clear();

const text = () => ({ color: theme.dim, fontFamily: theme.font, fontSize: 11 });
/** so viele Nachkommastellen, wie eine Achsenmarke braucht (höchstens zwei) */
const places = (v: number) => [0, 1].find((n) => Math.abs(v * 10 ** n - Math.round(v * 10 ** n)) < 1e-6) ?? 2;
const tooltip = (formatter: (p: never) => string, trigger: 'axis' | 'item' = 'axis') => ({
  trigger, confine: true, backgroundColor: theme.panel, borderColor: theme.accent, borderRadius: 0,
  textStyle: { ...text(), color: theme.ink }, formatter,
});
const row = (color: string, name: string, value: string) =>
  `<div style="display:flex;gap:10px;justify-content:space-between"><span><i style="display:inline-block;width:8px;height:8px;background:${color};margin-right:5px"></i>${name}</span><b>${value}</b></div>`;

/* eslint-disable @typescript-eslint/no-explicit-any */
/** Ein Balken aus Punkten, Pixeln oder als Fläche. Raster hängt an der Nulllinie, damit Stapel bündig sind. */
function barShape(style: ChartStyle, color: string, x: number, width: number, a: number, b: number, zero: number) {
  const top = Math.min(a, b), bottom = Math.max(a, b);
  if (style === 'smooth') {
    const h = Math.max(1, bottom - top - 2);
    return { type: 'rect', shape: { x: x - width / 2, y: top + 1, width, height: h, r: Math.min(3, h / 2, width / 2) }, style: { fill: color } };
  }
  const cols = Math.max(1, Math.min(4, Math.floor(width / theme.stats.cell)));
  const size = Math.max(3, Math.min(theme.stats.cell - 1, Math.floor(width / cols) - 1)), pitch = size + 1;
  const left = x - (cols * pitch - 1) / 2;
  const children: any[] = [];
  const first = Math.ceil((zero - bottom) / pitch - 0.5), last = Math.floor((zero - top) / pitch - 0.5);
  for (let k = first; k <= last; k++) {
    const cy = zero - (k + 0.5) * pitch;
    for (let i = 0; i < cols; i++) {
      const cx = left + i * pitch + size / 2;
      children.push(style === 'dots'
        ? { type: 'circle', shape: { cx, cy, r: size / 2 }, style: { fill: color } }
        : { type: 'rect', shape: { x: cx - size / 2, y: cy - size / 2, width: size, height: size }, style: { fill: color } });
    }
  }
  // sehr kleine Werte nicht verschlucken
  if (!children.length && bottom - top > 0.4)
    children.push({ type: 'rect', shape: { x: left, y: zero > (top + bottom) / 2 ? bottom - 1.5 : top, width: cols * pitch - 1, height: 1.5 }, style: { fill: color } });
  return { type: 'group', children };
}

export function barChart(
  el: HTMLElement, style: ChartStyle,
  o: { labels: string[]; titles: string[]; bars: Bars[]; lines?: Line[]; unit: string; decimals: number; zero?: boolean },
) {
  const lines = o.lines || [];
  fresh(el).setOption({
    animation: false,
    textStyle: { fontFamily: theme.font },
    grid: { left: 46, right: 10, top: 20, bottom: 22 },
    tooltip: tooltip((p: any) => {
      const i = (Array.isArray(p) ? p[0] : p).dataIndex;
      const rows = o.bars.map((s) => {
        const v = s.data[i];
        if (!v) return '';
        // Stapel zeigen die Segmentlänge, Spannen (zero: false) Anfang und Ende
        return row(s.color, s.name, o.zero === false ? `${nf(v[0], o.decimals)} … ${nf(v[1], o.decimals)} ${o.unit}` : `${nf(Math.abs(v[1] - v[0]), o.decimals)} ${o.unit}`);
      }).concat(lines.map((l) => (l.data[i] === null ? '' : row(l.color, l.name, `${nf(l.data[i], o.decimals)} ${o.unit}`)))).join('');
      return `${o.titles[i]}${rows || `<div>${L.stats.noValues}</div>`}`;
    }),
    xAxis: { type: 'category', data: o.labels, axisLabel: { ...text(), hideOverlap: true }, axisLine: { onZero: true, lineStyle: { color: '#ffffff44' } }, axisTick: { show: false } },
    yAxis: {
      type: 'value', scale: o.zero === false, name: o.unit, nameTextStyle: text(),
      // in der Bilanz ist "unter null" nur die Richtung, bei Temperaturen zählt das Minus
      axisLabel: { ...text(), formatter: (v: number) => nf(o.zero === false ? v : Math.abs(v), places(v)) },
      splitLine: { lineStyle: { color: theme.grid } },
    },
    series: [
      ...o.bars.map((s) => ({
        type: 'custom', name: s.name, clip: true,
        data: s.data.map((v, i) => (v ? [i, v[0], v[1]] : [i, '-', '-'])),
        encode: { x: 0, y: [1, 2] },
        renderItem: (_: unknown, api: any) => {
          const i = api.value(0), from = api.value(1), to = api.value(2);
          if (!Number.isFinite(from) || !Number.isFinite(to) || (from === to && o.zero !== false)) return;
          const band = api.size([1, 0])[0];
          const [lane, lanes] = s.lane || [0, 1];
          const width = Math.max(3, Math.min(lanes > 1 ? 14 : 30, (band * 0.72) / lanes));
          const x = api.coord([i, 0])[0] + (lane - (lanes - 1) / 2) * (width + 2);
          const a = api.coord([i, from])[1], b = api.coord([i, to])[1];
          return barShape(style, s.color, x, width, a, from === to ? a - 3 : b, api.coord([i, 0])[1]);
        },
      })),
      ...lines.map((l) => ({
        type: 'line', name: l.name, data: l.data, color: l.color, connectNulls: false, z: 3,
        showSymbol: style !== 'smooth', symbol: style === 'dots' ? 'circle' : 'rect', symbolSize: style === 'dots' ? 5 : 4,
        smooth: style === 'smooth', step: style === 'pixel' ? 'middle' : false,
        lineStyle: { width: style === 'dots' ? 1 : 2, type: style === 'dots' ? 'dotted' : 'solid' },
      })),
    ],
  }, true);
}

/** Sonnenraster: je Spalte ein Tag (oder Monat), je Zeile eine Stunde */
export function gridChart(
  el: HTMLElement, style: ChartStyle,
  o: { labels: string[]; titles: string[]; hours: number[]; cells: [number, number, number][]; max: number; note: string },
) {
  const ramp = theme.stats.sunRamp.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
  const color = (t: number) => {
    const p = Math.max(0, Math.min(1, t)) * (ramp.length - 1), i = Math.min(ramp.length - 2, Math.floor(p));
    return `rgb(${ramp[i].map((v, k) => Math.round(v + (ramp[i + 1][k] - v) * (p - i))).join(',')})`;
  };
  fresh(el).setOption({
    animation: false,
    textStyle: { fontFamily: theme.font },
    grid: { left: 46, right: 10, top: 8, bottom: 22 },
    tooltip: tooltip((p: any) => `${o.titles[p.value[0]]} · ${L.common.hourRange(o.hours[p.value[1]], o.hours[p.value[1]] + 1)}<br><b>${nf(p.value[2], 1)} kWh</b> ${o.note}`, 'item'),
    xAxis: { type: 'category', data: o.labels, axisLabel: { ...text(), hideOverlap: true }, axisLine: { show: false }, axisTick: { show: false } },
    yAxis: { type: 'category', data: o.hours.map((h) => h + 'h'), inverse: true, axisLabel: { ...text(), interval: 2 }, axisLine: { show: false }, axisTick: { show: false } },
    series: [{
      type: 'custom', data: o.cells, encode: { x: 0, y: 1 },
      renderItem: (_: unknown, api: any) => {
        const [x, y] = api.coord([api.value(0), api.value(1)]);
        const [w, h] = api.size([1, 1]);
        const t = o.max ? api.value(2) / o.max : 0;
        const fill = color(t);
        if (style === 'smooth') return { type: 'rect', shape: { x: x - w / 2 + 1, y: y - h / 2 + 1, width: w - 2, height: h - 2, r: 2 }, style: { fill } };
        // Stärke steckt doppelt drin: Helligkeit und Größe
        const d = Math.max(2, Math.min(w, h, 18) * (0.3 + 0.65 * Math.sqrt(Math.max(0, t))));
        return style === 'dots'
          ? { type: 'circle', shape: { cx: x, cy: y, r: d / 2 }, style: { fill } }
          : { type: 'rect', shape: { x: Math.round(x - d / 2), y: Math.round(y - d / 2), width: Math.round(d), height: Math.round(d) }, style: { fill } };
      },
    }],
  }, true);
}
