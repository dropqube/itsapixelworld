/* Oberfläche des Prototyps */
import { keepFresh } from './fresh';
import { somewhere, sunAt } from './sun';
import { decide, sharedOf, type Choice as CloudChoice } from './cloud';
import { LANG_KEY, LANGUAGES, lang, locale, tr, translatePage } from './i18n';
import { describe, find, map, near, readGml, ROOFS, type Building } from './gml';
import { LOD2 } from './lod2';
import { check, EARLY, forAI, readText, type Message, type Result } from './check';
import { AREAS, COLOR, FACADES, nameOf, FRUITS, FURNISH, ITEMS, OUT_FLOORS, KINDS, WALL_STYLES, type ItemType, type Value } from './spec';
import { kindOf } from './acts';
import { CARS, CAR_FORMAT, checkCar, vehicle } from './vehicle';
import { mainCar, overlap } from './drive';
import { PATIO, settle } from './patio';
import { inPoly } from './model';
import { seasonOf } from './life';
import type { Season } from './art';
import { Scene, type View } from './scene';
import type { Person } from './crew';
import { Live, convert, matches, type Bin, type Choice, type Reading } from './live';
import type { Due } from './warn';
import type { WallMode } from './build';
import { CHOICES, CLEAR, chosen, lies, warned, weather } from './weather';
import { FLOWS, type FlowStyle, type Power } from './flow';
import { HEARTHS } from './hearth';
import { BIN, SECTIONS, board, type SectionId } from './board';
import { VIEWS, Twin, type Door, type Facts, type ViewId } from './twin';
import { bindWall } from './wall';
import { Journey } from './journey';
import { newYear, occasionOf, type Occasion } from './feast';
import type { PetChoice } from './pets';
import { isLamp, lampsOf, type Lamp } from './lamps';
import { PER_DAY, TREASURES, album, secret } from './finds';
import { LEVELS, dayOf, warnColor } from './live';
import type { P2 } from './spec';
// beim Bauen eingesetzt (scripts/build.mjs)
declare const TEXTS: Record<string, { sample: string; bilder: string[]; angaben: string; prompt: string; auto: string }>;
const { sample: SAMPLE, bilder: BILDER, angaben: ANGABEN, prompt: PROMPT, auto: CAR_PROMPT } = TEXTS[lang] ?? TEXTS.en;

translatePage(document.body);
const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;
const esc = (v: unknown) => String(v).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const nf = (v: number, d = 0) => v.toLocaleString(locale, { minimumFractionDigits: d, maximumFractionDigits: d });
const COLORS: Record<keyof typeof KINDS, string> = { temp: '#ffd27a', pv: '#ffc233', grid: '#4da3ff', batt: '#2be3a7', home: '#eaf5ff', wp: '#b18cff', car: '#ff5fa8', dhw: '#f0644e', room: '#ff8a5b', vent: '#2be3a7', wind: '#8fd4f4', wind_dir: '#8fd4f4', rain: '#4da3ff', other: '#2ee6ff' };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const view = $('#view'), canvas = $<HTMLCanvasElement>('#c');

let scene: Scene, current: Result, source = SAMPLE;
try { scene = new Scene(canvas); } catch (e) {
  view.innerHTML = `<p style="padding:24px;color:#fff">${tr`Dieser Browser kann kein WebGL2, das der Prototyp zum Zeichnen braucht. ${(e as Error).message === 'webgl2' ? '' : esc((e as Error).message)}`}</p>`; throw e;
}

