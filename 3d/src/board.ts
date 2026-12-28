/* Tafel rechts im Bild: ausgewählte Werte immer im Blick. Liest nur, was in 2D oder in der Hausdatei verknüpft ist. */
import { locale, tr } from './i18n';
import { LEVELS, dayOf, warnColor, type Live, type Reading } from './live';
import type { House, Value } from './spec';

export const SECTIONS = { warn: tr('⚠ Warnungen'), power: tr('⚡ Strom'), solar: tr('🔆 PV-Prognose'), heat: tr('♨ Wärme'), weather: tr('⛅ Wetter'), rooms: tr('🌡 Räume'), car: tr('🚗 Auto'), bins: tr('🗑 Müllabfuhr'), devices: tr('🔌 Geräte'), people: tr('👪 Zu Hause') } as const;
export type SectionId = keyof typeof SECTIONS;
export interface Row { label: string; text: string; color?: string; hot?: boolean; bar?: number }
export interface Section { id: SectionId; title: string; rows: Row[] }

const WX: Record<string, string> = { sunny: tr('sonnig'), 'clear-night': tr('klare Nacht'), partlycloudy: tr('heiter bis wolkig'), cloudy: tr('bewölkt'), rainy: tr('Regen'), pouring: tr('starker Regen'), 'lightning-rainy': tr('Gewitter mit Regen'), lightning: tr('Gewitter'), snowy: tr('Schnee'), 'snowy-rainy': tr('Schneeregen'), fog: tr('Nebel'), windy: tr('windig'), 'windy-variant': tr('windig'), hail: tr('Hagel'), exceptional: tr('außergewöhnlich') };
export const BIN = { organic: '#3ecf6a', paper: '#3d8bff', packaging: '#ffd23f', residual: '#8a93a8' };
const nf = (v: number, d = 0) => v.toLocaleString(locale, { minimumFractionDigits: d, maximumFractionDigits: d });
export const dayName = (iso: string) => (iso === dayOf(0) ? tr('heute') : iso === dayOf(1) ? tr('morgen') : new Date(iso + 'T00:00:00').toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'numeric' }));
const time = (t: number) => new Date(t).toLocaleString(locale, { weekday: 'short', hour: '2-digit', minute: '2-digit' });

