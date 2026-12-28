/* Was mit dem Haus geschieht, wenn es im Browser und in Home Assistant liegt.
   Dort gibt es zwei Orte: gemeinsam für alle Benutzer (nur ein Administrator darf schreiben) und je Benutzer. Es gilt das eigene, wenn es ausdrücklich „nur für mich“ gespeichert ist, sonst das gemeinsame, sonst das des Benutzers. Reine Entscheidung, ohne Netz und Fenster.
   Grundregel: Nie einen Stand überschreiben, den es sonst nirgends mehr gibt. Im Zweifel fragen. */

/** Ablage in Home Assistant. auto = dem automatischen Speichern wurde zugestimmt, shared = gilt für alle Benutzer, own = ausdrücklich nur für diesen */
export interface Stored { text: string; auto: boolean; shared: boolean; own: boolean }
export type Choice = '' | 'auto' | 'no';
export type Step = 'none' | 'same' | 'push' | 'take' | 'ask' | 'conflict' | 'local';
export interface Case {
  /** Kennung des Hauses auf diesem Gerät, null = noch kein eigenes */ here: string | null;
  /** Kennung des Standes, der zuletzt auf beiden Seiten gleich war, sonst leer */ base: string;
  /** Kennung des Standes in Home Assistant, null = dort liegt keiner */ there: string | null;
  auto: boolean; choice: Choice; /** darf dieser Benutzer den Stand dort ändern? */ write: boolean;
}
export function decide(c: Case): Step {
  if (c.choice === 'no') return 'none';
  if (c.here === null) return c.there === null ? 'none' : 'take';
  // dort (noch) nichts, vielleicht auf einem anderen Gerät gelöscht oder ein anderer Benutzer: nie ungefragt ablegen
  if (c.there === null) return 'ask';
  if (c.here === c.there) return c.auto ? 'same' : 'ask';
  if (!c.auto) return 'conflict';
  if (c.base === c.here) return 'take';
  return c.base === c.there ? (c.write ? 'push' : 'local') : 'conflict';
}

/** Einstellungen aus „Leben“, die zum Haushalt gehören und überall gleich sein sollen. Ansicht, Tafel und Ausprobiertes bleiben je Gerät. */
export const SHARED: Record<string, readonly unknown[]> = { animals: [true, false], self: [true, false], hints: [true, false], flow: [true, false], pet: ['auto', 'cat', 'dog', 'both', 'none'], names: ['auto', 'on', 'off'], folk: ['2d', 'own'] };
export function sharedOf(raw: unknown): Record<string, unknown> {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>; return Object.fromEntries(Object.entries(SHARED).filter(([k, ok]) => ok.includes(r[k])).map(([k]) => [k, r[k]]));
}
const stored = (v: unknown, shared: boolean): Stored | null => { const o = v as { text?: unknown; auto?: unknown; own?: unknown } | null; return o && typeof o.text === 'string' ? { text: o.text, auto: o.auto === true, shared, own: !shared && o.own === true } : null; };
/** Welches Haus gilt hier? all = das gemeinsame, auch wenn gerade ein eigenes gilt. older = im Benutzer liegt von früher ein anderes, das nicht still verschwinden darf */
export function pickHouse(user: unknown, system: unknown): { house: Stored | null; all: Stored | null; older: boolean } { const mine = stored(user, false), all = stored(system, true); return { house: mine?.own ? mine : all ?? mine, all, older: !!mine && !!all && !mine.own && mine.auto && mine.text !== all.text }; }
