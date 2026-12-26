/* DWD: Stundenvorhersage, Warnungen, Wetterbericht und Radar.
   Im Live-Modus aus Home Assistant, sonst ausgedachte Beispiele zum Durchprobieren. */
import { DWD } from '../entities';
import { L } from '../i18n';
import { D, H, at, mode, wxOverride } from '../state';
import { test } from './extras';
import { haUrl, hourly, rawState } from './live';

export interface Hour { t: number; condition: string; temp: number | null; rain: number; prob: number | null; wind: number | null }
export interface Warning { level: number; advance: boolean; title: string; text: string; advice: string; start: number | null; end: number | null }

export const LEVELS = L.dwd.levels;
export const warnColor = (w: Warning) => (w.advance ? '#ff9ac0' : ['#ffe14a', '#ffe14a', '#ff9a2e', '#ff4252', '#c46bff'][w.level] ?? '#ff4252');

/** Zeitpunkt, ab dem „die nächsten Stunden“ gerechnet werden */
export const reference = () => (mode === 'live' ? Date.now() : +D.base + (((H % 24) + 24) % 24) * 36e5);

function sampleHours(): Hour[] {
  const start = Math.floor(reference() / 36e5) * 36e5;
  return Array.from({ length: 30 }, (_, i) => {
    let condition = wxOverride !== 'auto' ? wxOverride : D.wx(H + i);
    let temp = at(H).tout ?? 8;
    // Tagesgang: nachmittags am wärmsten
    const wave = (h: number) => Math.sin(((h - 9) / 24) * Math.PI * 2) * 3.5;
    temp += wave(new Date(start + i * 36e5).getHours()) - wave(new Date(start).getHours());
    if (test.outlook === 'rain') condition = i >= 3 && i < 9 ? 'rainy' : 'cloudy';
    if (test.outlook === 'frost') temp = Math.max(-4, 3 - i * 0.9) + (i > 12 ? (i - 12) * 0.9 : 0);
    const wet = /rain|pouring|snow|lightning|hail/.test(condition);
    return { t: start + i * 36e5, condition, temp, rain: wet ? (condition === 'pouring' ? 4 : 0.7) : 0, prob: wet ? 80 : 10, wind: D.wind };
  });
}

export function hours(): Hour[] {
  if (mode === 'past') return [];
  if (mode !== 'live') return sampleHours();
  const from = Date.now() - 36e5;
  return hourly.filter((h) => Date.parse(h.datetime) > from).slice(0, 30).map((h) => ({
    t: Date.parse(h.datetime), condition: h.condition || 'cloudy', temp: h.temperature ?? null,
    rain: h.precipitation ?? 0, prob: h.precipitation_probability ?? null, wind: h.wind_speed ?? null,
  }));
}

function read(id: string, advance: boolean): Warning[] {
  const a = rawState(id)?.attributes as Record<string, unknown> | undefined;
  if (!a) return [];
  const time = (v: unknown) => { const t = Date.parse(String(v)); return Number.isFinite(t) ? t : null; };
  return Array.from({ length: Number(a.warning_count) || 0 }, (_, i) => {
    const get = (k: string) => a[`warning_${i + 1}_${k}`];
    return {
      level: Math.max(1, Math.min(4, Number(get('level')) || 1)), advance,
      title: String(get('headline') || get('name') || L.dwd.warning), text: String(get('description') || ''),
      advice: String(get('instruction') || ''), start: time(get('start')), end: time(get('end')),
    };
  });
}

/** aktive Warnungen, die wichtigste zuerst */
export function warnings(): Warning[] {
  if (mode === 'past') return [];
  if (mode !== 'live') {
    if (test.warn === 'auto') return [];
    const advance = test.warn === 'advance', level = advance ? 1 : Number(test.warn), from = reference();
    return [{
      level, advance, title: advance ? L.dwd.testAdvance : `${LEVELS[level]}: ${L.dwd.testTitles[level]} (Test)`,
      text: L.dwd.testText, advice: L.dwd.testAdvice, start: from, end: from + 6 * 36e5,
    }];
  }
  const now = Date.now();
  return [...read(DWD.warning, false), ...read(DWD.advance, true)]
    .filter((w) => w.end === null || w.end > now)
    .sort((a, b) => Number(a.advance) - Number(b.advance) || b.level - a.level);
}

export const clockOf = (t: number) => L.common.hourOfDay(new Date(t).getHours());

/** Stunden bis zum nächsten Regen, sonst null */
export function rainAhead(): Hour | null {
  const list = hours().slice(0, 7);
  return list.length && list[0].rain < 0.1 ? list.find((h) => h.rain >= 0.2) ?? null : null;
}

/** kurze Sätze für die Figur – nur, wenn sich etwas tut */
export function outlookHints(): string[] {
  const out: string[] = [], rain = rainAhead(), list = hours().slice(0, 15);
  if (rain) out.push((/snow/.test(rain.condition) ? L.dwd.snowFrom : L.dwd.rainFrom)(clockOf(rain.t)));
  if (list.length && (list[0].temp ?? 0) >= 1) {
    const frost = list.find((h) => h.temp !== null && h.temp < 0.5);
    if (frost) { const h = new Date(frost.t).getHours(); out.push(h >= 18 || h <= 8 ? L.dwd.frostTonight : L.dwd.frostFrom(clockOf(frost.t))); }
  }
  return out;
}

/** Wetterbericht des DWD als Klartext mit Markdown-Resten */
export function reportText(): string | null {
  if (mode !== 'live') return null;
  const data = rawState(DWD.report)?.attributes?.data;
  return typeof data === 'string' && data.trim() ? data : null;
}

export function radarUrl(): string | null {
  if (mode !== 'live') return null;
  const picture = rawState(DWD.radar)?.attributes?.entity_picture;
  // ohne Maße liefert die Kamera nur ein kleines Bild
  return typeof picture === 'string' ? haUrl() + picture + '&width=720&height=800' : null;
}
