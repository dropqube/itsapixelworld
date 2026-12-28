import './styles.css';
import './features.css';
import {
  D, H, mode, sel, playing, setData, setH, setModeName, setSel, setPlaying, setWxOverride, type Mode,
} from './state';
import { $, clockS, power } from './format';
import { L } from './i18n';
import { has } from './config/features';
import { E } from './entities';
import { isConfigured } from './config/store';
import { bindSetup, openSetup } from './ui/setup';
import { translatePage } from './ui/page';
import { real, demo } from './data/snapshot';
import { connectLive, disconnectLive, hasSession, hasStoredLogin, liveDataset, logout, onHomeAssistant, scope } from './data/live';
import { onControlChange, sendNow, setUnlocked, toggleLamp } from './data/control';
import { HW, HX, WW } from './scene/constants';
import { weather } from './scene/weather';
import { W, K, OY, cam, camT, still, setView } from './scene/view';
import { ch, control, goTo, pressDown, pressUp, relax, step, useLadder } from './scene/moves';
import { chooseByNumber, personAt } from './scene/household';
import { bark } from './scene/pet';
import { aimAt, onFind } from './scene/game';
import { bindCaretaker, checkHouse, openCaretaker } from './ui/caretaker';
import { loadSprites } from './scene/sprites';
import { hooks, redrawSigns, resize, startEngine, walkTo } from './scene/engine';
import { applyTheme } from './ui/theme';
import { SIGN, buildSigns, highlightNear, placeSigns, updateSigns } from './ui/signs';
import { updateHud } from './ui/hud';
import { bindLens, renderLens } from './ui/lens';
import { bindStats, openStats } from './ui/statistics';
import { bindMachine, openMachine, updateMachine } from './ui/machine';
import { bindCurve, openCurve, renderCurve } from './ui/curve';
import { bindWeather, openWeather } from './ui/weatherStation';
import { bindTrophies } from './ui/trophies';
import { reportReady, shelf } from './data/party';
import { bindBubble, hints, say, updateBubble } from './ui/bubble';
import { bindTestPanel, updateTestPanel } from './ui/testpanel';
import { deco, dryerOn, ext, fireworks, resetManual } from './data/extras';
import { openEntity } from './ui/entity';
import { hotspot } from './scene/living';
import { openTrophies } from './ui/trophies';
import { bindReport, openReport } from './ui/report';
import { bindCelebrate, refreshAchievements } from './ui/celebrate';
import { keepFresh } from './data/fresh';
import { embedded, runEmbed, tell, wish } from './ui/embed';
import { bindView3d } from './ui/view3d';
import { bindWall } from './ui/wall';
import { bindTimeTravel, updateTimeTravel } from './ui/timetravel';
import { pastDataset } from './data/past';
import { bindOutlook, openOutlook } from './ui/outlook';
import { refreshRoof } from './scene/roof';
import { CAT_GOAL, keepSecret, secrets } from './data/records';
import { isConnected } from './data/live';

const things = () => {
  const x = ext();
  return {
    fridge: x.fridgeW === null ? L.house.fridgeSilent : L.house.fridge(power(x.fridgeW)),
    dryer: x.dryerW === null ? L.house.dryerSilent : dryerOn() ? L.house.dryerRuns(power(x.dryerW)) : L.house.dryerOff,
    dish: x.dish === null ? L.house.dishSilent : x.dish === 'run'
      ? L.house.dishRunning + (x.dishProgress === null ? '' : L.house.dishPercent(x.dishProgress)) + (x.dishEnd === null ? '' : L.house.dishUntil(clockS(x.dishEnd)))
      : x.dish === 'done' ? L.house.dishDone : L.house.dishIdle,
  };
};
/** Hinweise und Geräte an die 3D-Seite, nur wenn sich etwas geändert hat */
let told = '';
function report3d() {
  if (embedded !== 'check' || mode !== 'live') return;
  const t = things(), facts = {
    hints: hints(), report: reportReady(), deco: deco() ?? '', fireworks: fireworks(), dryerOn: dryerOn(), dishOn: ext().dish === 'run',
    // nicht verknüpfte Geräte bleiben leer, dann sagt die Figur nichts dazu
    fridge: has('fridge') ? t.fridge : '', dryer: has('dryer') ? t.dryer : '', dish: has('dish') ? t.dish : '',
  };
  const key = JSON.stringify(facts);
  if (key !== told) { told = key; tell({ facts }); }
}

function update() {
  weather();
  // unsichtbarer Beobachter der 3D-Version: nichts zu zeichnen
  if (embedded === 'check') return report3d();
  updateSigns();
  updateHud();
  renderLens();
  redrawSigns();
  updateBubble();
  updateMachine();
  updateTestPanel();
  updateTimeTravel();
  refreshRoof();
}

