import { tr } from './i18n';
/* Wetter im Bild. Regeln und Stärken wie in der 2D-Version (src/scene/weather.ts), damit beide dasselbe zeigen. */
export interface Weather { cloud: number; rain: number; snow: number; fog: number; storm: boolean; /** 0 bis 1, 1 ab 55 km/h */ wind: number; /** Sturm: 0 bis 45 km/h, 1 ab 80 km/h */ gale: number; /** Hagel */ hail: number }
export const CLEAR: Weather = { cloud: 0.4, rain: 0, snow: 0, fog: 0, storm: false, wind: 0.15, gale: 0, hail: 0 };
const BASE: Record<string, [number, number, number, number]> = {
  sunny: [0.08, 0, 0, 0], 'clear-night': [0.05, 0, 0, 0], partlycloudy: [0.4, 0, 0, 0], cloudy: [0.85, 0, 0, 0], fog: [0.6, 0, 0, 1], rainy: [0.85, 0.45, 0, 0], pouring: [1, 1, 0, 0.25],
  lightning: [0.95, 0.2, 0, 0], 'lightning-rainy': [1, 0.85, 0, 0], snowy: [0.85, 0, 0.8, 0.15], 'snowy-rainy': [0.9, 0.3, 0.4, 0.15], hail: [0.95, 0.6, 0, 0], windy: [0.45, 0, 0, 0], 'windy-variant': [0.7, 0, 0, 0], exceptional: [1, 0.8, 0, 0.2],
};
/** cond = Zustand der Wetter-Entität, temp in °C, rate = Regen in mm/h, kmh = Wind */
export function weather(cond: string, temp: number | null, rate: number, kmh: number): Weather {
  let [cloud, rain, snow, fog] = Object.hasOwn(BASE, cond) ? BASE[cond] : [0.5, 0, 0, 0]; if (rate > 0) rain = Math.max(rain, Math.min(1, 0.25 + rate / 8));
  // unter dem Gefrierpunkt wird Regen zu Schnee
  if (rain && temp !== null && temp <= 0.5) { snow = Math.max(snow, rain); rain = 0; }
  const v = cond.startsWith('windy') ? Math.max(kmh, 55) : kmh, gale = Math.min(1, Math.max(0, (v - 45) / 35)); if (gale && snow) fog = Math.max(fog, 0.15 + 0.5 * gale * snow); // Schneesturm: kaum Sicht
  if (gale) cloud = Math.max(cloud, 0.7 + 0.28 * gale);
  return { cloud, rain, snow, fog, gale, hail: cond === 'hail' ? 1 : 0, storm: cond.startsWith('lightning'), wind: Math.min(1, v / 55) };
}
/** Auswahl zum Ausprobieren */
export const CHOICES: Record<string, string> = { sunny: tr('☀ Sonne'), partlycloudy: tr('⛅ Leicht bewölkt'), cloudy: tr('☁ Wolken'), rainy: tr('🌧 Regen'), 'lightning-rainy': tr('⛈ Gewitter'), pouring: tr('🌧 Starkregen'), hail: tr('🧊 Hagel'), fog: tr('🌫 Nebel'), windy: tr('💨 Wind'), storm: tr('🌪 Sturm'), blizzard: tr('🌨 Schneesturm') };
/** gewählte Lage. Sturm und Schneesturm gibt es in Home Assistant nicht als eigenen Zustand, dort entstehen sie aus Schnee und Windgeschwindigkeit. */
export const chosen = (k: string): Weather => (k === 'storm' ? weather('windy-variant', 12, 0, 85) : k === 'blizzard' ? weather('snowy', -4, 0, 85) : weather(k, 12, 0, k === 'lightning-rainy' ? 35 : 10));
/** Eine geltende Sturm- oder Schneewarnung verstärkt das Bild, auch wenn die eigene Wetterstation wenig meldet */
export function warned(w: Weather, list: { level: number; advance: boolean; title: string }[]): Weather {
  let { gale, snow, rain, cloud, fog, wind } = w; for (const q of list) { if (q.advance) continue; const s = q.title.toUpperCase(); if (/STURM|ORKAN|BÖEN/.test(s) && !/GEWITTER/.test(s)) { gale = Math.max(gale, [0.25, 0.5, 0.8, 1][q.level - 1]); wind = 1; } if (/SCHNEE(FALL|VERWEHUNG|STURM)/.test(s)) { snow = Math.max(snow, 0.8); rain = 0; cloud = Math.max(cloud, 0.85); } }
  if (gale) cloud = Math.max(cloud, 0.7 + 0.28 * gale); if (gale && snow) fog = Math.max(fog, 0.15 + 0.5 * gale * snow); return { ...w, gale, snow, rain, cloud, fog, wind };
}
/** Hat es geschneit, bleibt der Schnee bei Frost liegen. Bei Plusgraden ist er nach sechs Stunden weg. since = letzter Schneefall */
export const lies = (since: number, temp: number | null, now: number) => since > 0 && now - since < (temp !== null && temp <= 1 ? 14 * 864e5 : 6 * 36e5);

/** Verlauf: ab at (ms) gilt dieser Zustand, temp in °C */
export interface Past { at: number; cond: string; temp: number | null }
/** Liegt nach diesem Verlauf noch Schnee? Er schmilzt nach insgesamt sechs Stunden über 1 °C, spätestens nach 14 Tagen. hourly = gemessene Stundenmittel draußen, genauer als die Wetter-Entität */
export function snowCover(past: Past[], hourly: { at: number; temp: number }[], now: number): boolean {
  const H = 36e5, by = new Map(hourly.map((h) => [Math.floor(h.at / H), h.temp])), l = [...past].sort((a, b) => a.at - b.at); let last = 0, warm = 0;
  l.forEach((p, i) => {
    const end = Math.min(now, l[i + 1]?.at ?? now);
    for (let t = p.at; t < end; ) { const step = Math.min(end, (Math.floor(t / H) + 1) * H), temp = by.get(Math.floor(t / H)) ?? p.temp; if (weather(p.cond, temp, 0, 0).snow > 0) { last = step; warm = 0; } else if (temp === null || temp > 1) warm += step - t; t = step; }
  });
  return last > 0 && warm < 6 * H && now - last < 14 * 24 * H;
}