/** show formt einen Messwert, read liest ein Schild (live oder Beispiel). Es entstehen nur Abschnitte, für die es Werte gibt. */
export function board(live: Live, h: House, read: (v: Value) => Reading | undefined, show: (r: Reading | undefined) => string, wanted: SectionId[]): Section[] {
  const on = live.on, out: Section[] = [], any = (kind: Value['kind'], unit: string, label: string): Row[] => {
    // live zählt die 2D-Einrichtung, auch wenn das Haus kein solches Schild hat; sonst das Beispiel vom Schild
    const sign = h.values.find((v) => v.kind === kind && (v.unit === unit || (unit === 'W' && v.unit === 'kW'))), r = sign ? read(sign) : on ? live.read({ id: '', kind, label, at: '', example: 0, unit }, { ...h, values: [] }) : undefined;
    return r ? [{ label: label + (r.note ? ` · ${r.note}` : ''), text: show(r), ...(unit === '%' && typeof r.x === 'number' ? { bar: r.x } : {}) }] : [];
  };
  const num = (k: string, unit: string, label: string, d = 0): Row[] => { if (!on || !live.linked(k)) return []; const n = live.number(k, unit); return [{ label, text: n === null ? '–' : unit === 'W' ? show({ x: n, unit }) : `${nf(n, d)} ${unit}`.trim() }]; };
  const goal = (k: 'water' | 'heat', label: string): Row[] => { if (!on || !live.linked(k)) return []; const n = live.target(k); return [{ label, text: n === null ? '–' : `${nf(n, Number.isInteger(n) ? 0 : 1)} °C` }]; };
  const filter = (): Row[] => { const t = on ? Date.parse(live.text('ventFilter') ?? '') : NaN; return Number.isFinite(t) ? [{ label: t < Date.now() ? tr('Filter fällig seit') : tr('Filterwechsel'), text: new Date(t).toLocaleDateString(locale), ...(t < Date.now() ? { hot: true, color: '#ffc233' } : {}) }] : []; };
  const make: Record<SectionId, () => Row[]> = {
    warn: () => { const l = on ? live.warnings() : null; return !l ? [] : l.length ? l.slice(0, 4).map((w) => ({ label: w.advance ? tr('Vorabinformation') : LEVELS[w.level], text: w.title + (w.end ? ' ' + tr`(bis ${time(w.end)})` : ''), color: warnColor(w), hot: true })) : [{ label: tr('Wetterwarnungen'), text: tr('keine') }]; },
    power: () => [...any('pv', 'W', 'PV'), ...any('home', 'W', tr('Haus')), ...any('grid', 'W', tr('Netz')), ...any('batt', '%', tr('Batterie')), ...any('batt', 'W', tr('Batterie'))],
    solar: () => { if (!on) return []; const l = [...num('rest', 'kWh', tr('Heute noch'), 1)]; for (let i = 0; i < 4; i++) l.push(...num('fc' + i, 'kWh', i ? (i === 1 ? tr('Morgen') : dayName(dayOf(i))) : tr('Heute gesamt'), 1)); return l; },
    heat: () => [...any('wp', 'W', tr('Wärmepumpe')), ...num('copLive', '', tr('Arbeitszahl jetzt'), 1), ...num('mFlow', '°C', tr('Vorlauf'), 1), ...any('dhw', '°C', tr('Warmwasser')), ...goal('water', tr('Warmwasser Soll')), ...goal('heat', tr('Heizung Soll')), ...any('vent', '%', tr('Lüftung')), ...num('ventCo2', 'ppm', 'CO₂'), ...filter()],
    weather: () => { const c = on ? live.text('weather') : null; return [...(c ? [{ label: tr('Himmel'), text: WX[c] ?? c }] : []), ...any('temp', '°C', tr('Draußen')), ...any('wind', 'km/h', tr('Wind')), ...any('rain', 'mm', tr('Regen heute'))]; },
    rooms: () => h.values.filter((v) => v.kind === 'room').flatMap((v) => { const r = read(v); return r ? [{ label: v.label, text: show(r) }] : []; }),
    car: () => { const p = on ? live.plugged : null; return [...any('car', '%', tr('Ladestand')), ...any('car', 'W', tr('Ladeleistung')), ...(p === null ? [] : [{ label: tr('Ladekabel'), text: p ? tr('steckt') : tr('ab') }]), ...num('carRest', 'min', tr('Noch'))]; },
    bins: () => (on ? live.nextBins : []).map((b) => ({ label: b.name, text: dayName(b.day), color: BIN[b.kind], hot: b.day <= dayOf(1) })),
    devices: () => { if (!on) return []; const dry = live.linked('dryer') ? live.number('dryer', 'W') : undefined, dish = live.text('dishState'), l: Row[] = [];
      if (live.linked('dishState')) l.push({ label: tr('Spülmaschine'), text: dish === null ? '–' : /run|läuft|active|on$/i.test(dish) ? tr('läuft') : /finish|end|done|fertig/i.test(dish) || live.text('dishDone') === 'present' ? tr('fertig') : tr('aus') }); if (dry !== undefined) l.push({ label: tr('Trockner'), text: dry === null ? '–' : dry > 10 ? tr('läuft') : tr('aus') }); l.push(...num('fridge', 'W', tr('Kühlschrank'))); return l; },
    people: () => (on ? ['me', 'p2', 'p3', 'p4', 'p5', 'p6'] : []).filter((k) => live.linked(k)).map((k) => ({ label: live.name(k) || tr('Person'), text: live.text(k) === 'home' ? tr('zu Hause') : live.text(k) === null ? '–' : tr('unterwegs') })),
  };
  for (const id of Object.keys(SECTIONS) as SectionId[]) if (wanted.includes(id)) { const rows = make[id](); if (rows.length) out.push({ id, title: SECTIONS[id], rows }); }
  return out;
}