/** Tageswerte nachladen (Ersparnis, Regal, Erfolge) und danach neu zeichnen */
const records = () => { checkHouse(); return refreshAchievements().then(() => { update(); if (embedded === 'check') tell({ shelf: [...shelf] }); }); };

/* ---------- Zeitreise ---------- */
let before: Mode = 'real';
async function travel(date: Date) {
  try {
    say(L.connect.travelling);
    const data = await pastDataset(date, D);
    if (mode !== 'past') before = mode;
    setModeName('past');
    setData(data);
    setH(0);
    setSel(null);
    setUnlocked(false);
    setPlaying(true);
    playLabel();
    setTab();
    keepSecret({ travel: true });
    update();
    records();
  } catch (err) {
    say((err as { message?: string }).message || L.connect.travelFailed);
  }
}
function comeBack() {
  if (before === 'live' && isConnected()) show('live');
  else offline(before === 'demo' ? 'demo' : 'real');
}

const playLabel = () => { $('#play').textContent = playing ? L.page.pause : L.page.play; };

function setTab() {
  document.querySelectorAll<HTMLElement>('#modes button[data-m]').forEach((b) => b.classList.toggle('on', b.dataset.m === mode));
  $('#logout').hidden = !hasStoredLogin();
}

function show(m: Mode) {
  setModeName(m);
  setData(m === 'demo' ? demo() : m === 'live' ? liveDataset() : real());
  setH(D.now);
  setSel(null);
  setPlaying(false);
  resetManual();
  setUnlocked(false);
  playLabel();
  setTab();
  update();
  records();
}
const offline = (m: Mode) => { disconnectLive(); show(m); };

async function goLive(url?: string, token?: string) {
  await connectLive({
    url,
    token,
    onData: () => {
      if (mode !== 'live') return;
      const following = H >= D.to - 0.05;
      setData(liveDataset());
      if (following) setH(D.now);
      update();
    },
    onStatus: (ok) => {
      if (mode !== 'live') return;
      if (!ok) { setUnlocked(false); $('#say').textContent = L.connect.lost; }
    },
  });
  show('live');
  if (scope.moved) say(L.setup.moved);
  // beim ersten Verbinden gleich zur Einrichtung
  if (!isConfigured() && !embedded) openSetup();
}

// erst eigene Grafiken laden, dann bedienbar werden – sonst überholt ein früher Klick den Start
await loadSprites();

/* ---------- Bedienung ---------- */
const dialog = $<HTMLDialogElement>('#dlg'), url = $<HTMLInputElement>('#url'), token = $<HTMLInputElement>('#token');

function openDialog(error = '') {
  url.value = onHomeAssistant ? location.origin : localStorage.getItem('ipwUrl') || 'http://homeassistant.local:8123';
  $('#err').textContent = error;
  if (!dialog.open) dialog.showModal();
}

/** Zugang mit Token: nur im Arbeitsspeicher, gilt bis zum Neuladen der Seite */
let tokenLogin: { url: string; token: string } | null = null;
let connecting = false;

/** ohne Rückfrage verbinden, soweit möglich */
async function reconnect() {
  if (connecting) return;
  connecting = true;
  $('#say').textContent = L.connect.connecting;
  try {
    if (tokenLogin) await goLive(tokenLogin.url, tokenLogin.token);
    // auf dem HA-Server: gespeicherte Anmeldung nutzen, beim ersten Mal zum HA-Login weiterleiten
    else await goLive(onHomeAssistant ? location.origin : undefined);
  } catch (err) {
    tokenLogin = null;
    update();
    if (!embedded) openDialog((err as Error).message);
  } finally {
    connecting = false;
  }
}

$('#modes').addEventListener('click', (e) => {
  const m = (e.target as HTMLElement).dataset.m as Mode | undefined;
  if (!m) return;
  if (m !== 'live') return offline(m);
  if (mode === 'live') return;
  if (tokenLogin || hasStoredLogin() || onHomeAssistant) reconnect();
  else openDialog();
});
$('#logout').addEventListener('click', async () => { tokenLogin = null; await logout(); show('real'); });

$('#form').addEventListener('submit', async (e) => {
  if (((e as SubmitEvent).submitter as HTMLButtonElement).value !== 'ok') return;
  e.preventDefault();
  $('#err').textContent = L.connect.connecting;
  localStorage.setItem('ipwUrl', url.value.trim());
  try {
    const address = url.value.trim(), secret = token.value.trim();
    await goLive(address, secret || undefined);
    tokenLogin = secret ? { url: address, token: secret } : null;
    token.value = '';
    dialog.close();
  } catch (err) {
    $('#err').textContent = (err as Error).message;
  }
});

$('#wxsel').addEventListener('change', (e) => { setWxOverride((e.target as HTMLSelectElement).value); update(); });
$('#play').addEventListener('click', () => {
  setPlaying(!playing);
  if (playing && H > D.to - 0.6) setH(D.from);
  playLabel();
});

