/* Wetter im Bild. Regeln und Stärken wie in der 2D-Version (src/scene/weather.ts), damit beide dasselbe zeigen. */
export interface Weather { cloud: number; rain: number; snow: number; fog: number; storm: boolean; /** 0 bis 1, 1 ab 55 km/h */ wind: number }
export const CLEAR: Weather = { cloud: 0.4, rain: 0, snow: 0, fog: 0, storm: false, wind: 0.15 };
const BASE: Record<string, [number, number, number, number]> = {
  sunny: [0.08, 0, 0, 0], 'clear-night': [0.05, 0, 0, 0], partlycloudy: [0.4, 0, 0, 0], cloudy: [0.85, 0, 0, 0], fog: [0.6, 0, 0, 1], rainy: [0.85, 0.45, 0, 0], pouring: [1, 1, 0, 0.25],
  lightning: [0.95, 0.2, 0, 0], 'lightning-rainy': [1, 0.85, 0, 0], snowy: [0.85, 0, 0.8, 0.15], 'snowy-rainy': [0.9, 0.3, 0.4, 0.15], hail: [0.95, 0.6, 0, 0], windy: [0.45, 0, 0, 0], 'windy-variant': [0.7, 0, 0, 0], exceptional: [1, 0.8, 0, 0.2],
};
/** cond = Zustand der Wetter-Entität, temp in °C, rate = Regen in mm/h, kmh = Wind */
export function weather(cond: string, temp: number | null, rate: number, kmh: number): Weather {
  let [cloud, rain, snow, fog] = Object.hasOwn(BASE, cond) ? BASE[cond] : [0.5, 0, 0, 0]; if (rate > 0) rain = Math.max(rain, Math.min(1, 0.25 + rate / 8));
  // unter dem Gefrierpunkt wird Regen zu Schnee
  if (rain && temp !== null && temp <= 0.5) { snow = Math.max(snow, rain); rain = 0; }
  return { cloud, rain, snow, fog, storm: cond.startsWith('lightning'), wind: Math.min(1, (cond.startsWith('windy') ? 55 : kmh) / 55) };
}
/** Auswahl zum Ausprobieren */
export const CHOICES: Record<string, string> = { sunny: '☀ Sonne', cloudy: '☁ Wolken', rainy: '🌧 Regen', 'lightning-rainy': '⛈ Gewitter', snowy: '❄ Schnee', fog: '🌫 Nebel', windy: '💨 Wind' };
/** Hat es geschneit, bleibt der Schnee bei Frost liegen. Bei Plusgraden ist er nach sechs Stunden weg. since = letzter Schneefall */
export const lies = (since: number, temp: number | null, now: number) => since > 0 && now - since < (temp !== null && temp <= 1 ? 14 * 864e5 : 6 * 36e5);
