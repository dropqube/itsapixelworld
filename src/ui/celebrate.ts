/* Siegerehrung: neue Stufen, Rekorde und Geheimnisse */
import { D } from '../state';
import { $ } from '../format';
import { loadDays, midnight, trophies, type Trophy } from '../data/records';
import { party, shelf } from '../data/party';
import { keep } from '../data/cloud';
import { L } from '../i18n';
import { embedded, tell } from './embed';

const SHOW_MS = 9000;
/** zuletzt gemeldeter Stand je Erfolg */
const SEEN = 'ipwTrophies';
type Seen = Record<string, { level: number; record: number | null; day?: number }>;
const METAL = ['', ...L.trophies.metals];

const queue: string[] = [];
let busy = false;

export function celebrate(text: string) {
  if (embedded) return tell({ party: text });
  queue.push(text);
  if (!busy) show();
}
function show() {
  const text = queue.shift(), banner = $('#party');
  busy = !!text;
  banner.classList.toggle('on', busy);
  if (!text) return;
  banner.textContent = text;
  party.until = performance.now() + SHOW_MS;
  window.setTimeout(show, SHOW_MS);
}

/** Regal füllen und Neues feiern. Gemerkt wird nur, was aus echten Werten stammt (und Geheimnisse). */
export async function refreshAchievements() {
  let list: Trophy[], live: boolean;
  try {
    const h = await loadDays();
    live = h.live;
    list = trophies(h.days, D.total);
  } catch (err) {
    console.warn(err);
    return;
  }
  shelf.length = 0;
  shelf.push(...list.filter((t) => !t.secret && t.level > 0).map((t) => t.level).sort((a, b) => b - a));

  const stored = localStorage.getItem(SEEN), seen: Seen = JSON.parse(stored || '{}'), today = midnight(new Date());
  for (const t of list) {
    // Katze, Nachteule und Zeitreise zählen immer, alles andere nur mit echten Werten
    const mine = t.secret && t.id !== 'frost';
    if (!live && !mine) continue;
    const old = seen[t.id];
    let text = '';
    if (t.secret) {
      if (t.level && !old?.level) text = L.trophies.newSecret(t.icon, t.title);
    } else if (old) {
      if (t.level > old.level) text = L.trophies.reached(METAL[t.level], t.title);
      else if (t.record !== null && old.record !== null && t.record > old.record + 0.05 && old.day !== today) text = L.trophies.record(t.title, t.value);
    }
    // die höchste Stufe bleibt gemerkt, sonst feiert jeder Sensorausfall sie danach erneut
    seen[t.id] = { level: Math.max(t.level, old?.level ?? 0), record: t.record, day: text ? today : old?.day };
    if (text) celebrate(text);
  }
  keep(SEEN, seen);
}

export function bindCelebrate() {
  const banner = document.createElement('div');
  banner.id = 'party';
  banner.setAttribute('role', 'status');
  $('#view').appendChild(banner);
}
