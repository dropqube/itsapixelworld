/* Ein Diagrammstil für alle Graphen, im Browser und im Home-Assistant-Benutzer gespeichert. Startwert steht in theme.ts. */
import { theme } from './theme';
import { keep } from '../data/cloud';

export type ChartStyle = 'dots' | 'pixel' | 'smooth';
const KEY = 'ipwChartStyle';
export const chartStyle = () => (localStorage.getItem(KEY) as ChartStyle) || theme.stats.style;
export const setChartStyle = (v: ChartStyle) => keep(KEY, v);
