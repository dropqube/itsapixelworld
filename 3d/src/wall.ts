/* Wandtablet-Modus wie in 2D: nur das Haus, nachts gedimmt, Antippen zeigt Schilder und Bedienung. Der Schalter gilt für beide Versionen. */
import { locale } from './i18n';
const KEY = 'ipwWall', PEEK_MS = 15_000, $ = (s: string) => document.querySelector(s) as HTMLElement;
let timer = 0, lock: { release(): Promise<void> } | null = null;
const cl = document.body.classList, asked = new URLSearchParams(location.search);
export const onWall = () => cl.contains('wall');
function clock() { const d = new Date(), h = d.getHours(); $('#wall-clock').textContent = d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }); cl.toggle('late', h >= 22 || h < 6); }
export function peek() { if (!onWall()) return; cl.add('peek'); clearTimeout(timer); timer = window.setTimeout(() => cl.remove('peek'), PEEK_MS); }
/** Bildschirm anlassen: geht nur über https, sonst über die Einstellungen des Tablets */
async function awake() { try { lock = await (navigator as unknown as { wakeLock: { request(t: string): Promise<typeof lock> } }).wakeLock.request('screen'); } catch { lock = null; } }
export function setWall(on: boolean, gesture: boolean) {
  cl.toggle('wall', on); cl.remove('peek'); try { localStorage.setItem(KEY, on ? '1' : ''); } catch { /* gilt dann nur bis zum Neuladen */ }
  if (on) { if (gesture) document.documentElement.requestFullscreen?.().catch(() => {}); void awake(); peek(); } else { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); lock?.release().catch(() => {}); lock = null; }
}
export function bindWall() {
  $('#wall-open').onclick = () => setWall(true, true); $('#wall-exit').onclick = () => setWall(false, true); clock(); setInterval(clock, 20_000);
  // das erste Antippen zeigt nur die Werte, damit nichts aus Versehen geschaltet wird
  $('#view').addEventListener('pointerdown', (e) => { if (!onWall() || (e.target as Element).closest('#wallbar')) return; if (!cl.contains('peek')) { e.stopPropagation(); e.preventDefault(); } peek(); }, true);
  document.addEventListener('visibilitychange', () => { if (onWall() && document.visibilityState === 'visible') void awake(); });
  let was = ''; try { was = localStorage.getItem(KEY) ?? ''; } catch { /* aus */ } if (was || asked.has('wand') || asked.has('wall')) setWall(true, false);
}
