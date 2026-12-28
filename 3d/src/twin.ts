import { lang, tr } from './i18n';
import { dayFrom, type Day } from './journey';
/* Fenster der 2D-Version in 3D zeigen: Statistik, Maschinenraum, Erfolge und so weiter bleiben dadurch dieselben, mit demselben Stand.
   Die 2D-Version liegt im selben Ordner und zeigt mit ?view=… nur das eine Fenster (dort src/ui/embed.ts). */
export const VIEWS = { stats: tr('▦ Statistik'), trophies: tr('🏆 Erfolge'), machine: tr('⚙ Maschinenraum'), weather: tr('🌦 Wetterstation'), outlook: tr('⚠ Wetter und Warnungen'), report: tr('📬 Tagesrückblick'), care: tr('🔧 Hausmeister') } as const;
export type ViewId = keyof typeof VIEWS | 'lens' | 'curve' | 'entity';
/** Fenster mit Zusatz: sign = welches Schild, entity = Verlauf einer eigenen Entität */
export interface Door { view: ViewId; more?: Record<string, string> }
/** Hinweise und Gerätezustände, berechnet von der 2D-Version */
export interface Facts { hints: { text: string; view: string }[]; fridge: string; dryer: string; dish: string; dryerOn: boolean; dishOn: boolean; deco: string; fireworks: boolean; report: boolean }
type Told = { facts?: Partial<Facts>; party?: string; say?: string; shelf?: number[]; closed?: true; failed?: string; ready?: true; missing?: true; day?: unknown; dayFailed?: string };

export class Twin {
  /** Adresse der 2D-Version, leer = liegt nicht daneben oder ist zu alt */ page = '';
  /** Beispielwerte statt der echten zeigen */ demo = true; onFacts: (f: Facts) => void = () => {}; onParty: (t: string) => void = () => {}; onSay: (t: string) => void = () => {}; onShelf: (l: number[]) => void = () => {}; onTrouble: (t: string) => void = () => {};
  private frame: HTMLIFrameElement | null = null; private watcher: HTMLIFrameElement | null = null; private timer = 0; private back: HTMLElement | null = null;
  constructor(private box: HTMLElement) {
    addEventListener('message', (e) => {
      if (e.origin !== location.origin) return; const m = (e.data as { itsapixelworld?: Told } | null)?.itsapixelworld; if (!m || typeof m !== 'object') return;
      const old = this.leaving.get(e.source as Window); if (typeof m.failed === 'string') this.onTrouble(m.failed.slice(0, 200)); if (old) { if (m.closed) old(); return; }
      const mine = e.source === this.frame?.contentWindow; if (!mine && e.source !== this.watcher?.contentWindow) return;
      if (typeof m.party === 'string') this.onParty(m.party.slice(0, 200)); if (typeof m.say === 'string') this.onSay(m.say.slice(0, 200)); if (Array.isArray(m.shelf)) this.onShelf(m.shelf.filter((n) => n === 1 || n === 2 || n === 3));
      if (m.facts && typeof m.facts === 'object' && !mine) { const f = m.facts, t = (v: unknown) => (typeof v === 'string' ? v.slice(0, 300) : ''); this.onFacts({ hints: (Array.isArray(f.hints) ? f.hints : []).slice(0, 20).map((h) => ({ text: t(h?.text), view: t(h?.view) })).filter((h) => h.text), fridge: t(f.fridge), dryer: t(f.dryer), dish: t(f.dish), dryerOn: f.dryerOn === true, dishOn: f.dishOn === true, deco: t(f.deco), fireworks: f.fireworks === true, report: f.report === true }); }
      if (!mine) return; if (m.ready) { clearTimeout(this.timer); this.box.classList.add('ready'); this.frame!.focus(); } if (m.closed) this.close();
      if (m.missing) { this.close(); this.onTrouble(tr('Dafür ist in 2D noch nichts verknüpft. Das geht dort unter „Einrichtung“.')); }
    });
    box.querySelector('button')!.addEventListener('click', () => this.close());
  }
  get open() { return !!this.frame; }
  /** einen Tag für die Zeitreise holen: 2027-05-31, summer oder winter */
  day(date: string): Promise<Day> {
    return new Promise((good, bad) => {
      const f = document.createElement('iframe'), end = () => { clearTimeout(t); removeEventListener('message', hear); f.remove(); }, t = window.setTimeout(() => { end(); bad(new Error(tr('Die 2D-Version antwortet nicht. Vielleicht ist sie noch die alte Fassung.'))); }, 30_000);
      const hear = (e: MessageEvent) => { if (e.origin !== location.origin || e.source !== f.contentWindow) return; const m = (e.data as { itsapixelworld?: Told } | null)?.itsapixelworld; if (!m) return; if (typeof m.dayFailed === 'string') { end(); bad(new Error(m.dayFailed.slice(0, 200))); } else if (m.day) { const d = dayFrom(m.day); end(); if (d) good(d); else bad(new Error(tr('Für diesen Tag gibt es keine Werte.'))); } };
      addEventListener('message', hear); f.className = 'watcher'; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true'); f.src = this.url('day', { date }); document.body.append(f);
    });
  }
  show(v: ViewId, more: Record<string, string> = {}) {
    if (!this.page) return false; this.close(); this.back = document.activeElement as HTMLElement | null; const f = (this.frame = document.createElement('iframe')); f.title = (VIEWS as Record<string, string>)[v] ?? tr('Verlauf und Steuerung'); f.src = this.url(v, more); this.box.append(f); this.box.hidden = false;
    this.timer = window.setTimeout(() => { this.close(); this.onTrouble(tr('Die 2D-Version antwortet nicht. Vielleicht ist sie noch die alte Fassung.')); }, 20_000); return true;
  }
  /** geschlossene Fenster, die noch einen Auftrag zu Ende bringen */
  private leaving = new Map<Window, () => void>();
  close() {
    clearTimeout(this.timer); const f = this.frame, w = f?.contentWindow; if (!f) return; this.frame = null;
    // Ein eben eingestellter Wert soll noch ankommen: Der Rahmen verschwindet sofort aus dem Bild, aber erst nach seiner Meldung ganz.
    let open: HTMLDialogElement[] = []; try { open = [...(w!.document.querySelectorAll<HTMLDialogElement>('dialog[open]'))]; } catch { /* nicht lesbar */ }
    if (w && open.length) {
      const t = window.setTimeout(() => { gone(); this.onTrouble(tr('Home Assistant hat nicht geantwortet. Bitte prüfe, ob die letzte Änderung angekommen ist.')); }, 12_000), gone = () => { clearTimeout(t); this.leaving.delete(w); f.remove(); };
      this.leaving.set(w, gone); f.style.display = 'none'; for (const d of open) d.close();
    } else f.remove();
    this.box.hidden = true; this.box.classList.remove('ready'); this.back?.focus({ preventScroll: true }); }
  /** läuft unsichtbar mit, solange 3D live ist: meldet neue Erfolge, Hinweise und Gerätezustände */
  check() { if (!this.page || this.watcher) return; const f = (this.watcher = document.createElement('iframe')); f.className = 'watcher'; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true'); f.src = this.url('check'); document.body.append(f); }
  /** Beobachter beenden */
  rest() { this.watcher?.remove(); this.watcher = null; }
  private url(v: string, more: Record<string, string> = {}) { return this.page + (this.page.includes('?') ? '&' : '?') + new URLSearchParams({ view: v, lang, ...(this.demo ? { demo: '1' } : {}), ...more }).toString(); }
}
