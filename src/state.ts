/** Gemeinsamer Zustand von Szene und Oberfläche. */
import type { Extras } from './data/extras';

export interface Point {
  h: number; pv: number; imp: number; exp: number; chg: number; dis: number; soc: number;
  tout: number | null; wp: number | null; car: number | null; carSoc: number | null; dhw: number | null; room: number | null;
}
export interface Thermo {
  current: number | null; target: number | null; mode: string; modes: string[]; min: number; max: number; step: number;
}
export type Profile = 'home' | 'away' | 'boost';
export interface Vent {
  on: boolean; profile: string; profiles: string[];
  /** aktuelle Drehzahl in %, 0 = aus */
  speed: number;
  speeds: Record<Profile, number | null>;
  /** eigene Automatik: pausiert? (null = gibt es nicht), Zielstufe und Modus */
  paused: boolean | null; autoTarget: number | null; autoMode: string | null;
  co2: number | null; hum: number | null; rpm: number | null;
  tOutdoor: number | null; tSupply: number | null; tExtract: number | null; tExhaust: number | null;
  /** Datum des nächsten Filterwechsels */
  filterDue: string | null;
}
export interface Dataset {
  pts: Point[]; from: number; to: number; now: number; rise: number; set: number; base: Date; stamp: string;
  wx: (h: number) => string;
  hum: number | null; wind: number; wdir: number | null; rain: number;
  water: Thermo; heat: Thermo;
  extras: Extras; timeline?: (hour: number) => Partial<Extras>;
  vent: Vent; sg1: boolean; sg2: boolean; anlage: string; living: number | null; carRest: number | null;
  day: { label: string; pv: number; imp: number; exp: number };
  total: number; rest: number | null; in30: number | null; in60: number | null; meteo: number | null;
  fc: [number, number | undefined, number | undefined, string][];
  bins: [string, string][];
  /** PV-Vorhersage in Halbstunden: Tag, Uhrzeit, kW */
  slots?: [number, number, number][];
  /** verknüpft, aber gerade ohne Messwert: dann „–“ statt einer erfundenen Null */
  silent?: Partial<Record<string, boolean>>;
}
export type Mode = 'real' | 'demo' | 'live' | 'past';

export let D: Dataset;
export let H = 0;
export let mode: Mode = 'real';
export let sel: string | null = null;
export let playing = false;
export let wxOverride = 'auto';

export const setData = (d: Dataset) => { D = d; };
export const setH = (v: number) => { H = v; };
export const setModeName = (m: Mode) => { mode = m; };
export const setSel = (k: string | null) => { sel = k; };
export const setPlaying = (v: boolean) => { playing = v; };
export const setWxOverride = (v: string) => { wxOverride = v; };

export const filterOverdue = () => !!D.vent.filterDue && new Date(D.vent.filterDue) < D.base;
export const at = (h: number): Point => D.pts.reduce((a, b) => (Math.abs(b.h - h) < Math.abs(a.h - h) ? b : a));
export const home = (p: Point) => Math.max(0, p.pv + p.dis + p.imp - p.chg - p.exp);
export let occasion = 'auto';
export const setOccasion = (v: string) => { occasion = v; };
export let seasonOverride = 'auto';
export const setSeasonOverride = (v: string) => { seasonOverride = v; };
export const season = () => {
  if (seasonOverride !== 'auto') return seasonOverride;
  if (occasion === 'xmas' || occasion === 'newyear') return 'winter';
  if (occasion === 'easter') return 'spring';
  if (occasion === 'autumn') return 'autumn';
  const m = D.base.getMonth();
  return m === 11 || m < 2 ? 'winter' : m < 5 ? 'spring' : m < 8 ? 'summer' : 'autumn';
};
export const binList = () => {
  const seen = new Set<string>();
  return D.bins.filter((b) => !seen.has(b[0]) && seen.add(b[0])).slice(0, 5);
};
