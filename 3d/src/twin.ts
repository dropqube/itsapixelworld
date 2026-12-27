/* Fenster der 2D-Version in 3D zeigen: Statistik, Maschinenraum, Erfolge und so weiter bleiben dadurch dieselben, mit demselben Stand.
   Die 2D-Version liegt im selben Ordner und zeigt mit ?view=… nur das eine Fenster (dort src/ui/embed.ts). */
export const VIEWS = { stats: '▦ Statistik', trophies: '🏆 Erfolge', machine: '⚙ Maschinenraum', weather: '🌦 Wetterstation', outlook: '⚠ Wetter und Warnungen', report: '📬 Tagesrückblick', care: '🔧 Hausmeister' } as const;
export type ViewId = keyof typeof VIEWS;
type Told = { party?: string; say?: string; shelf?: number[]; closed?: true; ready?: true; missing?: true };

export class Twin {
  /** Adresse der 2D-Version, leer = liegt nicht daneben oder ist zu alt */ page = '';
  onParty: (t: string) => void = () => {}; onSay: (t: string) => void = () => {}; onShelf: (l: number[]) => void = () => {}; onTrouble: (t: string) => void = () => {};
  private frame: HTMLIFrameElement | null = null; private watcher: HTMLIFrameElement | null = null; private timer = 0; private back: HTMLElement | null = null;
  constructor(private box: HTMLElement) {
    addEventListener('message', (e) => {
      if (e.origin !== location.origin) return; const m = (e.data as { itsapixelworld?: Told } | null)?.itsapixelworld; if (!m || typeof m !== 'object') return;
      const mine = e.source === this.frame?.contentWindow; if (!mine && e.source !== this.watcher?.contentWindow) return;
      if (typeof m.party === 'string') this.onParty(m.party.slice(0, 200)); if (typeof m.say === 'string') this.onSay(m.say.slice(0, 200)); if (Array.isArray(m.shelf)) { this.onShelf(m.shelf.filter((n) => n === 1 || n === 2 || n === 3)); this.watcher?.remove(); this.watcher = null; }
      if (!mine) return; if (m.ready) { clearTimeout(this.timer); this.box.classList.add('ready'); this.frame!.focus(); } if (m.closed) this.close();
      if (m.missing) { this.close(); this.onTrouble('Dafür ist in 2D noch nichts verknüpft. Das geht dort unter „Einrichtung“.'); }
    });
    box.querySelector('button')!.addEventListener('click', () => this.close());
  }
  get open() { return !!this.frame; }
  show(v: ViewId) {
    if (!this.page) return false; this.close(); this.back = document.activeElement as HTMLElement | null; const f = (this.frame = document.createElement('iframe')); f.title = VIEWS[v]; f.src = this.url(v); this.box.append(f); this.box.hidden = false;
    this.timer = window.setTimeout(() => { this.close(); this.onTrouble('Die 2D-Version antwortet nicht. Vielleicht ist sie noch die alte Fassung.'); }, 20_000); return true;
  }
  close() { clearTimeout(this.timer); if (!this.frame) return; this.frame.remove(); this.frame = null; this.box.hidden = true; this.box.classList.remove('ready'); this.back?.focus({ preventScroll: true }); }
  /** im Hintergrund nach neuen Erfolgen sehen; der Rahmen verschwindet danach wieder */
  check() { if (!this.page || this.watcher) return; const f = (this.watcher = document.createElement('iframe')); f.className = 'watcher'; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true'); f.src = this.url('check'); document.body.append(f); setTimeout(() => { if (this.watcher === f) { f.remove(); this.watcher = null; } }, 60_000); }
  private url(v: string) { return this.page + (this.page.includes('?') ? '&' : '?') + 'view=' + v; }
}
