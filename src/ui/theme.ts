/* Das Aussehen aller Graphen an einer Stelle. Hier ändern – mehr muss man nicht anfassen. */
export const theme = {
  font: 'Consolas, ui-monospace, monospace',
  ink: '#eaf5ff',
  dim: '#8194b6',
  accent: '#2ee6ff',
  panel: '#0b1122',
  grid: '#ffffff18',
  /** eine Farbe je Messgröße – gilt für Schilder und Graphen */
  series: {
    temp: '#ffd27a', pv: '#ffc233', grid: '#4da3ff', batt: '#2be3a7', home: '#eaf5ff', wp: '#b18cff',
    car: '#ff5fa8', dhw: '#f0644e', room: '#ff8a5b', vent: '#2be3a7', bins: '#2ee6ff',
  },
  /** kleiner Verlauf beim angeklickten Schild (ECharts) */
  chart: {
    height: 170,
    lineWidth: 2,
    areaOpacity: 0.22,
  },
  /** große Statistik und Wetterstation */
  stats: {
    /** Startstil aller Graphen: 'dots' | 'pixel' | 'smooth' – in Statistik und Wetterstation umschaltbar */
    style: 'dots' as 'dots' | 'pixel' | 'smooth',
    /** Rastermaß der Punkte und Pixel */
    cell: 7,
    // auf dunklem Grund auf Unterscheidbarkeit (auch bei Farbschwäche) geprüft
    solar: '#b98600', battery: '#199e70', grid: '#3987e5', electric: '#9085e9', heat: '#d95926', tempRange: '#a8642a',
    /** Sonnenraster von wenig nach viel */
    sunRamp: ['#3a2c18', '#7a5410', '#c08a08', '#ffd23f', '#fff2b0'],
  },
  /** 24-Stunden-Leiste unten links */
  timeline: { solarOpacity: 0.6, useWidth: 1.5 },
  /** Prognose-Balken unten Mitte */
  forecast: { top: '#ffd966', bottom: '#d28e05', barWidth: 13 },
};

export function applyTheme() {
  const css = document.documentElement.style;
  css.setProperty('--cy', theme.accent);
  css.setProperty('--ink', theme.ink);
  css.setProperty('--dim', theme.dim);
  css.setProperty('--panel', theme.panel);
  css.setProperty('--fc-top', theme.forecast.top);
  css.setProperty('--fc-bottom', theme.forecast.bottom);
  css.setProperty('--fc-w', theme.forecast.barWidth + 'px');
}
