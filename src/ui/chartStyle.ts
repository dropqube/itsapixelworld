/* Ein Diagrammstil für alle Graphen, im Browser gespeichert. Startwert steht in theme.ts. */
import { theme } from './theme';

export type ChartStyle = 'dots' | 'pixel' | 'smooth';
const KEY = 'ipwChartStyle';
export const chartStyle = () => (localStorage.getItem(KEY) as ChartStyle) || theme.stats.style;
export const setChartStyle = (v: ChartStyle) => localStorage.setItem(KEY, v);
