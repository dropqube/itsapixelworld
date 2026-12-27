/* Beispieldaten ohne Verbindung: ein erfundener Winter- und ein erfundener Sommertag. */
import type { Dataset, Point, Thermo, Vent } from '../state';
import type { Extras } from './extras';
import { SAMPLE_NAMES } from './family';
import { L, locale } from '../i18n';

const vent = (filterDue: string): Vent => ({
  on: true, profile: 'home', profiles: ['home', 'away', 'boost', 'fireplace', 'extra', 'auto'], speed: 40,
  speeds: { home: 40, away: 15, boost: 90 }, paused: false, autoTarget: 40, autoMode: null,
  co2: 650, hum: 40, rpm: 1400, tOutdoor: 2, tSupply: 20.5, tExtract: 22, tExhaust: 7, filterDue,
});

const extras = (): Extras => ({
  dish: 'idle', dishProgress: null, dishEnd: null, rinseLow: false, dryerW: null, fridgeW: null,
  wardrobe: false, socket: false, people: Array(6).fill(true), names: SAMPLE_NAMES, carHome: true,
  machine: { flow: 32, ret: 28, phe: 33, evaIn: 27, evaOut: 29, litres: 12, cop: 3.8, copDay: 3.6, copAvg: 3.7, compressor: true, starts: 4, air: 2, hz: 40, discharge: 52, eev: 120, fanRpm: 620, pumpPct: 40, pump: true, target: 32, defrosts: 100, way: 'room' },
  curve: { cold: -10, warm: 15, vCold: 38, vWarm: 26 },
});

/** ein erfundener Tag im Haus */
const demoDay = (h: number): Partial<Extras> => {
  const dish = h >= 12.5 && h < 14 ? 'run' : h >= 14 && h < 17 ? 'done' : 'idle';
  return {
    dish, dishProgress: dish === 'run' ? Math.round(((h - 12.5) / 1.5) * 100) : null, dishEnd: dish === 'run' ? 14 : null,
    dryerW: h >= 15 && h < 16.5 ? 850 : 0, fridgeW: (h * 3) % 2 < 1 ? 85 : 2,
    wardrobe: h < 7 || h >= 20.5, socket: h >= 18.5 && h < 23,
    // Arbeit, Einkauf, Schule
    people: [!(h >= 8 && h < 10.5), !(h >= 14.5 && h < 16), ...Array(4).fill(!(h >= 7.75 && h < 11.25))], carHome: !(h >= 8 && h < 10.5),
  };
};

const water = (current: number, target: number, mode: string): Thermo => ({
  current, target, mode, modes: ['off', 'eco', 'heat_pump', 'performance', 'high_demand'], min: 30, max: 70, step: 1,
});
const heat = (current: number, target: number, mode: string): Thermo => ({
  current, target, mode, modes: ['auto', 'cool', 'heat'], min: 7, max: 35, step: 0.5,
});

const bins = (days: [keyof typeof L.bins, string][]): [string, string][] => days.map(([k, d]) => [L.bins[k], d]);
const stamp = (d: Date) => `${d.toLocaleDateString(locale, { day: 'numeric', month: 'numeric' })} (${L.timeline.sample})`;

interface Weather { peak: number; rise: number; set: number; base: number; swing: number; wpDay: number; wpNight: number; storm: boolean }

/** ein Tag in Viertelstunden: Sonne als Glockenkurve, dazu ein üblicher Haushalt */
function points(w: Weather): Point[] {
  const pts: Point[] = [];
  let soc = 30, car = 38;
  for (let h = 0; h <= 24.001; h += 0.25) {
    const s = h > w.rise && h < w.set ? Math.sin((Math.PI * (h - w.rise)) / (w.set - w.rise)) : 0;
    const storm = w.storm && h >= 16 && h < 18 ? 0.2 : 1;
    const pv = s ? w.peak * Math.pow(s, 1.6) * storm * (1 - 0.12 * Math.max(0, Math.sin(h * 5.3) * Math.sin(h * 2.1))) : 0;
    const wp = h > 11 && h < 14.5 ? w.wpDay : w.wpNight, cw = h >= 11.5 && h < 17 && car < 90 && pv > 4000 ? 4200 : 0;
    const load = 450 + (h > 6.5 && h < 8 ? 1400 : 0) + (h > 11.8 && h < 12.6 ? 1100 : 0) + (h > 18 && h < 19.5 ? 1900 : 0) + wp + cw;
    let chg = 0, dis = 0;
    if (pv > load && soc < 100) chg = Math.min(pv - load, 3000);
    if (pv < load && soc > 10) dis = Math.min(load - pv, 3500);
    soc = Math.max(10, Math.min(100, soc + (((chg - dis) * 0.25) / 12000) * 100));
    car = Math.min(90, car + ((cw * 0.25) / 60000) * 100);
    const net = load + chg - pv - dis;
    pts.push({
      h, pv, imp: Math.max(0, net), exp: Math.max(0, -net), chg, dis, soc, wp, car: cw, carSoc: car,
      dhw: 46 + (h > 11 ? Math.min(8, (h - 11) * 2.3) : 0) - (h > 18 ? h - 18 : 0), room: 21.5 + 2.2 * s,
      tout: w.base + w.swing * Math.max(0, Math.sin((Math.PI * (h - 6)) / 16)) - (w.storm && h >= 16.3 && h < 19 ? 6 : 0),
    });
  }
  return pts;
}

