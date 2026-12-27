/* Oberfläche des Prototyps */
import { describe, find, map, near, readGml, ROOFS, type Building } from './gml';
import { LOD2 } from './lod2';
import { check, EARLY, forAI, readText, type Message, type Result } from './check';
import { AREAS, COLOR, FACADES, FRUITS, FURNISH, ITEMS, OUT_FLOORS, KINDS, WALL_STYLES, type ItemType, type Value } from './spec';
import { kindOf } from './acts';
import { PATIO, settle } from './patio';
import { inPoly } from './model';
import { seasonOf } from './life';
import type { Season } from './art';
import { Scene, type View } from './scene';
import type { Person } from './crew';
import { Live, matches, type Choice, type Reading } from './live';
import type { WallMode } from './build';
import { CHOICES, CLEAR, lies, weather } from './weather';
import { SECTIONS, board, type SectionId } from './board';
import { VIEWS, Twin, type ViewId } from './twin';
import { PER_DAY, TREASURES, album, secret } from './finds';
import { LEVELS, dayOf, warnColor } from './live';
import type { P2 } from './spec';
// beim Bauen eingesetzt (scripts/build.mjs)
declare const SAMPLE: string; declare const BILDER: string[], ANGABEN: string, PROMPT: string;

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;
const esc = (v: unknown) => String(v).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const nf = (v: number, d = 0) => v.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
const COLORS: Record<keyof typeof KINDS, string> = { temp: '#ffd27a', pv: '#ffc233', grid: '#4da3ff', batt: '#2be3a7', home: '#eaf5ff', wp: '#b18cff', car: '#ff5fa8', dhw: '#f0644e', room: '#ff8a5b', vent: '#2be3a7', wind: '#8fd4f4', wind_dir: '#8fd4f4', rain: '#4da3ff', other: '#2ee6ff' };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const view = $('#view'), canvas = $<HTMLCanvasElement>('#c');

let scene: Scene, current: Result, source = SAMPLE;
try { scene = new Scene(canvas); } catch (e) {
  view.innerHTML = `<p style="padding:24px;color:#fff">Dieser Browser kann kein WebGL2, das der Prototyp zum Zeichnen braucht. ${(e as Error).message === 'webgl2' ? '' : esc((e as Error).message)}</p>`; throw e;
}

