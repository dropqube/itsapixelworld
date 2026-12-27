/* Einblendung für die 3D-Version: index.html?view=stats in einem Rahmen zeigt nur dieses eine Fenster.
   Die 3D-Seite liegt im selben Ordner. Erfolge, Fundstücke und Einrichtung sind deshalb dieselben wie hier.
   Geschaltet wird aus der Einblendung heraus nie etwas. */

/** check: nichts zeigen, nur nach neuen Erfolgen sehen */
const VIEWS = ['stats', 'trophies', 'machine', 'weather', 'outlook', 'report', 'care', 'check'] as const;
export type EmbedView = (typeof VIEWS)[number];

const wanted = new URLSearchParams(location.search).get('view') as EmbedView | null;
/** gilt nur in einem Rahmen derselben Adresse, sonst startet das Dashboard wie immer */
function sameFrame() {
  try { return window.parent !== window && window.parent.location.origin === location.origin; } catch { return false; }
}
export const embedded: EmbedView | null = wanted && VIEWS.includes(wanted) && sameFrame() ? wanted : null;

/** Nachricht an die 3D-Seite */
export type Told = { party: string } | { say: string } | { shelf: number[] } | { closed: true } | { ready: true } | { missing: true };
export const tell = (message: Told) => window.parent.postMessage({ itsapixelworld: message }, location.origin);

/** Fenster öffnen; ist das letzte zu, verschwindet die Einblendung */
export async function runEmbed(open: Partial<Record<EmbedView, () => unknown>>) {
  document.body.classList.add('embed');
  const any = () => !!document.querySelector('dialog[open]');
  // manche Fenster wechseln in ein anderes, deshalb erst danach nachsehen
  document.addEventListener('close', () => window.setTimeout(() => { if (!any()) tell({ closed: true }); }), true);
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
