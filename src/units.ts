/* Einheiten: Intern rechnet das Dashboard metrisch (°C, km/h, mm, hPa, l/min).
   Beim Einlesen wird aus der Einheit der Entität umgerechnet, angezeigt wird im Einheitensystem
   von Home Assistant, und Sollwerte gehen in dessen Einheit zurück. */
import { nf } from './format';

/** Einheiten der Anzeige */
export const units = { temp: '°C', speed: 'km/h', rain: 'mm', pressure: 'hPa', flow: 'l/min' };

/** `unit_system` aus der Home-Assistant-Konfiguration */
export function setUnitSystem(u?: { temperature?: string; wind_speed?: string; accumulated_precipitation?: string; volume?: string }) {
  units.temp = u?.temperature === '°F' ? '°F' : '°C';
  units.speed = u?.wind_speed === 'mph' ? 'mph' : 'km/h';
  units.rain = u?.accumulated_precipitation === 'in' ? 'in' : 'mm';
  units.pressure = units.rain === 'in' ? 'inHg' : 'hPa';
  units.flow = u?.volume === 'gal' ? 'gal/min' : 'l/min';
}

type Value = number | null | undefined;
type Unit = string | null | undefined;
const map = <T extends Value>(v: T, f: (n: number) => number) => (typeof v === 'number' ? f(v) : v) as T;

const SPEED: Record<string, number> = { 'm/s': 3.6, mph: 1.609344, 'ft/s': 1.09728, kn: 1.852 };
const PRESSURE: Record<string, number> = { inHg: 33.8639, mmHg: 1.33322, psi: 68.9476, kPa: 10, Pa: 0.01 };
const LENGTH: Record<string, number> = { in: 25.4, cm: 10 };
const FLOW: Record<string, number> = { 'gal/min': 3.785411784, 'm³/h': 1000 / 60, 'm³/min': 1000, 'L/h': 1 / 60, 'L/s': 60 };
const GAL = FLOW['gal/min'];

/* ---------- Einlesen: nach metrisch ---------- */
export const toC = <T extends Value>(v: T, from: Unit) => map(v, (n) => (from === '°F' ? (n - 32) / 1.8 : from === 'K' ? n - 273.15 : n));
export const toKmh = <T extends Value>(v: T, from: Unit) => map(v, (n) => n * (SPEED[from ?? ''] ?? 1));
/** Regenmenge oder -rate („in“, „in/h“ …) nach mm */
export const toMm = <T extends Value>(v: T, from: Unit) => map(v, (n) => n * (LENGTH[(from ?? '').split('/')[0]] ?? 1));
export const toHpa = <T extends Value>(v: T, from: Unit) => map(v, (n) => n * (PRESSURE[from ?? ''] ?? 1));
export const toLmin = <T extends Value>(v: T, from: Unit) => map(v, (n) => n * (FLOW[from ?? ''] ?? 1));

/* ---------- Anzeige: von metrisch in die Einheit der Anzeige ---------- */
export const tempValue = <T extends Value>(c: T) => map(c, (n) => (units.temp === '°F' ? n * 1.8 + 32 : n));
/** Temperaturunterschied, ohne die 32 Grad Versatz */
export const deltaValue = <T extends Value>(k: T) => map(k, (n) => (units.temp === '°F' ? n * 1.8 : n));
export const speedValue = <T extends Value>(kmh: T) => map(kmh, (n) => (units.speed === 'mph' ? n / SPEED.mph : n));
export const rainValue = <T extends Value>(mm: T) => map(mm, (n) => (units.rain === 'in' ? n / LENGTH.in : n));
export const pressureValue = <T extends Value>(hpa: T) => map(hpa, (n) => (units.pressure === 'inHg' ? n / PRESSURE.inHg : n));
export const flowValue = <T extends Value>(lmin: T) => map(lmin, (n) => (units.flow === 'gal/min' ? n / GAL : n));

/** Nachkommastellen: Zoll und inHg brauchen mehr */
export const rainDigits = (metric = 1) => (units.rain === 'in' ? 2 : metric);
export const pressureDigits = () => (units.pressure === 'inHg' ? 2 : 0);

const text = (v: Value, unit: string, digits: number) => (v === null || v === undefined ? '–' : `${nf(v, digits)} ${unit}`);
export const fmtTemp = (c: Value, digits = 1) => text(tempValue(c), units.temp, digits);
export const fmtSpeed = (kmh: Value, digits = 0) => text(speedValue(kmh), units.speed, digits);
export const fmtRain = (mm: Value, digits = 1) => text(rainValue(mm), units.rain, rainDigits(digits));
export const fmtRainRate = (mm: Value) => text(rainValue(mm), units.rain + '/h', rainDigits(1));
export const fmtPressure = (hpa: Value) => text(pressureValue(hpa), units.pressure, pressureDigits());
