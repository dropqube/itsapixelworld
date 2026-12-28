/* Hausmeister: was funktioniert gerade nicht? Liest nur.
   Gegen das Zuspammen:
   - gemeldet wird nur, was das Dashboard selbst benutzt
   - was beim ersten Mal schon fehlte, gilt als bekannt und bleibt still
   - ein neuer Ausfall muss 30 Minuten dauern und wird genau einmal angesagt */
import { usedIds } from '../entities';
import { L } from '../i18n';
import { filterOverdue, mode } from '../state';
import { $, esc } from '../format';
import { isConnected, queryAll, type RawState } from '../data/live';
import { keep } from '../data/cloud';
import { say } from './bubble';

const KEY = 'ipwCaretaker';
const PATIENCE = 30 * 60_000;
const BATTERY_LOW = 15;
const C = L.caretaker;

interface Memory { known: string[] | null; ignored: string[]; announced: string[] }
const load = (): Memory => ({ known: null, ignored: [], announced: [], ...JSON.parse(localStorage.getItem(KEY) || '{}') });
const save = (m: Memory) => keep(KEY, m);

interface Entry { id: string; name: string; note: string }
interface Report { fresh: Entry[]; old: Entry[]; ignored: Entry[]; batteries: Entry[] }
let report: Report = { fresh: [], old: [], ignored: [], batteries: [] };
let simulated = false;

const since = (t: number) => {
  const h = (Date.now() - t) / 36e5;
  return h < 1 ? C.lessHour : h < 48 ? C.hours(Math.round(h)) : C.days(Math.round(h / 24));
};

function badge() {
  const b = $('#care-badge');
  b.hidden = !report.fresh.length;
  b.textContent = String(report.fresh.length);
}

function analyse(all: RawState[]): Report {
  // ohne Einrichtung nichts merken, sonst gälte später alles als neu ausgefallen
  if (!usedIds().length) return { fresh: [], old: [], ignored: [], batteries: [] };
  const byId = new Map(all.map((s) => [s.entity_id, s]));
  const broken = usedIds().filter((id) => (byId.get(id)?.state ?? 'unavailable') === 'unavailable');
  const memory = load();
  // erster Blick: alles, was schon fehlt, ist „bekannt“
  memory.known ??= broken;
  // was wieder geht, darf beim nächsten Ausfall erneut melden
  memory.known = memory.known.filter((id) => broken.includes(id));
  memory.announced = memory.announced.filter((id) => broken.includes(id));
  save(memory);

  const entry = (id: string): Entry => {
    const s = byId.get(id);
    return { id, name: s?.attributes.friendly_name || id, note: s ? since(Date.parse(s.last_changed)) : C.notFound };
  };
  const relevant = broken.filter((id) => !memory.ignored.includes(id));
  const isNew = (id: string) => !memory.known!.includes(id) && Date.now() - Date.parse(byId.get(id)?.last_changed ?? '1970-01-01') >= PATIENCE;
  const batteries = all
    .filter((s) => s.attributes.device_class === 'battery' && !memory.ignored.includes(s.entity_id) && parseFloat(s.state) <= BATTERY_LOW)
    .map((s) => ({ id: s.entity_id, name: s.attributes.friendly_name || s.entity_id, note: `${Math.round(parseFloat(s.state))} %` }));
  return {
    fresh: relevant.filter(isNew).map(entry),
    old: relevant.filter((id) => memory.known!.includes(id)).map(entry),
    ignored: broken.filter((id) => memory.ignored.includes(id)).map(entry),
    batteries,
  };
}

