import * as echarts from 'echarts/core';
import { LineChart } from 'echarts/charts';
import { GridComponent, TooltipComponent, MarkLineComponent, DataZoomComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import { clockS, nf } from '../format';
import { theme } from './theme';
import { chartStyle } from './chartStyle';

echarts.use([LineChart, GridComponent, TooltipComponent, MarkLineComponent, DataZoomComponent, CanvasRenderer]);

export interface Series {
  data: [number, number][];
  color: string;
  unit: string;
  decimals: number;
  from: number;
  to: number;
  cursor: number;
  /** y-Achse bei 0 beginnen (nicht für Temperaturen) */
  zero: boolean;
}

let chart: ReturnType<typeof echarts.init> | null = null;

export function showChart(el: HTMLElement, s: Series) {
  el.style.height = theme.chart.height + 'px';
  if (!chart) {
    chart = echarts.init(el);
    new ResizeObserver(() => chart?.resize()).observe(el);
  }
  const text = { color: theme.dim, fontFamily: theme.font, fontSize: 11 };
  const style = chartStyle();
  chart.setOption(
    {
      animation: false,
      textStyle: { fontFamily: theme.font },
      grid: { left: 42, right: 12, top: 22, bottom: 22 },
      tooltip: {
        trigger: 'axis',
        backgroundColor: theme.panel,
        borderColor: s.color,
        borderRadius: 0,
        textStyle: { ...text, color: theme.ink },
        formatter: (p: { value: [number, number] }[]) => `${clockS(p[0].value[0])}<br><b>${nf(p[0].value[1], s.decimals)} ${s.unit}</b>`,
      },
      // Mausrad zoomt, ziehen verschiebt
      dataZoom: [{ type: 'inside', filterMode: 'none' }],
      xAxis: {
        type: 'value', min: s.from, max: s.to, interval: 6,
        axisLabel: { ...text, formatter: (h: number) => clockS(h).slice(0, 2) + 'h', hideOverlap: true },
        axisLine: { lineStyle: { color: theme.grid } }, splitLine: { show: false },
      },
      yAxis: {
        type: 'value', scale: !s.zero, name: s.unit, nameTextStyle: text,
        axisLabel: { ...text, formatter: (v: number) => nf(v, Number.isInteger(v) ? 0 : 1) },
        splitLine: { lineStyle: { color: theme.grid } },
      },
      series: [
        {
          type: 'line', data: s.data, color: s.color, showSymbol: style === 'dots', symbol: style === 'dots' ? 'circle' : 'rect', symbolSize: style === 'dots' ? 4 : 7,
          smooth: style === 'smooth', step: style === 'pixel' ? 'middle' : false,
          lineStyle: { width: style === 'dots' ? 1 : theme.chart.lineWidth, type: style === 'dots' ? 'dotted' : 'solid' }, areaStyle: { opacity: theme.chart.areaOpacity },
          markLine: { silent: true, symbol: 'none', animation: false, label: { show: false }, lineStyle: { color: '#ffffff88', type: 'solid' }, data: [{ xAxis: s.cursor }] },
        },
      ],
    },
    { replaceMerge: ['series'] },
  );
  chart.resize();
}
