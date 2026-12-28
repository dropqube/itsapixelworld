/* Sprechblase: die Figur sagt, was gerade zählt. Ist niemand daheim, übernimmt die Katze. */
import { D, H, mode, at, filterOverdue } from '../state';
import { reportReady } from '../data/party';
import { bestText } from '../data/besttime';
import { openReport } from './report';
import { openOutlook } from './outlook';
import { outlookHints, warnings, clockOf } from '../data/dwd';
import { anyoneHome, deco, dryerOn, dueBins, ext, fireworks } from '../data/extras';
import { $, clockS, nf, power } from '../format';
import { L, locale } from '../i18n';
import { carName, has } from '../config/features';
import { K, OY, cam } from '../scene/view';
import { ch, headPos, resting } from '../scene/moves';
import { smaller } from '../scene/household';
import { speaker } from '../scene/pet';
import { hasCat } from '../data/family';
import { WX } from '../scene/weather';
import { embedded, tell } from './embed';

const SHOW_MS = 7000, PAUSE_MS = 9000;
const REPORT_TEXT = L.bubble.report;
const el = () => $('#bubble');
let queue: string[] = [];
let index = 0;
let timer: number | undefined;
/** Test-Schalter: alle möglichen Sätze der Reihe nach */
let demoRound = false;
let lastKey = '';

function messages(): string[] {
  const x = ext(), p = at(H), list: string[] = [], B = L.bubble;
  if (mode === 'past') return [B.travel(D.base.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' }))];
  // Warnungen gehen vor
  for (const w of warnings().slice(0, 2)) list.push(w.end ? B.warningUntil(w.title, clockOf(w.end)) : B.warning(w.title));
  // Müll zuerst: am Vortag, denn am Abholtag ist es zu spät
  const due = dueBins();
  if (due.length) list.push(B.bins(due.join(L.common.and)));
  if (reportReady() && has('grid')) list.push(REPORT_TEXT);
  if (fireworks()) list.push(B.newYear);
  else if (deco() === 'xmas' && D.base.getMonth() === 11 && D.base.getDate() >= 24 && D.base.getDate() <= 26) list.push(B.xmas);
  else if (deco() === 'easter') list.push(B.easter);
  else if (deco() === 'autumn') list.push(B.autumn);

  if (x.dish === 'done') list.push(B.dishDone);
  if (x.dish === 'run') list.push(x.dishEnd === null ? B.dishRunning : B.dishUntil(clockS(x.dishEnd)));
  if (x.rinseLow) list.push(B.rinse);
  if (dryerOn()) list.push(B.dryer(power(x.dryerW)));
  if (filterOverdue()) list.push(B.filter);
  if (has('grid') && p.exp > 1500) list.push(B.surplus(power(p.exp)));
  if (has('batt') && p.soc >= 97) list.push(B.battFull);
  if (has('car') && x.carHome && p.carSoc !== null && p.carSoc < 25 && (p.car ?? 0) < 50) list.push(B.carLow(carName(), nf(p.carSoc)));
  if (WX.temp !== null && WX.temp < 1) list.push(B.freezing);
  list.push(...outlookHints());
  const best = bestText(true);
  if (best) list.push(best);
  if (!list.length) list.push(B.allGood);
  return anyoneHome() ? list : [hasCat() ? B.nobody : B.nobodyDog, ...list];
}

/** welches Fenster ein Hinweis öffnet */
const about = (text: string) => (text.includes('⚠') || outlookHints().some((hint) => text.endsWith(hint)) ? 'outlook' : text.includes(REPORT_TEXT) ? 'report' : '');
export const hints = () => messages().map((text) => ({ text, view: about(text) } as const));

const SAMPLES = L.bubble.samples;

function show(text: string) {
  const b = el();
  b.querySelector('span')!.textContent = text;
  b.classList.add('on');
  place();
}
function next() {
  window.clearTimeout(timer);
  if (index >= queue.length) { index = 0; demoRound = false; queue = messages(); }
  show((demoRound ? L.bubble.testPrefix : '') + queue[index++]);
  timer = window.setTimeout(() => {
    // nach der letzten Meldung länger still sein
    const done = index >= queue.length;
    el().classList.remove('on');
    timer = window.setTimeout(next, done ? PAUSE_MS * 3 : 600);
  }, SHOW_MS);
}

/** nach Datenänderungen: nur neu anfangen, wenn es etwas Neues zu sagen gibt */
export function updateBubble() {
  if (embedded) return;
  if (demoRound) return;
  const fresh = messages();
  // Zahlen ändern sich ständig, deshalb ohne Ziffern vergleichen
  const key = fresh.join('|').replace(/[\d.,:]+/g, '');
  if (key === lastKey) return;
  lastKey = key;
  queue = fresh;
  index = 0;
  next();
}
/** kurze Rückmeldung außer der Reihe */
export function say(text: string) {
  if (embedded) return tell({ say: text });
  window.clearTimeout(timer);
  show(text);
  timer = window.setTimeout(() => { el().classList.remove('on'); timer = window.setTimeout(next, PAUSE_MS); }, 3500);
}
export function playAllHints() {
  demoRound = true;
  queue = SAMPLES;
  index = 0;
  next();
}

function place() {
  const b = el();
  if (!b.classList.contains('on')) return;
  const away = !ch.present || resting() === 'bed';
  // ohne Figur (oder wenn sie schläft) spricht das Haustier
  const [x, y] = away ? speaker() : headPos(ch, smaller(ch));
  const width = $('#view').clientWidth, half = b.offsetWidth / 2;
  const px = (x - cam) * K, left = Math.max(half + 4, Math.min(width - half - 4, px));
  let top = Math.max(b.offsetHeight + 4, (y + OY) * K - 8);
  // die Terminliste der Tonnen nicht verdecken
  const bins = document.getElementById('s-bins');
  if (bins?.offsetParent) {
    const v = $('#view').getBoundingClientRect(), r = bins.getBoundingClientRect();
    if (left + half > r.left - v.left && left - half < r.right - v.left && top > r.top - v.top && top - b.offsetHeight < r.bottom - v.top)
      top = Math.max(b.offsetHeight + 4, r.top - v.top - 6);
  }
  b.style.left = left + 'px';
  b.style.top = top + 'px';
  b.style.setProperty('--tail', Math.max(10, Math.min(b.offsetWidth - 10, px - (left - half))) + 'px');
}

export function bindBubble() {
  const b = document.createElement('div');
  b.id = 'bubble';
  b.innerHTML = `<span></span><button aria-label="${L.bubble.close}">×</button>`;
  $('#view').appendChild(b);
  b.addEventListener('click', (e) => {
    if ((e.target as Element).closest('button')) {
      window.clearTimeout(timer);
      b.classList.remove('on');
      timer = window.setTimeout(next, 120_000);
      return;
    }
    const view = about(b.querySelector('span')!.textContent ?? '');
    if (view === 'outlook') openOutlook();
    else { if (view === 'report') openReport(); next(); }
  });
  const follow = () => { place(); requestAnimationFrame(follow); };
  follow();
}