/* ---------- Das eigene Haus im Browser merken ---------- */
// Zuerst auf diesem Gerät (localStorage), auf Wunsch auch im Home-Assistant-Benutzer (weiter unten). Das Beispielhaus und Änderungen daran werden nie gemerkt, damit es das eigene Haus nicht verdrängt.
const HOME = 'pixelhaus3d.haus';
type Kept = { text: string; unsaved: boolean; /** Kennung der zuletzt übernommenen mein-haus.css */ file?: string; /** Kennung des Standes, der zuletzt auch in Home Assistant lag */ base?: string };
let mine = false, unsaved = false, full = false, seen = '', base = '';
function kept(): Kept | null { try { const k = JSON.parse(localStorage.getItem(HOME) ?? 'null'); return typeof k?.text === 'string' ? { text: k.text, unsaved: !!k.unsaved, file: typeof k.file === 'string' ? k.file : '', base: typeof k.base === 'string' ? k.base : '' } : null; } catch { return null; } }
function stash() { if (!mine) return; try { localStorage.setItem(HOME, JSON.stringify({ text: source, unsaved, file: seen, base })); full = false; } catch { full = true; } }
function remember(changed: boolean) { unsaved = changed; stash(); syncSoon(); }
// Zweiter Weg, unabhängig vom Browser: mein-haus.css liegt neben der HTML-Datei. Ein Stylesheet darf eine Seite auch ohne Server laden,
// es kann keinen Code ausführen und trägt hier nur die Hausdatei als Text.
const mark = (text: string) => { let t = text, h = 5381; try { t = JSON.stringify(JSON.parse(text)); } catch { /* so lassen */ } for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36) + t.length; };
let newer: string | null = null;
function beside(): string | null { try { const v = (newer ?? getComputedStyle(document.documentElement).getPropertyValue('--mein-haus')).trim().replace(/^["']|["']$/g, ''); return v ? new TextDecoder().decode(Uint8Array.from(atob(v), (c) => c.charCodeAt(0))) : null; } catch { return null; } }
function saveStart() { let b = ''; for (const c of new TextEncoder().encode(source)) b += String.fromCharCode(c); save('mein-haus.css', `/* Dein Haus fuer It's a Pixel World 3D. Diese Datei neben pixelhaus3d.html legen. Privat, nicht weitergeben. */
:root { --mein-haus: "${btoa(b)}"; }
`); seen = mark(source); if (mine) remember(false); }
function saveHouse() { save(tr('haus.json'), source); if (mine) remember(false); }
const nameIn = (text: string) => { try { return String(JSON.parse(text).name ?? tr('Mein Haus')); } catch { return tr('Mein Haus'); } };
/** ein Satz dazu, was mit einer Änderung passiert */
const keepNote = () => (mine && autoSave() ? tr('Die Änderung wird auch in Home Assistant gespeichert.') : mine && connected() && prefs.cloud !== 'no' && !live.write ? tr('Das gemeinsame Haus kann nur ein Administrator ändern. Deine Änderung merkt sich dieser Browser. Unter 🏠 Hausdatei kannst du sie nur für dich speichern.') : !mine ? tr('Dieses Haus merkt sich der Browser nicht. Nur mit dem Speichern der Hausdatei bleibt die Änderung erhalten.') : full ? tr('Der Browser konnte die Änderung nicht merken. Speichere die Hausdatei, sonst ist sie nach dem Neuladen weg.') : tr('Der Browser merkt sich die Änderung. Speichere zusätzlich die Hausdatei als Sicherung.'));
/** Autostart-Datei: hilft, wenn der Browser das Haus vergisst, und auf dem Wandtablet */
function startBox() { const f = beside(), same = f !== null && mark(f) === mark(source); return `<p>${f === null ? `${tr`<b>Noch sicherer:</b> Speichere die Autostart-Datei und lege sie neben <code>pixelhaus3d.html</code>. Dann öffnet sich dein Haus in jedem Browser von selbst, auch nach einem Update oder wenn der Browser seine Daten verliert.`}` : same ? `${tr`✔ Die Autostart-Datei <code>mein-haus.css</code> liegt daneben und ist aktuell.`}` : `${tr`Die Autostart-Datei <code>mein-haus.css</code> liegt daneben, hat aber einen anderen Stand als dieses Haus.`}`}</p>${same ? '' : `<div class="row"><button class="btn" id="startSave">${tr`Autostart-Datei speichern`}</button>${f === null ? '' : `<button class="btn" id="startLoad">${tr`Stand aus mein-haus.css laden`}</button>`}</div>`}`; }
function homeBox() {
  const k = kept(); if (mine && k && cloud === 'saved') return `<div class="row"><button class="btn" id="homeSave">${tr`Hausdatei speichern`}</button><button class="btn" id="homeForget">${tr`Haus vergessen`}</button></div>${beside() === null ? '' : `<p>${tr`<b>Die Datei <code>mein-haus.css</code> brauchst du nicht mehr.</b> Dateien unter <code>/config/www/</code> kann jeder ohne Anmeldung abrufen, der deine Home-Assistant-Adresse erreicht. Lösche sie dort am besten.`}</p>`}`; if (!k && !mine) return ''; if (mine && !k) return `<h3>${tr`Dein Haus`}</h3><p class="bad">${tr`${full ? tr('Der Browser konnte dein Haus nicht merken.') : tr('Dein Haus ist nicht mehr gemerkt.')} Speichere die Hausdatei und lade sie beim nächsten Mal neu.`}</p><div class="row"><button class="btn" id="homeSave">${tr`Hausdatei speichern`}</button></div>`;
  return `<h3>${tr`Dein Haus`}</h3><p>${tr`„${esc(nameIn(k!.text))}“ ist in diesem Browser gemerkt und öffnet sich beim Start von selbst.${k!.unsaved ? ` ${tr`<b>Die letzten Änderungen sind noch nicht als Datei gesichert.</b>`}` : ''}${full ? ` <b class="bad">${tr`Die letzte Änderung konnte der Browser nicht merken.</b>`}` : ''} Beim Löschen der Browserdaten geht es verloren, darum die Hausdatei gut aufheben.`}</p><div class="row">${mine ? `<button class="btn" id="homeSave">${tr`Hausdatei speichern`}</button>` : `<button class="btn main" id="homeOpen">${tr`Mein Haus öffnen`}</button>`}<button class="btn" id="homeForget">${tr`Haus vergessen`}</button></div>${mine && !online ? startBox() : ''}`; // über Home Assistant wäre die Autostart-Datei ohne Anmeldung abrufbar
}
function wireHome() {
  const q = (s: string) => document.querySelector<HTMLElement>(s), s = q('#homeSave'), o = q('#homeOpen'), f = q('#homeForget'); if (s) s.onclick = () => { saveHouse(); loadDialog(); }; if (o) o.onclick = () => { const k = kept(); if (k) tryLoad(k.text, k.unsaved); };
  const w = q('#startSave'), r = q('#startLoad'); if (w) w.onclick = () => { saveStart(); loadDialog(); bubble(tr('Gespeichert. Jetzt neben die HTML-Datei legen.')); }; if (r) r.onclick = () => { const t = beside(); if (t) { seen = mark(t); tryLoad(t); } };
  let sure = false; if (f) f.onclick = () => { if (!sure) { sure = true; f.textContent = kept()?.unsaved ? tr('Ungesicherte Änderungen verwerfen und vergessen?') : tr('Wirklich vergessen?'); return; } try { localStorage.removeItem(HOME); } catch { /* war nicht gemerkt */ } mine = false; full = false; base = ''; peek = true; loadDialog(); bubble(live.house && prefs.cloud !== 'no' ? tr('Hier vergessen. In Home Assistant liegt es noch und kommt beim nächsten Start wieder.') : beside() === null ? tr('Vergessen. Beim nächsten Start kommt das Beispielhaus.') : tr('Vergessen. Lösche auch mein-haus.css, sonst kommt es wieder.')); };
}

/* ---------- Haus laden ---------- */
function use(text: string, res: Result, first = false) {
  // nur das JSON merken, nicht den Text, den eine KI darum herum geschrieben hat
  try { JSON.parse(text); source = text; } catch { source = JSON.stringify(readText(text).data, null, 1); }
  stopPlacing(); current = res; scene.view = 'outside'; scene.setHouse(res.model!); plugSeen = carSeen = null; homes = {}; folkSeen = ''; buildSigns(); buildViews(); say(); lights(); if (live.on) live.onChange(false); else around();
  document.title = tr`${res.house!.name} – It's a Pixel World 3D`;
  if (!first) bubble(tr('Hier wohne ich jetzt!'));
}
function tryLoad(text: string, open = false) {
  if (text.includes(`"${CAR_FORMAT}"`) && !/"levels"\s*:/.test(text)) return loadCar(text);
  let res: Result;
  try { res = check(text); if (res.house) { const k = kept(); use(text, res); mine = text !== SAMPLE; peek = !mine; if (mine) { base = k && mark(k.text) === mark(text) ? k.base ?? '' : ''; cloud = 'off'; } remember(open); } } catch (e) { res = { messages: [{ kind: 'error', path: tr('Prototyp'), text: tr('Beim Aufbau des Hauses ist etwas schiefgegangen: ') + (e as Error).message, hint: tr('Das ist ein Fehler im Prototyp, nicht unbedingt in deiner Datei.') }] }; }
  loadDialog(res, text);
}

/* ---------- Home Assistant und 2D-Version ---------- */
/** Tag und Nacht folgen der Sonne in Home Assistant, bis jemand selbst umschaltet */
const live = new Live();
let sunny = true, plugSeen: boolean | null = null;
const online = /^https?:$/.test(location.protocol), clock = () => new Date(live.at).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
function stateText() { return live.status === 'live' && live.on ? 'live' : live.on ? tr('Verbindung unterbrochen, letzte Werte') : live.status === 'wait' || live.status === 'retry' ? tr('verbinde mit Home Assistant … (Beispielwerte)') : tr('erfundene Beispielwerte'); }
live.onChange = (first) => {
  const now = live.on; if (first) sunny = true;
  if (now && !trip && !sunTry && sunny && live.dark !== null && live.dark !== scene.night) scene.setNight(live.dark);
  household(); if (now && live.plugged !== null && live.plugged !== plugSeen) scene.setPlug(live.plugged); plugSeen = now ? live.plugged : null;
  twin.demo = !now; if (!now) { twin.rest(); facts = null; } else if (live.status === 'live') twin.check();
  lights(); say(); fillSigns(); scene.recharge(); sync(); around();
  if (first) { void syncHouse(); void syncLife(); if (dlg.open && $('#body').dataset.is === 'values') valuesDialog(); }
};
/** Wer da ist und ob das Auto da ist. Nach dem Laden stehen alle sofort an ihrem Platz, danach sieht man sie kommen und gehen. Von Hand Ausprobiertes gilt, bis sich in Home Assistant etwas ändert. */
let homes: Record<string, boolean> = {}, carSeen: boolean | null = null, folkSeen = '';
function household() {
  const f = live.on && prefs.folk === '2d' ? live.family() : null, key = f ? JSON.stringify(f.map((p) => [p.key, p.kind, p.hair])) + mark(source) : '', fresh = key !== folkSeen; folkSeen = key;
  scene.setFolk(f ? f.map((p) => ({ kind: p.kind, hair: p.hair }) as never) : null);
  if (!f) { if (Object.keys(homes).length) scene.crew.people.forEach((_, i) => scene.setHome(i, true, true)); homes = {}; } else f.forEach((p, i) => { if (homes[p.key] !== p.home || fresh) scene.setHome(i, p.home, fresh || !(p.key in homes)); homes[p.key] = p.home; });
  const car = live.on ? live.carHome : null; if (car !== carSeen) { if (car !== null) scene.setCar(car, carSeen === null || fresh); else scene.setCar(true, true); carSeen = car; }
}
/** Name einer Person: aus Home Assistant, sonst ihre Nummer */
const pickWord = (l: string[]) => l[Math.floor(Math.random() * l.length)];
const who = (i: number) => (scene.folk && live.on ? live.family()?.[i]?.name : '') || tr`Person ${i + 1}`;
scene.greet = (p, what) => { const l = what === 'in' ? [tr('Bin wieder da!'), tr('Hallo, jemand zu Hause?'), tr('Endlich daheim!')] : [tr('Bis später!'), tr('Tschüss, bin dann mal weg!'), tr('Schlüssel, Handy … los!')]; if (scene.figureVisible(p)) { $('#bubble').hidden = true; bubble(l[Math.floor(Math.random() * l.length)], p); } };
/** Außenansicht, so weit herausgezoomt, dass der Rand des Grundstücks zu sehen ist */
function overview() { if (typeof scene.view === 'number') scene.setView('outside'); scene.zoom = Math.min(scene.zoom, 0.75); scene.pan = [0, 0]; scene.dirty = true; }
/** Kann die gesteuerte Person gerade etwas tun? Sagt sonst, warum nicht. */
function free2go() { const p = scene.lead; if (p.here) return true; bubble(p.gone ? tr('Gerade ist niemand zu Hause.') : tr('Keine Zeit, ich muss los!')); return false; }

/* ---------- Das Haus in Home Assistant, für alle Benutzer oder nur für diesen ---------- */
// Einmal zugestimmt, speichert 3D jede Änderung dort von selbst und übernimmt, was andere Geräte geändert haben. Entschieden wird in cloud.ts.
let cloud: 'off' | 'saved' | 'busy' | 'failed' | 'ask' | 'conflict' | 'local' = 'off', cloudTimer = 0, syncing = false, more = false, asked = false;
/** Beispielhaus bewusst geöffnet oder eigenes Haus vergessen: dann nichts von selbst laden */ let peek = false;
/** Das Haus kam nur aus mein-haus.css: Der Stand in Home Assistant geht vor */ let fromFile = false;
const connected = () => live.on && live.status === 'live', autoSave = () => connected() && prefs.cloud !== 'no' && live.house?.auto === true && live.write && cloud !== 'conflict' && cloud !== 'failed';
const syncSoon = (ms = 1200) => { clearTimeout(cloudTimer); cloudTimer = window.setTimeout(() => { void syncHouse(); }, ms); };
const occupied = () => dlg.open || !!placing || !!trip || !!sunTry || twin.open || document.body.classList.contains('wall');
function mood(c: typeof cloud) { cloud = c; drawCloud(); }
/** Haus aus Home Assistant zeigen, möglichst ohne Ansicht und Figur zu verlieren */
function take(text: string): boolean {
  let r: Result; try { r = check(text); } catch { return false; } if (!r.house) return false;
  if (mine && r.house.levels.length === scene.m.house.levels.length) { source = text; current = r; scene.swapHouse(r.model!); buildSigns(); buildViews(); sync(); say(); if (live.on) live.onChange(false); } else { use(text, r); if (typeof scene.view !== 'number') buildViews(); }
  mine = true; fromFile = false; unsaved = false; base = mark(source); stash(); return true;
}
/** wohin von selbst gespeichert wird */
const goal = (): 'all' | 'own' | 'user' => (live.house?.own ? 'own' : live.forAll ? 'all' : live.house?.shared ? 'own' : 'user');
async function push(to = goal()) { const text = source; mood('busy'); if (!(await live.keepHouse(text, to))) return mood('failed'); base = mark(text); stash(); mood('saved'); if (source !== text) syncSoon(); }
async function syncHouse() {
  if (!connected()) return; if (syncing) { more = true; return; } syncing = true;
  try {
    const there = await live.readHouse(), step = !mine && (peek || kept()) ? 'none' : decide({ here: mine && !(fromFile && there) ? mark(source) : null, base: live.older ? '' : base, there: there && mark(there.text), auto: there?.auto === true, choice: prefs.cloud, write: live.write });
    if (step === 'same') {
      if (base !== mark(source)) { base = mark(source); stash(); }
      // bisher nur im Benutzer des Administrators gespeichert: jetzt für alle
      if (!there!.shared && !there!.own && live.forAll) { await push('all'); if ((cloud as string) === 'saved') bubble(tr('Dein Haus gilt jetzt für alle Benutzer deines Home Assistant. Ändern kannst du das unter 🏠 Hausdatei.')); } else mood('saved');
    }
    else if (step === 'push') await push();
    else if (step === 'take') { if (occupied()) { syncSoon(5000); } else if (take(there!.text)) mood(there!.auto ? 'saved' : 'off'); else mood(mine ? 'conflict' : 'off'); }
    else { mood(step === 'none' ? 'off' : step); if (step !== 'none' && step !== 'local' && !asked && !occupied() && !(step === 'ask' && prefs.cloudAsked)) { asked = true; if (step === 'ask') { prefs.cloudAsked = true; applyPrefs(); } cloudDialog(); } }
  } catch { if (connected()) mood('failed'); } finally { syncing = false; if (more) { more = false; void syncHouse(); } }
}
function cloudBox(): string {
  if (!online || !(mine || live.house)) return ''; const b = (id: string, t: string, main = false) => `<button class="btn${main ? ' main' : ''}" id="${id}">${t}</button>`, there = live.house ? esc(nameIn(live.house.text)) : '', row = (...l: string[]) => `<div class="row">${l.join('')}</div>`;
  const head = `<h3>${tr`Dein Haus in Home Assistant`}</h3>`, p = (t: string, c = '') => `<p${c && ` class="${c}"`}>${t}</p>`, h = live.house, ALL = tr('Für alle Benutzer speichern'), ME = tr('Nur für mich speichern');
  const seen = tr('Jeder angemeldete Benutzer kann das Haus dann öffnen, auch ein Gastkonto.'), limit = live.forAll ? '' : live.able ? tr('Für alle Benutzer speichern kann nur ein Administrator.') : tr('Diese Fassung von Home Assistant kann das Haus nur je Benutzer speichern.');
  // je nach Rechten: für alle und nur für mich, oder nur das Eigene
  const keep = (own: string) => (live.forAll ? [b('c-keep', ALL, true), b('c-mine', ME)] : [b('c-keep', own, true)]);
  if (!connected()) return head + p(tr('Sobald 3D mit Home Assistant verbunden ist, kann es dein Haus dort speichern.'));
  if (!mine) return head + p(tr`In Home Assistant liegt „${there}“.`) + row(b('c-load', tr('Stand von dort laden')));
  if (cloud === 'saved') return head + (h?.own ? p(tr('✔ Nur für dich in Home Assistant gespeichert. Änderungen kommen von selbst dazu, auch auf deinen anderen Geräten.'), 'ok') + row(live.common ? b('c-common', tr('Gemeinsames Haus verwenden')) : '', live.forAll ? b('c-share', ALL) : '', live.common ? '' : b('c-drop', tr('Dort löschen')))
    : h?.shared && !live.forAll ? p(tr('✔ Das ist das gemeinsame Haus aus Home Assistant. Ändern kann es nur ein Administrator.'), 'ok')
    : h?.shared ? p(tr('✔ Für alle Benutzer deines Home Assistant gespeichert. Änderungen kommen von selbst dazu.'), 'ok') + p(seen) + row(b('c-mine', ME), b('c-drop', tr('Dort löschen')))
    : p(tr('✔ Nur für dich in Home Assistant gespeichert. Änderungen kommen von selbst dazu, auch auf deinen anderen Geräten.'), 'ok') + p(limit) + row(b('c-drop', tr('Dort löschen'))));
  if (cloud === 'busy') return head + p(tr`Wird gespeichert …`);
  if (cloud === 'failed') return head + p(tr('Das Speichern in Home Assistant hat nicht geklappt. In diesem Browser ist alles gemerkt.'), 'bad') + row(b('c-again', tr('Noch einmal versuchen'), true));
  if (cloud === 'local') return head + p(tr('Du hast das gemeinsame Haus geändert. Für alle ändern kann es nur ein Administrator. Deine Fassung liegt bisher nur in diesem Browser.')) + row(b('c-mine', ME, true), b('c-load', tr('Gemeinsames Haus verwenden')), b('c-file', tr('Hausdatei speichern')));
  if (cloud === 'conflict') return head + p(tr`In Home Assistant liegt ein anderer Stand („${there}“) als auf diesem Gerät („${esc(nameIn(source))}“). Welcher soll gelten? Der andere wird dabei ersetzt. Speichere vorher die Hausdatei, wenn du unsicher bist.`) + row(b('c-load', tr('Stand von dort laden')), ...(h?.own ? [b('c-keep', tr('Diesen Stand dort speichern'))] : live.forAll ? [b('c-keep', ALL), b('c-mine', ME)] : [b('c-keep', h?.shared ? ME : tr('Diesen Stand dort speichern'))]), b('c-file', tr('Hausdatei speichern')));
  return head + p(`${cloud === 'ask' ? '' : tr('Dein Haus liegt nur in diesem Browser.') + ' '}${tr('Soll 3D dein Haus automatisch in Home Assistant speichern?')} ${tr('Dann bleibt es auch erhalten, wenn der Browser seine Daten verliert, und öffnet sich auf jedem Gerät, auf dem du angemeldet bist. Spätere Änderungen speichert 3D dort von selbst.')}`) + p(live.forAll ? seen : limit) + row(...keep(tr('Automatisch speichern')), cloud === 'ask' ? b('c-no', tr('Nein, nur in diesem Browser')) : '');
}
function drawCloud() { const e = document.querySelector<HTMLElement>('#cloudbox'); if (e) { e.innerHTML = cloudBox(); wireCloud(); } }
function wireCloud() {
  const on = (id: string, f: (b: HTMLButtonElement) => void) => { const e = document.querySelector<HTMLButtonElement>('#' + id); if (e) e.onclick = () => f(e); }, agree = () => { prefs.cloud = 'auto'; applyPrefs(); };
  const store = async (to?: 'all' | 'own') => { agree(); await push(to); void syncLife(); bubble(cloud === 'saved' ? tr('Gespeichert. Jetzt kennt mich auch dein Home Assistant.') : tr('Das hat nicht geklappt.')); };
  on('c-keep', () => { void store(); }); on('c-mine', () => { void store('own'); });
  // beides ersetzt etwas, darum erst beim zweiten Druck
  let twice = ''; const really = (b: HTMLButtonElement, t: string) => { if (twice === b.id) return true; twice = b.id; b.textContent = t; return false; };
  on('c-share', (b) => { if (!live.common || mark(live.common.text) === mark(source) || really(b, tr('Wirklich für alle ersetzen?'))) void store('all'); });
  on('c-common', async (b) => { if (!really(b, tr('Eigene Fassung wirklich löschen?'))) return; const h = live.common; if (!h || !check(h.text).house) return; if (!(await live.keepHouse(null, 'own'))) { bubble(tr('Das hat nicht geklappt.')); return; } agree(); take(h.text); mood('saved'); });
  on('c-load', async () => { const h = live.house; if (!h) return; agree(); if (!take(h.text)) { tryLoad(h.text); return; } peek = false; if (live.older && !(await live.keepHouse(null, 'user'))) return mood('failed'); if (h.auto) mood('saved'); else await push(); void syncLife(); });
  on('c-no', () => { prefs.cloud = 'no'; applyPrefs(); mood('off'); dlg.close(); }); on('c-again', () => { void syncHouse(); }); on('c-file', () => saveHouse());
  let sure = false; on('c-drop', async (b) => { if (!sure) { sure = true; b.textContent = live.house?.shared ? tr('Wirklich für alle löschen?') : tr('Wirklich dort löschen?'); return; } if (!(await live.keepHouse(null, live.house?.shared ? 'all' : 'own'))) { bubble(tr('Das hat nicht geklappt.')); return; } prefs.cloud = 'no'; applyPrefs(); base = ''; stash(); mood('off'); bubble(tr('Dort gelöscht. Hier bleibt das Haus.')); });
}
function cloudDialog() { open(`<h2>${tr`HAUS SPEICHERN`}</h2><div id="cloudbox"></div>`); drawCloud(); }
/** „Leben“ gilt auf allen Geräten: Der zuletzt geänderte Stand gewinnt */
let lifeTimer = 0, lifeSeen: string | null = null;
async function syncLife() {
  if (!connected() || prefs.cloud === 'no') return;
  try { const there = await live.readLife(); if (!live.house?.auto) return; if (there && there.at > prefs.lifeAt) { Object.assign(prefs, sharedOf(there.prefs)); prefs.lifeAt = there.at; lifeSeen = null; applyPrefs(); household(); around(); } else if (!there || prefs.lifeAt > there.at) { prefs.lifeAt ||= 1; await live.keepLife(prefs.lifeAt, sharedOf(prefs)); } } catch { /* beim nächsten Mal */ }
}
live.onStored = () => { syncSoon(300); clearTimeout(lifeTimer); lifeTimer = window.setTimeout(() => { void syncLife(); }, 300); };
setInterval(() => { void syncHouse(); void syncLife(); }, 10 * 60_000);

async function connect() {
  if (!online) return; void link2d(); void freshStart(); if (prefs.live) await live.start(); say();
}
/** Knopf zur 2D-Version, nur wenn sie wirklich daneben liegt. Der Zusatz an der Adresse umgeht den Browser-Cache: Home Assistant lässt Dateien 31 Tage darin liegen. */
async function link2d() { try { const r = await fetch('index.html', { method: 'HEAD', cache: 'no-store' }); if (!r.ok) return; const a = $<HTMLAnchorElement>('#to2d'), t = Date.parse(r.headers.get('last-modified') ?? ''); a.href = 'index.html' + (t ? `?v=${t / 1000}` : ''); a.hidden = false; void fetch('index.html', { cache: 'no-store' }).then(async (q) => { if (/<meta name="itsapixelworld-embed"/.test(await q.text())) { twin.page = a.getAttribute('href')!; if (live.on) twin.check(); } }).catch(() => {}); } catch { /* keine 2D-Version daneben */ } }
/** Autostart-Datei am Cache vorbei lesen */
async function freshStart() {
  if (mine && !fromFile && prefs.cloud !== 'no' && base) return; // liegt schon in Home Assistant
  try { const r = await fetch('mein-haus.css', { cache: 'no-cache' }); if (!r.ok) return; const v = /--mein-haus:\s*"([^"]*)"/.exec(await r.text())?.[1]; if (!v) return; const old = beside(); newer = v; const t = beside(); if (t === null || t === old || mark(t) === seen || (mine && unsaved)) return; const res = check(t); if (!res.house) return; if (!mine) fromFile = true; use(t, res); mine = true; seen = mark(t); remember(false); } catch { /* bleibt beim Bisherigen */ }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (live.on) { void live.refresh(); void syncHouse(); void syncLife(); } else if (online && prefs.live && live.status === 'login') void live.start(); } });

const FIELD: Record<string, string> = { pv: tr('PV-Leistung'), soc: tr('Ladestand'), batteryPower: tr('Batterieleistung'), chg: tr('Laden'), dis: tr('Entladen'), gridPower: tr('Netzleistung'), imp: tr('Netzbezug'), exp: tr('Einspeisung'), wp: tr('Wärmepumpe'), dhw: tr('Warmwasser'), water: tr('Warmwassergerät'), carSoc: tr('Auto-Ladestand'), car: tr('Ladeleistung Auto'), fan: tr('Lüftung'), ventCo2: 'CO₂', tout: tr('Außentemperatur'), weather: tr('Wetterdienst'), wsWind: tr('Wind der Wetterstation'), wind: tr('Wind'), wsDir: tr('Windrichtung der Wetterstation'), wdir: tr('Windrichtung'), wsRate: tr('Regenrate der Wetterstation'), rain: tr('Regenrate'), wsRainDay: tr('Regen heute'), living: tr('Raumtemperatur Wohnzimmer') };
async function valuesDialog() {
  const to2d = $<HTMLAnchorElement>('#to2d'), link = to2d.hidden ? '' : `<a class="btn main" href="${esc(to2d.getAttribute('href')!)}">${tr`Zur 2D-Version`}</a>`, h = scene.m.house, off = `<div class="row">${link}</div>`;
  const text = !prefs.live && online ? `<p>${tr`Die Verbindung ist ausgeschaltet, alle Werte sind erfunden.`}</p>` : ({
    file: `<p>${tr`Du hast die Datei direkt geöffnet. Echte Werte gibt es, wenn sie zusammen mit der 2D-Version auf deinem Home Assistant liegt, im Ordner <code>/config/www/itsapixelworld/</code>. Bis dahin sind alle Werte erfunden.`}</p>`,
    login: `<p>${tr`3D benutzt die Anmeldung der 2D-Version. In diesem Browser ist dort niemand angemeldet. Öffne 2D, tippe auf <b>Live</b>, melde dich an und schalte dann wieder auf 3D um. Eine Anmeldung mit eingetipptem Token merkt sich 2D nicht, sie reicht hier nicht.`}</p>${off}`,
    other: `<p>${tr`Die 2D-Version ist unter einer anderen Adresse angemeldet als diese Seite. Öffne 2D über dieselbe Adresse und melde dich dort einmal an.`}</p>${off}`,
    wait: `<p>${tr`Verbinde mit Home Assistant …`}</p>`, retry: `<p>${tr`Home Assistant antwortet gerade nicht. Der nächste Versuch startet von selbst.`}</p>`,
    live: `<p class="ok">${tr`✔ Verbunden. Lampen schaltest du mit einem Klick. Heizung, Warmwasser und Lüftung sind wie in 2D gesperrt, bis du sie in ihrem Fenster entsperrst.`}</p>${live.setup ? '' : `<p>${tr`In der 2D-Version ist noch nichts eingerichtet. Richte dort die Geräte ein, dann erscheinen sie auch hier.`}</p>${off}`}`, lost: `<p class="bad">${tr`Die Verbindung ist unterbrochen. Zu sehen sind die Werte von ${live.at ? clock() : ''} Uhr. Sie kommt von selbst wieder.`}</p>`,
  } as Record<string, string>)[live.status];
  if (live.on) await live.loadAreas(); const on = live.on;
  const roomName = (v: Value) => h.levels.flatMap((l) => l.rooms).find((r) => r.id === v.at)?.name ?? v.label, sources = h.values.map((v) => live.source(v, h));
  const rows = !on ? '' : h.values.map((v, i) => {
    const s = sources[i], all = live.choices(v), fit = v.kind === 'room' ? all.filter((c) => matches(c, roomName(v))) : [], opt = (c: Choice) => `<option value="${esc(c.id)}" ${s.own === c.id ? 'selected' : ''}>${esc(c.name)} · ${esc(c.state)}</option>`;
    const from = s.from2d ? tr`aus 2D: ${s.from2d.map((k) => FIELD[k] ?? k).join(', ')}` : s.twice ? tr('2D kennt nur einen Wert dieser Art, hier gibt es mehrere') : tr('nicht verknüpft'), own = s.own && !all.some((c) => c.id === s.own) ? `<option value="${esc(s.own)}" selected>${esc(s.own)}</option>` : '';
    return `<label class="link ${s.own || s.from2d ? '' : 'none'}"><span>${esc(v.label)}</span><b>${s.own || s.from2d ? value(v) : '–'}</b><select data-v="${i}" ${fit.length === 1 && !s.own ? `data-fit="${esc(fit[0].id)}"` : ''}><option value="">${esc(from)}</option>${own}${fit.length ? `<optgroup label="Passt zum Namen">${fit.map(opt).join('')}</optgroup>` : ''}<optgroup label="Alle passenden">${all.filter((c) => !fit.includes(c)).map(opt).join('')}</optgroup></select></label>`;
  }).join('');
  const n = sources.filter((s) => s.own || s.from2d).length, people = live.setup?.people ?? [];
  open(`<h2>${tr`WERTE`}</h2>${text}${!on ? '' : `<h3>${tr`${n} von ${h.values.length} Schildern sind verknüpft`}</h3><p>${tr`Was in 2D eingerichtet ist, übernimmt 3D von selbst. Für den Rest, etwa weitere Räume, wählst du hier eine Entität. Schilder ohne Verknüpfung bleiben live ausgeblendet.`}</p>${rows}<div class="row"><button class="btn main" id="v-save">${tr`Übernehmen`}</button>${/data-fit/.test(rows) ? `<button class="btn" id="v-fit">${tr`Vorschläge nach Raumnamen eintragen`}</button>` : ''}</div>
    ${lampRows()}
    <h3>${tr`Dein Haus in Home Assistant`}</h3><p>${tr`Unter 🏠 Hausdatei siehst du, ob dein Haus in Home Assistant gespeichert ist und für wen.`}</p>
    ${people.length ? `<h3>${tr`Personen`}</h3><p>${people.length === 1 ? tr('In 2D ist 1 Person eingerichtet.') : tr`In 2D sind ${people.length} Personen eingerichtet.`}</p><div class="row"><button class="btn" id="v-people">${tr`Figuren aus 2D übernehmen`}</button></div>` : ''}`}
    ${on || (online && !prefs.live) ? `<div class="row"><button class="btn" id="v-live">${prefs.live ? tr('Beispielwerte zeigen') : tr('Mit Home Assistant verbinden')}</button></div>` : ''}`);
  $('#body').dataset.is = 'values'; const q = (s: string) => document.querySelector<HTMLButtonElement>(s), wire = (s: string, f: (b: HTMLButtonElement) => void) => { const b = q(s); if (b) b.onclick = () => f(b); };
  wire('#v-fit', () => body.querySelectorAll<HTMLSelectElement>('select[data-fit]').forEach((s) => { if (!s.value) { s.value = s.dataset.fit!; s.classList.add('new'); } }));
  wire('#v-save', () => { const j = raw0(); body.querySelectorAll<HTMLSelectElement>('select[data-v]').forEach((s) => { const v = j.values![+s.dataset.v!]; if (s.value) v.entity = s.value; else delete v.entity; }); saveLamps(j); const bad = adopt(j); if (bad.length) { bubble(bad[0].text); return; } live.onChange(false); void valuesDialog(); bubble(keepNote()); });
  wire('#v-people', () => { const j = raw0() as unknown as { figure: object; family?: object[] }; Object.assign(j.figure, people[0]); j.family = people.slice(1); const bad = adopt(j); if (bad.length) { bubble(bad[0].text); return; } live.onChange(false); bubble(tr('Da sind wir!')); });
  wire('#v-live', () => { prefs.live = !prefs.live; applyPrefs(); if (prefs.live) { void live.start().then(() => valuesDialog()); } else { live.pause(); void valuesDialog(); } });
}

/* ---------- Schilder ---------- */
/** Was ein Schild gerade zeigt. undefined = live, aber mit nichts verknüpft */
/** läuft gerade eine Zeitreise? */ let trip: Journey | null = null;
const read = (v: Value): Reading | undefined => (trip ? (v.kind === 'room' ? (live.on ? live.source(v, scene.m.house).from2d : v === scene.m.house.values.find((q) => q.kind === 'room')) : !live.on || !live.source(v, scene.m.house).own) ? trip.read(v) : undefined : live.on ? live.read(v, scene.m.house) : { x: scene.night && v.exampleNight !== undefined ? v.exampleNight : v.example, unit: v.unit });
const show = (r: Reading | undefined) => { const x = r?.x ?? null, u = r?.unit ?? ''; if (x === null) return '–'; if (typeof x !== 'number') return `${esc(x)} ${esc(u)}`.trim(); if (u === 'W' && Math.abs(x) >= 1000) return `${nf(x / 1000, 1)} kW`; const d = u === 'W' || u === '%' && live.on || Number.isInteger(x) ? 0 : 1; return `${nf(x, d)} ${esc(u)}`.trim(); };
const value = (v: Value) => show(read(v));
let signs: { v: Value; e: HTMLElement; w: number; h: number; html: string; lamp?: Lamp; /** Licht am Auto */ beam?: boolean }[] = [];
const raw = (v: Value) => read(v)?.x ?? null;
scene.spoken = (v) => { const r = read(v), t = document.createElement('textarea'); t.innerHTML = show(r); return `${v.label}: ${t.value}${r?.note ? `, ${r.note}` : ''}`; };
scene.reading = (id, kind) => { const v = scene.m.house.values.find((q) => q.at === id && (!kind || q.kind === kind)); return v ? raw(v) : null; };
/** Wind für Pfeil, Windlinien, Regen und Schnee. Was live nicht gemeldet ist, bleibt null und wird nicht erfunden. */
scene.wind = (id) => {
  const get = (kind: 'wind' | 'wind_dir', unit: string, def: number) => {
    const v = scene.m.house.values.find((q) => q.kind === kind && (!id || q.at === id)), r = read({ ...(v ?? { id: '', label: '', at: id ?? '', example: def }), kind, unit: live.on && !trip ? unit : v?.unit ?? unit } as Value);
    if (typeof r?.x !== 'number') return null; const c = convert(r.x, r.unit || unit, unit); return c.unit === unit ? c.x : null;
  };
  return { kmh: prefs.weather !== 'auto' ? scene.weather.wind * 55 : get('wind', 'km/h', 14), from: get('wind_dir', '°', 225) };
};
const isStation = (id: string) => scene.m.house.outside.items.some((i) => i.id === id && i.type === 'weather_station');
const WINDS = tr('N,NO,O,SO,S,SW,W,NW').split(',');
/** Wetterstation: ein Schild für alle ihre Werte */
function station(id: string) { const l = scene.m.house.values.filter((v) => v.at === id && read(v)), one = l.find((v) => v.kind === 'temp') ?? l[0]; return !one ? '' : `<small>${esc(one.label)}</small><b>${value(one)}</b><small>${l.filter((v) => v !== one).map((v) => (v.kind === 'wind_dir' && typeof raw(v) === 'number' ? WINDS[Math.round((raw(v) as number) / 45) % 8] : value(v))).join(' · ')}</small>`; }
function buildSigns() { $('#signs').innerHTML = ''; signs = scene.m.house.values.filter((v, i, l) => !isStation(v.at) || l.findIndex((q) => q.at === v.at) === i).map((v) => { const e = document.createElement('div'); e.className = 'sign'; e.style.setProperty('--c', COLORS[v.kind]); $('#signs').append(e); return { v, e, w: 0, h: 0, html: '-' }; }); lampSigns(); fillSigns(); }
/** 💡 in jedem Raum mit Deckenlicht: ein Klick schaltet */
function lampSigns() { for (const l of lampsOf(scene.m.house)) if (l.room) { const e = document.createElement('div'); e.className = 'sign lamp'; $('#signs').append(e); signs.push({ v: { id: l.id, at: l.id } as Value, e, w: 0, h: 0, html: '-', lamp: l }); } const c = mainCar(scene.m); if (c) { const e = document.createElement('div'); e.className = 'sign lamp'; $('#signs').append(e); signs.push({ v: { id: 'autolicht', at: c.id } as Value, e, w: 0, h: 0, html: '-', beam: true }); } }
/** live nur bei verknüpften Lampen, im Beispiel nur abends */
function lampSign(id: string) { const l = lamps.find((q) => q.id === id); return l && !trip && (live.on ? l.entity : scene.night) ? '<b>💡</b>' : ''; }
/** Live zeigt nur Schilder, die mit etwas verknüpft sind. Beispielwerte zwischen echten wären irreführend. */
/** Licht am geparkten Auto, nur im Bild. Das echte Auto merkt davon nichts. */
function carSign(e: HTMLElement) { e.classList.toggle('off', !scene.lit); e.title = tr('Licht am Auto'); return scene.night && !trip && !scene.carAway(scene.drive?.car.id ?? '') ? '<b>🔦</b>' : ''; }
function carBeam() { prefs.carLight = !scene.lit ? 'on' : prefs.carLight === 'on' && !scene.drive?.moving ? 'auto' : 'off'; applyPrefs(); fillSigns(); bubble(scene.lit ? tr('Licht am Auto: an') : tr('Licht am Auto: aus')); }
function fillSigns() { for (const s of signs) { if (s.lamp) { const l = lamps.find((q) => q.id === s.lamp!.id); if (l) { s.lamp = l; s.e.classList.toggle('off', lampOn(l) !== true); } } const r0 = s.lamp || s.beam ? undefined : read(s.v), r = r0 && scene.carAway(s.v.at) ? { ...r0, note: tr('unterwegs') } : r0, html = s.beam ? carSign(s.e) : s.lamp ? lampSign(s.lamp.id) : isStation(s.v.at) ? station(s.v.at) : r ? `<small>${esc(s.v.kind === 'car' && live.on && live.setup?.carName || s.v.label)}${r.note ? ' · ' + r.note : ''}</small><b>${show(r)}</b>` : ''; if (html === s.html) continue; s.html = html; s.e.innerHTML = html; if (!html) { s.e.hidden = true; continue; } s.e.hidden = false; s.w = s.e.offsetWidth; s.h = s.e.offsetHeight; } drawBoard(); scene.dirty = true; }
function placeSigns() {
  const W = view.clientWidth, H = view.clientHeight, put: number[][] = [...dueRects];
  const list = signs.filter((s) => s.html).map((s) => ({ s, ...scene.anchor(s.v.at) })).sort((a, b) => (b.p?.[1] ?? 0) - (a.p?.[1] ?? 0));
  // zuerst die Geräte selbst freihalten, dann die Schilder darum herum
  for (const { p, body } of list) if (p && body) { const w = Math.max(10, scene.K * 9); put.push([body[0] - w, body[1], w * 2, Math.max(4, body[3] - body[1])]); }
  for (const it of scene.m.house.outside.items) if (it.type === 'warning_light') { const { p, body } = scene.anchor(it.id); if (p && body) { const w = Math.max(14, scene.K * 12); put.push([body[0] - w, body[1] - 4, w * 2, Math.max(4, body[3] - body[1])]); } }
  for (const { s, p, behind } of list) {
    if (!p || p[0] < -20 || p[0] > W + 20 || p[1] < -10 || p[1] > H + s.h) { s.e.hidden = true; continue; }
    s.e.hidden = false; s.e.classList.toggle('behind', !!behind);
    const x = Math.max(2, Math.min(W - s.w - 2, p[0] - s.w / 2)); let y = Math.max(2, p[1] - s.h);
    for (let k = 0; k < 8; k++) { const o = put.find((q) => x < q[0] + q[2] + 3 && x + s.w + 3 > q[0] && y < q[1] + q[3] + 3 && y + s.h + 3 > q[1]); if (!o) break; y = o[1] - s.h - 4; if (y < 2) { y = o[1] + o[3] + 4; } }
    put.push([x, y, s.w, s.h]); s.e.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
  }
}
/** Schild unter dem Finger */
function signAt(x: number, y: number) { for (const s of signs) { if (!s.html || s.e.hidden) continue; const m = /translate\((-?\d+)px, ?(-?\d+)px\)/.exec(s.e.style.transform); if (m && x >= +m[1] && x <= +m[1] + s.w && y >= +m[2] && y <= +m[2] + s.h) return s; } return null; }
/** welches 2D-Fenster zu einem Schild gehört */
function viewOf(v: Value): Door | null {
  const own = live.on ? live.source(v, scene.m.house).own : undefined; if (own) return { view: 'entity', more: { entity: own, label: v.label } };
  const linked = (r: RegExp) => !live.on || Object.keys(live.setup?.entities ?? {}).some((k) => r.test(k));
  if (v.kind === 'other') return null; if (['temp', 'wind', 'wind_dir', 'rain'].includes(v.kind)) return linked(/^ws[A-Z]/) ? { view: 'weather' } : v.kind === 'temp' && linked(/^tout$/) ? lens('temp') : { view: 'outlook' };
  return lens(v.kind);
}
/** Fenster mit Verlauf und, wo es etwas zu stellen gibt, Steuerung */
const lens = (sign: string): Door => ({ view: 'lens', more: { sign } });
const titleOf = (d: Door) => (d.view in VIEWS ? tr`${VIEWS[d.view as keyof typeof VIEWS]} öffnen` : d.more?.sign && /^(dhw|room|vent)$/.test(d.more.sign) ? tr('Verlauf und Steuerung öffnen') : tr('Verlauf öffnen'));
const show2d = (d: Door | null) => !!d && twin.show(d.view, d.more);

/* ---------- Lampen ---------- */
let lamps: Lamp[] = []; const manual = new Set<string>(); const waiting = new Map<string, number>();
/** null = nicht erreichbar oder nicht verknüpft */
const lampOn = (l: Lamp): boolean | null => (!live.on ? !manual.has(l.id) : l.entity ? live.lit(l.entity) : null);
/** Lampen und ihr Zustand. Ohne Verknüpfung leuchten sie abends einfach wie gemalt. */
function lights() { lamps = lampsOf(scene.m.house, live.on ? live.setup?.entities : {}, (i) => nameOf(i.type)); scene.setDead(new Set(lamps.filter((l) => (live.on ? !!l.entity && lampOn(l) !== true : manual.has(l.id))).map((l) => l.id))); }
async function toggleLamp(l: Lamp) {
  if (trip) { bubble(tr('Auf Zeitreise schaltet nichts. Erst zurück zu heute.')); return; }
  if (!live.on) { if (!manual.delete(l.id)) manual.add(l.id); lights(); fillSigns(); bubble(tr`${l.name}: ${manual.has(l.id) ? tr('aus') : tr('an')} (Beispiel)`); return; }
  if (!l.entity) return bubble(tr('Diese Lampe ist noch nicht verknüpft. Das geht unter 🔌 Werte.')); const was = lampOn(l), name = live.title(l.entity) || l.name;
  if (was === null) return bubble(tr`${name} ist gerade nicht erreichbar.`); if ((waiting.get(l.id) ?? 0) > performance.now()) return; waiting.set(l.id, performance.now() + 1200); // Doppelklick schaltet nicht zweimal
  const bad = await live.toggle(l.entity); bubble(bad ? tr`${name}: Nicht geschaltet (${bad}).` : `${name}: ${was ? tr('aus') : tr('an')}`);
}
function lampRows() {
  if (!live.on || !lamps.length) return ''; const all = live.lampChoices();
  return `<h3>${tr`Lampen`}</h3><p>${tr`Verknüpfte Lampen zeigen ihren echten Zustand. Ein Klick auf die Lampe oder auf 💡 im Raum schaltet sie. Nur Lampen auswählen: Ein Klick schaltet sofort, ohne Rückfrage.`}</p>${lamps.map((l, i) => { const own = l.from2d ? '' : l.entity ?? ''; return `<label class="link ${l.entity ? '' : 'none'}"><span>${esc(l.name)}${l.room ? ` · ${tr`Deckenlicht`}` : ''}</span><b>${l.entity ? (lampOn(l) === null ? '–' : lampOn(l) ? tr('an') : tr('aus')) : '–'}</b><select data-lamp="${i}"><option value="">${l.from2d ? esc(tr`aus 2D: ${live.title(l.entity!) || l.entity}`) : tr('nicht verknüpft')}</option>${own && !all.some((c) => c.id === own) ? `<option value="${esc(own)}" selected>${esc(own)}</option>` : ''}${all.map((c) => `<option value="${esc(c.id)}" ${c.id === own ? 'selected' : ''}>${esc(c.name)} · ${esc(c.state)}</option>`).join('')}</select></label>`; }).join('')}`;
}
/** Auswahl aus dem Fenster „Werte“ in die Hausdatei schreiben */
function saveLamps(j: unknown) {
  type Thing = { id?: string; entity?: string }; const h = j as { levels: { rooms?: Thing[]; furniture?: Thing[] }[]; outside?: { items?: Thing[] } };
  const things = new Map([...h.levels.flatMap((l) => [...(l.rooms ?? []), ...(l.furniture ?? [])]), ...(h.outside?.items ?? [])].map((t) => [t.id, t]));
  body.querySelectorAll<HTMLSelectElement>('select[data-lamp]').forEach((s) => { const t = things.get(lamps[+s.dataset.lamp!].id); if (!t) return; if (s.value) t.entity = s.value; else delete t.entity; });
}

/* ---------- Tafel, Warnleuchte, Tonnen, Erfolge ---------- */
const twin = new Twin($('#twin')); let cups: number[] = [], testing = 0, news = '';
twin.onTrouble = (t) => bubble(t); twin.onSay = (t) => bubble(t); twin.onShelf = (l) => { cups = l; around(); };
/* ---------- Hinweise der Figur, berechnet von der 2D-Version ---------- */
let facts: Facts | null = null, hints: Facts['hints'] = [], hintAt = 0, hintNo = 0, hintKey = '', hintView = '', hinting = false;
twin.onFacts = (f) => {
  facts = f; const key = f.hints.map((h) => h.text).join('|').replace(/[\d.,:]+/g, ''); if (key !== hintKey) { hintKey = key; hintNo = 0; hintAt = performance.now() + 1500; } hints = f.hints;
  scene.running.dryer = f.dryerOn; scene.running.dishwasher = f.dishOn; scene.dirty = true;
};
scene.device = (t) => (facts ? { fridge: facts.fridge, dryer: facts.dryer, dishwasher: facts.dish }[t as 'fridge'] ?? '' : '');
/** reihum wie in 2D: sieben Sekunden zeigen, dann Pause, nach der letzten eine längere */
function chat(now: number) {
  if (hinting && $('#bubble').hidden) { hinting = false; hintView = ''; $('#bubble').classList.remove('link'); }
  if (trip || !live.on || !prefs.hints || !hints.length || now < hintAt || !$('#bubble').hidden || testing || twin.open || dlg.open || placing) return;
  const h = hints[hintNo++ % hints.length], last = hintNo >= hints.length; if (last) hintNo = 0; hintAt = now + 7000 + (last ? 60_000 : 9000);
  bubble(h.text, scene.lead, 7000); hinting = true; hintView = twin.page ? h.view : ''; $('#bubble').classList.toggle('link', !!hintView);
}
$('#bubble').onclick = () => { if (hintView === 'outlook' || hintView === 'report') { $('#bubble').hidden = true; twin.show(hintView); } };
const parties: string[] = []; let partying = false;
twin.onParty = (t) => { parties.push(t); if (!partying) party(); };
function party() { const t = parties.shift(), e = $('#party'); partying = !!t; e.hidden = !t; if (!t) return; e.textContent = t; scene.cheer(); bubble(tr('Juhu!')); setTimeout(party, 9000); }
/** alles, was außerhalb der Schilder von den Werten abhängt */
function around() {
  const w = live.on && !trip ? live.warnings()?.[0] : undefined, bins = live.on && !trip ? live.nextBins : [];
  if (!testing) scene.alert = w ? { color: warnColor(w), level: w.level, text: `${w.advance ? tr('Vorabinformation') : LEVELS[w.level]}: ${w.title}` } : null;
  scene.running.heat_pump = trip ? (trip.now.wp ?? 0) > 50 : !live.on || (live.number('wp', 'W') ?? 0) > 50;
  scene.temp = trip ? trip.now.tout : live.on ? live.number('tout', '°C') ?? live.weatherAttr('temperature') : null; const hr = new Date().getHours() + new Date().getMinutes() / 60; scene.late = trip ? trip.h >= 22 || trip.h < 6.5 : live.on ? hr >= 22 || hr < 6.5 : scene.night;
  const set = live.on ? live.setup : null, w8 = (k: Value['kind']) => { const r = live.read({ id: '', kind: k, label: '', at: '', example: 0, unit: 'W' }, { ...scene.m.house, values: scene.m.house.values.filter((v) => v.kind === k && /^k?W$/.test(v.unit)) }), n = r && typeof r.x === 'number' ? r.x : null; return n === null ? null : r!.unit === 'kW' ? n * 1000 : r!.unit === 'W' ? n : null; };
  // ohne Verbindung ein erfundener Tag: Sonne lädt Batterie und speist ein, abends versorgt die Batterie das Haus
  const now8: Power = trip ? trip.power : live.on ? { pv: w8('pv'), grid: w8('grid'), batt: w8('batt'), wp: w8('wp'), car: w8('car') } : scene.night ? { pv: 0, grid: 300, batt: 1800, wp: 1400, car: 0 } : { pv: 6200, grid: -3100, batt: -1900, wp: 650, car: 0 };
  scene.power = prefs.flow ? now8 : null; scene.flowStyle = prefs.flowStyle; scene.pvWatt = now8.pv ?? 0;
  scene.setPet(prefs.pet !== 'auto' ? prefs.pet : set ? set.pet : scene.m.levels.some((l) => l.level.furniture.some((i) => i.type === 'cat')) ? 'both' : 'dog');
  scene.occasion = prefs.party === 'auto' ? trip ? occasionOf(trip.date) : facts ? facts.deco as Occasion || null : occasionOf() : prefs.party === 'none' ? null : prefs.party === 'newyear' ? 'xmas' : prefs.party; scene.fire = prefs.party === 'newyear' || prefs.party === 'auto' && (trip ? newYear(trip.date) : facts ? facts.fireworks : newYear()); scene.moon = prefs.moon; scene.jar = album().fireflies; scene.letter = !!facts?.report; tagsOn = prefs.names === 'auto' ? !!set?.showNames : prefs.names === 'on';
  applyWeather(); scene.finds.rain = scene.weather.rain > 0;
  scene.stock(bins.map((b) => b.kind), cups); const due = bins.filter((b) => b.day === dayOf(1)); showDue(bins); drawBoard(); scene.dirty = true;
  // Neues einmal ansagen, Warnungen vor Müll
  const t = w && !testing ? scene.alert!.text : due.length ? tr`Morgen wird abgeholt: ${due.map((b) => b.name).join(tr(' und '))}. Raus damit!` : ''; if (facts && prefs.hints && !w) news = t; /* den Müll sagt dann die Hinweisliste an, eine neue Wetterwarnung kommt immer sofort */ if (t !== news) { news = t; if (t) setTimeout(() => bubble(t), 1500); }
}
/** Tonnen vor der Abholung: so viele Tage vorher, wie unter „Leben“ eingestellt */
let dueTest = 0, dueTags: { e: HTMLElement; i: number }[] = [], dueKey = '';
function showDue(bins: Bin[]) {
  const list: Due[] = dueTest ? [{ i: 0, days: 3, color: BIN[scene.atlas.bins[0]] }, { i: 1, days: 1, color: BIN[scene.atlas.bins[1] ?? scene.atlas.bins[0]] }] : bins.map((b, i) => ({ i, days: Math.round((Date.parse(b.day) - Date.parse(dayOf(0))) / 864e5), color: BIN[b.kind] })).filter((d) => prefs.binDays > 0 && d.days <= prefs.binDays);
  scene.due = list; const key = JSON.stringify(list); if (key === dueKey) return; dueKey = key; dueTags.forEach((t) => t.e.remove());
  // ein Hinweis je Tag, die Tonnen desselben Tages teilen ihn sich
  dueTags = [...new Set(list.map((d) => d.days))].sort((a, b) => a - b).map((n) => { const l = list.filter((d) => d.days === n), e = document.createElement('div'); e.className = 'due' + (n < 2 ? ' soon' : ''); e.style.setProperty('--c', l.length > 1 ? `linear-gradient(90deg,${l.map((d) => d.color).join()})` : l[0].color); e.textContent = n < 1 ? tr('heute') : n === 1 ? tr('morgen') : tr`in ${n} Tagen`; view.append(e); return { e, i: l[Math.floor((l.length - 1) / 2)].i }; });
}
let dueRects: number[][] = [];
/** der nächste Termin steht direkt über dem Pfeil, spätere darüber */
function placeDue() {
  dueRects = []; let top = 1e9; for (const t of dueTags) { const p = scene.dueAt(t.i); t.e.hidden = !p; if (!p) continue; const w = t.e.offsetWidth, h = t.e.offsetHeight, x = Math.round(Math.max(2, Math.min(view.clientWidth - w - 2, p[0] - w / 2))), y = Math.round(Math.min(p[1] - h, top - h - 3)); top = y; dueRects.push([x, y, w, h]); t.e.style.transform = `translate(${x}px,${y}px)`; }
}
function tryDue() { clearTimeout(dueTest); dlg.close(); if (scene.view !== 'outside') { scene.setView('outside'); sync(); } dueTest = window.setTimeout(() => { dueTest = 0; around(); }, 15000); around(); }
function testLamp() { clearTimeout(testing); scene.alert = { color: '#ff4252', level: 3, text: tr('Nur ein Test: So sieht eine Unwetterwarnung aus.') }; bubble(scene.alert.text); testing = window.setTimeout(() => { testing = 0; around(); }, 15000); scene.dirty = true; }
let boardHtml = '';
function drawBoard() {
  const e = $('#board'); $('#board-open').setAttribute('aria-pressed', String(prefs.board)); $('#board-open').classList.toggle('main', prefs.board); if (e.hidden === prefs.board) e.hidden = !prefs.board; if (!prefs.board) return;
  const past = (h: typeof scene.m.house) => ({ ...h, values: [...h.values, ...([['pv', 'W', 'PV'], ['home', 'W', ''], ['grid', 'W', ''], ['batt', '%', ''], ['wp', 'W', ''], ['dhw', '°C', ''], ['temp', '°C', ''], ['car', '%', '']] as [Value['kind'], string, string][]).map(([kind, unit, label]) => ({ id: '', kind, unit, label, at: '', example: 0 }) as Value).filter((v) => typeof trip!.read(v)?.x === 'number')] });
  const l = board(trip ? { on: false } as typeof live : live, trip ? past(scene.m.house) : scene.m.house, read, (r) => { const t = document.createElement('textarea'); t.innerHTML = show(r); return t.value; }, prefs.sections);
  const html = (trip ? `<p class="note">⏳ ${esc(trip.day.label)}</p>` : live.on ? '' : `<p class="note">${tr`Erfundene Beispielwerte`}</p>`) + (l.map((s) => `<section><h2>${s.title}</h2><dl>${s.rows.map((r) => `<div class="${r.color ? 'c' : ''} ${r.hot ? 'hot' : ''} ${r.text.length > 18 ? 'long' : ''}" ${r.color ? `style="--c:${r.color}"` : ''}><dt>${esc(r.label)}</dt><dd>${esc(r.text)}</dd>${r.bar === undefined ? '' : `<dd class="bar"><i style="width:${Math.max(0, Math.min(100, r.bar))}%"></i></dd>`}</div>`).join('')}</dl></section>`).join('') || `<p class="note">${tr`Für die gewählten Bereiche gibt es noch keine Werte.`}</p>`); if (html !== boardHtml) { boardHtml = html; e.innerHTML = html; }
}
function boardDialog() {
  const has = new Set(board(live, scene.m.house, read, () => '', Object.keys(SECTIONS) as SectionId[]).map((s) => s.id));
  open(`<h2>${tr`TAFEL`}</h2><p>${tr`Die Tafel steht rechts neben dem Haus, am Handy darunter. Dieser Browser merkt sich deine Auswahl.`}</p><div class="row"><button class="btn ${prefs.board ? '' : 'main'}" id="b-on">${prefs.board ? tr('Tafel ausblenden') : tr('Tafel einblenden')}</button></div><h3>${tr`Was soll darauf stehen?`}</h3><div class="checks">${Object.entries(SECTIONS).map(([k, t]) => `<label><input type="checkbox" data-sec="${k}" ${prefs.sections.includes(k as SectionId) ? 'checked' : ''}>${t}${has.has(k as SectionId) ? '' : ` <small>${tr`(noch keine Werte)`}</small>`}</label>`).join('')}</div>${live.on ? `<p>${tr`Es erscheint nur, was in 2D oder unter „Werte“ verknüpft ist.`}</p>` : `<p>${tr`Ohne Verbindung zu Home Assistant zeigt die Tafel Beispielwerte. Warnungen, Müllabfuhr, Prognose, Geräte und Personen gibt es nur live.`}</p>`}`); dlg.classList.add('side');
  $('#b-on').onclick = () => { prefs.board = !prefs.board; applyPrefs(); drawBoard(); boardDialog(); };
  body.querySelectorAll<HTMLInputElement>('[data-sec]').forEach((c) => { c.onchange = () => { const k = c.dataset.sec as SectionId; prefs.sections = (Object.keys(SECTIONS) as SectionId[]).filter((q) => (q === k ? c.checked : prefs.sections.includes(q))); if (!prefs.board) { prefs.board = true; $('#b-on').textContent = tr('Tafel ausblenden'); $('#b-on').classList.remove('main'); } applyPrefs(); drawBoard(); }; });
}
async function travel(date: string) {
  dlg.close(); bubble(tr('Ich reise …')); let day; try { day = await twin.day(date); } catch (e) { bubble((e as Error).message); return; }
  $('#bubble').hidden = true; if (!trip) wasNight = scene.night; trip = new Journey(day); $('#trip').hidden = false; document.body.classList.add('past'); if (/^\d/.test(date)) secret((s) => { s.travel = true; }); tripTick(0);
}
let wasNight = false, tripAt = 0;
/** Uhr der Zeitreise weiterdrehen und alles danach richten */
function tripTick(dt: number) {
  if (!trip) return; trip.tick(dt); if (trip.night !== scene.night) scene.setNight(trip.night); fillSigns(); around(); sync();
  const t = trip.date, s = trip.day.sum, k = (n: number) => `${n.toLocaleString(locale, { maximumFractionDigits: 1 })} kWh`; $<HTMLInputElement>('#trip-at').value = String(trip.h); $('#trip-play').textContent = trip.playing ? '⏸' : '▶'; $('#trip-play').setAttribute('aria-label', trip.playing ? tr('Pause') : tr('Abspielen'));
  $('#trip-clock').textContent = t.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }); $('#trip-sum').textContent = tr`${trip.day.label} · PV ${k(s.pv)} · Bezug ${k(s.imp)} · Einspeisung ${k(s.exp)}`;
}
function tripEnd() { trip = null; $('#trip').hidden = true; document.body.classList.remove('past'); const n = live.on && sunny && live.dark !== null ? live.dark : wasNight; if (n !== scene.night) scene.setNight(n); if (live.on) live.onChange(false); fillSigns(); around(); sync(); }
setInterval(() => { const n = performance.now(), dt = Math.min(1, (n - tripAt) / 1000); tripAt = n; if (trip?.playing && document.visibilityState === 'visible') tripTick(dt); }, 200);
$('#trip-play').onclick = () => { if (!trip) return; if (trip.h >= 24) trip.h = 0; trip.playing = !trip.playing; tripTick(0); }; $('#trip-at').oninput = () => { if (!trip) return; trip.h = +$<HTMLInputElement>('#trip-at').value; trip.playing = false; tripTick(0); }; $('#trip-end').onclick = () => tripEnd(); scene.clockAt = () => trip?.date ?? new Date();
function moreDialog() {
  const a = album(), n = TREASURES.filter((t) => a.found[t.id]).length, has = (r: RegExp) => !live.on || Object.keys(live.setup?.entities ?? {}).some((k) => r.test(k));
  const doors = ([[tr('🔥 Heizung'), lens('room'), /^heat$/], [tr('🚿 Warmwasser'), lens('dhw'), /^water$/], [tr('🌬 Lüftung'), lens('vent'), /^fan$/], [tr('📈 Heizkurve'), { view: 'curve' }, /^kCold$/]] as [string, Door, RegExp][]).filter((d) => has(d[2]));
  open(`<h2>${tr`MEHR`}</h2>${twin.page ? `<p>${tr`Diese Fenster kommen aus der 2D-Version und zeigen denselben Stand.`}</p><div class="row">${Object.entries(VIEWS).map(([k, t]) => `<button class="btn" data-view="${k}">${t}</button>`).join('')}</div>${doors.length ? `<h3>${tr`Steuern`}</h3><p>${live.on ? tr('Gesperrt, bis du im Fenster entsperrst. Nach zwei Minuten sperrt es sich wieder.') : tr('Zum Ausprobieren mit Beispielwerten. Es wird nichts geschaltet.')}</p><div class="row">${doors.map(([t], i) => `<button class="btn" data-door="${i}">${t}</button>`).join('')}</div>` : ''}` : `<p>${$('#to2d').hidden ? tr('Statistik, Erfolge, Maschinenraum und Wetterfenster gibt es, wenn diese Datei zusammen mit der 2D-Version auf Home Assistant liegt.') : tr('Die 2D-Version daneben ist noch eine ältere Fassung. Aktualisiere sie, dann gibt es hier auch Statistik, Erfolge und Maschinenraum.')}</p>`}
    <h3>${tr`✨ Sammelalbum: ${n} von ${TREASURES.length}`}</h3><p>${tr`Fundstücke tauchen im Haus und im Garten auf, bis zu ${PER_DAY.treasures} am Tag. Lauf hin, dann gehören sie dir. Nachts fliegen im Garten Glühwürmchen, gefangen: ${nf(a.fireflies)}.${twin.page ? tr(' Das Album teilen sich 2D und 3D.') : ''}`}</p><div class="album">${TREASURES.map((t) => (a.found[t.id] ? `<div><i>${t.icon}</i>${t.name}<small>${a.found[t.id]}×</small></div>` : `<div class="no"><i>❔</i>???<small>${t.where}</small></div>`)).join('')}</div>`);
  if (twin.page) {
    const iso = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }, box = document.createElement('div');
    box.innerHTML = `<h3>${tr`⏳ Zeitreise`}</h3><p>${live.on ? tr('Ein vergangener Tag läuft im Haus ab, mit den Werten aus Home Assistant. Schalten ist so lange gesperrt.') : tr('Ein erfundener Tag läuft im Haus ab.')}</p><div class="row"><input type="date" id="t-date" min="${iso(-1096)}" max="${iso(-1)}" value="${iso(-1)}" aria-label="${tr`Tag auswählen`}"><button class="btn main" id="t-go">${tr`Hinreisen`}</button><button class="btn" data-day="summer">${tr`☀ Beispiel Sommertag`}</button><button class="btn" data-day="winter">${tr`❄ Beispiel Wintertag`}</button></div>`;
    body.querySelector('h3')!.before(box); $('#t-go').onclick = () => { const v = $<HTMLInputElement>('#t-date'); if (v.value && v.checkValidity()) void travel(v.value); else bubble(tr('Bitte einen Tag aus den letzten drei Jahren wählen.')); }; box.querySelectorAll<HTMLElement>('[data-day]').forEach((b) => { b.onclick = () => void travel(b.dataset.day!); });
  }
  body.querySelectorAll<HTMLElement>('[data-door]').forEach((b) => { b.onclick = () => { dlg.close(); show2d(doors[+b.dataset.door!][1]); }; });
  body.querySelectorAll<HTMLElement>('[data-view]').forEach((b) => { b.onclick = () => { const v = b.dataset.view as ViewId; dlg.close(); twin.show(v === 'weather' && live.on && !Object.keys(live.setup?.entities ?? {}).some((k) => /^ws[A-Z]/.test(k)) ? 'outlook' : v); }; });
}
/** nach dem Hinlaufen das passende 2D-Fenster öffnen, wie in der 2D-Version */
scene.finished = (it) => { const sign = { hot_water_tank: /^(water|dhw)$/, ventilation: /^fan$/, battery: /^soc$/, inverter: /^pv$/ }[it.type as 'battery']; if (sign && twin.page && (!live.on || Object.keys(live.setup?.entities ?? {}).some((k) => sign.test(k)))) return void show2d(lens({ hot_water_tank: 'dhw', ventilation: 'vent', battery: 'batt', inverter: 'pv' }[it.type as 'battery'])); const v = ({ tv: 'stats', heat_pump: 'machine', mailbox: 'report', weather_station: 'weather', warning_light: 'outlook', shelf: cups.length ? 'trophies' : '' } as Record<string, ViewId | ''>)[it.type]; if (!v || !twin.page) return; if (v === 'machine' && live.on && !Object.keys(live.setup?.entities ?? {}).some((k) => /^(m[A-Z]|cop|compressor)/.test(k))) return; if (v === 'weather' && live.on && !Object.keys(live.setup?.entities ?? {}).some((k) => /^ws[A-Z]/.test(k))) return void twin.show('outlook'); twin.show(v); };
let bubbleT = 0;
let speaker: Person | null = null;
function bubble(t: string, who: Person = scene.lead, ms = 2600) { const b = $('#bubble'); if (who !== scene.lead && (!b.hidden || !scene.figureVisible(who))) return; speaker = who; b.textContent = t; b.hidden = false; bubbleT = performance.now() + ms; hinting = false; hintView = ''; b.classList.remove('link'); scene.dirty = true; }
/** Namen über den Köpfen, wie in 2D abschaltbar */
let tagsOn = false; const tags: HTMLElement[] = [];
function placeTags() {
  const l = tagsOn ? scene.crew.people : []; while (tags.length < l.length) { const e = document.createElement('div'); e.className = 'tag'; e.hidden = true; view.append(e); tags.push(e); }
  tags.forEach((e, i) => { const p = l[i], a = p?.acts.cur, on = !!p && scene.figureVisible(p) && !p.acts.hidden && !(p === speaker && !$('#bubble').hidden); if (e.hidden === on) e.hidden = !on; if (!on) return; const t = who(i); if (e.textContent !== t) e.textContent = t; const at = a ? a.at : [p.fig.x, p.fig.y, p.fig.z], low = a?.pose === 'head' || a?.pose === 'foam', q = scene.project(at[0], at[1], at[2] + (low ? 0.8 : /boy|girl/.test(p.fig.look.kind) ? 1.5 : 1.9)); e.style.transform = `translate(${Math.round((q[0] + scene.cam.ox) * scene.K)}px,${Math.round((q[1] + scene.cam.oy) * scene.K)}px) translate(-50%,-100%)`; });
}
function placeBubble() { const b = $('#bubble'); if (b.hidden) return; if (performance.now() > bubbleT) { b.hidden = true; return; } const p = speaker && scene.crew.people.includes(speaker) ? speaker : scene.lead, f = p.fig, q = scene.project(f.x, f.y, f.z + 2.1), vis = scene.figureVisible(p); const w = b.offsetWidth / 2 + 4; b.style.left = Math.max(w, Math.min(view.clientWidth - w, vis ? (q[0] + scene.cam.ox) * scene.K : view.clientWidth / 2)) + 'px'; b.style.top = Math.max(b.offsetHeight + 4, vis ? (q[1] + scene.cam.oy) * scene.K : view.clientHeight - 30) + 'px'; }

/* ---------- Bedienung ---------- */
function buildViews() {
  const L = scene.m.levels.map((l, i) => ({ i: i as View, n: l.level.name })).reverse();
  $('#views').innerHTML = [{ i: 'outside' as View, n: tr('Außen') }, ...L].map((v) => `<button data-v="${v.i}">${esc(v.n)}</button>`).join('');
  sync();
}
function sync() {
  document.querySelectorAll<HTMLElement>('#views button').forEach((b) => { const on = b.dataset.v === String(scene.view); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  document.querySelectorAll<HTMLElement>('#walls button').forEach((b) => { const on = b.dataset.w === scene.walls; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  document.querySelectorAll<HTMLElement>('#time button').forEach((b) => { const on = b.dataset.n === 'auto' ? live.on && sunny : b.dataset.n === String(+scene.night) && !(live.on && sunny); if (b.dataset.n === 'auto') b.hidden = !live.on || live.dark === null; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
}
function say() { const e = $('#say'), t = stateText(); e.textContent = `${scene.m.house.name} · ${t}`; e.className = live.on ? (live.status === 'live' ? 'live' : 'lost') : ''; }
$('#values').onclick = () => valuesDialog(); $('#more-views').onclick = () => moreDialog(); $('#board-open').onclick = () => boardDialog();
$('#hint').textContent = tr('Klick: laufen oder benutzen · Pfeiltasten: laufen · Ziehen: verschieben · Mausrad: Größe · Q / E: drehen · Tab: Figur zeigen oder wechseln');
$('#views').addEventListener('click', (e) => { const v = (e.target as HTMLElement).dataset.v; if (v) scene.setView(v === 'outside' ? v : +v); });
$('#walls').addEventListener('click', (e) => { const w = (e.target as HTMLElement).dataset.w; if (w) { scene.setWalls(w as WallMode); sync(); } });
$('#time').addEventListener('click', (e) => { const n = (e.target as HTMLElement).dataset.n; if (n && sunTry) { sunTry.play = false; sunTry.h = n === '1' ? 23.5 : 12; sunTick(0); return; } if (n && trip) { trip.playing = false; trip.h = n === '1' ? 22 : 12; tripTick(0); return; } if (n) { sunny = n === 'auto'; scene.setNight(sunny ? live.dark === true : n === '1'); fillSigns(); sync(); around(); } });
$('#left').onclick = () => scene.rotate(-1); $('#right').onclick = () => scene.rotate(1);
const zoom = (f: number) => { scene.zoom = Math.max(0.5, Math.min(5, scene.zoom * f)); if (scene.zoom <= 1) scene.pan = [0, 0]; scene.dirty = true; };
$('#in').onclick = () => zoom(1.3); $('#out').onclick = () => zoom(1 / 1.3);
$('#more').onclick = () => { const o = $('#menu').classList.toggle('open'); $('#more').setAttribute('aria-expanded', String(o)); };
scene.onView = sync; scene.onCar = fillSigns;

const pickHello = () => [tr('Hallo! Jetzt steuerst du mich.'), tr('Ich bin dran!'), tr('Wohin soll ich gehen?')][Math.floor(Math.random() * 3)];
function click(px: number, py: number) {
  if (placing) return put(px, py);
  const sign = signAt(px, py); if (sign?.lamp) return void toggleLamp(sign.lamp); if (sign?.beam) return carBeam(); if (sign && show2d(viewOf(sign.v))) return;
  const f = scene.find(px, py); if (f) { if (!free2go()) return; scene.acts.stop(); if (!scene.fig.goTo(f.level, f.at)) bubble(tr('Da komme ich nicht dran.')); scene.dirty = true; return; }
  const b = scene.beast(px, py); if (b?.drop) { if (!free2go()) return; if (!scene.acts.eat(b.drop)) bubble(tr('Da komme ich nicht dran.')); scene.dirty = true; return; } if (b?.name === 'dog' || b?.name === 'cat') { scene.pets.pat(b.name, performance.now() / 1000); scene.dirty = true; if (b.name === 'cat') secret((s) => { s.cat++; }); bubble(b.name === 'dog' ? pickWord([tr('Wuff!'), tr('Braver Hund!'), tr('Wuff, wuff!')]) : pickWord([tr('Miau.'), tr('Schnurrr.'), tr('Sie tut so, als hätte sie dich nicht gesehen.')])); return; } if (b) { bubble(scene.life.poke(b)); return; }
  const o = scene.person(px, py); if (o >= 0) { scene.select(o); bubble(pickHello()); return; }
  const p = scene.pick(px, py);
  if (p === 'house') { showFigure(true); return; }
  if (!p) return bubble(tr('Da kann ich nicht hin.'));
  if (p.item?.type === 'warning_light' && scene.alert && twin.show('outlook')) return;
  if (p.item && isLamp(p.item)) { const l = lamps.find((q) => q.id === p.item!.id); if (l) return void toggleLamp(l); }
  if (!free2go()) return; if (p.item && scene.use(p.item)) return; scene.acts.stop();
  if (!scene.fig.goTo(p.level, p.at)) return bubble(tr('Da finde ich keinen Weg hin.'));
  scene.dirty = true;
}
/** Ansicht dorthin schalten, wo die Figur ist */
function showFigure(inside = false) { const f = scene.fig; scene.setView(!inside && f.level === scene.m.ground && scene.outdoors() ? 'outside' : f.level); }
const pts = new Map<number, P2>(); let moved = 0, pinch = 0;
canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.offsetX, e.offsetY]); if (pts.size === 1) moved = 0; else moved = 99; pinch = 0; canvas.focus({ preventScroll: true }); });
canvas.addEventListener('pointermove', (e) => {
  const o = pts.get(e.pointerId); if (!o) return; const dx = e.offsetX - o[0], dy = e.offsetY - o[1];
  if (pts.size === 2) { pts.set(e.pointerId, [e.offsetX, e.offsetY]); const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(d / pinch); pinch = d; return; }
  moved += Math.hypot(dx, dy); if (moved < 7) return; pts.set(e.pointerId, [e.offsetX, e.offsetY]); view.classList.add('drag');
  scene.pan = [scene.pan[0] + dx / scene.K, scene.pan[1] + dy / scene.K]; scene.dirty = true;
});
const up = (e: PointerEvent) => { if (pts.delete(e.pointerId) && !pts.size) { view.classList.remove('drag'); if (e.type === 'pointerup' && moved < 7) click(e.offsetX, e.offsetY); } };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(-e.deltaY * 0.0012)); }, { passive: false });
// Maus: sagen, was ein Klick bewirkt
let hovered = 0, beast: ReturnType<Scene['beast']> = null;
canvas.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || pts.size || e.timeStamp - hovered < 60) return; hovered = e.timeStamp; const g = placing ? null : signAt(e.offsetX, e.offsetY), look = g && !g.lamp && !g.beam && twin.page ? viewOf(g.v) : null, p = placing || look || g?.lamp ? null : scene.find(e.offsetX, e.offsetY) ? 'find' : (beast = scene.beast(e.offsetX, e.offsetY)) ? 'beast' : scene.person(e.offsetX, e.offsetY) >= 0 ? 'person' : scene.pick(e.offsetX, e.offsetY), it = p && typeof p === 'object' ? p.item : undefined, t = placing ? '' : g?.lamp || it && isLamp(it) ? tr('Licht an oder aus') : look ? titleOf(look) : p === 'find' ? tr('Einsammeln') : p === 'house' ? tr('Hineinsehen') : p === 'person' ? tr('Diese Person steuern') : p === 'beast' ? (beast?.drop ? tr('Obst essen') : tr('Anstupsen')) : it ? kindOf(it)?.verb ?? '' : ''; if (canvas.title !== t) canvas.title = t; });
const keys = new Set<string>();
addEventListener('keydown', (e) => {
  if (twin.open) { if (e.key === 'Escape') twin.close(); return; } if ($<HTMLDialogElement>('#dlg').open || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase();
  if (/^(arrow(up|down|left|right)|[wasd])$/.test(k)) { e.preventDefault(); if (!e.repeat && !free2go() || !scene.lead.here) return; if (!scene.figureVisible()) showFigure(); keys.add(k); e.preventDefault(); return; }
  if (e.repeat) return;
  if (k === 'escape' && placing) return stopPlacing();
  if (k === 'q') scene.rotate(-1); else if (k === 'e') scene.rotate(1); else if (k === '+') zoom(1.3); else if (k === '-') zoom(1 / 1.3); else if (k === 'n' && !sunTry) { sunny = false; scene.setNight(!scene.night); fillSigns(); sync(); around(); }
  else if (k === 'tab' && document.activeElement === canvas) { if (scene.crew.people.filter((p) => p.here).length > 1 && scene.figureVisible()) { scene.select(scene.crew.active + (e.shiftKey ? -1 : 1)); bubble(pickHello()); } showFigure(); e.preventDefault(); }
  else if (/^[0-9]$/.test(k)) { if (k === '0') scene.setView('outside'); else if (+k <= scene.m.levels.length) scene.setView(+k - 1); }
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());
function keyDir(): P2 | null {
  const h = (a: string, b: string) => +(keys.has(a) || keys.has(b)); const x = h('arrowright', 'd') - h('arrowleft', 'a'), y = h('arrowdown', 's') - h('arrowup', 'w'); if (!x && !y) return null;
  // Bildschirmrichtung → Weltrichtung; senkrecht ist um die Hälfte verkürzt
  const { c, s } = scene.cam, ry = y * (x ? 1 : 1), l = Math.hypot(x, ry); return [(x * c - ry * s) / l, (x * s + ry * c) / l];
}

/* ---------- Fenster ---------- */
const dlg = $<HTMLDialogElement>('#dlg'), body = $('#body');
$('#close').onclick = () => dlg.close(); dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
const open = (html: string) => { dlg.classList.remove('side'); delete body.dataset.is; body.innerHTML = html; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; };
async function copy(t: string, b: HTMLElement) {
  const old = b.textContent; let ok = true;
  try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement('textarea'); a.value = t; dlg.append(a); a.select(); ok = document.execCommand('copy'); a.remove(); }
  b.textContent = ok ? tr('✔ Kopiert') : tr('Kopieren nicht möglich'); setTimeout(() => { b.textContent = old; }, 1800);
}
function save(name: string, text: string) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
const msgs = (l: Message[]) => `<ul class="msgs">${l.map((m) => `<li class="${m.kind}"><code>${m.kind === 'error' ? tr('Fehler') : tr('Hinweis')} · ${esc(m.path)}</code>${esc(m.text)}${m.hint ? `<i>${esc(m.hint)}</i>` : ''}</li>`).join('')}</ul>`;
const sorted = (l: Message[]) => [...l].sort((a, b) => +(a.kind === 'warn') - +(b.kind === 'warn'));
function loadDialog(res?: Result, text = '') {
  const e = res?.messages.filter((m) => m.kind === 'error').length ?? 0, w = (res?.messages.length ?? 0) - e;
  const result = !res ? '' : res.house
    ? `<h3 class="ok">${tr`✔ „${esc(res.house.name)}“ ist geladen${w ? (w === 1 ? tr(', mit 1 Hinweis') : tr`, mit ${w} Hinweisen`) : tr(', ohne Beanstandung')}.`}</h3><div class="row"><button class="btn main" id="go">${tr`Haus ansehen`}</button><button class="btn" id="toReport">${tr`Prüfbericht`}</button>${w ? `<button class="btn" id="ai">${tr`Hinweise für die KI kopieren`}</button>` : ''}</div>${msgs(sorted(res.messages))}`
    : `<h3 class="bad">${tr`✖ Nicht geladen: ${e === 1 ? tr('1 Fehler') : tr`${e} Fehler`}${w ? ` ${tr`und ${w} ${w === 1 ? tr('Hinweis') : tr('Hinweise')}`}` : ''}. Das bisherige Haus bleibt stehen.`}</h3><div class="row"><button class="btn main" id="ai">${tr`Fehlerbericht für die KI kopieren`}</button></div><p>${tr`Gib den Bericht der KI, die die Datei erstellt hat. Sie bekommt damit jede Stelle, den Befund und die Abhilfe.${res.early ? ' ' + EARLY : ''}`}</p>${msgs(sorted(res.messages))}`;
  open(`<h2>${tr`HAUSDATEI`}</h2>${result}<div id="cloudbox"></div>${homeBox()}
    <h3>${tr`1. Von deiner KI erstellen lassen`}</h3><p>${tr`Kopiere den Prompt in deine KI und hänge deine Unterlagen an. Der Prototyp selbst sendet nichts ins Internet. Was du der KI gibst, sieht deren Anbieter.`}</p>
    <div class="row"><button class="btn" id="prompt">${tr`KI-Prompt kopieren`}</button><button class="btn" id="facts">${tr`Fragebogen kopieren`}</button></div>
    <details><summary>${tr`Was die KI braucht`}</summary><p>${tr`<b>Nötig:</b> ein Grundriss je Geschoss, als PDF, Bild oder einfache Skizze von Hand. Bei einer Skizze: Räume als Kästen mit Namen, dazu Länge und Breite des Hauses.<br><b>Sehr hilfreich:</b> Schnitt (Höhen, Dach) und Lageplan (Grundstück, Garage, Zufahrt, Norden).<br><b>Hilfreich:</b> Ansichten, Fotos von außen, Modulplan der PV-Anlage, Wohnflächenberechnung, LoD2-Daten.`}</p><p>${tr`Der Fragebogen enthält, was in keinem Plan steht: Garten, Technik, Farben, Möbel. Fülle aus, was du weißt. Nach dem Rest fragt die KI.`}</p><p>${tr`Am besten als PDF oder Bild. DWG vorher als PDF mit sichtbaren Maßen exportieren.`}</p><p>${tr`Schwärze vorher Namen, Anschrift und Flurstück.`}</p></details>
    <details><summary>${tr`Beispielbilder: Grundriss, Lageplan, Skizze`}</summary><p>${tr`Alle drei sind erfunden. Deine dürfen anders aussehen, wichtig ist nur, dass die Zahlen lesbar sind.`}</p>${[[tr('Grundriss mit Maßen'), tr('Maßketten außen, Raumnamen mit Fläche, Türen mit Öffnungsbogen, Treppe mit Pfeil.')], [tr('Lageplan'), tr('Grundstück, Abstände, Nordpfeil und alles, was draußen steht. Er darf anders gedreht sein als der Grundriss.')], [tr('Skizze von Hand'), tr('Kästen mit Namen, Länge und Breite des Hauses, F für Fenster, T für Tür, H für Haustür. Mehr braucht es nicht.')]].map(([t, d], i) => `<figure><img src="${BILDER[i]}" alt="${tr`Beispiel: ${t}`}"><figcaption><b>${t}.</b> ${d}</figcaption></figure>`).join('')}</details>
    <details><summary>${tr`Dachform und Höhen aus LoD2-Daten`}</summary><p>${tr`LoD2 ist das amtliche 3D-Gebäudemodell mit Umriss, Dachform, Trauf- und Firsthöhe. Räume, Fenster und Farben enthält es nicht. Die Höhen sind auf etwa 1 m genau, Maße aus deinen Plänen gehen vor.`}</p><p>${tr`<b>Die Datei nie der KI geben:</b> Sie enthält Adressen und Koordinaten der ganzen Umgebung. Der Prototyp sucht dein Haus hier auf deinem Gerät heraus und macht daraus einen Text ohne Adresse.`}</p><div class="row"><button class="btn" id="gml">${tr`LoD2-Datei auswerten`}</button></div><p>${tr`Bezug (öffnet die Seite im Browser, braucht Internet):`}</p><ul class="links">${LOD2.map(([n, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(n)}</a></li>`).join('')}</ul></details>
    <h3>${tr`2. Hier laden`}</h3><div class="row"><button class="btn ${res ? '' : 'main'}" id="pick">${tr`Datei auswählen`}</button><button class="btn" id="check">${tr`Eingefügten Text prüfen`}</button></div>
    <textarea id="text" spellcheck="false" aria-label="${tr`Hausdatei als Text`}" placeholder="${tr`… oder die Antwort der KI hier einfügen`}">${esc(text.length < 200000 ? text : '')}</textarea>
    <h3>${tr`Beispiel`}</h3><div class="row"><button class="btn" id="sample">${tr`Beispielhaus laden`}</button><button class="btn" id="export">${tr`Aktuelle Hausdatei speichern`}</button></div>`);
  $('#pick').onclick = () => $('#file').click(); $('#gml').onclick = () => gmlDialog(); $('#facts').onclick = (ev) => copy(ANGABEN, ev.target as HTMLElement); $('#prompt').onclick = (ev) => copy(PROMPT, ev.target as HTMLElement); $('#check').onclick = () => tryLoad($<HTMLTextAreaElement>('#text').value);
  $('#sample').onclick = () => tryLoad(SAMPLE); $('#export').onclick = saveHouse; wireHome(); drawCloud();
  if (res) { const a = document.querySelector<HTMLElement>('#ai'); if (a) a.onclick = () => copy(forAI(res.messages, res.early), a); const g = document.querySelector<HTMLElement>('#go'); if (g) g.onclick = () => dlg.close(); const r = document.querySelector<HTMLElement>('#toReport'); if (r) r.onclick = reportDialog; }
}
/** LoD2-Kachel auf dem Gerät auswerten: Adresse nur zum Finden, heraus kommt ein Text ohne Ortsbezug */
function gmlDialog(list: Building[] = [], q = '', note = '') {
  open(`<h2>${tr`LOD2-DATEI AUSWERTEN`}</h2><p>${tr`Alles bleibt auf diesem Gerät. Datei und Adresse werden nicht gesendet und nicht gespeichert.`}</p>
    <div class="row"><button class="btn ${list.length ? '' : 'main'}" id="gmlPick">${list.length ? tr('Andere Datei') : tr('.gml-Datei auswählen')}</button><span id="gmlNote" class="${note ? 'bad' : ''}">${esc(note) || (list.length ? tr`${nf(list.length)} Gebäude gelesen` : '')}</span></div>
    ${list.length ? `<div class="row"><input type="text" id="gmlQ" value="${esc(q)}" autocomplete="off" placeholder="${tr`Straße und Hausnummer oder Maße, z. B. 9,0 x 7,6`}" aria-label="${tr`Straße und Hausnummer oder Außenmaße`}"><button class="btn main" id="gmlFind">${tr`Suchen`}</button></div><div id="gmlOut"></div>` : ''}`);
  const input = document.createElement('input'); input.type = 'file'; input.accept = '.gml,.xml,.citygml'; input.id = 'gmlFile'; input.hidden = true; body.append(input); $('#gmlPick').onclick = () => input.click();
  input.onchange = async () => { const f = input.files?.[0]; if (!f) return; const n = $('#gmlNote'); n.className = ''; try { gmlDialog(await readGml(f, (p, c) => { n.textContent = tr`${Math.round(p * 100)} %, ${nf(c)} Gebäude`; })); } catch (e) { gmlDialog([], '', (e as Error).message); } };
  if (!list.length) return;
  const size = (b: Building) => `${nf(b.len, 1)} × ${nf(b.wid, 1)} m, ${ROOFS[b.bodies[0].type] ?? tr('andere Dachform')}`;
  const pick = (b: Building, extra: Building[] = []) => {
    const around = near(list, b), text = describe(b, extra);
    $('#gmlOut').innerHTML = `<h3>${esc(b.address || tr('Gebäude ohne Adresse'))}</h3><p>${tr`${size(b)}. Ist das dein Haus (blau)? Tippe Garage oder Anbau an, wenn sie dazugehören (gelb).`}</p>${map(b, around, extra)}<p>${tr`Das bekommt die KI, mehr nicht:`}</p><textarea id="gmlText" readonly aria-label="${tr`Auszug für die KI`}">${esc(text)}</textarea><div class="row"><button class="btn main" id="gmlCopy">${tr`Auszug für die KI kopieren`}</button></div>`;
    $('#gmlOut').querySelectorAll<SVGElement>('[data-i]').forEach((p) => { p.onclick = () => { const o = around[+p.dataset.i!]; pick(b, extra.includes(o) ? extra.filter((x) => x !== o) : [...extra, o]); }; }); $('#gmlCopy').onclick = (e) => copy(text, e.target as HTMLElement);
  };
  const search = () => {
    const hits = find(list, $<HTMLInputElement>('#gmlQ').value); if (hits.length === 1) return pick(hits[0]);
    $('#gmlOut').innerHTML = hits.length ? `<p>${tr`${nf(hits.length)} Treffer${hits.length > 12 ? tr(', gezeigt werden 12. Mach die Suche genauer.') : tr('. Welches ist deins?')}`}</p><div class="row">${hits.slice(0, 12).map((b, i) => `<button class="btn" data-h="${i}">${esc(b.address || tr('ohne Adresse'))}<br><small>${size(b)}</small></button>`).join('')}</div>` : `<p>${tr`Nichts gefunden. Nicht jedes Gebäude hat eine Adresse. Versuch es nur mit der Straße oder mit Länge x Breite. Vielleicht liegt dein Haus auch in der Nachbarkachel.`}</p>`;
    $('#gmlOut').querySelectorAll<HTMLElement>('[data-h]').forEach((h) => { h.onclick = () => pick(hits[+h.dataset.h!]); });
  };
  $('#gmlFind').onclick = search; $('#gmlQ').onkeydown = (e) => { if (e.key === 'Enter') search(); }; $('#gmlQ').focus();
}
function reportDialog() {
  const r = current.report!, w = current.messages;
  open(`<h2>${tr`PRÜFBERICHT`}</h2><p>${tr`Vergleiche die Zahlen mit deinem Plan. Die Flächen sind aus den Umrissen berechnet, ohne Wände.`}</p>${r.levels.map((l) => `<h3>${esc(l.name)}</h3><p>${tr`Außenmaß ${l.size} · Fußboden ${nf(l.elevation, 2)} m · Raumhöhe ${nf(l.height, 2)} m · ${l.openings}`}</p>
    <table><tr>${tr`<th>Raum</th><th class="n">Hausdatei</th><th class="n">laut Plan</th>`}</tr>${l.rooms.map((q) => `<tr><td>${esc(q.name)}</td><td class="n">${nf(q.net, 1)} m²</td><td class="n">${q.plan ? nf(q.plan, 1) + ' m²' : '–'}</td></tr>`).join('')}</table>`).join('')}
    ${r.open.length ? `<h3>${tr`Offene Übergänge`}</h3><p>${tr`Stimmt das mit dem Plan überein, oder fehlt eine Wand?`}</p>${r.open.map((s) => `<p>• ${esc(s)}</p>`).join('')}` : ''}${r.stairs.length ? `<h3>${tr`Treppen`}</h3>${r.stairs.map((s) => `<p>${esc(s)}</p>`).join('')}` : ''}${r.roofs.length ? `<h3>${tr`Dach`}</h3>${r.roofs.map((s) => `<p>${esc(s)}</p>`).join('')}` : ''}
    <h3 class="${w.length ? '' : 'ok'}">${w.length ? `${w.length} ${w.length === 1 ? tr('Hinweis') : tr('Hinweise')}` : tr('✔ Keine Hinweise')}</h3>${msgs(w)}${w.length ? `<div class="row"><button class="btn" id="ai">${tr`Hinweise für die KI kopieren`}</button></div>` : ''}`);
  const a = document.querySelector<HTMLElement>('#ai'); if (a) a.onclick = () => copy(forAI(w), a);
}
const PAPER = ['#e8a870', '#f0d080', '#e8d3b6', '#e0a078', '#d88a9a', '#8f84d0', '#6ab0e0', '#5cc4b4', '#8ab878', '#c8ccd8'];
/** Muster und Farbe für Fassade oder Raumwände. Die Muster sind graue Texturen, die Farbe kommt dazu. */
function wallsDialog(target = '') {
  const h = scene.m.house, rooms = h.levels.flatMap((l, li) => l.rooms.map((r) => ({ r, l, li }))), at = rooms.find((q) => q.r.id === target), f = h.facade;
  const style = at ? at.r.wallStyle : f.style, color = at ? at.r.wallColor : f.color, styles: [string, string][] = at ? Object.entries(WALL_STYLES) : Object.entries(FACADES).map(([k, v]) => [k, v.de]), colors = at ? PAPER : FACADES[f.style].colors;
  const apply = (s: string, c: string) => {
    if (at) { at.r.wallStyle = s as typeof at.r.wallStyle; at.r.wallColor = c; } else { f.style = s as typeof f.style; f.color = c; } scene.reshell();
    // auch in die Datei übernehmen, die man speichern kann
    const j = JSON.parse(source); if (at) Object.assign(j.levels[at.li].rooms.find((q: { id: string }) => q.id === at.r.id), { wallStyle: s, wallColor: c }); else j.facade = { style: s, color: c }; source = JSON.stringify(j, null, 1); remember(true);
    wallsDialog(target);
  };
  const v: View = at ? at.li : 'outside'; if (scene.view !== v) scene.setView(v);
  open(`<h2>${tr`WÄNDE UND FARBEN`}</h2><label>${tr`Wand:`} <select id="target"><option value="">${tr`Fassade`}</option>${rooms.map((q) => `<option value="${q.r.id}" ${q.r.id === target ? 'selected' : ''}>${esc(q.l.name)}: ${esc(q.r.name)}</option>`).join('')}</select></label>
    <div class="row">${styles.map(([k, n]) => `<button class="btn ${k === style ? 'main' : ''}" data-s="${k}" aria-pressed="${k === style}">${esc(n)}</button>`).join('')}</div>
    <div class="row">${colors.map((c) => `<button class="swatch ${c === color ? 'on' : ''}" data-c="${c}" style="background:${c}" aria-label="${tr`Farbe ${c}`}"></button>`).join('')}</div>
    <div class="row own"><label>${tr`Farbwähler`} <input type="color" id="own" value="${color}"></label><label>HEX <input type="text" id="hex" value="${color}" maxlength="7" spellcheck="false" size="8"></label><span id="hexNote" class="bad"></span></div>
    <p>${keepNote()}</p><div class="row"><button class="btn" id="wallSave">${tr`Hausdatei speichern`}</button></div>`);
  $('#wallSave').onclick = () => saveHouse();
  dlg.classList.add('side');
  $<HTMLSelectElement>('#target').onchange = (e) => wallsDialog((e.target as HTMLSelectElement).value);
  body.querySelectorAll<HTMLElement>('[data-s]').forEach((b) => { b.onclick = () => apply(b.dataset.s!, at ? color : FACADES[b.dataset.s as keyof typeof FACADES].colors[0]); });
  body.querySelectorAll<HTMLElement>('[data-c]').forEach((b) => { b.onclick = () => apply(style, b.dataset.c!); });
  $<HTMLInputElement>('#own').onchange = (e) => apply(style, (e.target as HTMLInputElement).value);
  $<HTMLInputElement>('#hex').onchange = (e) => { const x = (e.target as HTMLInputElement).value.trim().replace(/^#?/, '#'); if (COLOR.test(x)) apply(style, x.toLowerCase()); else $('#hexNote').textContent = tr('Bitte sechs Stellen, zum Beispiel #b05a44'); };
}
/* ---------- Auto ---------- */
const CAR_PAINTS = ['#23262e', '#8a93a4', '#e8ecf4', '#c84a3c', '#3f6fc0', '#1f9c94', '#4f8a4a', '#f0c040', '#e0784a', '#8f6fc4'];
type Look = string | Record<string, unknown>;
/** Aussehen und Farbe in die Hausdatei schreiben. Passt das Auto in echter Größe nicht auf den Stellplatz, wird es im Ganzen verkleinert. */
function setCar(look: Look | null, color?: string | null): string {
  const now = mainCar(scene.m); if (!now) return tr('In deiner Hausdatei gibt es noch kein Auto.'); const j = raw0() as Raw & Rooms, it = [...(j.outside?.items ?? []), ...j.levels.flatMap((l) => l.furniture ?? [])].find((i) => i.id === now.id)!; let note = '';
  if (color) it.color = color; else if (color === null || look !== null) delete it.color;
  if (look !== null) {
    const v = vehicle(look), before = overlap(scene.m, now); let k = 1; for (; k > 0.7 && overlap(scene.m, { ...now, size: [v.width * k, v.length * k] }) > before; k -= 0.02); it.look = look; const r = (x: number) => Math.round(x * k * 100) / 100;
    if (k > 0.99) { delete it.size; delete it.height; } else { it.size = [r(v.width), r(v.length)]; it.height = r(v.height); note = tr`Auf dem Stellplatz ist zu wenig Platz für ${nf(v.length, 2)} × ${nf(v.width, 2)} m. Das Auto ist deshalb auf ${Math.round(k * 100)} % verkleinert.`; }
  }
  const drives = !!scene.drive?.route, bad = adopt(j); if (bad.length) return bad[0].text; if (drives && !scene.drive?.route) note += (note ? ' ' : '') + tr('Es kommt so nicht mehr vom Grundstück und wird beim Wegfahren nur ausgeblendet.'); return note;
}
function loadCar(text: string) {
  const res = checkCar(text); if (!res.car) return carDialog(res, text); const note = setCar(res.data!); carDialog({ ...res, note }, '');
}
function carDialog(res?: ReturnType<typeof checkCar> & { note?: string }, text = '', note = res?.note ?? '') {
  const c = mainCar(scene.m), own = c && typeof c.look === 'object' && c.look !== null, id = own ? '' : (c?.look as string) ?? 'compact', v = vehicle(c?.look), color = c?.color ?? v.paint, w = res?.messages.length ?? 0;
  if (c && scene.view !== 'outside' && scene.m.house.outside.items.includes(c)) scene.setView('outside');
  const result = !res ? '' : res.car ? `<h3 class="ok">${tr`✔ „${esc(res.car.name)}“ steht vor dem Haus.`}</h3>${w ? `<div class="row"><button class="btn" id="carAi">${tr`Hinweise für die KI kopieren`}</button></div>${msgs(res.messages)}` : ''}`
    : `<h3 class="bad">${tr`✖ Autodatei nicht geladen. Das bisherige Auto bleibt stehen.`}</h3><div class="row"><button class="btn main" id="carAi">${tr`Fehlerbericht für die KI kopieren`}</button></div>${msgs(sorted(res.messages))}`;
  const light = ([['auto', tr('Automatisch')], ['on', tr('An')], ['off', tr('Aus')]] as const).map(([k, n]) => `<button class="btn ${prefs.carLight === k ? 'main' : ''}" data-beam="${k}" aria-pressed="${prefs.carLight === k}">${n}</button>`).join('');
  open(`<h2>${tr`AUTO`}</h2>${result}${note ? `<p class="bad" id="carNote">${esc(note)}</p>` : ''}${c ? '' : `<p class="bad">${tr`In deiner Hausdatei gibt es noch kein Auto. Bitte deine KI, eines mit "type": "car" einzutragen.`}</p>`}
    <h3>${tr`Modell`}</h3><div class="row">${own ? `<button class="btn main" aria-pressed="true">${esc(v.name)}</button>` : ''}${Object.entries(CARS).map(([k, q]) => `<button class="btn ${k === id ? 'main' : ''}" data-car="${k}" aria-pressed="${k === id}">${esc(q.de)}</button>`).join('')}</div>
    <h3>${tr`Lackfarbe`}</h3><div class="row">${[...new Set([v.paint, ...CAR_PAINTS])].map((q) => `<button class="swatch ${q === color ? 'on' : ''}" data-paint="${q}" style="background:${q}" aria-label="${tr`Farbe ${q}`}"></button>`).join('')}</div>
    <div class="row own"><label>${tr`Farbwähler`} <input type="color" id="carOwn" value="${color}"></label><label>HEX <input type="text" id="carHex" value="${color}" maxlength="7" spellcheck="false" size="8"></label><span id="carHexNote" class="bad"></span></div>
    <h3>${tr`Licht`}</h3><p>${tr`Automatisch heißt: an, wenn das Auto im Dunkeln fährt. Nachts schaltest du es auch über 🔦 am Auto. Das gilt nur im Bild, dein echtes Auto schaltet es nicht.`}</p><div class="row">${light}</div>
    <h3>${tr`Dein eigenes Auto`}</h3><p>${tr`Eine KI beschreibt dein Auto in einer kleinen Datei. Kopiere den Prompt in deine KI, nenne ihr Modell, Baujahr und Farbe und hänge am besten Fotos von vorn, hinten und der Seite an. Das Kennzeichen vorher abdecken.`}</p>
    <div class="row"><button class="btn" id="carPrompt">${tr`KI-Prompt für das Auto kopieren`}</button></div><div class="row"><button class="btn" id="carPick">${tr`Autodatei auswählen`}</button><button class="btn" id="carCheck">${tr`Eingefügten Text prüfen`}</button><button class="btn" id="carSave">${tr`Dieses Auto speichern`}</button></div>
    <textarea id="carText" spellcheck="false" aria-label="${tr`Autodatei als Text`}" placeholder="${tr`… oder die Antwort der KI hier einfügen`}">${esc(text.length < 100000 ? text : '')}</textarea><p>${keepNote()}</p>`);
  dlg.classList.add('side'); const go = (l: Look | null, q?: string | null) => { const n = setCar(l, q); carDialog(undefined, '', n); }, on = (k: string, f: (s: string) => void) => body.querySelectorAll<HTMLElement>(`[data-${k}]`).forEach((b) => { b.onclick = () => f(b.dataset[k]!); });
  on('car', (k) => go(k)); on('paint', (q) => go(null, q === v.paint ? null : q)); on('beam', (k) => { prefs.carLight = k as typeof prefs.carLight; applyPrefs(); fillSigns(); const y = dlg.scrollTop; carDialog(); dlg.scrollTop = y; });
  $<HTMLInputElement>('#carOwn').onchange = (e) => go(null, (e.target as HTMLInputElement).value); $<HTMLInputElement>('#carHex').onchange = (e) => { const x = (e.target as HTMLInputElement).value.trim().replace(/^#?/, '#'); if (COLOR.test(x)) go(null, x.toLowerCase()); else $('#carHexNote').textContent = tr('Bitte sechs Stellen, zum Beispiel #b05a44'); };
  $('#carPrompt').onclick = (e) => copy(CAR_PROMPT, e.target as HTMLElement); $('#carCheck').onclick = () => loadCar($<HTMLTextAreaElement>('#carText').value);
  $('#carSave').onclick = () => save((v.name.toLowerCase().replace(/[^a-z0-9äöüß]+/g, '-').replace(/^-|-$/g, '') || 'auto') + '.json', JSON.stringify({ ...(own ? (c!.look as object) : CARS[id].raw), paint: color }, null, 1));
  const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json,text/plain'; f.hidden = true; f.id = 'carFile'; body.append(f); $('#carPick').onclick = () => f.click(); f.onchange = async () => { const q = f.files?.[0]; if (q) loadCar(await q.text()); };
  const ai = body.querySelector<HTMLElement>('#carAi'); if (ai) ai.onclick = () => copy(forAI(res!.messages, res!.early, tr('Autodatei')), ai);
}
/* ---------- Gerät hinzufügen ---------- */
const GROUPS: [string, ItemType[]][] = [[tr('Gartenmöbel'), PATIO], [tr('Spielen'), ['play_tower']], [tr('Garten'), ['tree', 'conifer', 'bush', 'hedge', 'birdhouse', 'leaf_pile', 'lantern', 'robot_mower']], [tr('Technik'), ['weather_station', 'warning_light', 'camera', 'wall_lamp', 'satellite_dish', 'wallbox', 'heat_pump', 'bins', 'mailbox']], [tr('Im Haus'), HEARTHS]], DEVICES = GROUPS.flatMap((g) => g[1]), SOLID = (t: string) => PATIO.includes(t as ItemType) || t === 'play_tower';
type Raw = ReturnType<typeof raw0>;
/** Von selbst aufgestellte Gartenmöbel in die Hausdatei übernehmen, bevor jemand sie verschiebt oder ergänzt */
function adoptExtra(j: Raw): Raw {
  const extra = current.extra ?? []; if (!extra.length) return j; const areas = j.outside!.areas as Record<string, unknown>[], items = (j.outside!.items ??= []);
  for (const { area, item: i } of extra) { areas[area].furnish = 'none'; items.push({ id: i.id, type: i.type, at: i.at, facing: i.facing, size: i.size, ...(i.height !== ITEMS[i.type].h && { height: i.height }) }); } return j;
}
let placing: { type: ItemType; id?: string } | null = null;
const raw0 = () => JSON.parse(source) as { outside?: { items?: Record<string, unknown>[]; areas?: unknown[] }; values?: Record<string, unknown>[] };
/** geänderte Hausdatei prüfen und übernehmen, ohne Ansicht und Figur zu verlieren */
function adopt(j: unknown): Message[] {
  const text = JSON.stringify(j, null, 1), res = check(text), bad = res.messages.filter((m) => m.kind === 'error'); if (!res.house) return bad;
  source = text; current = res; scene.swapHouse(res.model!); buildSigns(); sync(); remember(true); return [];
}
function startPlacing(type: ItemType, id?: string) {
  dlg.close(); placing = { type, id }; const inside = HEARTHS.includes(type), at = id ? scene.m.levels.findIndex((l) => l.level.furniture.some((q) => q.id === id)) : -1; if (inside) { if (at >= 0) scene.setView(at); else if (scene.view === 'outside') scene.setView(scene.m.ground); sync(); } else if (scene.view !== 'outside') scene.setView('outside'); scene.highlight(id ?? null); const p = ITEMS[type].place, b = $('#banner'); b.hidden = false;
  b.innerHTML = `<b>${esc(nameOf(type))}</b><span>${id ? tr('Es leuchtet im Bild auf.') + ' ' : ''}${tr`${inside ? tr('Tippe in einem Zimmer vor eine freie Wand. Die Ebene wechselst du oben.') : p === 'mount' ? tr('Tippe in den Garten, auf Carport, Dach, Gartenhaus oder Hauswand.') : p === 'wall' ? tr('Tippe auf eine Hauswand, eine Seite vom Gartenhaus, einen Carportpfosten oder den Zaun.') : tr('Tippe auf eine freie Stelle im Garten.')} Drehen mit ⟲ ⟳.`}</span><button class="btn" id="cancel">${tr`Abbrechen`}</button>`; $('#cancel').onclick = stopPlacing;
}
function stopPlacing() { placing = null; scene.highlight(null); $('#banner').hidden = true; }
type Rooms = { levels: { furniture?: Record<string, unknown>[] }[] };
/** Kamin im Haus: an die nächste Wand. Was danach im Weg stünde, meldet dieselbe Prüfung wie bei der Hausdatei. */
function putInside(px: number, py: number) {
  const { type, id: old } = placing!, say = (t: string) => { $('#banner span').textContent = t; }, spot = scene.placeInside(px, py, type, old); if (typeof spot === 'string') return say(spot);
  const j = raw0() as ReturnType<typeof raw0> & Rooms, all = j.levels.flatMap((l) => l.furniture ?? []), was = all.find((i) => i.id === old), used = new Set(JSON.stringify(j).match(/"id":\s*"[^"]+"/g)?.map((s) => s.replace(/.*"([^"]+)"$/, '$1'))); let id = old ?? type; for (let i = 2; !old && used.has(id); i++) id = `${type}_${i}`;
  for (const l of j.levels) if (l.furniture) l.furniture = l.furniture.filter((i) => i.id !== id); (j.levels[spot.level].furniture ??= []).push({ ...was, id, type, at: spot.at, facing: spot.facing });
  const seen = new Set(current.messages.map((m) => m.text)), res = check(JSON.stringify(j)), bad = res.messages.find((m) => m.kind === 'error' || !seen.has(m.text) && m.path.includes(id)) ?? res.messages.find((m) => !seen.has(m.text)); if (bad) return say(bad.text);
  adopt(j); stopPlacing(); deviceDialog(id, scene.m.levels[spot.level].level.name); scene.highlight(id, 2.5);
}
function put(px: number, py: number) {
  if (HEARTHS.includes(placing!.type)) return putInside(px, py);
  const { type, id: old } = placing!, prev = old ? scene.m.house.outside.items.find((i) => i.id === old) : undefined, spot = scene.place(px, py, type, prev && { id: prev.id, size: prev.size, facing: prev.facing }); if (typeof spot === 'string') { $('#banner span').textContent = spot; return; }
  const j = SOLID(type) ? adoptExtra(raw0()) : raw0(), items = ((j.outside ??= {}).items ??= []), { where, ...at } = spot; let id = old ?? type; const used = new Set(JSON.stringify(j).match(/"id":\s*"[^"]+"/g)?.map((s) => s.replace(/.*"([^"]+)"$/, '$1'))); for (let i = 2; !old && used.has(id); i++) id = `${type}_${i}`;
  const was = old ? items.find((i) => i.id === old) : undefined, next = { id, type, ...(was && { ...(was.color ? { color: was.color } : {}), ...(was.size ? { size: was.size } : {}), ...(was.fruit ? { fruit: was.fruit } : {}), ...(was.entity ? { entity: was.entity } : {}), ...(was.height && TALL.includes(type) ? { height: was.height } : {}), ...(was.height && !('height' in at) && SOLID(type) && (type !== 'garden_table' || (was.height as number) < 0.7) ? { height: was.height } : {}) }), ...at }; if (was) items[items.indexOf(was)] = next; else items.push(next);
  if (type === 'weather_station' && !was) (j.values ??= []).push(...([['temp', tr('Wetterstation'), 12.4, '°C'], ['wind', tr('Wind'), 14, 'km/h'], ['wind_dir', tr('Windrichtung'), 225, '°'], ['rain', tr('Regen heute'), 2.4, 'mm']] as const).map(([kind, label, example, unit]) => ({ id: `v-${id}-${kind}`.replace(/_/g, '-'), kind, label, at: id, example, unit })));
  const bad = adopt(j); if (bad.length) { $('#banner span').textContent = bad[0].text; return; } stopPlacing(); deviceDialog(id, where); scene.highlight(id, 2.5);
}
/** Beläge der Außenflächen zum Umstellen */
function groundRows() {
  const areas = (raw0().outside?.areas ?? []) as { type: keyof typeof AREAS; floor?: string }[], many = (t: string) => areas.filter((a) => a.type === t).length, nr: Record<string, number> = {}; if (!areas.length) return '';
  return `<details open><summary>${tr`Boden: Einfahrt, Wege, Terrasse`}</summary><p>${tr`Wirkt sofort im Bild.`}</p><ul class="own-list">${areas.map((a, i) => { nr[a.type] = (nr[a.type] ?? 0) + 1; return `<li><span>${esc(AREAS[a.type])}${many(a.type) > 1 ? ' ' + nr[a.type] : ''}</span><select data-area="${i}" aria-label="${tr`Belag`}">${[['', tr('wie bisher (Vorgabe)')], ...Object.entries(OUT_FLOORS)].map(([k, v]) => `<option value="${k}" ${(a.floor ?? '') === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></li>`; }).join('')}</ul><div id="groundSaved" hidden><p>${keepNote()}</p><div class="row"><button class="btn main" id="groundSave">${tr`Hausdatei speichern`}</button></div></div></details>`;
}
/** Terrassen einrichten oder leeren */
function terraceRows() {
  const areas = (raw0().outside?.areas ?? []) as { type: string; furnish?: string }[], l = areas.map((a, i) => ({ a, i })).filter((q) => q.a.type === 'terrace'); if (!l.length) return '';
  return `<h3>${tr`Terrasse einrichten`}</h3><p>${tr`Leere Terrassen richtet der Prototyp passend zur Größe ein. Türen und Wege bleiben frei.`}</p><ul class="own-list">${l.map(({ a, i }, n) => { const full = scene.m.house.outside.items.some((q) => PATIO.includes(q.type) && inPoly(scene.m.house.outside.areas[i].outline, ...q.at)); return `<li class="terr"><span>${tr`Terrasse${l.length > 1 ? ' ' + (n + 1) : ''}`}</span><select data-furnish="${i}" aria-label="${tr`Einrichtung`}">${[['', tr('Automatisch, wenn leer')], ...Object.entries(FURNISH)].map(([k, v]) => `<option value="${k}" ${(a.furnish ?? '') === k ? 'selected' : ''}>${esc(k === 'none' ? tr('Nur eigene Stücke') : v)}</option>`).join('')}</select>${full ? `<button class="btn" data-clear="${i}">${tr`Leeren`}</button>` : ''}</li>`; }).join('')}</ul>`;
}
/** Dinge, deren Höhe sich im Fenster ändern lässt: [kleinste, größte] */
const HEIGHTS: Partial<Record<ItemType, [number, number]>> = { tree: [1.5, 20], conifer: [1.5, 25], bush: [0.4, 4], hedge: [0.4, 5] }, TALL = Object.keys(HEIGHTS) as ItemType[];
const metres = (n: number) => `${n.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} m`;
function deviceDialog(id = '', where = '') {
  const auto = new Set((current.extra ?? []).map((e) => e.item.id)), here = [...(raw0().outside?.items?.filter((i) => DEVICES.includes(i.type as ItemType)) ?? []), ...(current.extra ?? []).map((e) => e.item as unknown as Record<string, unknown>), ...(raw0() as ReturnType<typeof raw0> & Rooms).levels.flatMap((l) => (l.furniture ?? []).filter((i) => HEARTHS.includes(i.type as ItemType)))], it = here.find((i) => i.id === id), tallRow = (i: Record<string, unknown>) => { const l = HEIGHTS[i.type as ItemType], v = (i.height as number) ?? ITEMS[i.type as ItemType].h; return l ? `<label class="tall">${tr`Höhe`} <input type="range" data-tall="${esc(i.id)}" min="${Math.min(l[0], v)}" max="${Math.max(l[1], v)}" step="0.1" value="${v}"><b>${metres(v)}</b></label>` : ''; }, row = (i: Record<string, unknown>) => `<li data-item="${esc(i.id)}"><span>${esc(nameOf(i.type as ItemType))} ${auto.has(i.id as string) ? `<small>automatisch</small>` : `<code>${esc(i.id)}</code>`}</span>${i.type === 'tree' ? `<select data-fruit="${esc(i.id)}" aria-label="${tr`Obst an ${esc(i.id)}`}">${[['', tr('Obst: Überraschung')], ...Object.entries(FRUITS)].map(([k, v]) => `<option value="${k}" ${(i.fruit ?? '') === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>` : ''}${tallRow(i)}<button class="btn" data-move="${esc(i.id)}">${tr`Versetzen`}</button><button class="btn" data-del="${esc(i.id)}">${tr`Entfernen`}</button></li>`;
  open(`<h2>${tr`GERÄTE UND GARTEN`}</h2>${it ? `<h3 class="ok">${tr`✔ ${esc(nameOf(it.type as ItemType))} steht jetzt${where ? ': ' + esc(where) : ''}.`}</h3><div class="row">${HEARTHS.includes(it.type as ItemType) ? '' : `<button class="btn" data-turn="${esc(id)}">${tr`Drehen`}</button>`}<button class="btn" data-move="${esc(id)}">${tr`Versetzen`}</button><button class="btn" data-del="${esc(id)}">${tr`Entfernen`}</button>${it.type === 'warning_light' ? `<button class="btn" id="lampTest">${tr`Leuchte testen`}</button>` : ''}<button class="btn main" id="keep">${tr`Hausdatei speichern`}</button></div>${it.type === 'warning_light' ? `<p>${live.on && live.warnings() ? tr('Sie leuchtet, sobald der in 2D verknüpfte Warnsensor eine Wetterwarnung meldet.') : tr('Damit sie bei echten Wetterwarnungen leuchtet, verknüpfe in der 2D-Version den Warnsensor des Deutschen Wetterdienstes.')}</p>` : ''}${HEARTHS.includes(it.type as ItemType) ? `<p>${tr`Ein Klick darauf zündet das Feuer an oder löscht es. An Herbst- und Winterabenden brennt es von selbst. Steht in der Hausdatei ein Schornstein, raucht er dann.`}</p>` : ''}${HEIGHTS[it.type as ItemType] ? `<ul class="own-list">${row(it)}</ul>` : ''}<p>${keepNote()}</p>` : `<p>${tr`Wähle etwas aus und tippe dann ins Bild. Die Höhe rechnet der Prototyp selbst aus. Was an Carport, Gartenhaus, Vordach oder Zaun befestigt ist, wandert mit, wenn sich die Stelle in der Hausdatei ändert.`}</p>`}
    ${it ? `<details><summary>${tr`Noch etwas hinzufügen`}</summary>` : `<h3>${tr`Hinzufügen`}</h3>`}${GROUPS.map(([n, l]) => `<h4>${n}</h4><div class="row">${l.map((d) => `<button class="btn" data-add="${d}">${esc(nameOf(d))}</button>`).join('')}</div>`).join('')}${it ? '</details>' : ''}${it ? '' : terraceRows()}${here.length ? `<details><summary>${tr`Schon da (${here.length})`}</summary><ul class="own-list">${here.map(row).join('')}</ul></details>` : ''}${it ? '' : groundRows()}`);
  body.querySelectorAll<HTMLSelectElement>('[data-furnish]').forEach((s) => { s.onchange = () => { const j = raw0(), a = (j.outside!.areas as { furnish?: string }[])[+s.dataset.furnish!], y = dlg.scrollTop; if (s.value) a.furnish = s.value; else delete a.furnish; const bad = adopt(j); if (bad.length) { bubble(bad[0].text); return; } deviceDialog(); dlg.scrollTop = y; if (s.value && s.value !== 'none' && !(current.extra ?? []).some((e) => e.area === +s.dataset.furnish!)) bubble(tr('Dafür ist auf dieser Terrasse kein Platz frei.')); }; });
  body.querySelectorAll<HTMLElement>('[data-clear]').forEach((b) => { b.onclick = () => { const j = raw0(), a = scene.m.house.outside.areas[+b.dataset.clear!], y = dlg.scrollTop; j.outside!.items = j.outside!.items?.filter((i) => !(PATIO.includes(i.type as ItemType) && inPoly(a.outline, ...(i.at as [number, number])))); (j.outside!.areas as { furnish?: string }[])[+b.dataset.clear!].furnish = 'none'; const bad = adopt(j); if (bad.length) bubble(bad[0].text); deviceDialog(); dlg.scrollTop = y; }; });
  dlg.classList.add('side'); body.querySelectorAll<HTMLSelectElement>('[data-area]').forEach((s) => { s.onchange = () => { const j = raw0(), a = (j.outside!.areas as { floor?: string }[])[+s.dataset.area!]; if (s.value) a.floor = s.value; else delete a.floor; const bad = adopt(j); if (bad.length) bubble(bad[0].text); else body.querySelector<HTMLElement>('#groundSaved')!.hidden = false; }; });
  body.querySelectorAll<HTMLSelectElement>('[data-fruit]').forEach((s) => { s.onchange = () => { const j = raw0(), t = j.outside!.items!.find((q) => q.id === s.dataset.fruit)!; if (s.value) t.fruit = s.value; else delete t.fruit; const bad = adopt(j); if (bad.length) bubble(bad[0].text); }; });
  // Höhe: beim Ziehen zeigt die Zahl den Wert, beim Loslassen wächst der Baum
  body.querySelectorAll<HTMLInputElement>('[data-tall]').forEach((s) => { const b = s.parentElement!.querySelector('b')!, i = s.dataset.tall!; s.oninput = () => { b.textContent = metres(+s.value); scene.highlight(i, 3); }; s.onchange = () => { const j = raw0(); j.outside!.items!.find((q) => q.id === i)!.height = +s.value; const bad = adopt(j); if (bad.length) bubble(bad[0].text); else scene.highlight(i, 1.5); }; });
  body.querySelectorAll<HTMLElement>('[data-item]').forEach((l) => { l.onpointerenter = () => scene.highlight(l.dataset.item!, 6); l.onpointerleave = () => { if (!placing) scene.highlight(null); }; });
  const gs = body.querySelector<HTMLElement>('#groundSave'); if (gs) gs.onclick = saveHouse; const on = (k: string, f: (v: string) => void) => body.querySelectorAll<HTMLElement>(`[data-${k}]`).forEach((b) => { b.onclick = () => f(b.dataset[k]!); });
  const lt = body.querySelector<HTMLElement>('#lampTest'); if (lt) lt.onclick = () => { dlg.close(); testLamp(); };
  on('add', (t) => startPlacing(t as ItemType)); on('move', (i) => startPlacing(here.find((q) => q.id === i)!.type as ItemType, i));
  on('del', (i) => { const j = auto.has(i) ? adoptExtra(raw0()) : raw0(); for (const l of (j as typeof j & Rooms).levels) if (l.furniture) l.furniture = l.furniture.filter((q) => q.id !== i); if (j.outside?.items) j.outside.items = j.outside.items.filter((q) => q.id !== i); j.values = j.values?.filter((v) => v.at !== i); const bad = adopt(j); if (bad.length) return open(`<h2>${tr`GERÄTE UND GARTEN`}</h2><p class="bad">${tr`Das geht nicht: An „${esc(i)}“ hängt noch etwas.`}</p>${msgs(bad)}`); deviceDialog(); });
  on('turn', (i) => { const j = auto.has(i) ? adoptExtra(raw0()) : raw0(), now = scene.m.house.outside.items.find((v) => v.id === i); if (now && SOLID(now.type)) { const S = ['bottom', 'left', 'top', 'right'] as const, q = j.outside!.items!.find((v) => v.id === i)!; let why = ''; for (let k = 1; k < 4; k++) { const f = S[(S.indexOf(now.facing) + k) % 4], s = settle(scene.m, now.type, now.at, { id: i, size: now.size, keep: f }); if (typeof s === 'string') { why ||= s; continue; } q.at = s.at; q.facing = f; adopt(j); deviceDialog(i, where); return; } bubble(tr('Zum Drehen ist hier zu wenig Platz.')); return; }
    const q = j.outside!.items!.find((v) => v.id === i)!, S = ['bottom', 'left', 'top', 'right']; if (!q.on && (ITEMS[q.type as ItemType].place === 'wall' || (q.z as number) > 0)) { bubble(tr('An der Wand zeigt es immer nach vorn.')); return; } q.facing = S[(S.indexOf((q.facing as string) ?? 'bottom') + 1) % 4]; adopt(j); deviceDialog(i, where); });
  const k = document.querySelector<HTMLElement>('#keep'); if (k) k.onclick = saveHouse;
}
$('#device').onclick = () => deviceDialog(); $('#car').onclick = () => { carDialog(); if (innerWidth < 1000) return; scene.showroom = true; dlg.addEventListener('close', () => { scene.showroom = false; scene.dirty = true; }, { once: true }); const was = scene.showCar((innerWidth - 445) / 2), n = scene.zoom; dlg.addEventListener('close', () => { if (scene.zoom !== n) return; scene.zoom = was.zoom; scene.pan = was.pan; if (was.view !== scene.view) scene.setView(was.view); scene.dirty = true; }, { once: true }); };

/* ---------- Sonne ---------- */
// Der Stand folgt Datum, Uhrzeit, Standort (aus Home Assistant) und der Nordrichtung im Plan. Zum Ausprobieren lässt sich ein ganzer Tag abspielen.
const SUNDAYS = { today: tr('Heute'), '03-20': tr('20. März'), '06-21': tr('21. Juni'), '12-21': tr('21. Dezember') };
let sunTry: { day: keyof typeof SUNDAYS; h: number; to: number; play: boolean; was: boolean } | null = null, sunSeen = 0;
const onDay = (day: string, h: number) => { const n = new Date(), [mo, d] = day === 'today' ? [n.getMonth(), n.getDate()] : [+day.slice(0, 2) - 1, +day.slice(3)]; return new Date(n.getFullYear(), mo, d, 0, Math.round(h * 60)); };
const SEASON_DAY: Record<Season, string> = { spring: '04-20', summer: '06-21', autumn: '10-15', winter: '12-21' };
const place = () => live.place ?? somewhere();
/** Sonnenstand für das Bild. Wer von Hand „Tag“ wählt, obwohl die Sonne unten ist, bekommt den Nachmittag. */
function sunNow() {
  if (sunTry) return sunAt(onDay(sunTry.day, sunTry.h), place()); if (trip) return sunAt(trip.date, place());
  const n = new Date(), day = prefs.season === 'auto' ? 'today' : SEASON_DAY[prefs.season], s = sunAt(onDay(day, n.getHours() + n.getMinutes() / 60), place()); if (s.el >= 4 || scene.night || live.on && sunny) return s;
  const later = sunAt(onDay(day, 14), place()); return later.el >= 4 ? later : { el: 12, az: 180 };
}
function shine(now = performance.now()) { if (!sunTry && !trip && now - sunSeen < 5000 && now >= sunSeen) return; sunSeen = now; const s = sunNow(); scene.setSun(s.el, s.az, !!sunTry); }
const sunText = (s: { el: number; az: number }) => (s.el < 0 ? tr('Die Sonne ist untergegangen.') : tr`Sonne ${Math.round(s.el)}° hoch im ${WINDS8[Math.round(s.az / 45) % 8]}`);
const WINDS8 = [tr('Norden'), tr('Nordosten'), tr('Osten'), tr('Südosten'), tr('Süden'), tr('Südwesten'), tr('Westen'), tr('Nordwesten')];
function sunTick(dt: number) {
  const t = sunTry; if (!t) return; if (t.play) { t.h = Math.min(t.to, t.h + dt * 0.8); if (t.h >= t.to) t.play = false; } const s = sunNow(), n = s.el < -0.8; if (n !== scene.night) { scene.setNight(n); fillSigns(); sync(); } shine();
  $<HTMLInputElement>('#sun-at').value = String(t.h); $('#sun-clock').textContent = onDay(t.day, t.h).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }); $('#sun-info').textContent = `${SUNDAYS[t.day]} · ${sunText(s)}`; $('#sun-play').textContent = t.play ? '⏸' : '▶'; $('#sun-play').setAttribute('aria-label', t.play ? tr('Pause') : tr('Abspielen'));
}
function sunStart(day: keyof typeof SUNDAYS) {
  if (trip) tripEnd(); const up: number[] = []; for (let h = 0; h < 24; h += 0.1) if (sunAt(onDay(day, h), place()).el > -0.8) up.push(h); const from = up[0] ?? 8, to = up[up.length - 1] ?? 16;
  sunTry = { day, h: from, to, play: true, was: sunTry?.was ?? scene.night }; dlg.close(); overview(); $('#sunbar').hidden = false; applyWeather(); sunTick(0);
}
function sunEnd() { const t = sunTry; if (!t) return; sunTry = null; $('#sunbar').hidden = true; applyWeather(); const n = live.on && sunny && live.dark !== null ? live.dark : t.was; if (n !== scene.night) scene.setNight(n); sunSeen = 0; shine(); fillSigns(); sync(); around(); }
$('#sun-play').onclick = () => { if (!sunTry) return; if (sunTry.h >= sunTry.to) sunTry.h = 5; sunTry.play = !sunTry.play; sunTick(0); }; $('#sun-at').oninput = () => { if (!sunTry) return; sunTry.h = +$<HTMLInputElement>('#sun-at').value; sunTry.play = false; sunTick(0); }; $('#sun-end').onclick = sunEnd;

/* ---------- Leben: Jahreszeit, Tiere, Beschäftigung ---------- */
const PEOPLE = { classic: tr('Klassisch'), man: tr('Mann'), woman: tr('Frau'), boy: tr('Junge'), girl: tr('Mädchen') }, HAIR = { brown: tr('braun'), black: tr('schwarz'), blond: tr('blond'), red: tr('rot'), grey: tr('grau') };
const SEASONS: Record<Season, string> = { spring: tr('🌸 Frühling'), summer: tr('☀ Sommer'), autumn: tr('🍂 Herbst'), winter: tr('❄ Winter') };
const prefs = { season: 'auto' as 'auto' | Season, weather: 'auto', snow: 'auto' as 'auto' | 'on' | 'fall' | 'off', animals: true, self: true, live: true, hints: true, flow: true, flowStyle: 'pipes' as FlowStyle, /** selbst gewählt? Sonst gilt die Vorgabe */ flowPicked: false, /** Licht am Auto */ carLight: 'auto' as 'auto' | 'on' | 'off', /** Wetter räumlich zeichnen? Gilt je Gerät, deshalb nicht in sharedOf */ depth: 'auto' as 'auto' | 'on' | 'off', /** Zeitpunkt, zu dem es sich hier als zu langsam erwies, 0 = nein */ slowAt: 0, /** so viele Tage vor der Abholung leuchtet die Tonne, 0 = nie */ binDays: 3, pet: 'auto' as 'auto' | PetChoice, party: 'auto' as 'auto' | 'none' | 'xmas' | 'newyear' | 'easter' | 'autumn', moon: null as number | null, names: 'auto' as 'auto' | 'on' | 'off', folk: '2d' as '2d' | 'own', /** Haus im Home-Assistant-Benutzer speichern? */ cloud: '' as CloudChoice, /** danach wurde schon einmal gefragt; unter Hausdatei bleibt das Angebot stehen */ cloudAsked: false, /** „Leben“ zuletzt geändert */ lifeAt: 0, board: false, sections: ['warn', 'power', 'heat', 'weather', 'bins'] as SectionId[] };
try { Object.assign(prefs, JSON.parse(localStorage.getItem('pixelhaus3d') ?? '{}')); } catch { /* kein Speicher: Voreinstellung */ }
prefs.sections = Array.isArray(prefs.sections) ? prefs.sections.filter((k) => k in SECTIONS) : ['power']; prefs.board = prefs.board === true; prefs.hints = prefs.hints !== false; prefs.flow = prefs.flow !== false; if (![0, 1, 2, 3, 5, 7].includes(prefs.binDays)) prefs.binDays = 3; if (!prefs.flowPicked && prefs.flowStyle === 'dots' || !Object.hasOwn(FLOWS, prefs.flowStyle)) prefs.flowStyle = 'pipes'; if (prefs.carLight !== 'on' && prefs.carLight !== 'off') prefs.carLight = 'auto'; if (prefs.depth !== 'on' && prefs.depth !== 'off') prefs.depth = 'auto'; if (typeof prefs.slowAt !== 'number') prefs.slowAt = 0; if (!['none', 'cat', 'dog', 'both'].includes(prefs.pet)) prefs.pet = 'auto'; if (!['none', 'xmas', 'newyear', 'easter', 'autumn'].includes(prefs.party)) prefs.party = 'auto'; if (typeof prefs.moon !== 'number' || !(prefs.moon >= 0 && prefs.moon < 1)) prefs.moon = null; if (prefs.names !== 'on' && prefs.names !== 'off') prefs.names = 'auto'; if (prefs.folk !== 'own') prefs.folk = '2d';
if (!['on', 'fall', 'off'].includes(prefs.snow)) prefs.snow = 'auto';
if (prefs.weather !== 'auto' && !Object.hasOwn(CHOICES, prefs.weather)) prefs.weather = 'auto';
if (prefs.season !== 'auto' && !(prefs.season in SEASONS)) prefs.season = 'auto';
/** Wetter und Schneedecke: gemeldet aus Home Assistant, zum Ausprobieren gewählt oder nach Jahreszeit */
function applyWeather() {
  if (sunTry) { const s = prefs.season === 'auto' ? seasonOf(onDay(sunTry.day, 12)) : prefs.season; scene.weather = CLEAR; scene.setSeason(s, sunTry.day === 'today' && fallen()); scene.dirty = true; return; } // Sonnenlauf: klarer Himmel
  const pick = prefs.weather, cond = trip ? trip.sky : live.on ? live.text('weather') : null, base = prefs.season === 'auto' ? seasonOf(trip?.date) : prefs.season; const known = !!cond || live.on && !!live.snow; let lying = true, season = base;
  if (pick !== 'auto') { scene.weather = chosen(pick); lying = !known || fallen(); if (pick === 'blizzard') { lying = true; season = 'winter'; } }
  else if (trip) { scene.weather = weather(cond ?? 'cloudy', trip.now.tout, 0, 0); lying = trip.snowed; if (lying && prefs.season === 'auto') season = 'winter'; }
  else if (cond) {
    scene.weather = weather(cond, live.number('tout', '°C') ?? live.weatherAttr('temperature'), live.number('rain', 'mm/h') ?? 0, live.number('wind', 'km/h') ?? live.weatherAttr('wind_speed') ?? 0); scene.weather = warned(scene.weather, live.warnings() ?? []);
    if (scene.weather.snow) try { localStorage.setItem('pixelhaus3d.schnee', String(Date.now())); } catch { /* kein Speicher */ }
    lying = fallen(); if (lying && prefs.season === 'auto') season = 'winter'; // Schnee im November ist auch Schnee
  } else { scene.weather = live.on || base !== 'winter' ? CLEAR : { ...CLEAR, cloud: 0.6, snow: 0.8 }; if (known) { lying = fallen(); if (lying && prefs.season === 'auto') season = 'winter'; } } // Wetter gerade ohne Wert: der Verlauf zählt weiter
  // Winterzauber von Hand gilt immer, auch im Juli
  if (prefs.snow === 'on' || prefs.snow === 'fall') { lying = true; season = 'winter'; if (prefs.snow === 'fall') scene.weather = { ...scene.weather, snow: Math.max(0.9, scene.weather.snow), rain: 0, storm: false, cloud: Math.max(0.85, scene.weather.cloud) }; } else if (prefs.snow === 'off') { lying = false; season = base; scene.weather = { ...scene.weather, snow: 0 }; }
  scene.setSeason(season, lying); scene.dirty = true;
}
/** Räumliches Wetter: auf Wunsch, sonst solange dieses Gerät schnell genug ist. Nach einer Woche darf es ein langsames Gerät noch einmal versuchen. */
function spatial() { return prefs.depth === 'on' || prefs.depth === 'auto' && !(prefs.slowAt && Date.now() - prefs.slowAt < 7 * 864e5); }
/** Probe beim ersten räumlichen Wetter: zwei Sekunden lang jedes Bild zeichnen und den Abstand messen. Danach zählt weiter mit, was ohnehin am Stück gezeichnet wird. */
const pace = { left: 45, gaps: [] as number[], last: 0 };
function probing() { return pace.left > 0 && prefs.depth === 'auto' && scene.spacious() && !document.hidden && !dlg.open; }
function paced(now: number) {
  if (prefs.depth !== 'auto' || !scene.spacious() || document.hidden) { pace.last = 0; return; }
  const g = now - pace.last; pace.last = now; if (g > 700) return; if (pace.left > 0) pace.left--; if (pace.left > 35) return; // die ersten Bilder dauern immer länger
  pace.gaps.push(g); if (pace.gaps.length < 30) return; const mid = [...pace.gaps].sort((a, b) => a - b)[15]; pace.gaps.length = 0; if (mid > 45) { prefs.slowAt = Date.now(); scene.depth = false; scene.dirty = true; keepPrefs(); } // nur das Wetterbild wechselt, sonst läuft alles weiter
}
/** Liegt Schnee? Zuerst laut Verlauf in Home Assistant, ergänzt um Schneefall, den dieser Browser seitdem gesehen hat */
function fallen() { let t = 0; try { t = Number(localStorage.getItem('pixelhaus3d.schnee')) || 0; } catch { /* kein Speicher */ } if (live.snow?.lies) return true; if (live.snow && t < live.snow.at) return false; return lies(t, live.number('tout', '°C') ?? live.weatherAttr('temperature'), Date.now()); }
function applyPrefs() { const shared = JSON.stringify(sharedOf(prefs)); if (lifeSeen !== null && lifeSeen !== shared) { prefs.lifeAt = Date.now(); clearTimeout(lifeTimer); lifeTimer = window.setTimeout(() => { void syncLife(); }, 1200); } lifeSeen = shared; scene.animals = prefs.animals; scene.selfLife = prefs.self; scene.setCarLight(prefs.carLight); scene.depth = spatial(); if (scene.m) applyWeather(); else scene.season = prefs.season === 'auto' ? seasonOf() : prefs.season; scene.dirty = true; keepPrefs(); }
function keepPrefs() { try { localStorage.setItem('pixelhaus3d', JSON.stringify(prefs)); } catch { /* egal */ } }
function lifeDialog() {
  const pick = (on: boolean, k: string, t: string) => `<button class="btn ${on ? 'main' : ''}" ${k} aria-pressed="${on}">${t}</button>`, list = scene.usable(), kinds = new Map(list.map((i) => [kindOf(i)!.verb, i])), twins = !!scene.folk, linked = live.on && !!live.family(), folk = scene.folk ?? [scene.m.house.figure, ...scene.m.house.family], crew = scene.crew.people, self = folk[scene.crew.active], where = scene.view === 'outside' ? tr('im Garten') : scene.m.levels[scene.view].level.name;
  open(`<h2>${tr`LEBEN`}</h2><h3>${tr`Mach mal … (${esc(where)})`}</h3><p>${tr`Oder tippe direkt auf Herd, Dusche, Bett und Co. Das bewegt nur die Figur. Echte Lampen schaltest du mit einem Klick auf die Lampe oder auf 💡.`}</p><div class="row">${scene.life.warm && scene.usable().some((i) => scene.levelOf(i) === scene.m.ground || scene.view === 'outside') ? `<button class="btn" id="sow">${tr`Blumen säen`}</button>` : ''}${[...kinds].map(([v, i]) => `<button class="btn" data-do="${esc(i.id)}">${esc(v)}</button>`).join('')}</div>
    <h3>${tr`Personen`}</h3><p>${tr`Hier wählst du, wen du steuerst. Du kannst auch einfach eine Person antippen oder Tab drücken.`}</p>${linked ? `<div class="row">${pick(twins, 'data-folk="2d"', tr('Familie aus 2D'))}${pick(!twins, 'data-folk="own"', tr('Eigene Figuren'))}</div><p>${twins ? tr('Wer laut Home Assistant zu Hause ist, ist auch hier zu Hause. Namen und Aussehen stellst du in 2D ein.') : tr('Die eigenen Figuren sind immer da, egal was Home Assistant meldet.')}</p>` : ''}<div class="row">${folk.map((f, i) => (crew[i]?.here ? pick(i === scene.crew.active, `data-who="${i}"`, `${i + 1}. ${twins ? esc(who(i)) : PEOPLE[f.kind]}`) : '')).join('')}${twins ? '' : folk.length < 6 ? `<button class="btn" id="more-people">${tr`+ Person`}</button>` : ''}${!twins && scene.crew.active > 0 ? `<button class="btn" id="less-people">${tr`Diese entfernen`}</button>` : ''}</div>
    <h3>${tr`Kommen und Gehen`}</h3><p>${live.on ? tr('Zum Ausprobieren. Sobald sich in Home Assistant etwas ändert, gilt wieder das.') : tr('Mit Home Assistant geschieht das von selbst, sobald jemand das Haus verlässt oder heimkommt.')}</p><div class="row">${folk.map((_, i) => `<button class="btn" data-trip="${i}">${crew[i]?.here || crew[i]?.coming ? tr`${esc(who(i))} geht weg` : tr`${esc(who(i))} kommt heim`}</button>`).join('')}${scene.drive ? `<button class="btn" id="trip-car">${scene.carHome ? tr('Auto fährt weg') : tr('Auto kommt heim')}</button>` : ''}</div>${scene.drive && !scene.drive.route ? `<p>${tr`Dein Auto ist zugebaut: Bis zum Rand des Grundstücks findet es keinen freien Weg. Es verschwindet deshalb einfach. Eine Einfahrt („drive“) bis zum Rand hilft.`}</p>` : ''}
    ${twins ? '' : `<h3>${tr`Aussehen von Person ${scene.crew.active + 1}`}</h3><div class="row">${Object.entries(PEOPLE).map(([k, v]) => pick(self.kind === k, `data-kind="${k}"`, v)).join('')}</div>${self.kind === 'classic' ? '' : `<div class="row">${Object.entries(HAIR).map(([k, v]) => pick(self.hair === k, `data-hair="${k}"`, tr('Haare ') + v)).join('')}</div>`}<p>${keepNote()}</p>`}
    <h3>${tr`☀ Sonne und Schatten`}</h3><p>${sunText(sunNow())}. ${live.place ? tr('Die Schatten folgen dem echten Sonnenstand an deinem Standort.') : tr('Ohne Home Assistant rechnet 3D mit einem Standort in Mitteleuropa.')} ${tr('Sie sind so genau wie Höhen und Nordrichtung in deiner Hausdatei. Bei dichten Wolken gibt es keine.')}</p><p>${tr`Einen Tag im Zeitraffer ansehen:`}</p><div class="row">${Object.entries(SUNDAYS).map(([k, v]) => `<button class="btn" data-sun="${k}">${v}</button>`).join('')}</div>
    <h3>${tr`Wetter`}</h3><div class="row">${pick(prefs.weather === 'auto', 'data-wx="auto"', live.on ? tr('Wie gemeldet') : tr('Normal'))}${Object.entries(CHOICES).map(([k, v]) => pick(prefs.weather === k, `data-wx="${k}"`, v)).join('')}</div>${live.on && prefs.weather !== 'auto' ? `<p>${tr`Zum Ausprobieren gewählt. „Wie gemeldet“ zeigt wieder das Wetter aus Home Assistant.`}</p>` : live.on && !live.linked('weather') ? `<p>${tr`In 2D ist keine Wetter-Entität verknüpft, deshalb folgt der Himmel hier keinem Messwert.`}</p>` : ''}
    <p>${tr`Wettereffekte:`}</p><div class="row">${([['auto', tr('Automatisch')], ['on', tr('Räumlich')], ['off', tr('Einfach')]] as const).map(([k, v]) => pick(prefs.depth === k, `data-depth="${k}"`, v)).join('')}</div><p>${prefs.depth === 'off' ? tr('Einfach: flache Wolken im Hintergrund, Nebel als Schleier. Das schont langsame Geräte.') : tr('Räumlich: Wolken ziehen über das Grundstück und werfen Schatten, Nebel liegt am Boden.')} ${prefs.depth === 'auto' ? (scene.depth ? tr('Ist dieses Gerät dafür zu langsam, schaltet 3D von selbst auf „Einfach“.') : tr('Dieses Gerät war dafür zu langsam, deshalb gilt hier „Einfach“.')) : ''} ${tr('Die Wahl gilt nur für dieses Gerät.')}</p>
    <h3>${tr`❄ Winterzauber`}</h3><div class="row">${pick(prefs.snow === 'auto', 'data-snow="auto"', live.on ? tr('Wie gemeldet') : tr('Normal'))}${pick(prefs.snow === 'on', 'data-snow="on"', tr('⛄ Schnee liegt'))}${pick(prefs.snow === 'fall', 'data-snow="fall"', tr('🌨 Es schneit'))}${pick(prefs.snow === 'off', 'data-snow="off"', tr('Kein Schnee'))}</div><p>${prefs.snow === 'on' ? tr('Alles ist verschneit, egal wie es draußen aussieht.') : prefs.snow === 'fall' ? tr('Es schneit und bleibt liegen, egal wie es draußen aussieht.') : prefs.snow === 'off' ? tr('Es liegt und fällt kein Schnee, auch wenn welcher gemeldet ist.') : live.on ? (live.snow ? fallen() ? tr('Laut Verlauf in Home Assistant liegt gerade Schnee.') : tr('Laut Verlauf in Home Assistant liegt gerade kein Schnee.') : tr('Home Assistant liefert keinen Verlauf. Schnee liegt dann, wenn dieser Browser Schneefall gesehen hat.')) : tr('Im Winter liegt Schnee.')}</p>
    <h3>${tr`Anlass`}</h3><div class="row">${pick(prefs.party === 'auto', 'data-party="auto"', tr('Nach Datum'))}${([['xmas', tr('🎄 Advent')], ['newyear', tr('🎆 Silvester')], ['easter', tr('🐣 Ostern')], ['autumn', tr('🎃 Herbst')], ['none', tr('Kein Schmuck')]] as const).map(([k, v]) => pick(prefs.party === k, `data-party="${k}"`, v)).join('')}</div>
    <h3>${tr`Mond`}</h3><div class="row">${pick(prefs.moon === null, 'data-moon=""', tr('Echte Phase'))}${([[0.02, tr('🌑 Neumond')], [0.25, tr('🌓 Halbmond')], [0.5, tr('🌕 Vollmond')], [0.82, tr('🌘 Abnehmend')]] as const).map(([k, v]) => pick(prefs.moon === k, `data-moon="${k}"`, v)).join('')}</div>
    <h3>${tr`Haustiere`}</h3><div class="row">${pick(prefs.pet === 'auto', 'data-pet="auto"', live.on ? tr('Wie in 2D') : tr('Normal'))}${([['cat', tr('🐈 Katze')], ['dog', tr('🐕 Hund')], ['both', tr('Beide')], ['none', tr('Keine')]] as const).map(([k, v]) => pick(prefs.pet === k, `data-pet="${k}"`, v)).join('')}</div>
    <h3>${tr`Anzeige`}</h3><div class="row">${pick(prefs.flow, 'id="flow"', prefs.flow ? tr('Energiefluss: an') : tr('Energiefluss: aus'))}${pick(tagsOn, 'id="names"', tagsOn ? tr('Namen: an') : tr('Namen: aus'))}</div>${prefs.flow ? `<p>${tr`So sieht der Energiefluss aus:`}</p><div class="row">${Object.entries(FLOWS).map(([k, v]) => pick(prefs.flowStyle === k, `data-flow="${k}"`, v)).join('')}</div>` : ''}
    ${scene.m.house.outside.items.some((i) => i.type === 'bins') ? `<h3>${tr`🗑 Mülltonnen`}</h3><p>${tr`Vor der Abholung leuchtet die Tonne auf, und darüber hüpft ein Pfeil mit dem Termin. Ab wann?`} ${live.on && live.linked('cal') ? '' : tr('Die Termine kommen aus dem Abfallkalender, den du in der 2D-Version verknüpfst.')}</p><div class="row">${[0, 1, 2, 3, 5, 7].map((n) => pick(prefs.binDays === n, `data-bin="${n}"`, n ? n === 1 ? tr('1 Tag vorher') : tr`${n} Tage vorher` : tr('Nie'))).join('')}<button class="btn" id="bin-try">${tr`Ausprobieren`}</button></div>` : ''}
    <h3>${tr`Jahreszeit`}</h3><div class="row">${pick(prefs.season === 'auto', 'data-season="auto"', tr('Nach Datum'))}${Object.entries(SEASONS).map(([k, v]) => pick(prefs.season === k, `data-season="${k}"`, v)).join('')}</div>
    <h3>${tr`Eigenleben`}</h3><div class="row">${pick(prefs.animals, 'id="animals"', prefs.animals ? tr('Tiere: an') : tr('Tiere: aus'))}${pick(prefs.self, 'id="self"', prefs.self ? tr('Personen beschäftigen sich selbst: an') : tr('Personen beschäftigen sich selbst: aus'))}${pick(prefs.hints, 'id="hints"', prefs.hints ? tr('Hinweise sagen: an') : tr('Hinweise sagen: aus'))}</div>`);
  dlg.classList.add('side');
  body.querySelectorAll<HTMLElement>('[data-do]').forEach((b) => { b.onclick = () => { dlg.close(); if (!free2go()) return; if (!scene.use(list.find((i) => i.id === b.dataset.do)!)) bubble(tr('Da finde ich keinen Weg hin.')); }; });
  type Folk = { figure: Record<string, unknown>; family?: Record<string, unknown>[] };
  const change = (f: (j: Folk) => void, active = scene.crew.active) => { const j = raw0() as unknown as Folk, y = dlg.scrollTop; f(j); const bad = adopt(j as never); if (bad.length) { bubble(bad[0].text); return; } scene.select(active); lifeDialog(); dlg.scrollTop = y; };
  for (const key of ['kind', 'hair'] as const) body.querySelectorAll<HTMLElement>(`[data-${key}]`).forEach((b) => { b.onclick = () => change((j) => { (scene.crew.active ? j.family![scene.crew.active - 1] : j.figure)[key] = b.dataset[key]; }); });
  body.querySelectorAll<HTMLElement>('[data-who]').forEach((b) => { b.onclick = () => { const y = dlg.scrollTop; scene.select(+b.dataset.who!); lifeDialog(); dlg.scrollTop = y; }; });
  body.querySelectorAll<HTMLElement>('[data-folk]').forEach((b) => { b.onclick = () => { prefs.folk = b.dataset.folk as typeof prefs.folk; applyPrefs(); household(); lifeDialog(); }; });
  body.querySelectorAll<HTMLElement>('[data-trip]').forEach((b) => { b.onclick = () => { const i = +b.dataset.trip!, p = crew[i]; dlg.close(); overview(); scene.setHome(i, !(p.here || p.coming)); }; });
  const tc = document.querySelector<HTMLElement>('#trip-car'); if (tc) tc.onclick = () => { dlg.close(); overview(); scene.setCar(!scene.carHome); };
  const add = document.querySelector<HTMLElement>('#more-people'), less = document.querySelector<HTMLElement>('#less-people'), sow = document.querySelector<HTMLElement>('#sow');
  if (add) add.onclick = () => change((j) => { const n = folk.length; (j.family ??= []).push({ kind: ['man', 'girl', 'boy', 'woman', 'classic'].find((k) => !folk.some((f) => f.kind === k)) ?? 'man', hair: ['blond', 'black', 'red', 'grey', 'brown'][n % 5] }); }, folk.length);
  if (less) less.onclick = () => change((j) => { j.family!.splice(scene.crew.active - 1, 1); }, 0);
  if (sow) sow.onclick = () => { dlg.close(); if (!free2go()) return; if (!scene.sow()) bubble(tr('Hier ist kein Platz mehr für Blumen.')); };
  body.querySelectorAll<HTMLElement>('[data-sun]').forEach((b) => { b.onclick = () => sunStart(b.dataset.sun as keyof typeof SUNDAYS); });
  body.querySelectorAll<HTMLElement>('[data-wx]').forEach((b) => { b.onclick = () => { prefs.weather = b.dataset.wx!; applyPrefs(); lifeDialog(); }; });
  body.querySelectorAll<HTMLElement>('[data-depth]').forEach((b) => { b.onclick = () => { const y = dlg.scrollTop; prefs.depth = b.dataset.depth as typeof prefs.depth; if (prefs.depth === 'auto') { prefs.slowAt = 0; pace.left = 45; pace.gaps.length = 0; } applyPrefs(); lifeDialog(); dlg.scrollTop = y; }; });
  body.querySelectorAll<HTMLElement>('[data-snow]').forEach((b) => { b.onclick = () => { prefs.snow = b.dataset.snow as typeof prefs.snow; applyPrefs(); lifeDialog(); }; });
  body.querySelectorAll<HTMLElement>('[data-season]').forEach((b) => { b.onclick = () => { prefs.season = b.dataset.season as typeof prefs.season; applyPrefs(); lifeDialog(); }; });
  const redo = () => { const y = dlg.scrollTop; applyPrefs(); around(); lifeDialog(); dlg.scrollTop = y; };
  body.querySelectorAll<HTMLElement>('[data-party]').forEach((b) => { b.onclick = () => { prefs.party = b.dataset.party as typeof prefs.party; if (prefs.party !== 'auto' && /xmas|newyear/.test(prefs.party) && !scene.night) { sunny = false; scene.setNight(true); fillSigns(); sync(); } redo(); }; });
  body.querySelectorAll<HTMLElement>('[data-moon]').forEach((b) => { b.onclick = () => { prefs.moon = b.dataset.moon ? +b.dataset.moon : null; redo(); }; });
  body.querySelectorAll<HTMLElement>('[data-pet]').forEach((b) => { b.onclick = () => { prefs.pet = b.dataset.pet as typeof prefs.pet; redo(); }; });
  body.querySelectorAll<HTMLElement>('[data-bin]').forEach((b) => { b.onclick = () => { prefs.binDays = +b.dataset.bin!; redo(); }; }); const bt = body.querySelector<HTMLElement>('#bin-try'); if (bt) bt.onclick = tryDue;
  body.querySelectorAll<HTMLElement>('[data-flow]').forEach((b) => { b.onclick = () => { prefs.flowStyle = b.dataset.flow as FlowStyle; prefs.flowPicked = true; redo(); }; });
  $('#flow').onclick = () => { prefs.flow = !prefs.flow; redo(); }; $('#names').onclick = () => { prefs.names = tagsOn ? 'off' : 'on'; redo(); };
  $('#animals').onclick = () => { prefs.animals = !prefs.animals; applyPrefs(); lifeDialog(); }; $('#hints').onclick = () => { prefs.hints = !prefs.hints; applyPrefs(); if (!prefs.hints && hinting) $('#bubble').hidden = true; lifeDialog(); }; $('#self').onclick = () => { prefs.self = !prefs.self; applyPrefs(); lifeDialog(); };
}
$('#life').onclick = lifeDialog; scene.say = (t, who) => bubble(t, who);
$('#facade').onclick = () => wallsDialog(typeof scene.view === 'number' ? scene.m.levels[scene.view].level.rooms[0].id : '');
$('#load').onclick = () => loadDialog(); $('#report').onclick = reportDialog;
$('#file').onchange = async (e) => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) tryLoad(await f.text()); (e.target as HTMLInputElement).value = ''; };
addEventListener('dragover', (e) => { e.preventDefault(); $('#drop').hidden = false; }); addEventListener('dragleave', (e) => { if (!e.relatedTarget) $('#drop').hidden = true; });
addEventListener('drop', async (e) => { e.preventDefault(); $('#drop').hidden = true; const f = e.dataTransfer?.files[0]; if (f) tryLoad(await f.text()); });

/* ---------- Leistung ---------- */
interface Bench { t0: number; last: number; gaps: number[]; cpu: number[]; turned: number }
let bench: Bench | null = null;
const SECONDS = 10;
// Sprache wechseln heißt neu laden; das gemerkte Haus und alle Einstellungen bleiben
{ const l = $<HTMLSelectElement>('#lang'); l.innerHTML = Object.entries(LANGUAGES).map(([k, n]) => `<option value="${k}" lang="${k}"${k === lang ? ' selected' : ''}>🌐 ${n}</option>`).join(''); l.onchange = () => { try { localStorage.setItem(LANG_KEY, l.value); } catch { return; } location.reload(); }; }
$('#perf').onclick = () => { open(`<h2>${tr`LEISTUNG MESSEN`}</h2><p>${tr`Der Prototyp zeichnet ${SECONDS} Sekunden lang so schnell der Bildschirm es zulässt, dreht dabei das Haus viermal und lässt die Figur laufen. Miss auf dem Gerät, das an der Wand hängen soll.`}</p><div class="row"><button class="btn main" id="start">${tr`Messung starten`}</button></div>`); $('#start').onclick = () => { dlg.close(); startBench(); }; };
function startBench() { const n = performance.now(); bench = { t0: n, last: 0, gaps: [], cpu: [], turned: 0 }; $('#stats').hidden = false; }
export interface Outcome { fps: number; p95: number; slow: number; js: number; js95: number; frames: number; low: string; css: string; dpr: number; draws: number; tris: number; gpu: string; build: number }
function endBench(b: Bench): Outcome {
  const s = (a: number[]) => [...a].sort((x, y) => x - y), g = s(b.gaps), c = s(b.cpu), q = (a: number[], p: number) => a[Math.min(a.length - 1, Math.floor(a.length * p))] ?? 0, gl = scene.r.gl, ext = gl.getExtension('WEBGL_debug_renderer_info');
  return { fps: (b.gaps.length * 1000) / b.gaps.reduce((x, y) => x + y, 0), p95: q(g, 0.95), slow: g.filter((x) => x > 34).length, js: c.reduce((x, y) => x + y, 0) / c.length, js95: q(c, 0.95), frames: b.gaps.length, low: `${scene.cam.W} × ${scene.cam.H}`, css: `${view.clientWidth} × ${view.clientHeight}`, dpr: devicePixelRatio, draws: scene.r.draws, tris: Math.round(scene.r.tris), gpu: String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER)), build: scene.buildMs };
}
function benchDialog(o: Outcome) {
  const verdict = o.fps >= 50 ? tr('Flüssig.') : o.fps >= 28 ? tr('Ordentlich, Bewegungen sind gut zu verfolgen.') : tr('Ruckelig. Für die Wand wäre auf diesem Gerät mehr Optimierung nötig.'), soft = /swiftshader|llvmpipe|software/i.test(o.gpu);
  const rows: [string, string][] = [[tr('Bilder je Sekunde'), nf(o.fps, 1)], [tr('95 % der Bilder schneller als'), nf(o.p95, 1) + ' ms'], [tr('Bilder über 34 ms'), tr`${o.slow} von ${o.frames}`], [tr('Rechenzeit im Skript je Bild'), `${nf(o.js, 2)} ms (95 %: ${nf(o.js95, 2)} ms)`], [tr('Haus aufbauen'), nf(o.build) + ' ms'], [tr('Gezeichnete Auflösung'), o.low], [tr('Fläche auf dem Schirm'), tr`${o.css}, Pixeldichte ${nf(o.dpr, 2)}`], [tr('Zeichenaufrufe / Dreiecke'), `${o.draws} / ${nf(o.tris)}`], [tr('Wettereffekte'), scene.depth ? tr('Räumlich') : tr('Einfach')], [tr('Grafik'), o.gpu]];
  open(`<h2>${tr`MESSERGEBNIS`}</h2><p>${soft ? tr('Hier zeichnet der Prozessor statt einer Grafikeinheit. Das Ergebnis sagt nichts über ein Tablet aus.') : verdict}</p><table>${rows.map(([a, b]) => `<tr><td>${a}</td><td class="n">${esc(b)}</td></tr>`).join('')}</table><div class="row"><button class="btn main" id="cp">${tr`Ergebnis kopieren`}</button></div>`);
  $('#cp').onclick = (e) => copy(rows.map((r) => r.join(': ')).join('\n') + tr('\nBrowser: ') + navigator.userAgent, e.target as HTMLElement);
}

/* ---------- Ablauf ---------- */
new ResizeObserver(() => { scene.resize(view.clientWidth, view.clientHeight, devicePixelRatio || 1); }).observe(view);
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; }); canvas.addEventListener('webglcontextrestored', () => { lost = false; scene.restore(); });
let lost = false, last = 0, drawn = 0;
function step(now: number, dt: number) {
  sunTick(dt); shine(now); const k = keyDir(); scene.frame(dt, now / 1000, k);
  canvas.style.width = scene.cam.W * scene.K + 'px'; canvas.style.height = scene.cam.H * scene.K + 'px'; placeDue(); placeSigns(); placeBubble(); placeTags();
}
function loop(now: number) {
  requestAnimationFrame(loop); if (lost) return;
  if (bench) {
    const b = bench; if (b.last) b.gaps.push(now - b.last); b.last = now; const t = (performance.now() - b.t0) / 1000;
    if (Math.floor(t / (SECONDS / 4)) > b.turned) { b.turned++; scene.rotate(1); } if (!scene.fig.legs.length && !scene.fig.stair) wander();
    step(now, Math.min(0.1, (now - (last || now)) / 1000)); last = now; b.cpu.push(scene.cpu); $('#stats').textContent = tr`Messung läuft … ${Math.max(0, Math.ceil(SECONDS - t))} s`;
    if (t > SECONDS) { bench = null; $('#stats').hidden = true; const o = endBench(b); (window as unknown as { result: Outcome }).result = o; benchDialog(o); } return;
  }
  // Ruhebild: nur etwa 9 Bilder je Sekunde für Ventilator, Wolken und Sterne, das schont das Tablet
  chat(now); const busy = probing() || keys.size > 0 || !!sunTry?.play || scene.busy() || !$('#bubble').hidden && !hinting;
  if (!busy && (still ? !scene.crew.people.some((p) => p.acts.busy) || now - drawn < 200 : now - drawn < scene.pace())) { last = now; pace.last = 0; return; }
  if (busy) paced(now); else pace.last = 0;
  step(now, Math.min(0.1, (now - (last || now)) / 1000)); last = now; drawn = now;
}
function wander() { const m = scene.m, k = Math.floor(performance.now()) % 997; for (let i = 0; i < 40; i++) { const l = (k + i) % m.levels.length, r = m.levels[l].level.rooms[(k * 7 + i * 3) % m.levels[l].level.rooms.length], c = r.outline.reduce((s, p) => [s[0] + p[0] / r.outline.length, s[1] + p[1] / r.outline.length], [0, 0]) as P2; if (scene.fig.goTo(l, c)) return; } }

const start = check(SAMPLE); if (!start.house) throw new Error(forAI(start.messages));
scene.resize(view.clientWidth, view.clientHeight, devicePixelRatio || 1); applyPrefs();
const store = kept(), near2 = beside(); let failed: Result | null = null; seen = store?.file ?? '';
// Die Datei neben der HTML gewinnt, wenn sie neu ist und im Browser nichts Ungesichertes liegt
base = store?.base ?? '';
const fresh = near2 !== null && (!store || (mark(near2) !== seen && !store.unsaved && !store.base)), own: Kept | null = fresh ? { text: near2!, unsaved: false } : store; if (fresh) seen = mark(near2!);
if (own) try { const r = check(own.text); if (r.house) { use(own.text, r, true); step(performance.now(), 0); mine = true; unsaved = own.unsaved; if (fresh) { fromFile = !store; remember(false); } } else failed = r; } catch (e) { failed = { messages: [{ kind: 'error', path: tr('Prototyp'), text: tr('Beim Aufbau des gemerkten Hauses ist etwas schiefgegangen: ') + (e as Error).message, hint: tr('Das ist ein Fehler im Prototyp. Dein Haus bleibt gemerkt.') }] }; }
if (!mine) use(SAMPLE, start, true);
requestAnimationFrame(loop); drawBoard();
if (new Date().getHours() < 4) secret((s) => { s.night = true; });
// der unsichtbare Beobachter startet alle sechs Stunden frisch, damit ein Wandtablet nicht an einer alten Fassung hängt
setInterval(() => { if (live.on) { twin.rest(); twin.check(); } }, 6 * 36e5); bindWall();
void connect();
// neue Fassung auf dem Server? Nur neu laden, wenn dabei nichts verloren geht
keepFresh('version-3d.json', 'pixelhaus3d.html', () => !dlg.open && !placing && !trip && !sunTry && !twin.open && cloud !== 'busy' && !(mine ? full : source !== SAMPLE));
if (failed) { loadDialog(failed, own!.text); $('#body h3').textContent = tr('✖ Dein gemerktes Haus ließ sich nicht öffnen. Es bleibt gemerkt, zu sehen ist das Beispielhaus.'); }
// Zugriff für die automatischen Tests
Object.assign(window as unknown as Record<string, unknown>, { proto: { scene, live, get lamps() { return lamps; }, get facts() { return facts; }, check, tryLoad, sample: () => SAMPLE, startBench, get current() { return current; } } });
