/* Geräte, Lampen, Anwesenheit, Wärmepumpen-Innenleben und Heizkurve – samt Test-Schaltern */
import { D, H, mode, occasion } from '../state';
import { isChild, members } from './family';

export interface Machine {
  flow: number | null; ret: number | null; phe: number | null; evaIn: number | null; evaOut: number | null;
  litres: number | null; cop: number | null; copDay: number | null; copAvg: number | null;
  compressor: boolean | null; starts: number | null;
  air?: number | null; hz?: number | null; discharge?: number | null; eev?: number | null; fanRpm?: number | null;
  pumpPct?: number | null; pump?: boolean | null; target?: number | null; defrosts?: number | null;
  way?: 'room' | 'tank' | null; defrost?: boolean; cooling?: boolean; backup?: boolean; booster?: boolean;
}
/** Heizkurve der Wärmepumpe: zwei Punkte (FSV 2011/2021 kalt, 2012/2022 mild) */
export interface Curve { cold: number; warm: number; vCold: number; vWarm: number }
export interface Extras {
  dish: 'idle' | 'run' | 'done' | null; dishProgress: number | null; dishEnd: number | null; rinseLow: boolean;
  dryerW: number | null; fridgeW: number | null;
  wardrobe: boolean | null; socket: boolean | null;
  /** Anwesenheit je Person (Reihenfolge wie PEOPLE) */
  people: boolean[]; names?: string[]; carHome: boolean;
  machine: Machine; curve: Curve | null;
}
export type Lamp = 'wardrobe' | 'socket';

export const test = { bin: 'auto', dish: 'auto', dryer: 'auto', lamps: 'auto', me: 'auto', car: 'auto', moon: 'auto', warn: 'auto', outlook: 'auto' };
/** von Hand geschaltete Lampen im Probemodus */
export const manual: Partial<Record<Lamp, boolean>> = {};
export const resetManual = () => { delete manual.wardrobe; delete manual.socket; };

/** der aktuelle Stand: Datensatz, Tagesablauf der Simulation und Test-Schalter übereinander */
/** ist überhaupt jemand daheim? */
export const anyoneHome = () => { const p = ext().people; return members().some((m) => p[m.id]); };
export function ext(): Extras {
  if (mode === 'live') return D.extras;
  const x: Extras = { ...D.extras, ...D.timeline?.(((H % 24) + 24) % 24), ...manual };
  if (test.dish !== 'auto') {
    x.dish = test.dish as Extras['dish'];
    x.dishProgress = x.dish === 'run' ? 45 : null;
    x.dishEnd = x.dish === 'run' ? (H + 1.2) % 24 : null;
  }
  if (test.dryer !== 'auto') x.dryerW = test.dryer === 'on' ? 850 : 0;
  if (test.lamps !== 'auto') { x.wardrobe = test.lamps === 'on'; x.socket = test.lamps === 'on'; }
  if (test.me !== 'auto') { const kids = members().filter((m) => isChild(m.kind)).map((m) => m.id); x.people = x.people.map((_, i) => test.me === 'home' || (test.me === 'kids' && kids.includes(i))); }
  if (test.car !== 'auto') x.carHome = test.car === 'home';
  return x;
}
/** Tonnen, die morgen geleert werden – heute Abend müssen sie raus */
export function dueBins(): string[] {
  if (mode === 'past') return [];
  const t = new Date(D.base.getFullYear(), D.base.getMonth(), D.base.getDate() + 1);
  const iso = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  const due = D.bins.filter(([, d]) => d === iso).map(([n]) => n);
  // zum Ausprobieren: die nächste Tonne ist „morgen“ dran
  return mode !== 'live' && test.bin === 'due' && D.bins.length ? [D.bins[0][0]] : due;
}

export const dryerOn = () => (ext().dryerW ?? 0) > 10;

/* ---------- Anlässe ---------- */
function easter(year: number) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  return new Date(year, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1);
}

/** welcher Schmuck gerade hängt */
export function deco(): 'xmas' | 'easter' | 'autumn' | null {
  if (occasion === 'xmas' || occasion === 'newyear') return 'xmas';
  if (occasion === 'easter' || occasion === 'autumn') return occasion;
  if (occasion === 'none') return null;
  const d = D.base, m = d.getMonth();
  if (m === 11 || (m === 0 && d.getDate() <= 6)) return 'xmas';
  if (m === 9 || (m === 10 && d.getDate() <= 5)) return 'autumn';
  const days = (+d - +easter(d.getFullYear())) / 864e5;
  return days >= -7 && days <= 1.5 ? 'easter' : null;
}
export function fireworks() {
  if (occasion === 'newyear') return true;
  if (occasion !== 'auto') return false;
  const d = D.base, h = ((H % 24) + 24) % 24;
  return (d.getMonth() === 11 && d.getDate() === 31 && h >= 18) || (d.getMonth() === 0 && d.getDate() === 1 && h < 3);
}
