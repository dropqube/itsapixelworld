/* Bester Zeitpunkt für große Verbraucher aus der Solcast-Vorhersage */
import { D, H, mode } from '../state';
import { has } from '../config/features';
import { L, locale } from '../i18n';

/** Vorhersage in Halbstunden: [Tag (0 = heute, 1 = morgen), Uhrzeit, kW] */
export type Slot = [number, number, number];

const HOURS = 3, ENOUGH = 4; // kWh im Fenster, ab denen sich das Warten lohnt

/** ohne Verbindung: aus der Tagessumme eine Glockenkurve */
function estimate(): Slot[] {
  const list: Slot[] = [], len = D.set - D.rise;
  for (const day of [0, 1])
    for (let h = 0; h < 24; h += 0.5) {
      const x = (h + 0.25 - D.rise) / len;
      if (x > 0 && x < 1) list.push([day, h, ((D.fc[day]?.[0] || 0) * Math.sin(Math.PI * x) * Math.PI) / (2 * len)]);
    }
  return list;
}

export interface Window { day: number; from: number; kwh: number }

export function bestWindow(): Window | null {
  if (mode === 'past') return null;
  const slots = D.slots?.length ? D.slots : estimate();
  // im simulierten Tag zählt die dargestellte Uhrzeit
  const now = (mode === 'demo' ? H : D.now) % 24;
  const best = (day: number): Window | null => {
    let top: Window | null = null;
    for (let from = 0; from <= 24 - HOURS; from += 0.5) {
      if (day === 0 && from < now - 0.5) continue;
      const kwh = slots.reduce((s, [d, h, kw]) => (d === day && h >= from && h < from + HOURS ? s + kw * 0.5 : s), 0);
      if (!top || kwh > top.kwh) top = { day, from, kwh };
    }
    return top && top.kwh >= ENOUGH ? top : null;
  };
  return best(0) || best(1);
}

const clock = (h: number) => `${Math.floor(h)}:${h % 1 ? '30' : '00'}`;
/** kurz für die Überschrift, lang für die Sprechblase */
export function bestText(long = false): string {
  if (mode === 'past' || !has('forecast')) return '';
  const w = bestWindow();
  if (w) {
    const span = L.best.span(w.day ? L.best.tomorrow : L.best.today, clock(w.from), clock(w.from + HOURS));
    return long ? L.best.long(span, Math.round(w.kwh)) : L.best.short(span);
  }
  // heute und morgen zu wenig: der sonnigste Tag danach
  let top = 0;
  D.fc.forEach((f, i) => { if (i >= 2 && (!top || f[0] > D.fc[top][0])) top = i; });
  if (!top || !D.fc[top][0]) return '';
  const day = new Date(D.base.getFullYear(), D.base.getMonth(), D.base.getDate() + top).toLocaleDateString(locale, { weekday: 'long' });
  const kwh = Math.round(D.fc[top][0]);
  return long ? L.best.laterLong(day, kwh) : L.best.laterShort(day);
}