export function real(): Dataset {
  const base = new Date(2027, 0, 15);
  return {
    pts: points({ peak: 3800, rise: 8, set: 16.6, base: -2, swing: 5, wpDay: 1100, wpNight: 650, storm: false }),
    from: 0, to: 24, now: 11.5, rise: 8, set: 16.6, base, stamp: stamp(base),
    wx: (h) => (h < 9.5 ? 'snowy' : h < 15 ? 'partlycloudy' : h < 20 ? 'cloudy' : 'snowy'),
    hum: 85, wind: 12, wdir: 290, rain: 0,
    water: water(48, 50, 'heat_pump'), heat: heat(21.8, 22, 'heat'),
    extras: { ...extras(), dryerW: 0, fridgeW: 80 }, timeline: demoDay, vent: vent('2027-03-15'), sg1: false, sg2: false, anlage: 'on', living: 21.9, carRest: 0,
    day: { label: L.common.today, pv: 9.4, imp: 14.2, exp: 0.3 }, total: 12480, rest: 6.2, in30: 2600, in60: 2900, meteo: 10.1,
    fc: [[9.4, 3, -2, 'partlycloudy'], [6.1, 2, -3, 'cloudy'], [3.2, 1, -1, 'snowy'], [11.8, 0, -6, 'sunny'], [8.7, 3, -4, 'partlycloudy'], [4.4, 5, 1, 'rainy'], [7.9, 4, 0, 'cloudy']],
    bins: bins([['organic', '2027-01-18'], ['residual', '2027-01-19'], ['paper', '2027-01-21'], ['organic', '2027-02-01'], ['residual', '2027-02-02'], ['packaging', '2027-02-09']]),
  };
}

export function demo(): Dataset {
  const base = new Date(2027, 5, 21);
  return {
    pts: points({ peak: 9800, rise: 5.1, set: 21.3, base: 14, swing: 13, wpDay: 650, wpNight: 40, storm: true }),
    from: 0, to: 24, now: 13.5, rise: 5.1, set: 21.3, base, stamp: stamp(base),
    wx: (h) => (h < 7 ? 'fog' : h < 14 ? 'sunny' : h < 15.5 ? 'partlycloudy' : h < 16 ? 'cloudy' : h < 18 ? 'lightning-rainy' : h < 19 ? 'partlycloudy' : 'sunny'),
    hum: 48, wind: 9, wdir: 250, rain: 0,
    water: water(52, 52, 'heat_pump'), heat: heat(24.6, 22, 'heat'),
    extras: { ...extras(), dryerW: 0, fridgeW: 85 }, timeline: demoDay,
    vent: { ...vent('2027-09-15'), co2: 540, hum: 47, tOutdoor: 24.5, tSupply: 22.8, tExtract: 25.1, tExhaust: 24.6 }, sg1: true, sg2: false, anlage: 'on', living: 24.6, carRest: 190,
    day: { label: L.common.today, pv: 34, imp: 1, exp: 13 }, total: 14120, rest: 31.5, in30: 8400, in60: 8100, meteo: 60.2,
    fc: [[62, 27, 15, 'sunny'], [59, 29, 16, 'sunny'], [39, 24, 14, 'partlycloudy'], [49, 19, 12, 'rainy'], [63, 22, 11, 'partlycloudy'], [65, 26, 13, 'sunny'], [54, 28, 15, 'sunny']],
    bins: bins([['organic', '2027-06-23'], ['residual', '2027-06-24'], ['paper', '2027-07-01'], ['organic', '2027-07-07'], ['residual', '2027-07-08'], ['packaging', '2027-07-13']]),
  };
}
