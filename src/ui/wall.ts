/* Wandtablet-Modus: nur das Haus, nachts gedimmt, Antippen zeigt die Werte */
import { $, clockS } from '../format';
import { L } from '../i18n';

const KEY = 'ipwWall';
const PEEK_MS = 15_000;
let timer: number | undefined;
let lock: { release(): Promise<void> } | null = null;

const on = () => document.body.classList.contains('wall');
function clock() {
  const d = new Date(), h = d.getHours();
  $('#wall-clock').textContent = clockS(h + d.getMinutes() / 60);
  document.body.classList.toggle('night', h >= 22 || h < 6);
}
function peek() {
  document.body.classList.add('peek');
  window.clearTimeout(timer);
  timer = window.setTimeout(() => document.body.classList.remove('peek'), PEEK_MS);
}
/** Bildschirm anlassen – geht nur über https, sonst bleibt es beim Tablet-Einstellungsmenü */
async function keepAwake() {
  try { lock = await (navigator as unknown as { wakeLock: { request(t: string): Promise<typeof lock> } }).wakeLock.request('screen'); } catch { lock = null; }
}

function set(value: boolean, gesture: boolean) {
  document.body.classList.toggle('wall', value);
  document.body.classList.remove('peek');
  localStorage.setItem(KEY, value ? '1' : '');
  if (value) {
    if (gesture) document.documentElement.requestFullscreen?.().catch(() => {});
    keepAwake();
  } else {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    lock?.release().catch(() => {});
    lock = null;
  }
}

export function bindWall() {
  const bar = document.createElement('div');
  bar.id = 'wallbar';
  bar.innerHTML = `<b id="wall-clock"></b><button id="wall-exit">${L.wall.exit}</button>`;
  $('#view').appendChild(bar);
  $('#wall-open').addEventListener('click', () => set(true, true));
  $('#wall-exit').addEventListener('click', () => set(false, true));
  bar.addEventListener('pointerdown', (e) => e.stopPropagation());
  // das erste Antippen zeigt nur die Werte, damit nichts aus Versehen geschaltet wird
  $('#view').addEventListener('pointerdown', (e) => {
    if (!on()) return;
    if (!document.body.classList.contains('peek')) { e.stopPropagation(); e.preventDefault(); }
    peek();
  }, true);
  document.addEventListener('visibilitychange', () => { if (on() && document.visibilityState === 'visible') keepAwake(); });
  clock();
  window.setInterval(clock, 20_000);
  if (localStorage.getItem(KEY) || new URLSearchParams(location.search).has('wand') || new URLSearchParams(location.search).has('wall')) set(true, false);
}