const timelineEl = $<SVGSVGElement>('#tl');
function scrub(e: PointerEvent) {
  const box = timelineEl.getBoundingClientRect();
  setH(D.from + Math.max(0, Math.min(1, (e.clientX - box.left - 8) / (box.width - 16))) * (D.to - D.from));
  setPlaying(false);
  playLabel();
  update();
}
timelineEl.addEventListener('pointerdown', (e) => { timelineEl.setPointerCapture(e.pointerId); scrub(e); });
timelineEl.addEventListener('pointermove', (e) => { if (e.buttons) scrub(e); });

const view = $('#view');
let drag: { x: number; cam: number; moved: boolean } | null = null;
/** die Katze streicheln – zählt heimlich mit */
function pet() {
  const count = secrets().cat + 1;
  keepSecret({ cat: count });
  say(count % 3 === 0 ? L.house.purr : L.house.meow);
  if (count === CAT_GOAL) refreshAchievements();
}

/** anklickbare Dinge in der Szene */
function use(spot: string) {
  if (spot === 'sofa' || spot === 'bed' || spot === 'bath' || spot === 'swing') { if (ch.present) relax(spot); }
  else if (spot === 'ladder') useLadder();
  else if (spot === 'tv') openStats();
  else if (spot === 'shelf') openTrophies();
  else if (spot === 'mailbox') { openReport(); update(); }
  else if (spot === 'cat') pet();
  else if (spot === 'dog') { bark(); say(L.house.woof); }
  else if (spot === 'heatpump') openMachine();
  else if (spot === 'sky' || spot === 'radar' || spot === 'beacon') openOutlook();
  else if (spot === 'wardrobe' || spot === 'socket') toggleLamp(spot).then((text) => { update(); say(text); });
  else if (spot === 'fridge' || spot === 'dryer' || spot === 'dish') say(things()[spot]);
}

view.addEventListener('pointerdown', (e) => {
  if ((e.target as Element).closest('.sign, #lens, #bubble, #test')) return;
  drag = { x: e.clientX, cam, moved: false };
  view.setPointerCapture(e.pointerId);
});
view.addEventListener('pointermove', (e) => {
  const box = view.getBoundingClientRect();
  const px = (e.clientX - box.left) / K + cam, py = (e.clientY - box.top) / K - OY;
  view.style.cursor = hotspot(px, py) || personAt(px, py) ? 'pointer' : '';
  setView({ mouse: still ? 0 : ((e.clientX - box.left) / box.width - 0.5) * 2 });
  if (drag && Math.abs(e.clientX - drag.x) > 5) {
    drag.moved = true;
    if (W < WW) {
      const x = Math.max(0, Math.min(WW - W, drag.cam - (e.clientX - drag.x) / K));
      setView({ camT: x, cam: x });
    }
  }
});
view.addEventListener('pointerup', (e) => {
  if (drag && !drag.moved) {
    const box = view.getBoundingClientRect();
    const x = (e.clientX - box.left) / K + cam, y = (e.clientY - box.top) / K - OY;
    const spot = hotspot(x, y);
    const item = aimAt(x, y);
    const person = personAt(x, y);
    if (person) control(person);
    else if (item !== null) walkTo(item);
    else if (spot) use(spot);
    // im Haus oben: über die Leiter ins Obergeschoss
    else goTo(x, x > HX + 14 && x < HX + HW - 14 && y > 206 && y < 296);
  }
  drag = null;
});
view.addEventListener('wheel', (e) => {
  if (W >= WW || (e.target as Element).closest('#lens')) return;
  e.preventDefault();
  setView({ camT: Math.max(0, Math.min(WW - W, camT + (e.deltaY + e.deltaX) / K)) });
}, { passive: false });

$('#signs').addEventListener('click', (e) => {
  const k = (e.target as Element).closest<HTMLElement>('[data-k]')?.dataset.k as keyof typeof SIGN | undefined;
  if (!k || k === 'bins') return;
  // die Außentemperatur öffnet die Wetterstation, sofern es eine gibt
  if (k === 'temp' && has('station')) { setSel(null); walkTo(SIGN[k][2]); update(); openWeather(); return; }
  if (k === 'temp' && !E.tout) { setSel(null); walkTo(SIGN[k][2]); update(); openOutlook(); return; }
  setSel(sel === k ? null : k);
  walkTo(SIGN[k][2]);
  update();
});