/* ---------- Das eigene Haus im Browser merken ---------- */
// Nur auf diesem Gerät (localStorage). Das Beispielhaus und Änderungen daran werden nie gemerkt, damit es das eigene Haus nicht verdrängt.
const HOME = 'pixelhaus3d.haus';
type Kept = { text: string; unsaved: boolean; /** Kennung der zuletzt übernommenen mein-haus.css */ file?: string };
let mine = false, unsaved = false, full = false, seen = '';
function kept(): Kept | null { try { const k = JSON.parse(localStorage.getItem(HOME) ?? 'null'); return typeof k?.text === 'string' ? { text: k.text, unsaved: !!k.unsaved, file: typeof k.file === 'string' ? k.file : '' } : null; } catch { return null; } }
function remember(changed: boolean) { unsaved = changed; if (!mine) return; try { localStorage.setItem(HOME, JSON.stringify({ text: source, unsaved, file: seen })); full = false; } catch { full = true; } }
// Zweiter Weg, unabhängig vom Browser: mein-haus.css liegt neben der HTML-Datei. Ein Stylesheet darf eine Seite auch ohne Server laden,
// es kann keinen Code ausführen und trägt hier nur die Hausdatei als Text.
const mark = (text: string) => { let t = text, h = 5381; try { t = JSON.stringify(JSON.parse(text)); } catch { /* so lassen */ } for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36) + t.length; };
let newer: string | null = null;
function beside(): string | null { try { const v = (newer ?? getComputedStyle(document.documentElement).getPropertyValue('--mein-haus')).trim().replace(/^["']|["']$/g, ''); return v ? new TextDecoder().decode(Uint8Array.from(atob(v), (c) => c.charCodeAt(0))) : null; } catch { return null; } }
function saveStart() { let b = ''; for (const c of new TextEncoder().encode(source)) b += String.fromCharCode(c); save('mein-haus.css', `/* Dein Haus fuer It's a Pixel World 3D. Diese Datei neben pixelhaus3d.html legen. Privat, nicht weitergeben. */\n:root { --mein-haus: "${btoa(b)}"; }\n`); seen = mark(source); if (mine) remember(false); }
function saveHouse() { save('haus.json', source); if (mine) remember(false); }
const nameIn = (text: string) => { try { return String(JSON.parse(text).name ?? 'Mein Haus'); } catch { return 'Mein Haus'; } };
/** ein Satz dazu, was mit einer Änderung passiert */
const keepNote = () => (!mine ? 'Dieses Haus merkt sich der Browser nicht. Nur mit dem Speichern der Hausdatei bleibt die Änderung erhalten.' : full ? 'Der Browser konnte die Änderung nicht merken. Speichere die Hausdatei, sonst ist sie nach dem Neuladen weg.' : 'Der Browser merkt sich die Änderung. Speichere zusätzlich die Hausdatei als Sicherung.');
/** Autostart-Datei: hilft, wenn der Browser das Haus vergisst, und auf dem Wandtablet */
function startBox() { const f = beside(), same = f !== null && mark(f) === mark(source); return `<p>${f === null ? '<b>Noch sicherer:</b> Speichere die Autostart-Datei und lege sie neben <code>pixelhaus3d.html</code>. Dann öffnet sich dein Haus in jedem Browser von selbst, auch nach einem Update oder wenn der Browser seine Daten verliert.' : same ? '✔ Die Autostart-Datei <code>mein-haus.css</code> liegt daneben und ist aktuell.' : 'Die Autostart-Datei <code>mein-haus.css</code> liegt daneben, hat aber einen anderen Stand als dieses Haus.'}</p>${same ? '' : `<div class="row"><button class="btn" id="startSave">Autostart-Datei speichern</button>${f === null ? '' : '<button class="btn" id="startLoad">Stand aus mein-haus.css laden</button>'}</div>`}`; }
function homeBox() {
  const k = kept(); if (!k && !mine) return ''; if (mine && !k) return `<h3>Dein Haus</h3><p class="bad">${full ? 'Der Browser konnte dein Haus nicht merken.' : 'Dein Haus ist nicht mehr gemerkt.'} Speichere die Hausdatei und lade sie beim nächsten Mal neu.</p><div class="row"><button class="btn" id="homeSave">Hausdatei speichern</button></div>`;
  return `<h3>Dein Haus</h3><p>„${esc(nameIn(k!.text))}“ ist in diesem Browser gemerkt und öffnet sich beim Start von selbst.${k!.unsaved ? ' <b>Die letzten Änderungen sind noch nicht als Datei gesichert.</b>' : ''}${full ? ' <b class="bad">Die letzte Änderung konnte der Browser nicht merken.</b>' : ''} Beim Löschen der Browserdaten geht es verloren, darum die Hausdatei gut aufheben.</p><div class="row">${mine ? '<button class="btn" id="homeSave">Hausdatei speichern</button>' : '<button class="btn main" id="homeOpen">Mein Haus öffnen</button>'}<button class="btn" id="homeForget">Haus vergessen</button></div>${mine ? startBox() : ''}`;
}
function wireHome() {
  const q = (s: string) => document.querySelector<HTMLElement>(s), s = q('#homeSave'), o = q('#homeOpen'), f = q('#homeForget'); if (s) s.onclick = () => { saveHouse(); loadDialog(); }; if (o) o.onclick = () => { const k = kept(); if (k) tryLoad(k.text, k.unsaved); };
  const w = q('#startSave'), r = q('#startLoad'); if (w) w.onclick = () => { saveStart(); loadDialog(); bubble('Gespeichert. Jetzt neben die HTML-Datei legen.'); }; if (r) r.onclick = () => { const t = beside(); if (t) { seen = mark(t); tryLoad(t); } };
  let sure = false; if (f) f.onclick = () => { if (!sure) { sure = true; f.textContent = kept()?.unsaved ? 'Ungesicherte Änderungen verwerfen und vergessen?' : 'Wirklich vergessen?'; return; } try { localStorage.removeItem(HOME); } catch { /* war nicht gemerkt */ } mine = false; full = false; loadDialog(); bubble(beside() === null ? 'Vergessen. Beim nächsten Start kommt das Beispielhaus.' : 'Vergessen. Lösche auch mein-haus.css, sonst kommt es wieder.'); };
}

/* ---------- Haus laden ---------- */
function use(text: string, res: Result, first = false) {
  // nur das JSON merken, nicht den Text, den eine KI darum herum geschrieben hat
  try { JSON.parse(text); source = text; } catch { source = JSON.stringify(readText(text).data, null, 1); }
  stopPlacing(); current = res; scene.view = 'outside'; scene.setHouse(res.model!); plugSeen = null; buildSigns(); buildViews(); say(); if (live.on) live.onChange(false); else around();
  document.title = `${res.house!.name} – It's a Pixel World 3D`;
  if (!first) bubble('Hier wohne ich jetzt!');
}
function tryLoad(text: string, open = false) {
  let res: Result;
  try { res = check(text); if (res.house) { use(text, res); mine = text !== SAMPLE; remember(open); } } catch (e) { res = { messages: [{ kind: 'error', path: 'Prototyp', text: 'Beim Aufbau des Hauses ist etwas schiefgegangen: ' + (e as Error).message, hint: 'Das ist ein Fehler im Prototyp, nicht unbedingt in deiner Datei.' }] }; }
  loadDialog(res, text);
}

/* ---------- Home Assistant und 2D-Version ---------- */
/** Tag und Nacht folgen der Sonne in Home Assistant, bis jemand selbst umschaltet */
const live = new Live();
let sunny = true, plugSeen: boolean | null = null;
const online = /^https?:$/.test(location.protocol), clock = () => new Date(live.at).toLocaleTimeString('de', { hour: '2-digit', minute: '2-digit' });
function stateText() { return live.status === 'live' && live.on ? 'live' : live.on ? 'Verbindung unterbrochen, letzte Werte' : live.status === 'wait' || live.status === 'retry' ? 'verbinde mit Home Assistant … (Beispielwerte)' : 'erfundene Beispielwerte'; }
live.onChange = (first) => {
  const now = live.on; if (first) sunny = true;
  if (now && sunny && live.dark !== null && live.dark !== scene.night) scene.setNight(live.dark);
  if (now && live.plugged !== null && live.plugged !== plugSeen) scene.setPlug(live.plugged); plugSeen = now ? live.plugged : null;
  say(); fillSigns(); scene.recharge(); sync(); around();
  if (first) { twin.check(); if (!mine && live.house && !dlg.open) { let r: Result | null = null; try { r = check(live.house); } catch { /* unten */ } if (r?.house) { use(live.house, r); mine = true; remember(false); live.onChange(false); } } if (dlg.open && $('#body').dataset.is === 'values') valuesDialog(); }
};
async function connect() {
  if (!online) return; void link2d(); void freshStart(); if (prefs.live) await live.start(); say();
}
/** Knopf zur 2D-Version, nur wenn sie wirklich daneben liegt. Der Zusatz an der Adresse umgeht den Browser-Cache: Home Assistant lässt Dateien 31 Tage darin liegen. */
async function link2d() { try { const r = await fetch('index.html', { method: 'HEAD', cache: 'no-store' }); if (!r.ok) return; const a = $<HTMLAnchorElement>('#to2d'), t = Date.parse(r.headers.get('last-modified') ?? ''); a.href = 'index.html' + (t ? `?v=${t / 1000}` : ''); a.hidden = false; void fetch('index.html', { cache: 'no-store' }).then(async (q) => { if (/<meta name="itsapixelworld-embed"/.test(await q.text())) { twin.page = a.getAttribute('href')!; if (live.on) twin.check(); } }).catch(() => {}); } catch { /* keine 2D-Version daneben */ } }
/** Autostart-Datei am Cache vorbei lesen */
async function freshStart() {
  try { const r = await fetch('mein-haus.css', { cache: 'no-cache' }); if (!r.ok) return; const v = /--mein-haus:\s*"([^"]*)"/.exec(await r.text())?.[1]; if (!v) return; const old = beside(); newer = v; const t = beside(); if (t === null || t === old || mark(t) === seen || (mine && unsaved)) return; const res = check(t); if (!res.house) return; use(t, res); mine = true; seen = mark(t); remember(false); } catch { /* bleibt beim Bisherigen */ }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (live.on) void live.refresh(); else if (online && prefs.live && live.status === 'login') void live.start(); } });

const FIELD: Record<string, string> = { pv: 'PV-Leistung', soc: 'Ladestand', batteryPower: 'Batterieleistung', chg: 'Laden', dis: 'Entladen', gridPower: 'Netzleistung', imp: 'Netzbezug', exp: 'Einspeisung', wp: 'Wärmepumpe', dhw: 'Warmwasser', water: 'Warmwassergerät', carSoc: 'Auto-Ladestand', car: 'Ladeleistung Auto', fan: 'Lüftung', ventCo2: 'CO₂', tout: 'Außentemperatur', weather: 'Wetterdienst', wsWind: 'Wind der Wetterstation', wind: 'Wind', wsDir: 'Windrichtung der Wetterstation', wdir: 'Windrichtung', wsRate: 'Regenrate der Wetterstation', rain: 'Regenrate', wsRainDay: 'Regen heute', living: 'Raumtemperatur Wohnzimmer' };
async function valuesDialog() {
  const to2d = $<HTMLAnchorElement>('#to2d'), link = to2d.hidden ? '' : `<a class="btn main" href="${esc(to2d.getAttribute('href')!)}">Zur 2D-Version</a>`, h = scene.m.house, off = `<div class="row">${link}</div>`;
  const text = !prefs.live && online ? '<p>Die Verbindung ist ausgeschaltet, alle Werte sind erfunden.</p>' : ({
    file: '<p>Du hast die Datei direkt geöffnet. Echte Werte gibt es, wenn sie zusammen mit der 2D-Version auf deinem Home Assistant liegt, im Ordner <code>/config/www/itsapixelworld/</code>. Bis dahin sind alle Werte erfunden.</p>',
    login: `<p>3D benutzt die Anmeldung der 2D-Version. In diesem Browser ist dort niemand angemeldet. Öffne 2D, tippe auf <b>Live</b>, melde dich an und schalte dann wieder auf 3D um. Eine Anmeldung mit eingetipptem Token merkt sich 2D nicht, sie reicht hier nicht.</p>${off}`,
    other: `<p>Die 2D-Version ist unter einer anderen Adresse angemeldet als diese Seite. Öffne 2D über dieselbe Adresse und melde dich dort einmal an.</p>${off}`,
    wait: '<p>Verbinde mit Home Assistant …</p>', retry: '<p>Home Assistant antwortet gerade nicht. Der nächste Versuch startet von selbst.</p>',
    live: `<p class="ok">✔ Verbunden, nur lesend. 3D schaltet nie ein Gerät.</p>${live.setup ? '' : `<p>In der 2D-Version ist noch nichts eingerichtet. Richte dort die Geräte ein, dann erscheinen sie auch hier.</p>${off}`}`, lost: `<p class="bad">Die Verbindung ist unterbrochen. Zu sehen sind die Werte von ${live.at ? clock() : ''} Uhr. Sie kommt von selbst wieder.</p>`,
  } as Record<string, string>)[live.status];
  if (live.on) await live.loadAreas(); const on = live.on;
  const roomName = (v: Value) => h.levels.flatMap((l) => l.rooms).find((r) => r.id === v.at)?.name ?? v.label, sources = h.values.map((v) => live.source(v, h));
  const rows = !on ? '' : h.values.map((v, i) => {
    const s = sources[i], all = live.choices(v), fit = v.kind === 'room' ? all.filter((c) => matches(c, roomName(v))) : [], opt = (c: Choice) => `<option value="${esc(c.id)}" ${s.own === c.id ? 'selected' : ''}>${esc(c.name)} · ${esc(c.state)}</option>`;
    const from = s.from2d ? `aus 2D: ${s.from2d.map((k) => FIELD[k] ?? k).join(', ')}` : s.twice ? '2D kennt nur einen Wert dieser Art, hier gibt es mehrere' : 'nicht verknüpft', own = s.own && !all.some((c) => c.id === s.own) ? `<option value="${esc(s.own)}" selected>${esc(s.own)}</option>` : '';
    return `<label class="link ${s.own || s.from2d ? '' : 'none'}"><span>${esc(v.label)}</span><b>${s.own || s.from2d ? value(v) : '–'}</b><select data-v="${i}" ${fit.length === 1 && !s.own ? `data-fit="${esc(fit[0].id)}"` : ''}><option value="">${esc(from)}</option>${own}${fit.length ? `<optgroup label="Passt zum Namen">${fit.map(opt).join('')}</optgroup>` : ''}<optgroup label="Alle passenden">${all.filter((c) => !fit.includes(c)).map(opt).join('')}</optgroup></select></label>`;
  }).join('');
  const n = sources.filter((s) => s.own || s.from2d).length, people = live.setup?.people ?? [], twin = on && live.house !== null;
  open(`<h2>WERTE</h2>${text}${!on ? '' : `<h3>${n} von ${h.values.length} Schildern sind verknüpft</h3><p>Was in 2D eingerichtet ist, übernimmt 3D von selbst. Für den Rest, etwa weitere Räume, wählst du hier eine Entität. Schilder ohne Verknüpfung bleiben live ausgeblendet.</p>${rows}<div class="row"><button class="btn main" id="v-save">Übernehmen</button>${/data-fit/.test(rows) ? '<button class="btn" id="v-fit">Vorschläge nach Raumnamen eintragen</button>' : ''}</div>
    <h3>Dein Haus in Home Assistant</h3><p>${twin ? (mark(live.house!) === mark(source) ? '✔ Dieses Haus liegt in deinem Home-Assistant-Benutzer.' : 'In deinem Home-Assistant-Benutzer liegt ein anderer Stand.') : 'Leg dein Haus in deinem Home-Assistant-Benutzer ab.'} Dann öffnet es sich auf jedem Gerät, auf dem du mit diesem Benutzer angemeldet bist und noch kein Haus geladen hast.</p><div class="row">${mine && !(twin && mark(live.house!) === mark(source)) ? '<button class="btn" id="v-keep">Haus dort speichern</button>' : ''}${twin && mark(live.house!) !== mark(source) ? '<button class="btn" id="v-load">Stand von dort laden</button>' : ''}${twin ? '<button class="btn" id="v-drop">Dort löschen</button>' : ''}</div>${mine || twin ? '' : '<p>Dazu erst unter 🏠 Hausdatei dein eigenes Haus laden.</p>'}
    ${people.length ? `<h3>Personen</h3><p>In 2D sind ${people.length} ${people.length === 1 ? 'Person' : 'Personen'} eingerichtet.</p><div class="row"><button class="btn" id="v-people">Figuren aus 2D übernehmen</button></div>` : ''}`}
    ${on || (online && !prefs.live) ? `<div class="row"><button class="btn" id="v-live">${prefs.live ? 'Beispielwerte zeigen' : 'Mit Home Assistant verbinden'}</button></div>` : ''}`);
  $('#body').dataset.is = 'values'; const q = (s: string) => document.querySelector<HTMLButtonElement>(s), wire = (s: string, f: (b: HTMLButtonElement) => void) => { const b = q(s); if (b) b.onclick = () => f(b); };
  wire('#v-fit', () => body.querySelectorAll<HTMLSelectElement>('select[data-fit]').forEach((s) => { if (!s.value) { s.value = s.dataset.fit!; s.classList.add('new'); } }));
  wire('#v-save', () => { const j = raw0(); body.querySelectorAll<HTMLSelectElement>('select[data-v]').forEach((s) => { const v = j.values![+s.dataset.v!]; if (s.value) v.entity = s.value; else delete v.entity; }); const bad = adopt(j); if (bad.length) { bubble(bad[0].text); return; } live.onChange(false); void valuesDialog(); bubble(keepNote()); });
  wire('#v-keep', async (b) => { b.disabled = true; bubble(await live.keepHouse(source) ? 'Gespeichert. Jetzt kennt mich auch dein Home Assistant.' : 'Das hat nicht geklappt.'); void valuesDialog(); });
  wire('#v-load', () => { if (live.house) { tryLoad(live.house); live.onChange(false); } });
  let sure = false; wire('#v-drop', async (b) => { if (!sure) { sure = true; b.textContent = 'Wirklich dort löschen?'; return; } bubble(await live.keepHouse(null) ? 'Dort gelöscht. Hier bleibt das Haus.' : 'Das hat nicht geklappt.'); void valuesDialog(); });
  wire('#v-people', () => { const j = raw0() as unknown as { figure: object; family?: object[] }; Object.assign(j.figure, people[0]); j.family = people.slice(1); const bad = adopt(j); if (bad.length) { bubble(bad[0].text); return; } live.onChange(false); bubble('Da sind wir!'); });
  wire('#v-live', () => { prefs.live = !prefs.live; applyPrefs(); if (prefs.live) { void live.start().then(() => valuesDialog()); } else { live.pause(); void valuesDialog(); } });
}

/* ---------- Schilder ---------- */
/** Was ein Schild gerade zeigt. undefined = live, aber mit nichts verknüpft */
const read = (v: Value): Reading | undefined => (live.on ? live.read(v, scene.m.house) : { x: scene.night && v.exampleNight !== undefined ? v.exampleNight : v.example, unit: v.unit });
const show = (r: Reading | undefined) => { const x = r?.x ?? null, u = r?.unit ?? ''; if (x === null) return '–'; if (typeof x !== 'number') return `${esc(x)} ${esc(u)}`.trim(); if (u === 'W' && Math.abs(x) >= 1000) return `${nf(x / 1000, 1)} kW`; const d = u === 'W' || u === '%' && live.on || Number.isInteger(x) ? 0 : 1; return `${nf(x, d)} ${esc(u)}`.trim(); };
const value = (v: Value) => show(read(v));
let signs: { v: Value; e: HTMLElement; w: number; h: number; html: string }[] = [];
const raw = (v: Value) => read(v)?.x ?? null;
scene.spoken = (v) => { const r = read(v), t = document.createElement('textarea'); t.innerHTML = show(r); return `${v.label}: ${t.value}${r?.note ? `, ${r.note}` : ''}`; };
scene.reading = (id, kind) => { const v = scene.m.house.values.find((q) => q.at === id && (!kind || q.kind === kind)); return v ? raw(v) : null; };
const isStation = (id: string) => scene.m.house.outside.items.some((i) => i.id === id && i.type === 'weather_station');
const WINDS = ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'];
/** Wetterstation: ein Schild für alle ihre Werte */
function station(id: string) { const l = scene.m.house.values.filter((v) => v.at === id && read(v)), one = l.find((v) => v.kind === 'temp') ?? l[0]; return !one ? '' : `<small>${esc(one.label)}</small><b>${value(one)}</b><small>${l.filter((v) => v !== one).map((v) => (v.kind === 'wind_dir' && typeof raw(v) === 'number' ? WINDS[Math.round((raw(v) as number) / 45) % 8] : value(v))).join(' · ')}</small>`; }
function buildSigns() { $('#signs').innerHTML = ''; signs = scene.m.house.values.filter((v, i, l) => !isStation(v.at) || l.findIndex((q) => q.at === v.at) === i).map((v) => { const e = document.createElement('div'); e.className = 'sign'; e.style.setProperty('--c', COLORS[v.kind]); $('#signs').append(e); return { v, e, w: 0, h: 0, html: '-' }; }); fillSigns(); }
/** Live zeigt nur Schilder, die mit etwas verknüpft sind. Beispielwerte zwischen echten wären irreführend. */
function fillSigns() { for (const s of signs) { const r = read(s.v), html = isStation(s.v.at) ? station(s.v.at) : r ? `<small>${esc(s.v.label)}${r.note ? ' · ' + r.note : ''}</small><b>${show(r)}</b>` : ''; if (html === s.html) continue; s.html = html; s.e.innerHTML = html; if (!html) { s.e.hidden = true; continue; } s.e.hidden = false; s.w = s.e.offsetWidth; s.h = s.e.offsetHeight; } drawBoard(); scene.dirty = true; }
function placeSigns() {
  const W = view.clientWidth, H = view.clientHeight, put: number[][] = [];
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
function signAt(x: number, y: number) { for (const s of signs) { if (!s.html || s.e.hidden) continue; const m = /translate\((-?\d+)px, ?(-?\d+)px\)/.exec(s.e.style.transform); if (m && x >= +m[1] && x <= +m[1] + s.w && y >= +m[2] && y <= +m[2] + s.h) return s.v; } return null; }
/** welches 2D-Fenster zu einem Schild gehört */
function viewOf(v: Value): ViewId | null {
  const linked = (r: RegExp) => !live.on || Object.keys(live.setup?.entities ?? {}).some((k) => r.test(k));
  if (['pv', 'grid', 'batt', 'home'].includes(v.kind)) return 'stats'; if (v.kind === 'wp' || v.kind === 'dhw') return linked(/^(m[A-Z]|cop|compressor)/) ? 'machine' : 'stats'; if (['temp', 'wind', 'wind_dir', 'rain'].includes(v.kind)) return linked(/^ws[A-Z]/) ? 'weather' : 'outlook'; return null;
}

/* ---------- Tafel, Warnleuchte, Tonnen, Erfolge ---------- */
const twin = new Twin($('#twin')); let cups: number[] = [], testing = 0, news = '';
twin.onTrouble = (t) => bubble(t); twin.onSay = (t) => bubble(t); twin.onShelf = (l) => { cups = l; around(); };
const parties: string[] = []; let partying = false;
twin.onParty = (t) => { parties.push(t); if (!partying) party(); };
function party() { const t = parties.shift(), e = $('#party'); partying = !!t; e.hidden = !t; if (!t) return; e.textContent = t; bubble('Juhu!'); setTimeout(party, 9000); }
/** alles, was außerhalb der Schilder von den Werten abhängt */
function around() {
  const w = live.on ? live.warnings()?.[0] : undefined, bins = live.on ? live.nextBins : [];
  if (!testing) scene.alert = w ? { color: warnColor(w), level: w.level, text: `${w.advance ? 'Vorabinformation' : LEVELS[w.level]}: ${w.title}` } : null;
  applyWeather(); scene.finds.rain = scene.weather.rain > 0;
  scene.stock(bins.map((b) => b.kind), cups); const due = bins.filter((b) => b.day === dayOf(1)); scene.due = due.length ? bins.indexOf(due[0]) : -1; drawBoard(); scene.dirty = true;
  // Neues einmal ansagen, Warnungen vor Müll
  const t = w && !testing ? scene.alert!.text : due.length ? `Morgen wird abgeholt: ${due.map((b) => b.name).join(' und ')}. Raus damit!` : ''; if (t !== news) { news = t; if (t) setTimeout(() => bubble(t), 1500); }
}
function testLamp() { clearTimeout(testing); scene.alert = { color: '#ff4252', level: 3, text: 'Nur ein Test: So sieht eine Unwetterwarnung aus.' }; bubble(scene.alert.text); testing = window.setTimeout(() => { testing = 0; around(); }, 15000); scene.dirty = true; }
let boardHtml = '';
function drawBoard() {
  const e = $('#board'); $('#board-open').setAttribute('aria-pressed', String(prefs.board)); $('#board-open').classList.toggle('main', prefs.board); if (e.hidden === prefs.board) e.hidden = !prefs.board; if (!prefs.board) return;
  const l = board(live, scene.m.house, read, (r) => { const t = document.createElement('textarea'); t.innerHTML = show(r); return t.value; }, prefs.sections);
  const html = (live.on ? '' : '<p class="note">Erfundene Beispielwerte</p>') + (l.map((s) => `<section><h2>${s.title}</h2><dl>${s.rows.map((r) => `<div class="${r.color ? 'c' : ''} ${r.hot ? 'hot' : ''} ${r.text.length > 18 ? 'long' : ''}" ${r.color ? `style="--c:${r.color}"` : ''}><dt>${esc(r.label)}</dt><dd>${esc(r.text)}</dd>${r.bar === undefined ? '' : `<dd class="bar"><i style="width:${Math.max(0, Math.min(100, r.bar))}%"></i></dd>`}</div>`).join('')}</dl></section>`).join('') || '<p class="note">Für die gewählten Bereiche gibt es noch keine Werte.</p>'); if (html !== boardHtml) { boardHtml = html; e.innerHTML = html; }
}
function boardDialog() {
  const has = new Set(board(live, scene.m.house, read, () => '', Object.keys(SECTIONS) as SectionId[]).map((s) => s.id));
  open(`<h2>TAFEL</h2><p>Die Tafel steht rechts neben dem Haus, am Handy darunter. Dieser Browser merkt sich deine Auswahl.</p><div class="row"><button class="btn ${prefs.board ? '' : 'main'}" id="b-on">${prefs.board ? 'Tafel ausblenden' : 'Tafel einblenden'}</button></div><h3>Was soll darauf stehen?</h3><div class="checks">${Object.entries(SECTIONS).map(([k, t]) => `<label><input type="checkbox" data-sec="${k}" ${prefs.sections.includes(k as SectionId) ? 'checked' : ''}>${t}${has.has(k as SectionId) ? '' : ' <small>(noch keine Werte)</small>'}</label>`).join('')}</div>${live.on ? '<p>Es erscheint nur, was in 2D oder unter „Werte“ verknüpft ist.</p>' : '<p>Ohne Verbindung zu Home Assistant zeigt die Tafel Beispielwerte. Warnungen, Müllabfuhr, Prognose, Geräte und Personen gibt es nur live.</p>'}`); dlg.classList.add('side');
  $('#b-on').onclick = () => { prefs.board = !prefs.board; applyPrefs(); drawBoard(); boardDialog(); };
  body.querySelectorAll<HTMLInputElement>('[data-sec]').forEach((c) => { c.onchange = () => { const k = c.dataset.sec as SectionId; prefs.sections = (Object.keys(SECTIONS) as SectionId[]).filter((q) => (q === k ? c.checked : prefs.sections.includes(q))); if (!prefs.board) { prefs.board = true; $('#b-on').textContent = 'Tafel ausblenden'; $('#b-on').classList.remove('main'); } applyPrefs(); drawBoard(); }; });
}
function moreDialog() {
  const a = album(), n = TREASURES.filter((t) => a.found[t.id]).length;
  open(`<h2>MEHR</h2>${twin.page ? `<p>Diese Fenster kommen aus der 2D-Version und zeigen denselben Stand. Geschaltet wird hier nie etwas.</p><div class="row">${Object.entries(VIEWS).map(([k, t]) => `<button class="btn" data-view="${k}">${t}</button>`).join('')}</div>` : `<p>${$('#to2d').hidden ? 'Statistik, Erfolge, Maschinenraum und Wetterfenster gibt es, wenn diese Datei zusammen mit der 2D-Version auf Home Assistant liegt.' : 'Die 2D-Version daneben ist noch eine ältere Fassung. Aktualisiere sie, dann gibt es hier auch Statistik, Erfolge und Maschinenraum.'}</p>`}
    <h3>✨ Sammelalbum: ${n} von ${TREASURES.length}</h3><p>Fundstücke tauchen im Haus und im Garten auf, bis zu ${PER_DAY.treasures} am Tag. Lauf hin, dann gehören sie dir. Nachts fliegen im Garten Glühwürmchen, gefangen: ${nf(a.fireflies)}.${twin.page ? ' Das Album teilen sich 2D und 3D.' : ''}</p><div class="album">${TREASURES.map((t) => (a.found[t.id] ? `<div><i>${t.icon}</i>${t.name}<small>${a.found[t.id]}×</small></div>` : `<div class="no"><i>❔</i>???<small>${t.where}</small></div>`)).join('')}</div>`);
  body.querySelectorAll<HTMLElement>('[data-view]').forEach((b) => { b.onclick = () => { const v = b.dataset.view as ViewId; dlg.close(); twin.show(v === 'weather' && live.on && !Object.keys(live.setup?.entities ?? {}).some((k) => /^ws[A-Z]/.test(k)) ? 'outlook' : v); }; });
}
/** nach dem Hinlaufen das passende 2D-Fenster öffnen, wie in der 2D-Version */
scene.finished = (it) => { const v = ({ heat_pump: 'machine', hot_water_tank: 'machine', mailbox: 'report', weather_station: 'weather', warning_light: 'outlook', shelf: cups.length ? 'trophies' : '' } as Record<string, ViewId | ''>)[it.type]; if (!v || !twin.page) return; if (v === 'machine' && live.on && !Object.keys(live.setup?.entities ?? {}).some((k) => /^(m[A-Z]|cop|compressor)/.test(k))) return; if (v === 'weather' && live.on && !Object.keys(live.setup?.entities ?? {}).some((k) => /^ws[A-Z]/.test(k))) return void twin.show('outlook'); twin.show(v); };
let bubbleT = 0;
let speaker: Person | null = null;
function bubble(t: string, who: Person = scene.lead) { const b = $('#bubble'); if (who !== scene.lead && (!b.hidden || !scene.figureVisible(who))) return; speaker = who; b.textContent = t; b.hidden = false; bubbleT = performance.now() + 2600; scene.dirty = true; }
function placeBubble() { const b = $('#bubble'); if (b.hidden) return; if (performance.now() > bubbleT) { b.hidden = true; return; } const p = speaker && scene.crew.people.includes(speaker) ? speaker : scene.lead, f = p.fig, q = scene.project(f.x, f.y, f.z + 2.1), vis = scene.figureVisible(p); const w = b.offsetWidth / 2 + 4; b.style.left = Math.max(w, Math.min(view.clientWidth - w, vis ? (q[0] + scene.cam.ox) * scene.K : view.clientWidth / 2)) + 'px'; b.style.top = Math.max(b.offsetHeight + 4, vis ? (q[1] + scene.cam.oy) * scene.K : view.clientHeight - 30) + 'px'; }

/* ---------- Bedienung ---------- */
function buildViews() {
  const L = scene.m.levels.map((l, i) => ({ i: i as View, n: l.level.name })).reverse();
  $('#views').innerHTML = [{ i: 'outside' as View, n: 'Außen' }, ...L].map((v) => `<button data-v="${v.i}">${esc(v.n)}</button>`).join('');
  sync();
}
function sync() {
  document.querySelectorAll<HTMLElement>('#views button').forEach((b) => { const on = b.dataset.v === String(scene.view); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  document.querySelectorAll<HTMLElement>('#walls button').forEach((b) => { const on = b.dataset.w === scene.walls; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  document.querySelectorAll<HTMLElement>('#time button').forEach((b) => { const on = b.dataset.n === 'auto' ? live.on && sunny : b.dataset.n === String(+scene.night) && !(live.on && sunny); if (b.dataset.n === 'auto') b.hidden = !live.on || live.dark === null; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
}
function say() { const e = $('#say'), t = stateText(); e.textContent = `${scene.m.house.name} · ${t}`; e.className = live.on ? (live.status === 'live' ? 'live' : 'lost') : ''; }
$('#values').onclick = () => valuesDialog(); $('#more-views').onclick = () => moreDialog(); $('#board-open').onclick = () => boardDialog();
$('#hint').textContent = 'Klick: laufen oder benutzen · Pfeiltasten: laufen · Ziehen: verschieben · Mausrad: Größe · Q / E: drehen · Tab: Figur zeigen oder wechseln';
$('#views').addEventListener('click', (e) => { const v = (e.target as HTMLElement).dataset.v; if (v) scene.setView(v === 'outside' ? v : +v); });
$('#walls').addEventListener('click', (e) => { const w = (e.target as HTMLElement).dataset.w; if (w) { scene.setWalls(w as WallMode); sync(); } });
$('#time').addEventListener('click', (e) => { const n = (e.target as HTMLElement).dataset.n; if (n) { sunny = n === 'auto'; scene.setNight(sunny ? live.dark === true : n === '1'); fillSigns(); sync(); } });
$('#left').onclick = () => scene.rotate(-1); $('#right').onclick = () => scene.rotate(1);
const zoom = (f: number) => { scene.zoom = Math.max(0.5, Math.min(5, scene.zoom * f)); if (scene.zoom <= 1) scene.pan = [0, 0]; scene.dirty = true; };
$('#in').onclick = () => zoom(1.3); $('#out').onclick = () => zoom(1 / 1.3);
$('#more').onclick = () => { const o = $('#menu').classList.toggle('open'); $('#more').setAttribute('aria-expanded', String(o)); };
scene.onView = sync;

const pickHello = () => ['Hallo! Jetzt steuerst du mich.', 'Ich bin dran!', 'Wohin soll ich gehen?'][Math.floor(Math.random() * 3)];
function click(px: number, py: number) {
  if (placing) return put(px, py);
  const sign = signAt(px, py); if (sign && viewOf(sign) && twin.show(viewOf(sign)!)) return;
  const f = scene.find(px, py); if (f) { scene.acts.stop(); if (!scene.fig.goTo(f.level, f.at)) bubble('Da komme ich nicht dran.'); scene.dirty = true; return; }
  const b = scene.beast(px, py); if (b?.drop) { if (!scene.acts.eat(b.drop)) bubble('Da komme ich nicht dran.'); scene.dirty = true; return; } if (b) { bubble(scene.life.poke(b)); return; }
  const o = scene.person(px, py); if (o >= 0) { scene.select(o); bubble(pickHello()); return; }
  const p = scene.pick(px, py);
  if (p === 'house') { showFigure(true); return; }
  if (!p) return bubble('Da kann ich nicht hin.');
  if (p.item?.type === 'warning_light' && scene.alert && twin.show('outlook')) return;
  if (p.item && scene.use(p.item)) return; scene.acts.stop();
  if (!scene.fig.goTo(p.level, p.at)) return bubble('Da finde ich keinen Weg hin.');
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
canvas.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || pts.size || e.timeStamp - hovered < 60) return; hovered = e.timeStamp; const g = placing ? null : signAt(e.offsetX, e.offsetY), look = g && twin.page ? viewOf(g) : null, p = placing || look ? null : scene.find(e.offsetX, e.offsetY) ? 'find' : (beast = scene.beast(e.offsetX, e.offsetY)) ? 'beast' : scene.person(e.offsetX, e.offsetY) >= 0 ? 'person' : scene.pick(e.offsetX, e.offsetY), it = p && typeof p === 'object' ? p.item : undefined, t = placing ? '' : look ? `${VIEWS[look]} öffnen` : p === 'find' ? 'Einsammeln' : p === 'house' ? 'Hineinsehen' : p === 'person' ? 'Diese Person steuern' : p === 'beast' ? (beast?.drop ? 'Obst essen' : 'Anstupsen') : it ? kindOf(it)?.verb ?? '' : ''; if (canvas.title !== t) canvas.title = t; });
const keys = new Set<string>();
addEventListener('keydown', (e) => {
  if (twin.open) { if (e.key === 'Escape') twin.close(); return; } if ($<HTMLDialogElement>('#dlg').open || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase();
  if (/^(arrow(up|down|left|right)|[wasd])$/.test(k)) { if (!scene.figureVisible()) showFigure(); keys.add(k); e.preventDefault(); return; }
  if (e.repeat) return;
  if (k === 'escape' && placing) return stopPlacing();
  if (k === 'q') scene.rotate(-1); else if (k === 'e') scene.rotate(1); else if (k === '+') zoom(1.3); else if (k === '-') zoom(1 / 1.3); else if (k === 'n') { sunny = false; scene.setNight(!scene.night); fillSigns(); sync(); }
  else if (k === 'tab' && document.activeElement === canvas) { if (scene.crew.people.length > 1 && scene.figureVisible()) { scene.select(scene.crew.active + (e.shiftKey ? -1 : 1)); bubble(pickHello()); } showFigure(); e.preventDefault(); }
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
  b.textContent = ok ? '✔ Kopiert' : 'Kopieren nicht möglich'; setTimeout(() => { b.textContent = old; }, 1800);
}
function save(name: string, text: string) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
const msgs = (l: Message[]) => `<ul class="msgs">${l.map((m) => `<li class="${m.kind}"><code>${m.kind === 'error' ? 'Fehler' : 'Hinweis'} · ${esc(m.path)}</code>${esc(m.text)}${m.hint ? `<i>${esc(m.hint)}</i>` : ''}</li>`).join('')}</ul>`;
const sorted = (l: Message[]) => [...l].sort((a, b) => +(a.kind === 'warn') - +(b.kind === 'warn'));
function loadDialog(res?: Result, text = '') {
  const e = res?.messages.filter((m) => m.kind === 'error').length ?? 0, w = (res?.messages.length ?? 0) - e;
  const result = !res ? '' : res.house
    ? `<h3 class="ok">✔ „${esc(res.house.name)}“ ist geladen${w ? `, mit ${w} ${w === 1 ? 'Hinweis' : 'Hinweisen'}` : ', ohne Beanstandung'}.</h3><div class="row"><button class="btn main" id="go">Haus ansehen</button><button class="btn" id="toReport">Prüfbericht</button>${w ? '<button class="btn" id="ai">Hinweise für die KI kopieren</button>' : ''}</div>${msgs(sorted(res.messages))}`
    : `<h3 class="bad">✖ Nicht geladen: ${e} Fehler${w ? ` und ${w} ${w === 1 ? 'Hinweis' : 'Hinweise'}` : ''}. Das bisherige Haus bleibt stehen.</h3><div class="row"><button class="btn main" id="ai">Fehlerbericht für die KI kopieren</button></div><p>Gib den Bericht der KI, die die Datei erstellt hat. Sie bekommt damit jede Stelle, den Befund und die Abhilfe.${res.early ? ' ' + EARLY : ''}</p>${msgs(sorted(res.messages))}`;
  open(`<h2>HAUSDATEI</h2>${result}${homeBox()}
    <h3>1. Von deiner KI erstellen lassen</h3><p>Kopiere den Prompt in deine KI und hänge deine Unterlagen an. Der Prototyp selbst sendet nichts ins Internet: Die Datei bleibt in diesem Browser. Was du der KI gibst, sieht deren Anbieter.</p>
    <div class="row"><button class="btn" id="prompt">KI-Prompt kopieren</button><button class="btn" id="facts">Fragebogen kopieren</button></div>
    <details><summary>Was die KI braucht</summary><p><b>Nötig:</b> ein Grundriss je Geschoss, als PDF, Bild oder einfache Skizze von Hand. Bei einer Skizze: Räume als Kästen mit Namen, dazu Länge und Breite des Hauses.<br><b>Sehr hilfreich:</b> Schnitt (Höhen, Dach) und Lageplan (Grundstück, Garage, Zufahrt, Norden).<br><b>Hilfreich:</b> Ansichten, Fotos von außen, Modulplan der PV-Anlage, Wohnflächenberechnung, LoD2-Daten.</p><p>Der Fragebogen enthält, was in keinem Plan steht: Garten, Technik, Farben, Möbel. Fülle aus, was du weißt. Nach dem Rest fragt die KI.</p><p>Am besten als PDF oder Bild. DWG vorher als PDF mit sichtbaren Maßen exportieren.</p><p>Schwärze vorher Namen, Anschrift und Flurstück.</p></details>
    <details><summary>Beispielbilder: Grundriss, Lageplan, Skizze</summary><p>Alle drei sind erfunden. Deine dürfen anders aussehen, wichtig ist nur, dass die Zahlen lesbar sind.</p>${[['Grundriss mit Maßen', 'Maßketten außen, Raumnamen mit Fläche, Türen mit Öffnungsbogen, Treppe mit Pfeil.'], ['Lageplan', 'Grundstück, Abstände, Nordpfeil und alles, was draußen steht. Er darf anders gedreht sein als der Grundriss.'], ['Skizze von Hand', 'Kästen mit Namen, Länge und Breite des Hauses, F für Fenster, T für Tür, H für Haustür. Mehr braucht es nicht.']].map(([t, d], i) => `<figure><img src="${BILDER[i]}" alt="Beispiel: ${t}"><figcaption><b>${t}.</b> ${d}</figcaption></figure>`).join('')}</details>
    <details><summary>Dachform und Höhen aus LoD2-Daten</summary><p>LoD2 ist das amtliche 3D-Gebäudemodell mit Umriss, Dachform, Trauf- und Firsthöhe. Räume, Fenster und Farben enthält es nicht. Die Höhen sind auf etwa 1 m genau, Maße aus deinen Plänen gehen vor.</p><p><b>Die Datei nie der KI geben:</b> Sie enthält Adressen und Koordinaten der ganzen Umgebung. Der Prototyp sucht dein Haus hier auf deinem Gerät heraus und macht daraus einen Text ohne Adresse.</p><div class="row"><button class="btn" id="gml">LoD2-Datei auswerten</button></div><p>Bezug (öffnet die Seite im Browser, braucht Internet):</p><ul class="links">${LOD2.map(([n, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(n)}</a></li>`).join('')}</ul></details>
    <h3>2. Hier laden</h3><div class="row"><button class="btn ${res ? '' : 'main'}" id="pick">Datei auswählen</button><button class="btn" id="check">Eingefügten Text prüfen</button></div>
    <textarea id="text" spellcheck="false" aria-label="Hausdatei als Text" placeholder="… oder die Antwort der KI hier einfügen">${esc(text.length < 200000 ? text : '')}</textarea>
    <h3>Beispiel</h3><div class="row"><button class="btn" id="sample">Beispielhaus laden</button><button class="btn" id="export">Aktuelle Hausdatei speichern</button></div>`);
  $('#pick').onclick = () => $('#file').click(); $('#gml').onclick = () => gmlDialog(); $('#facts').onclick = (ev) => copy(ANGABEN, ev.target as HTMLElement); $('#prompt').onclick = (ev) => copy(PROMPT, ev.target as HTMLElement); $('#check').onclick = () => tryLoad($<HTMLTextAreaElement>('#text').value);
  $('#sample').onclick = () => tryLoad(SAMPLE); $('#export').onclick = saveHouse; wireHome();
  if (res) { const a = document.querySelector<HTMLElement>('#ai'); if (a) a.onclick = () => copy(forAI(res.messages, res.early), a); const g = document.querySelector<HTMLElement>('#go'); if (g) g.onclick = () => dlg.close(); const r = document.querySelector<HTMLElement>('#toReport'); if (r) r.onclick = reportDialog; }
}
/** LoD2-Kachel auf dem Gerät auswerten: Adresse nur zum Finden, heraus kommt ein Text ohne Ortsbezug */
function gmlDialog(list: Building[] = [], q = '', note = '') {
  open(`<h2>LOD2-DATEI AUSWERTEN</h2><p>Alles bleibt auf diesem Gerät. Datei und Adresse werden nicht gesendet und nicht gespeichert.</p>
    <div class="row"><button class="btn ${list.length ? '' : 'main'}" id="gmlPick">${list.length ? 'Andere Datei' : '.gml-Datei auswählen'}</button><span id="gmlNote" class="${note ? 'bad' : ''}">${esc(note) || (list.length ? `${nf(list.length)} Gebäude gelesen` : '')}</span></div>
    ${list.length ? `<div class="row"><input type="text" id="gmlQ" value="${esc(q)}" autocomplete="off" placeholder="Straße und Hausnummer oder Maße, z. B. 9,0 x 7,6" aria-label="Straße und Hausnummer oder Außenmaße"><button class="btn main" id="gmlFind">Suchen</button></div><div id="gmlOut"></div>` : ''}`);
  const input = document.createElement('input'); input.type = 'file'; input.accept = '.gml,.xml,.citygml'; input.id = 'gmlFile'; input.hidden = true; body.append(input); $('#gmlPick').onclick = () => input.click();
  input.onchange = async () => { const f = input.files?.[0]; if (!f) return; const n = $('#gmlNote'); n.className = ''; try { gmlDialog(await readGml(f, (p, c) => { n.textContent = `${Math.round(p * 100)} %, ${nf(c)} Gebäude`; })); } catch (e) { gmlDialog([], '', (e as Error).message); } };
  if (!list.length) return;
  const size = (b: Building) => `${nf(b.len, 1)} × ${nf(b.wid, 1)} m, ${ROOFS[b.bodies[0].type] ?? 'andere Dachform'}`;
  const pick = (b: Building, extra: Building[] = []) => {
    const around = near(list, b), text = describe(b, extra);
    $('#gmlOut').innerHTML = `<h3>${esc(b.address || 'Gebäude ohne Adresse')}</h3><p>${size(b)}. Ist das dein Haus (blau)? Tippe Garage oder Anbau an, wenn sie dazugehören (gelb).</p>${map(b, around, extra)}<p>Das bekommt die KI, mehr nicht:</p><textarea id="gmlText" readonly aria-label="Auszug für die KI">${esc(text)}</textarea><div class="row"><button class="btn main" id="gmlCopy">Auszug für die KI kopieren</button></div>`;
    $('#gmlOut').querySelectorAll<SVGElement>('[data-i]').forEach((p) => { p.onclick = () => { const o = around[+p.dataset.i!]; pick(b, extra.includes(o) ? extra.filter((x) => x !== o) : [...extra, o]); }; }); $('#gmlCopy').onclick = (e) => copy(text, e.target as HTMLElement);
  };
  const search = () => {
    const hits = find(list, $<HTMLInputElement>('#gmlQ').value); if (hits.length === 1) return pick(hits[0]);
    $('#gmlOut').innerHTML = hits.length ? `<p>${nf(hits.length)} Treffer${hits.length > 12 ? ', gezeigt werden 12. Mach die Suche genauer.' : '. Welches ist deins?'}</p><div class="row">${hits.slice(0, 12).map((b, i) => `<button class="btn" data-h="${i}">${esc(b.address || 'ohne Adresse')}<br><small>${size(b)}</small></button>`).join('')}</div>` : '<p>Nichts gefunden. Nicht jedes Gebäude hat eine Adresse. Versuch es nur mit der Straße oder mit Länge x Breite. Vielleicht liegt dein Haus auch in der Nachbarkachel.</p>';
    $('#gmlOut').querySelectorAll<HTMLElement>('[data-h]').forEach((h) => { h.onclick = () => pick(hits[+h.dataset.h!]); });
  };
  $('#gmlFind').onclick = search; $('#gmlQ').onkeydown = (e) => { if (e.key === 'Enter') search(); }; $('#gmlQ').focus();
}
function reportDialog() {
  const r = current.report!, w = current.messages;
  open(`<h2>PRÜFBERICHT</h2><p>Vergleiche die Zahlen mit deinem Plan. Die Flächen sind aus den Umrissen berechnet, ohne Wände.</p>${r.levels.map((l) => `<h3>${esc(l.name)}</h3><p>Außenmaß ${l.size} · Fußboden ${nf(l.elevation, 2)} m · Raumhöhe ${nf(l.height, 2)} m · ${l.openings}</p>
    <table><tr><th>Raum</th><th class="n">Hausdatei</th><th class="n">laut Plan</th></tr>${l.rooms.map((q) => `<tr><td>${esc(q.name)}</td><td class="n">${nf(q.net, 1)} m²</td><td class="n">${q.plan ? nf(q.plan, 1) + ' m²' : '–'}</td></tr>`).join('')}</table>`).join('')}
    ${r.open.length ? `<h3>Offene Übergänge</h3><p>Stimmt das mit dem Plan überein, oder fehlt eine Wand?</p>${r.open.map((s) => `<p>• ${esc(s)}</p>`).join('')}` : ''}${r.stairs.length ? `<h3>Treppen</h3>${r.stairs.map((s) => `<p>${esc(s)}</p>`).join('')}` : ''}${r.roofs.length ? `<h3>Dach</h3>${r.roofs.map((s) => `<p>${esc(s)}</p>`).join('')}` : ''}
    <h3 class="${w.length ? '' : 'ok'}">${w.length ? `${w.length} ${w.length === 1 ? 'Hinweis' : 'Hinweise'}` : '✔ Keine Hinweise'}</h3>${msgs(w)}${w.length ? '<div class="row"><button class="btn" id="ai">Hinweise für die KI kopieren</button></div>' : ''}`);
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
  open(`<h2>WÄNDE UND FARBEN</h2><label>Wand: <select id="target"><option value="">Fassade</option>${rooms.map((q) => `<option value="${q.r.id}" ${q.r.id === target ? 'selected' : ''}>${esc(q.l.name)}: ${esc(q.r.name)}</option>`).join('')}</select></label>
    <div class="row">${styles.map(([k, n]) => `<button class="btn ${k === style ? 'main' : ''}" data-s="${k}" aria-pressed="${k === style}">${esc(n)}</button>`).join('')}</div>
    <div class="row">${colors.map((c) => `<button class="swatch ${c === color ? 'on' : ''}" data-c="${c}" style="background:${c}" aria-label="Farbe ${c}"></button>`).join('')}</div>
    <div class="row own"><label>Farbwähler <input type="color" id="own" value="${color}"></label><label>HEX <input type="text" id="hex" value="${color}" maxlength="7" spellcheck="false" size="8"></label><span id="hexNote" class="bad"></span></div>
    <p>${keepNote()}</p><div class="row"><button class="btn" id="wallSave">Hausdatei speichern</button></div>`);
  $('#wallSave').onclick = () => saveHouse();
  dlg.classList.add('side');
  $<HTMLSelectElement>('#target').onchange = (e) => wallsDialog((e.target as HTMLSelectElement).value);
  body.querySelectorAll<HTMLElement>('[data-s]').forEach((b) => { b.onclick = () => apply(b.dataset.s!, at ? color : FACADES[b.dataset.s as keyof typeof FACADES].colors[0]); });
  body.querySelectorAll<HTMLElement>('[data-c]').forEach((b) => { b.onclick = () => apply(style, b.dataset.c!); });
  $<HTMLInputElement>('#own').onchange = (e) => apply(style, (e.target as HTMLInputElement).value);
  $<HTMLInputElement>('#hex').onchange = (e) => { const x = (e.target as HTMLInputElement).value.trim().replace(/^#?/, '#'); if (COLOR.test(x)) apply(style, x.toLowerCase()); else $('#hexNote').textContent = 'Bitte sechs Stellen, zum Beispiel #b05a44'; };
}
/* ---------- Gerät hinzufügen ---------- */
const GROUPS: [string, ItemType[]][] = [['Gartenmöbel', PATIO], ['Spielen', ['play_tower']], ['Garten', ['tree', 'bush', 'birdhouse', 'leaf_pile', 'lantern', 'robot_mower']], ['Technik', ['weather_station', 'warning_light', 'camera', 'wall_lamp', 'satellite_dish', 'wallbox', 'heat_pump', 'bins', 'mailbox']]], DEVICES = GROUPS.flatMap((g) => g[1]), SOLID = (t: string) => PATIO.includes(t as ItemType) || t === 'play_tower';
type Raw = ReturnType<typeof raw0>;
/** Von selbst aufgestellte Gartenmöbel in die Hausdatei übernehmen, bevor jemand sie verschiebt oder ergänzt */
function adoptExtra(j: Raw): Raw {
  const extra = current.extra ?? []; if (!extra.length) return j; const areas = j.outside!.areas as Record<string, unknown>[], items = (j.outside!.items ??= []);
  for (const { area, item: i } of extra) { areas[area].furnish = 'none'; items.push({ id: i.id, type: i.type, at: i.at, facing: i.facing, size: i.size, ...(i.height !== ITEMS[i.type].h && { height: i.height }) }); } return j;
}
const nameOf = (t: ItemType) => ITEMS[t].de.replace(/ \(.*/, '').replace(/, im Herbst.*/, ' (Igel)').replace(/ mit Rutsche.*/, '');
let placing: { type: ItemType; id?: string } | null = null;
const raw0 = () => JSON.parse(source) as { outside?: { items?: Record<string, unknown>[]; areas?: unknown[] }; values?: Record<string, unknown>[] };
/** geänderte Hausdatei prüfen und übernehmen, ohne Ansicht und Figur zu verlieren */
function adopt(j: unknown): Message[] {
  const text = JSON.stringify(j, null, 1), res = check(text), bad = res.messages.filter((m) => m.kind === 'error'); if (!res.house) return bad;
  source = text; current = res; scene.swapHouse(res.model!); buildSigns(); sync(); remember(true); return [];
}
function startPlacing(type: ItemType, id?: string) {
  dlg.close(); placing = { type, id }; if (scene.view !== 'outside') scene.setView('outside'); const p = ITEMS[type].place, b = $('#banner'); b.hidden = false;
  b.innerHTML = `<b>${esc(nameOf(type))}</b><span>${p === 'mount' ? 'Tippe in den Garten, auf Carport, Dach, Gartenhaus oder Hauswand.' : p === 'wall' ? 'Tippe auf eine Hauswand, eine Seite vom Gartenhaus, einen Carportpfosten oder den Zaun.' : 'Tippe auf eine freie Stelle im Garten.'} Drehen mit ⟲ ⟳.</span><button class="btn" id="cancel">Abbrechen</button>`; $('#cancel').onclick = stopPlacing;
}
function stopPlacing() { placing = null; $('#banner').hidden = true; }
function put(px: number, py: number) {
  const { type, id: old } = placing!, prev = old ? scene.m.house.outside.items.find((i) => i.id === old) : undefined, spot = scene.place(px, py, type, prev && { id: prev.id, size: prev.size, facing: prev.facing }); if (typeof spot === 'string') { $('#banner span').textContent = spot; return; }
  const j = SOLID(type) ? adoptExtra(raw0()) : raw0(), items = ((j.outside ??= {}).items ??= []), { where, ...at } = spot; let id = old ?? type; const used = new Set(JSON.stringify(j).match(/"id":\s*"[^"]+"/g)?.map((s) => s.replace(/.*"([^"]+)"$/, '$1'))); for (let i = 2; !old && used.has(id); i++) id = `${type}_${i}`;
  const was = old ? items.find((i) => i.id === old) : undefined, next = { id, type, ...(was && { ...(was.color ? { color: was.color } : {}), ...(was.size ? { size: was.size } : {}), ...(was.height && !('height' in at) && SOLID(type) && (type !== 'garden_table' || (was.height as number) < 0.7) ? { height: was.height } : {}) }), ...at }; if (was) items[items.indexOf(was)] = next; else items.push(next);
  if (type === 'weather_station' && !was) (j.values ??= []).push(...([['temp', 'Wetterstation', 12.4, '°C'], ['wind', 'Wind', 14, 'km/h'], ['wind_dir', 'Windrichtung', 225, '°'], ['rain', 'Regen heute', 2.4, 'mm']] as const).map(([kind, label, example, unit]) => ({ id: `v-${id}-${kind}`.replace(/_/g, '-'), kind, label, at: id, example, unit })));
  const bad = adopt(j); if (bad.length) { $('#banner span').textContent = bad[0].text; return; } stopPlacing(); deviceDialog(id, where);
}
/** Beläge der Außenflächen zum Umstellen */
function groundRows() {
  const areas = (raw0().outside?.areas ?? []) as { type: keyof typeof AREAS; floor?: string }[], many = (t: string) => areas.filter((a) => a.type === t).length, nr: Record<string, number> = {}; if (!areas.length) return '';
  return `<details open><summary>Boden: Einfahrt, Wege, Terrasse</summary><p>Wirkt sofort im Bild.</p><ul class="own-list">${areas.map((a, i) => { nr[a.type] = (nr[a.type] ?? 0) + 1; return `<li><span>${esc(AREAS[a.type])}${many(a.type) > 1 ? ' ' + nr[a.type] : ''}</span><select data-area="${i}" aria-label="Belag">${[['', 'wie bisher (Vorgabe)'], ...Object.entries(OUT_FLOORS)].map(([k, v]) => `<option value="${k}" ${(a.floor ?? '') === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></li>`; }).join('')}</ul><div id="groundSaved" hidden><p>${keepNote()}</p><div class="row"><button class="btn main" id="groundSave">Hausdatei speichern</button></div></div></details>`;
}
/** Terrassen einrichten oder leeren */
function terraceRows() {
  const areas = (raw0().outside?.areas ?? []) as { type: string; furnish?: string }[], l = areas.map((a, i) => ({ a, i })).filter((q) => q.a.type === 'terrace'); if (!l.length) return '';
  return `<h3>Terrasse einrichten</h3><p>Leere Terrassen richtet der Prototyp passend zur Größe ein. Türen und Wege bleiben frei.</p><ul class="own-list">${l.map(({ a, i }, n) => { const full = scene.m.house.outside.items.some((q) => PATIO.includes(q.type) && inPoly(scene.m.house.outside.areas[i].outline, ...q.at)); return `<li class="terr"><span>Terrasse${l.length > 1 ? ' ' + (n + 1) : ''}</span><select data-furnish="${i}" aria-label="Einrichtung">${[['', 'Automatisch, wenn leer'], ...Object.entries(FURNISH)].map(([k, v]) => `<option value="${k}" ${(a.furnish ?? '') === k ? 'selected' : ''}>${esc(k === 'none' ? 'Nur eigene Stücke' : v)}</option>`).join('')}</select>${full ? `<button class="btn" data-clear="${i}">Leeren</button>` : ''}</li>`; }).join('')}</ul>`;
}
function deviceDialog(id = '', where = '') {
  const auto = new Set((current.extra ?? []).map((e) => e.item.id)), here = [...(raw0().outside?.items?.filter((i) => DEVICES.includes(i.type as ItemType)) ?? []), ...(current.extra ?? []).map((e) => e.item as unknown as Record<string, unknown>)], it = here.find((i) => i.id === id), row = (i: Record<string, unknown>) => `<li><span>${esc(nameOf(i.type as ItemType))} ${auto.has(i.id as string) ? '<small>automatisch</small>' : `<code>${esc(i.id)}</code>`}</span>${i.type === 'tree' ? `<select data-fruit="${esc(i.id)}" aria-label="Obst an ${esc(i.id)}">${[['', 'Obst: Überraschung'], ...Object.entries(FRUITS)].map(([k, v]) => `<option value="${k}" ${(i.fruit ?? '') === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>` : ''}<button class="btn" data-move="${esc(i.id)}">Versetzen</button><button class="btn" data-del="${esc(i.id)}">Entfernen</button></li>`;
  open(`<h2>GERÄTE UND GARTEN</h2>${it ? `<h3 class="ok">✔ ${esc(nameOf(it.type as ItemType))} steht jetzt${where ? ': ' + esc(where) : ''}.</h3><div class="row"><button class="btn" data-turn="${esc(id)}">Drehen</button><button class="btn" data-move="${esc(id)}">Versetzen</button><button class="btn" data-del="${esc(id)}">Entfernen</button>${it.type === 'warning_light' ? '<button class="btn" id="lampTest">Leuchte testen</button>' : ''}<button class="btn main" id="keep">Hausdatei speichern</button></div>${it.type === 'warning_light' ? `<p>${live.on && live.warnings() ? 'Sie leuchtet, sobald der in 2D verknüpfte Warnsensor eine Wetterwarnung meldet.' : 'Damit sie bei echten Wetterwarnungen leuchtet, verknüpfe in der 2D-Version den Warnsensor des Deutschen Wetterdienstes.'}</p>` : ''}${it.type === 'tree' ? `<ul class="own-list">${row(it)}</ul>` : ''}<p>${keepNote()}</p>` : '<p>Wähle etwas aus und tippe dann ins Bild. Die Höhe rechnet der Prototyp selbst aus. Was an Carport, Gartenhaus, Vordach oder Zaun befestigt ist, wandert mit, wenn sich die Stelle in der Hausdatei ändert.</p>'}
    ${it ? '<details><summary>Noch etwas hinzufügen</summary>' : '<h3>Hinzufügen</h3>'}${GROUPS.map(([n, l]) => `<h4>${n}</h4><div class="row">${l.map((d) => `<button class="btn" data-add="${d}">${esc(nameOf(d))}</button>`).join('')}</div>`).join('')}${it ? '</details>' : ''}${it ? '' : terraceRows()}${here.length ? `<details><summary>Schon da (${here.length})</summary><ul class="own-list">${here.map(row).join('')}</ul></details>` : ''}${it ? '' : groundRows()}`);
  body.querySelectorAll<HTMLSelectElement>('[data-furnish]').forEach((s) => { s.onchange = () => { const j = raw0(), a = (j.outside!.areas as { furnish?: string }[])[+s.dataset.furnish!], y = dlg.scrollTop; if (s.value) a.furnish = s.value; else delete a.furnish; const bad = adopt(j); if (bad.length) { bubble(bad[0].text); return; } deviceDialog(); dlg.scrollTop = y; if (s.value && s.value !== 'none' && !(current.extra ?? []).some((e) => e.area === +s.dataset.furnish!)) bubble('Dafür ist auf dieser Terrasse kein Platz frei.'); }; });
  body.querySelectorAll<HTMLElement>('[data-clear]').forEach((b) => { b.onclick = () => { const j = raw0(), a = scene.m.house.outside.areas[+b.dataset.clear!], y = dlg.scrollTop; j.outside!.items = j.outside!.items?.filter((i) => !(PATIO.includes(i.type as ItemType) && inPoly(a.outline, ...(i.at as [number, number])))); (j.outside!.areas as { furnish?: string }[])[+b.dataset.clear!].furnish = 'none'; const bad = adopt(j); if (bad.length) bubble(bad[0].text); deviceDialog(); dlg.scrollTop = y; }; });
  dlg.classList.add('side'); body.querySelectorAll<HTMLSelectElement>('[data-area]').forEach((s) => { s.onchange = () => { const j = raw0(), a = (j.outside!.areas as { floor?: string }[])[+s.dataset.area!]; if (s.value) a.floor = s.value; else delete a.floor; const bad = adopt(j); if (bad.length) bubble(bad[0].text); else body.querySelector<HTMLElement>('#groundSaved')!.hidden = false; }; });
  body.querySelectorAll<HTMLSelectElement>('[data-fruit]').forEach((s) => { s.onchange = () => { const j = raw0(), t = j.outside!.items!.find((q) => q.id === s.dataset.fruit)!; if (s.value) t.fruit = s.value; else delete t.fruit; const bad = adopt(j); if (bad.length) bubble(bad[0].text); }; });
  const gs = body.querySelector<HTMLElement>('#groundSave'); if (gs) gs.onclick = saveHouse; const on = (k: string, f: (v: string) => void) => body.querySelectorAll<HTMLElement>(`[data-${k}]`).forEach((b) => { b.onclick = () => f(b.dataset[k]!); });
  const lt = body.querySelector<HTMLElement>('#lampTest'); if (lt) lt.onclick = () => { dlg.close(); testLamp(); };
  on('add', (t) => startPlacing(t as ItemType)); on('move', (i) => startPlacing(here.find((q) => q.id === i)!.type as ItemType, i));
  on('del', (i) => { const j = auto.has(i) ? adoptExtra(raw0()) : raw0(); j.outside!.items = j.outside!.items!.filter((q) => q.id !== i); j.values = j.values?.filter((v) => v.at !== i); const bad = adopt(j); if (bad.length) return open(`<h2>GERÄTE UND GARTEN</h2><p class="bad">Das geht nicht: An „${esc(i)}“ hängt noch etwas.</p>${msgs(bad)}`); deviceDialog(); });
  on('turn', (i) => { const j = auto.has(i) ? adoptExtra(raw0()) : raw0(), now = scene.m.house.outside.items.find((v) => v.id === i); if (now && SOLID(now.type)) { const S = ['bottom', 'left', 'top', 'right'] as const, q = j.outside!.items!.find((v) => v.id === i)!; let why = ''; for (let k = 1; k < 4; k++) { const f = S[(S.indexOf(now.facing) + k) % 4], s = settle(scene.m, now.type, now.at, { id: i, size: now.size, keep: f }); if (typeof s === 'string') { why ||= s; continue; } q.at = s.at; q.facing = f; adopt(j); deviceDialog(i, where); return; } bubble('Zum Drehen ist hier zu wenig Platz.'); return; }
    const q = j.outside!.items!.find((v) => v.id === i)!, S = ['bottom', 'left', 'top', 'right']; if (!q.on && (ITEMS[q.type as ItemType].place === 'wall' || (q.z as number) > 0)) { bubble('An der Wand zeigt es immer nach vorn.'); return; } q.facing = S[(S.indexOf((q.facing as string) ?? 'bottom') + 1) % 4]; adopt(j); deviceDialog(i, where); });
  const k = document.querySelector<HTMLElement>('#keep'); if (k) k.onclick = saveHouse;
}
$('#device').onclick = () => deviceDialog();

/* ---------- Leben: Jahreszeit, Tiere, Beschäftigung ---------- */
const PEOPLE = { classic: 'Klassisch', man: 'Mann', woman: 'Frau', boy: 'Junge', girl: 'Mädchen' }, HAIR = { brown: 'braun', black: 'schwarz', blond: 'blond', red: 'rot', grey: 'grau' };
const SEASONS: Record<Season, string> = { spring: '🌸 Frühling', summer: '☀ Sommer', autumn: '🍂 Herbst', winter: '❄ Winter' };
const prefs = { season: 'auto' as 'auto' | Season, weather: 'auto', snow: 'auto' as 'auto' | 'on' | 'fall' | 'off', animals: true, self: true, live: true, board: false, sections: ['warn', 'power', 'heat', 'weather', 'bins'] as SectionId[] };
try { Object.assign(prefs, JSON.parse(localStorage.getItem('pixelhaus3d') ?? '{}')); } catch { /* kein Speicher: Voreinstellung */ }
prefs.sections = Array.isArray(prefs.sections) ? prefs.sections.filter((k) => k in SECTIONS) : ['power']; prefs.board = prefs.board === true;
if (!['on', 'fall', 'off'].includes(prefs.snow)) prefs.snow = 'auto';
if (prefs.weather !== 'auto' && !Object.hasOwn(CHOICES, prefs.weather)) prefs.weather = 'auto';
if (prefs.season !== 'auto' && !(prefs.season in SEASONS)) prefs.season = 'auto';
/** Wetter und Schneedecke: gemeldet aus Home Assistant, zum Ausprobieren gewählt oder nach Jahreszeit */
function applyWeather() {
  const pick = prefs.weather, cond = live.on ? live.text('weather') : null, base = prefs.season === 'auto' ? seasonOf() : prefs.season; let lying = true, season = base;
  if (pick !== 'auto') { scene.weather = weather(pick, 12, 0, pick === 'lightning-rainy' ? 35 : 10); lying = !cond || fallen(); }
  else if (cond) {
    scene.weather = weather(cond, live.number('tout', '°C') ?? live.weatherAttr('temperature'), live.number('rain', 'mm/h') ?? 0, live.number('wind', 'km/h') ?? live.weatherAttr('wind_speed') ?? 0);
    if (scene.weather.snow) try { localStorage.setItem('pixelhaus3d.schnee', String(Date.now())); } catch { /* kein Speicher */ }
    lying = fallen(); if (lying && prefs.season === 'auto') season = 'winter'; // Schnee im November ist auch Schnee
  } else scene.weather = live.on || base !== 'winter' ? CLEAR : { ...CLEAR, cloud: 0.6, snow: 0.8 };
  // Winterzauber von Hand gilt immer, auch im Juli
  if (prefs.snow === 'on' || prefs.snow === 'fall') { lying = true; season = 'winter'; if (prefs.snow === 'fall') scene.weather = { ...scene.weather, snow: Math.max(0.9, scene.weather.snow), rain: 0, storm: false, cloud: Math.max(0.85, scene.weather.cloud) }; } else if (prefs.snow === 'off') { lying = false; season = base; scene.weather = { ...scene.weather, snow: 0 }; }
  scene.setSeason(season, lying); scene.dirty = true;
}
/** Liegt Schnee? Zuerst laut Verlauf in Home Assistant, ergänzt um Schneefall, den dieser Browser seitdem gesehen hat */
function fallen() { let t = 0; try { t = Number(localStorage.getItem('pixelhaus3d.schnee')) || 0; } catch { /* kein Speicher */ } if (live.snow?.lies) return true; if (live.snow && t < live.snow.at) return false; return lies(t, live.number('tout', '°C') ?? live.weatherAttr('temperature'), Date.now()); }
function applyPrefs() { scene.animals = prefs.animals; scene.selfLife = prefs.self; if (scene.m) applyWeather(); else scene.season = prefs.season === 'auto' ? seasonOf() : prefs.season; scene.dirty = true; try { localStorage.setItem('pixelhaus3d', JSON.stringify(prefs)); } catch { /* egal */ } }
function lifeDialog() {
  const pick = (on: boolean, k: string, t: string) => `<button class="btn ${on ? 'main' : ''}" ${k} aria-pressed="${on}">${t}</button>`, list = scene.usable(), kinds = new Map(list.map((i) => [kindOf(i)!.verb, i])), folk = [scene.m.house.figure, ...scene.m.house.family], self = folk[scene.crew.active], where = scene.view === 'outside' ? 'im Garten' : scene.m.levels[scene.view].level.name;
  open(`<h2>LEBEN</h2><h3>Mach mal … (${esc(where)})</h3><p>Oder tippe direkt auf Herd, Dusche, Bett und Co. Ein Klick bewegt nur die Figur und schaltet nie ein echtes Gerät.</p><div class="row">${scene.life.warm && scene.usable().some((i) => scene.levelOf(i) === scene.m.ground || scene.view === 'outside') ? '<button class="btn" id="sow">Blumen säen</button>' : ''}${[...kinds].map(([v, i]) => `<button class="btn" data-do="${esc(i.id)}">${esc(v)}</button>`).join('')}</div>
    <h3>Personen</h3><p>Hier wählst du, wen du steuerst. Du kannst auch einfach eine Person antippen oder Tab drücken.</p><div class="row">${folk.map((f, i) => pick(i === scene.crew.active, `data-who="${i}"`, `${i + 1}. ${PEOPLE[f.kind]}`)).join('')}${folk.length < 6 ? '<button class="btn" id="more-people">+ Person</button>' : ''}${scene.crew.active > 0 ? '<button class="btn" id="less-people">Diese entfernen</button>' : ''}</div>
    <h3>Aussehen von Person ${scene.crew.active + 1}</h3><div class="row">${Object.entries(PEOPLE).map(([k, v]) => pick(self.kind === k, `data-kind="${k}"`, v)).join('')}</div>${self.kind === 'classic' ? '' : `<div class="row">${Object.entries(HAIR).map(([k, v]) => pick(self.hair === k, `data-hair="${k}"`, 'Haare ' + v)).join('')}</div>`}<p>${keepNote()}</p>
    <h3>Wetter</h3><div class="row">${pick(prefs.weather === 'auto', 'data-wx="auto"', live.on ? 'Wie gemeldet' : 'Normal')}${Object.entries(CHOICES).map(([k, v]) => pick(prefs.weather === k, `data-wx="${k}"`, v)).join('')}</div>${live.on && prefs.weather !== 'auto' ? '<p>Zum Ausprobieren gewählt. „Wie gemeldet“ zeigt wieder das Wetter aus Home Assistant.</p>' : live.on && !live.linked('weather') ? '<p>In 2D ist keine Wetter-Entität verknüpft, deshalb folgt der Himmel hier keinem Messwert.</p>' : ''}
    <h3>❄ Winterzauber</h3><div class="row">${pick(prefs.snow === 'auto', 'data-snow="auto"', live.on ? 'Wie gemeldet' : 'Normal')}${pick(prefs.snow === 'on', 'data-snow="on"', '⛄ Schnee liegt')}${pick(prefs.snow === 'fall', 'data-snow="fall"', '🌨 Es schneit')}${pick(prefs.snow === 'off', 'data-snow="off"', 'Kein Schnee')}</div><p>${prefs.snow === 'on' ? 'Alles ist verschneit, egal wie es draußen aussieht.' : prefs.snow === 'fall' ? 'Es schneit und bleibt liegen, egal wie es draußen aussieht.' : prefs.snow === 'off' ? 'Es liegt und fällt kein Schnee, auch wenn welcher gemeldet ist.' : live.on ? (live.snow ? 'Laut Verlauf in Home Assistant liegt gerade ' + (fallen() ? 'Schnee.' : 'keiner.') : 'Home Assistant liefert keinen Verlauf. Schnee liegt dann, wenn dieser Browser Schneefall gesehen hat.') : 'Im Winter liegt Schnee.'}</p>
    <h3>Jahreszeit</h3><div class="row">${pick(prefs.season === 'auto', 'data-season="auto"', 'Nach Datum')}${Object.entries(SEASONS).map(([k, v]) => pick(prefs.season === k, `data-season="${k}"`, v)).join('')}</div>
    <h3>Eigenleben</h3><div class="row">${pick(prefs.animals, 'id="animals"', prefs.animals ? 'Tiere: an' : 'Tiere: aus')}${pick(prefs.self, 'id="self"', prefs.self ? 'Personen beschäftigen sich selbst: an' : 'Personen beschäftigen sich selbst: aus')}</div>`);
  dlg.classList.add('side');
  body.querySelectorAll<HTMLElement>('[data-do]').forEach((b) => { b.onclick = () => { dlg.close(); if (!scene.use(list.find((i) => i.id === b.dataset.do)!)) bubble('Da finde ich keinen Weg hin.'); }; });
  type Folk = { figure: Record<string, unknown>; family?: Record<string, unknown>[] };
  const change = (f: (j: Folk) => void, active = scene.crew.active) => { const j = raw0() as unknown as Folk, y = dlg.scrollTop; f(j); const bad = adopt(j as never); if (bad.length) { bubble(bad[0].text); return; } scene.select(active); lifeDialog(); dlg.scrollTop = y; };
  for (const key of ['kind', 'hair'] as const) body.querySelectorAll<HTMLElement>(`[data-${key}]`).forEach((b) => { b.onclick = () => change((j) => { (scene.crew.active ? j.family![scene.crew.active - 1] : j.figure)[key] = b.dataset[key]; }); });
  body.querySelectorAll<HTMLElement>('[data-who]').forEach((b) => { b.onclick = () => { const y = dlg.scrollTop; scene.select(+b.dataset.who!); lifeDialog(); dlg.scrollTop = y; }; });
  const add = document.querySelector<HTMLElement>('#more-people'), less = document.querySelector<HTMLElement>('#less-people'), sow = document.querySelector<HTMLElement>('#sow');
  if (add) add.onclick = () => change((j) => { const n = folk.length; (j.family ??= []).push({ kind: ['man', 'girl', 'boy', 'woman', 'classic'].find((k) => !folk.some((f) => f.kind === k)) ?? 'man', hair: ['blond', 'black', 'red', 'grey', 'brown'][n % 5] }); }, folk.length);
  if (less) less.onclick = () => change((j) => { j.family!.splice(scene.crew.active - 1, 1); }, 0);
  if (sow) sow.onclick = () => { dlg.close(); if (!scene.sow()) bubble('Hier ist kein Platz mehr für Blumen.'); };
  body.querySelectorAll<HTMLElement>('[data-wx]').forEach((b) => { b.onclick = () => { prefs.weather = b.dataset.wx!; applyPrefs(); lifeDialog(); }; });
  body.querySelectorAll<HTMLElement>('[data-snow]').forEach((b) => { b.onclick = () => { prefs.snow = b.dataset.snow as typeof prefs.snow; applyPrefs(); lifeDialog(); }; });
  body.querySelectorAll<HTMLElement>('[data-season]').forEach((b) => { b.onclick = () => { prefs.season = b.dataset.season as typeof prefs.season; applyPrefs(); lifeDialog(); }; });
  $('#animals').onclick = () => { prefs.animals = !prefs.animals; applyPrefs(); lifeDialog(); }; $('#self').onclick = () => { prefs.self = !prefs.self; applyPrefs(); lifeDialog(); };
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
$('#perf').onclick = () => { open(`<h2>LEISTUNG MESSEN</h2><p>Der Prototyp zeichnet ${SECONDS} Sekunden lang so schnell der Bildschirm es zulässt, dreht dabei das Haus viermal und lässt die Figur laufen. Miss auf dem Gerät, das an der Wand hängen soll.</p><div class="row"><button class="btn main" id="start">Messung starten</button></div>`); $('#start').onclick = () => { dlg.close(); startBench(); }; };
function startBench() { const n = performance.now(); bench = { t0: n, last: 0, gaps: [], cpu: [], turned: 0 }; $('#stats').hidden = false; }
export interface Outcome { fps: number; p95: number; slow: number; js: number; js95: number; frames: number; low: string; css: string; dpr: number; draws: number; tris: number; gpu: string; build: number }
function endBench(b: Bench): Outcome {
  const s = (a: number[]) => [...a].sort((x, y) => x - y), g = s(b.gaps), c = s(b.cpu), q = (a: number[], p: number) => a[Math.min(a.length - 1, Math.floor(a.length * p))] ?? 0, gl = scene.r.gl, ext = gl.getExtension('WEBGL_debug_renderer_info');
  return { fps: (b.gaps.length * 1000) / b.gaps.reduce((x, y) => x + y, 0), p95: q(g, 0.95), slow: g.filter((x) => x > 34).length, js: c.reduce((x, y) => x + y, 0) / c.length, js95: q(c, 0.95), frames: b.gaps.length, low: `${scene.cam.W} × ${scene.cam.H}`, css: `${view.clientWidth} × ${view.clientHeight}`, dpr: devicePixelRatio, draws: scene.r.draws, tris: Math.round(scene.r.tris), gpu: String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER)), build: scene.buildMs };
}
function benchDialog(o: Outcome) {
  const verdict = o.fps >= 50 ? 'Flüssig.' : o.fps >= 28 ? 'Ordentlich, Bewegungen sind gut zu verfolgen.' : 'Ruckelig. Für die Wand wäre auf diesem Gerät mehr Optimierung nötig.', soft = /swiftshader|llvmpipe|software/i.test(o.gpu);
  const rows: [string, string][] = [['Bilder je Sekunde', nf(o.fps, 1)], ['95 % der Bilder schneller als', nf(o.p95, 1) + ' ms'], ['Bilder über 34 ms', `${o.slow} von ${o.frames}`], ['Rechenzeit im Skript je Bild', `${nf(o.js, 2)} ms (95 %: ${nf(o.js95, 2)} ms)`], ['Haus aufbauen', nf(o.build) + ' ms'], ['Gezeichnete Auflösung', o.low], ['Fläche auf dem Schirm', `${o.css}, Pixeldichte ${nf(o.dpr, 2)}`], ['Zeichenaufrufe / Dreiecke', `${o.draws} / ${nf(o.tris)}`], ['Grafik', o.gpu]];
  open(`<h2>MESSERGEBNIS</h2><p>${soft ? 'Hier zeichnet der Prozessor statt einer Grafikeinheit. Das Ergebnis sagt nichts über ein Tablet aus.' : verdict}</p><table>${rows.map(([a, b]) => `<tr><td>${a}</td><td class="n">${esc(b)}</td></tr>`).join('')}</table><div class="row"><button class="btn main" id="cp">Ergebnis kopieren</button></div>`);
  $('#cp').onclick = (e) => copy(rows.map((r) => r.join(': ')).join('\n') + '\nBrowser: ' + navigator.userAgent, e.target as HTMLElement);
}

/* ---------- Ablauf ---------- */
new ResizeObserver(() => { scene.resize(view.clientWidth, view.clientHeight, devicePixelRatio || 1); }).observe(view);
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; }); canvas.addEventListener('webglcontextrestored', () => { lost = false; scene.restore(); });
let lost = false, last = 0, drawn = 0;
function step(now: number, dt: number) {
  const k = keyDir(); scene.frame(dt, now / 1000, k);
  canvas.style.width = scene.cam.W * scene.K + 'px'; canvas.style.height = scene.cam.H * scene.K + 'px'; placeSigns(); placeBubble();
}
function loop(now: number) {
  requestAnimationFrame(loop); if (lost) return;
  if (bench) {
    const b = bench; if (b.last) b.gaps.push(now - b.last); b.last = now; const t = (performance.now() - b.t0) / 1000;
    if (Math.floor(t / (SECONDS / 4)) > b.turned) { b.turned++; scene.rotate(1); } if (!scene.fig.legs.length && !scene.fig.stair) wander();
    step(now, Math.min(0.1, (now - (last || now)) / 1000)); last = now; b.cpu.push(scene.cpu); $('#stats').textContent = `Messung läuft … ${Math.max(0, Math.ceil(SECONDS - t))} s`;
    if (t > SECONDS) { bench = null; $('#stats').hidden = true; const o = endBench(b); (window as unknown as { result: Outcome }).result = o; benchDialog(o); } return;
  }
  // Ruhebild: nur etwa 9 Bilder je Sekunde für Ventilator, Wolken und Sterne, das schont das Tablet
  const busy = keys.size > 0 || scene.busy() || !$('#bubble').hidden;
  if (!busy && (still ? !scene.crew.people.some((p) => p.acts.busy) || now - drawn < 200 : now - drawn < scene.pace())) { last = now; return; }
  step(now, Math.min(0.1, (now - (last || now)) / 1000)); last = now; drawn = now;
}
function wander() { const m = scene.m, k = Math.floor(performance.now()) % 997; for (let i = 0; i < 40; i++) { const l = (k + i) % m.levels.length, r = m.levels[l].level.rooms[(k * 7 + i * 3) % m.levels[l].level.rooms.length], c = r.outline.reduce((s, p) => [s[0] + p[0] / r.outline.length, s[1] + p[1] / r.outline.length], [0, 0]) as P2; if (scene.fig.goTo(l, c)) return; } }

const start = check(SAMPLE); if (!start.house) throw new Error(forAI(start.messages));
scene.resize(view.clientWidth, view.clientHeight, devicePixelRatio || 1); applyPrefs();
const store = kept(), near2 = beside(); let failed: Result | null = null; seen = store?.file ?? '';
// Die Datei neben der HTML gewinnt, wenn sie neu ist und im Browser nichts Ungesichertes liegt
const fresh = near2 !== null && (!store || (mark(near2) !== seen && !store.unsaved)), own: Kept | null = fresh ? { text: near2!, unsaved: false } : store; if (fresh) seen = mark(near2!);
if (own) try { const r = check(own.text); if (r.house) { use(own.text, r, true); step(performance.now(), 0); mine = true; unsaved = own.unsaved; if (fresh) remember(false); } else failed = r; } catch (e) { failed = { messages: [{ kind: 'error', path: 'Prototyp', text: 'Beim Aufbau des gemerkten Hauses ist etwas schiefgegangen: ' + (e as Error).message, hint: 'Das ist ein Fehler im Prototyp. Dein Haus bleibt gemerkt.' }] }; }
if (!mine) use(SAMPLE, start, true);
requestAnimationFrame(loop); drawBoard();
if (new Date().getHours() < 4) secret((s) => { s.night = true; });
setInterval(() => { if (live.on && document.visibilityState === 'visible') twin.check(); }, 6 * 36e5);
void connect();
if (failed) { loadDialog(failed, own!.text); $('#body h3').textContent = '✖ Dein gemerktes Haus ließ sich nicht öffnen. Es bleibt gemerkt, zu sehen ist das Beispielhaus.'; }
// Zugriff für die automatischen Tests
Object.assign(window as unknown as Record<string, unknown>, { proto: { scene, live, check, tryLoad, sample: () => SAMPLE, startBench, get current() { return current; } } });