/** regelmäßig im Live-Modus: neue Ausfälle genau einmal ansagen */
export async function checkHouse() {
  if (mode !== 'live' || !isConnected()) {
    if (!simulated) { report = { fresh: [], old: [], ignored: [], batteries: [] }; badge(); }
    return;
  }
  simulated = false;
  try { report = analyse(await queryAll()); } catch (err) { console.warn(err); return; }
  badge();
  const memory = load(), news = report.fresh.filter((e) => !memory.announced.includes(e.id));
  if (!news.length) return;
  say(news.length === 1 ? C.gone(news[0].name) : C.goneMany(news.length));
  save({ ...memory, announced: [...memory.announced, ...news.map((e) => e.id)] });
}

const sample = (): Report => ({
  fresh: [],
  old: [{ id: 'sample.plug', name: C.sampleSwitch, note: C.days(41) }, { id: 'sample.sensor', name: C.sampleSensor, note: C.days(12) }],
  ignored: [],
  batteries: [{ id: 'sample.battery', name: C.sampleMotion, note: '8 %' }],
});

export function simulateFailure() {
  simulated = true;
  report = { ...sample(), fresh: [{ id: 'sample.fridge', name: C.samplePlug, note: C.hours(1) }] };
  badge();
  say(C.sampleSay);
}

function list(title: string, entries: Entry[], action: string, label: string) {
  if (!entries.length) return '';
  return `<h3>${title} (${entries.length})</h3><ul>` + entries.map((e) =>
    `<li><span>${esc(e.name)}<small>${esc(e.note)} · ${esc(e.id)}</small></span><button data-${action}="${esc(e.id)}" ${mode === 'live' ? '' : 'disabled'}>${label}</button></li>`).join('') + '</ul>';
}

function render() {
  const live = mode === 'live' && isConnected();
  const data = live || simulated ? report : sample();
  $('#care-source').textContent = live ? C.sourceLive : C.sourceSample;
  const quiet = list(C.longer, data.old, 'ignore', C.ignore) + list(C.batteries, data.batteries, 'ignore', C.ignore);
  $('#care-body').innerHTML =
    (live && filterOverdue() ? `<h3>${C.attention}</h3><ul><li><span>${C.filter}</span></li></ul>` : '') +
    (list(C.fresh, data.fresh, 'ignore', C.ignore) || `<h3>${C.noFresh}</h3>`) +
    (quiet ? `<details><summary>${C.known(data.old.length + data.batteries.length)}</summary>${quiet}</details>` : '') +
    (data.ignored.length ? `<details><summary>${C.ignored(data.ignored.length)}</summary>${list(C.ignoredTitle, data.ignored, 'restore', C.restore)}</details>` : '');
}

export async function openCaretaker() {
  await checkHouse();
  render();
  $<HTMLDialogElement>('#care').showModal();
}

export function bindCaretaker() {
  const dlg = document.createElement('dialog');
  dlg.id = 'care';
  dlg.className = 'wide';
  dlg.innerHTML = `<div class="dlg-head"><h2>${C.title}</h2><button class="close" aria-label="${L.common.close}">×</button></div><p id="care-source"></p><div id="care-body"></div>`;
  document.body.appendChild(dlg);
  dlg.querySelector('.close')!.addEventListener('click', () => dlg.close());
  $('#care-open').addEventListener('click', openCaretaker);
  // gesehen ist gesehen: beim Schließen zählt Neues als bekannt
  dlg.addEventListener('close', () => {
    if (!simulated && report.fresh.length) {
      const m = load();
      save({ ...m, known: [...(m.known ?? []), ...report.fresh.map((e) => e.id)] });
      report = { ...report, old: [...report.old, ...report.fresh], fresh: [] };
    }
    if (simulated) { simulated = false; report = { fresh: [], old: [], ignored: [], batteries: [] }; checkHouse(); }
    badge();
  });
  dlg.addEventListener('click', async (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-ignore], [data-restore]');
    if (!b || mode !== 'live') return;
    const m = load(), { ignore, restore } = b.dataset;
    save({ ...m, ignored: ignore ? [...m.ignored, ignore] : m.ignored.filter((id) => id !== restore) });
    await checkHouse();
    render();
  });
}
