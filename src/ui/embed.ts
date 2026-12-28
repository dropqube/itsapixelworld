/* Einblendung für die 3D-Version: index.html?view=stats in einem Rahmen zeigt nur dieses eine Fenster.
   Die 3D-Seite liegt im selben Ordner. Erfolge, Fundstücke und Einrichtung sind deshalb dieselben wie hier.
   Schalten geht wie im Dashboard: gesperrt, bis man entsperrt. Mit &demo=1 bleibt alles bei Beispielwerten. */

import type { Point } from '../state';

/** lens: Verlauf und Steuerung zu einem Schild (&sign=dhw). entity: Verlauf einer beliebigen Entität (&entity=…).
    check: nichts zeigen, nur Erfolge und Hinweise an die 3D-Seite melden.
    day: nichts zeigen, nur die Werte eines vergangenen Tages melden (&date=2027-05-31, summer oder winter) */
const VIEWS = ['stats', 'trophies', 'machine', 'weather', 'outlook', 'report', 'care', 'lens', 'curve', 'entity', 'check', 'day'] as const;
export type EmbedView = (typeof VIEWS)[number];

const params = new URLSearchParams(location.search), wanted = params.get('view') as EmbedView | null;
/** gilt nur in einem Rahmen derselben Adresse, sonst startet das Dashboard wie immer */
function sameFrame() {
  try { return window.parent !== window && window.parent.location.origin === location.origin; } catch { return false; }
}
export const embedded: EmbedView | null = wanted && VIEWS.includes(wanted) && sameFrame() ? wanted : null;

/** Angaben der 3D-Seite, außerhalb der Einblendung immer leer */
export const wish = (name: 'sign' | 'entity' | 'label' | 'demo' | 'lang' | 'date') => (embedded ? params.get(name) ?? '' : '');

/** Stand des Hauses für die Figuren in 3D */
export interface Facts {
  /** Text und das Fenster, das dazu passt */
  hints: { text: string; view: EmbedView | '' }[]; report: boolean; fridge: string; dryer: string; dish: string;
  dryerOn: boolean; dishOn: boolean; deco: string; fireworks: boolean;
}
/** Ein Tag für die Zeitreise in 3D: Verlauf, Wetter je halbe Stunde, Sonne und Summen */
export interface Day { label: string; base: number; rise: number; set: number; pts: Point[]; wx: string[]; sum: { pv: number; imp: number; exp: number } }
/** Nachricht an die 3D-Seite */
export type Told = { facts: Facts } | { party: string } | { say: string } | { shelf: number[] } | { closed: true } | { failed: string } | { day: Day } | { dayFailed: string } | { ready: true } | { missing: true };
export const tell = (message: Told) => window.parent.postMessage({ itsapixelworld: message }, location.origin);

/** Fenster öffnen; ist das letzte zu, verschwindet die Einblendung */
export async function runEmbed(open: Partial<Record<EmbedView, () => unknown>>, before: () => Promise<string>) {
  document.body.classList.add('embed');
  const any = () => !!document.querySelector('dialog[open]');
  // manche Fenster wechseln in ein anderes, deshalb erst danach nachsehen
  document.addEventListener('close', () => window.setTimeout(async () => {
    if (any()) return;
    // was gerade noch gesendet werden soll, geht vor dem Schließen hinaus
    const failed = await before();
    if (failed) tell({ failed });
    tell({ closed: true });
  }), true);
  // Klick neben das Fenster schließt es, wie in der 3D-Version
  document.addEventListener('click', (e) => { if (e.target instanceof HTMLDialogElement && outside(e.target, e)) e.target.close(); });
  if (embedded === 'check') return;
  // Das Fenster steht meist sofort da und holt sich seine Werte danach selbst
  const loading = open[embedded!]?.();
  if (!any()) await loading;
  // z. B. Maschinenraum, ohne dass die Fühler der Wärmepumpe verknüpft sind
  tell(any() ? { ready: true } : { missing: true });
}

const outside = (d: HTMLElement, e: MouseEvent) => {
  const r = d.getBoundingClientRect();
  return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
};