addEventListener('keydown', (e) => {
  if ((e.target as Element).matches('input, select') || (e.target as Element).closest('dialog')) return;
  const dir = ({ ArrowLeft: -1, a: -1, ArrowRight: 1, d: 1 } as Record<string, number>)[e.key];
  if (dir) { e.preventDefault(); step(dir); }
  if (['ArrowUp', 'w', ' '].includes(e.key) && !(e.target as Element).matches('button')) { e.preventDefault(); pressUp(); }
  if (['ArrowDown', 's'].includes(e.key)) { e.preventDefault(); pressDown(); }
  if (/^[1-6]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) chooseByNumber(Number(e.key));
  if (e.key === 'Escape') { setSel(null); update(); }
});
// Nicht nur beim Fenster: auch wenn die Kopfzeile umbricht, ändert sich die Höhe der Szene.
new ResizeObserver(() => { resize(); update(); }).observe($('#view'));

/* ---------- Start ---------- */
applyTheme();
translatePage();
buildSigns();
bindLens(() => { setSel(null); update(); });
bindStats();
bindMachine();
bindWeather();
bindOutlook();
bindCurve();
bindTrophies();
bindBubble();
onFind(say);
bindCaretaker();
bindTestPanel(update);
bindCelebrate();
bindReport();
if (!embedded) { bindWall(); bindView3d(); }
bindTimeTravel(() => (isConnected() ? new Date() : new Date(+D.base)), travel, comeBack);
bindSetup((languageChanged) => {
  // mit Token würde das Neuladen die Anmeldung verlieren
  if (languageChanged && !tokenLogin) { location.reload(); return; }
  // neu aufbauen: Beispieldaten bzw. Live-Werte mit der neuen Zuordnung
  if (mode === 'live') { setData(liveDataset()); setH(D.now); }
  setSel(null);
  update();
  records();
});
$('#setup-open').addEventListener('click', () => openSetup());
if (new Date().getHours() < 4) keepSecret({ night: true });
window.setInterval(() => { if (mode === 'live') records(); }, 600_000);
onControlChange(() => { updateSigns(); updateHud(); renderLens(); redrawSigns(); renderCurve(); updateMachine(); });
hooks.tick = update;
hooks.moved = highlightNear;
hooks.camera = placeSigns;
hooks.ended = playLabel;

setData(real());
setH(D.now);
setTab();
weather();
resize();
update();
if (!embedded) startEngine();
// neue Fassung auf dem Server? Nicht mitten in einem Fenster und nicht, wenn das Neuladen eine Token-Anmeldung verlöre
if (!embedded) keepFresh('version-2d.json', 'index.html', () => !document.querySelector('dialog[open]') && !connecting && (mode !== 'live' || hasStoredLogin()));
records();

// gespeicherte Anmeldung oder Rückkehr vom HA-Login: direkt live gehen
const started = hasSession() && !wish('demo') ? reconnect() : undefined;

/** das Fenster eines Schilds als Dialog, für die 3D-Version */
function openLens(sign: string) {
  const need = { temp: 'outdoor', pv: 'pv', grid: 'grid', batt: 'batt', home: 'house', wp: 'wp', car: 'car', dhw: 'tank', vent: 'vent' } as const;
  if (sign === 'room' ? !has('living') && !has('heat') : !(sign in need) || !has(need[sign as keyof typeof need])) return;
  const box = document.createElement('dialog');
  box.id = 'lensbox';
  box.append($('#lens'));
  document.body.append(box);
  box.showModal();
  $('#lens .x').addEventListener('click', () => box.close());
  box.addEventListener('close', () => { setSel(null); });
  setSel(sign);
  update();
}

/** Zeitreise der 3D-Version: ein Tag, ohne Verbindung nur auf Wunsch erfunden */
async function sendDay(wanted: string) {
  try {
    const [y, m, d] = wanted.split('-').map(Number);
    if (wanted !== 'summer' && wanted !== 'winter' && !isConnected() && !wish('demo')) throw new Error(L.connect.travelFailed);
    const day = wanted === 'summer' ? demo() : wanted === 'winter' ? real() : await pastDataset(new Date(y, m - 1, d), D);
    tell({ day: {
      label: day.stamp, base: +day.base, rise: day.rise, set: day.set, pts: day.pts, wx: Array.from({ length: 49 }, (_, i) => day.wx(i / 2)),
      sum: { pv: day.day.pv, imp: day.day.imp, exp: day.day.exp },
    } });
  } catch (err) {
    tell({ dayFailed: (err as { message?: string }).message || L.connect.travelFailed });
  }
}

// in der 3D-Version eingeblendet: nur das gewünschte Fenster zeigen
if (embedded) {
  await started;
  if (embedded === 'day') await sendDay(wish('date'));
  else await runEmbed({
    stats: openStats, trophies: openTrophies, machine: openMachine, weather: openWeather, outlook: openOutlook, report: openReport,
    care: openCaretaker, lens: () => openLens(wish('sign')), curve: openCurve, entity: () => openEntity(wish('entity'), wish('label')),
  }, sendNow);
  if (embedded === 'check') await records();
}
