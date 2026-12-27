/* Tafel rechts im Bild: ausgewählte Werte immer im Blick. Liest nur, was in 2D oder in der Hausdatei verknüpft ist. */
import { LEVELS, dayOf, warnColor, type Live, type Reading } from './live';
import type { House, Value } from './spec';

export const SECTIONS = { warn: '⚠ Warnungen', power: '⚡ Strom', solar: '🔆 PV-Prognose', heat: '♨ Wärme', weather: '⛅ Wetter', rooms: '🌡 Räume', car: '🚗 Auto', bins: '🗑 Müllabfuhr', devices: '🔌 Geräte', people: '👪 Zu Hause' } as const;
export type SectionId = keyof typeof SECTIONS;
export interface Row { label: string; text: string; color?: string; hot?: boolean; bar?: number }
export interface Section { id: SectionId; title: string; rows: Row[] }

const WX: Record<string, string> = { sunny: 'sonnig', 'clear-night': 'klare Nacht', partlycloudy: 'heiter bis wolkig', cloudy: 'bewölkt', rainy: 'Regen', pouring: 'starker Regen', 'lightning-rainy': 'Gewitter mit Regen', lightning: 'Gewitter', snowy: 'Schnee', 'snowy-rainy': 'Schneeregen', fog: 'Nebel', windy: 'windig', 'windy-variant': 'windig', hail: 'Hagel', exceptional: 'außergewöhnlich' };
const BIN = { organic: '#3ecf6a', paper: '#3d8bff', packaging: '#ffd23f', residual: '#8a93a8' };
const nf = (v: number, d = 0) => v.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
export const dayName = (iso: string) => (iso === dayOf(0) ? 'heute' : iso === dayOf(1) ? 'morgen' : new Date(iso + 'T00:00:00').toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' }));
const time = (t: number) => new Date(t).toLocaleString('de-DE', { weekday: 'short', hour: '2-digit', minute: '2-digit' });

/** show formt einen Messwert, read liest ein Schild (live oder Beispiel). Es entstehen nur Abschnitte, für die es Werte gibt. */
export function board(live: Live, h: House, read: (v: Value) => Reading | undefined, show: (r: Reading | undefined) => string, wanted: SectionId[]): Section[] {
  const on = live.on, out: Section[] = [], any = (kind: Value['kind'], unit: string, label: string): Row[] => {
    // live zählt die 2D-Einrichtung, auch wenn das Haus kein solches Schild hat; sonst das Beispiel vom Schild
    const sign = h.values.find((v) => v.kind === kind && (v.unit === unit || (unit === 'W' && v.unit === 'kW'))), r = sign ? read(sign) : on ? live.read({ id: '', kind, label, at: '', example: 0, unit }, { ...h, values: [] }) : undefined;
    return r ? [{ label: label + (r.note ? ` · ${r.note}` : ''), text: show(r), ...(unit === '%' && typeof r.x === 'number' ? { bar: r.x } : {}) }] : [];
  };
  const num = (k: string, unit: string, label: string, d = 0): Row[] => { if (!on || !live.linked(k)) return []; const n = live.number(k, unit); return [{ label, text: n === null ? '–' : unit === 'W' ? show({ x: n, unit }) : `${nf(n, d)} ${unit}`.trim() }]; };
  const make: Record<SectionId, () => Row[]> = {
    warn: () => { const l = on ? live.warnings() : null; return !l ? [] : l.length ? l.slice(0, 4).map((w) => ({ label: w.advance ? 'Vorabinformation' : LEVELS[w.level], text: w.title + (w.end ? ` (bis ${time(w.end)})` : ''), color: warnColor(w), hot: true })) : [{ label: 'Wetterwarnungen', text: 'keine' }]; },
    power: () => [...any('pv', 'W', 'PV'), ...any('home', 'W', 'Haus'), ...any('grid', 'W', 'Netz'), ...any('batt', '%', 'Batterie'), ...any('batt', 'W', 'Batterie')],
    solar: () => { if (!on) return []; const l = [...num('rest', 'kWh', 'Heute noch', 1)]; for (let i = 0; i < 4; i++) l.push(...num('fc' + i, 'kWh', i ? (i === 1 ? 'Morgen' : dayName(dayOf(i))) : 'Heute gesamt', 1)); return l; },
    heat: () => [...any('wp', 'W', 'Wärmepumpe'), ...num('copLive', '', 'Arbeitszahl jetzt', 1), ...num('mFlow', '°C', 'Vorlauf', 1), ...any('dhw', '°C', 'Warmwasser'), ...any('vent', '%', 'Lüftung')],
    weather: () => { const c = on ? live.text('weather') : null; return [...(c ? [{ label: 'Himmel', text: WX[c] ?? c }] : []), ...any('temp', '°C', 'Draußen'), ...any('wind', 'km/h', 'Wind'), ...any('rain', 'mm', 'Regen heute')]; },
    rooms: () => h.values.filter((v) => v.kind === 'room').flatMap((v) => { const r = read(v); return r ? [{ label: v.label, text: show(r) }] : []; }),
    car: () => { const p = on ? live.plugged : null; return [...any('car', '%', 'Ladestand'), ...any('car', 'W', 'Ladeleistung'), ...(p === null ? [] : [{ label: 'Ladekabel', text: p ? 'steckt' : 'ab' }]), ...num('carRest', 'min', 'Noch')]; },
    bins: () => (on ? live.nextBins : []).map((b) => ({ label: b.name, text: dayName(b.day), color: BIN[b.kind], hot: b.day <= dayOf(1) })),
    devices: () => { if (!on) return []; const dry = live.linked('dryer') ? live.number('dryer', 'W') : undefined, dish = live.text('dishState'), l: Row[] = [];
      if (live.linked('dishState')) l.push({ label: 'Spülmaschine', text: dish === null ? '–' : /run|läuft|active|on$/i.test(dish) ? 'läuft' : /finish|end|done|fertig/i.test(dish) || live.text('dishDone') === 'present' ? 'fertig' : 'aus' }); if (dry !== undefined) l.push({ label: 'Trockner', text: dry === null ? '–' : dry > 10 ? 'läuft' : 'aus' }); l.push(...num('fridge', 'W', 'Kühlschrank')); return l; },
    people: () => (on ? ['me', 'p2', 'p3', 'p4', 'p5', 'p6'] : []).filter((k) => live.linked(k)).map((k) => ({ label: live.name(k) || 'Person', text: live.text(k) === 'home' ? 'zu Hause' : live.text(k) === null ? '–' : 'unterwegs' })),
  };
  for (const id of Object.keys(SECTIONS) as SectionId[]) if (wanted.includes(id)) { const rows = make[id](); if (rows.length) out.push({ id, title: SECTIONS[id], rows }); }
  return out;
}
