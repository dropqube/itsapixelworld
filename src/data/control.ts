/* Steuerung von Warmwasser, Heizung und Lüftung.
   Im Live-Modus gesperrt, bis man entsperrt; sonst reiner Probemodus ohne Schaltvorgang. */
import { E, type EntityKey } from '../entities';
import { L } from '../i18n';
import { D, mode, type Profile } from '../state';
import { stateName } from '../format';
import { callService, rawState } from './live';
import { ext, manual, type Curve, type Lamp } from './extras';
import { tempValue, toC, units } from '../units';

export type Target = 'water' | 'heat';
const RELOCK_MS = 120_000, SEND_DELAY = 900, CONFIRM_MS = 6000, SPEED_STEP = 5;
const SPEED_ENTITY: Record<Profile, EntityKey> = { home: 'ventHome', away: 'ventAway', boost: 'ventBoost' };

export let unlocked = false;
export let message = '';
let changed = () => {};
let relock: number | undefined;
/** eigene, noch unbestätigte Werte: 'water', 'heat' oder ein Lüftungsprofil */
const pending: Partial<Record<Target | Profile, number>> = {};
const timers: Partial<Record<Target | Profile, number>> = {};
/** noch nicht abgeschickte Wünsche */
const waiting: Partial<Record<Target | Profile, () => Promise<void>>> = {};
/** Aufträge, deren Antwort noch aussteht */
const busy = new Set<Promise<boolean>>();
function track(p: Promise<boolean>) { busy.add(p); void p.finally(() => busy.delete(p)); return p; }
/** Bevor das Fenster verschwindet (3D-Version): Wartendes sofort senden und alle Antworten abwarten. Liefert die Fehlermeldung oder nichts. */
export async function sendNow(): Promise<string> {
  for (const k of Object.keys(waiting) as (Target | Profile)[]) { window.clearTimeout(timers[k]); void waiting[k]!(); }
  let failed = '';
  while (busy.size) if ((await Promise.all(busy)).includes(false)) failed = message;
  return failed;
}

export const onControlChange = (fn: () => void) => { changed = fn; };
export const canSwitch = () => mode !== 'live' || unlocked;
/** angezeigte Zieltemperatur: eigene, noch unbestätigte Wahl hat Vorrang */
export const shownTarget = (t: Target) => pending[t] ?? D[t].target;
export const shownSpeed = (p: Profile) => pending[p] ?? D.vent.speeds[p];

export function setUnlocked(v: boolean) {
  unlocked = v;
  window.clearTimeout(relock);
  if (v) relock = window.setTimeout(() => setUnlocked(false), RELOCK_MS);
  else reset();
  changed();
}
export function reset() {
  for (const k of Object.keys(timers) as (Target | Profile)[]) window.clearTimeout(timers[k]);
  for (const k of Object.keys(pending) as (Target | Profile)[]) delete pending[k];
  for (const k of Object.keys(waiting) as (Target | Profile)[]) delete waiting[k];
  message = '';
}
function keepOpen() { if (unlocked) setUnlocked(true); }

const send = (...job: Parameters<typeof sendOne>) => track(sendOne(...job));
async function sendOne(domain: string, service: string, data: object, entity: EntityKey, done: string = L.control.sent) {
  try {
    await callService(domain, service, data, E[entity]);
    message = done;
    changed();
    return true;
  } catch (err) {
    message = L.control.failed((err as { message?: string }).message || L.control.unknown);
    changed();
    return false;
  }
}

/** erst senden, wenn man nicht mehr weiterklickt */
function sendLater(key: Target | Profile, value: number, run: () => Promise<boolean>) {
  keepOpen();
  pending[key] = value;
  message = L.control.soon;
  window.clearTimeout(timers[key]);
  const go = async () => {
    delete waiting[key];
    const ok = await run();
    // inzwischen weitergeklickt: der neuere Auftrag behält seinen Zeitgeber, sonst ließe er sich nicht mehr sperren
    if (timers[key] !== mine) return;
    if (!ok) delete pending[key];
    timers[key] = window.setTimeout(() => { delete pending[key]; changed(); }, CONFIRM_MS);
    changed();
  };
  waiting[key] = go;
  const mine = timers[key] = window.setTimeout(go, SEND_DELAY);
  changed();
}

export function changeTemp(t: Target, direction: -1 | 1) {
  const th = D[t], from = shownTarget(t);
  if (!canSwitch() || from === null) return;
  // Schrittweite und gesendeter Wert gelten in der Einheit von Home Assistant
  const round = (v: number) => Math.round(v * 100) / 100, now = round(tempValue(from));
  const next = round(Math.min(tempValue(th.max), Math.max(tempValue(th.min), Math.round((now + direction * th.step) / th.step) * th.step)));
  if (next === now) return;
  const celsius = toC(next, units.temp);
  if (mode !== 'live') { th.target = celsius; changed(); return; }
  sendLater(t, celsius, () => send(t === 'water' ? 'water_heater' : 'climate', 'set_temperature', { temperature: next }, t));
}

export function changeMode(t: Target, value: string) {
  if (!canSwitch() || !D[t].modes.includes(value) || D[t].mode === value) return;
  if (mode !== 'live') { D[t].mode = value; changed(); return; }
  keepOpen();
  message = L.control.sending;
  changed();
  return t === 'water'
    ? send('water_heater', 'set_operation_mode', { operation_mode: value }, t)
    : send('climate', 'set_hvac_mode', { hvac_mode: value }, t);
}

/* ---------- Lüftung ---------- */
const running = () => { const v = D.vent; v.speed = v.on ? v.speeds[v.profile as Profile] ?? v.speed : 0; };

export function changeSpeed(p: Profile, direction: -1 | 1) {
  const from = shownSpeed(p);
  if (!canSwitch() || from === null) return;
  const next = Math.min(100, Math.max(1, from + direction * SPEED_STEP));
  if (next === from) return;
  if (mode !== 'live') { D.vent.speeds[p] = next; running(); changed(); return; }
  const v = D.vent;
  // die Automatik des Hauses führt das Profil „Zuhause“ nach
  const done = p === 'home' && v.paused === false && v.autoTarget !== null && v.autoTarget !== next
    ? L.control.autoOverrides(v.autoTarget)
    : L.control.sent;
  sendLater(p, next, () => send('number', 'set_value', { value: next }, SPEED_ENTITY[p], done));
}

export function setProfile(value: string) {
  const v = D.vent;
  if (!canSwitch() || !v.profiles.includes(value) || (v.on && v.profile === value)) return;
  if (mode !== 'live') { v.profile = value; v.on = true; running(); changed(); return; }
  keepOpen();
  message = L.control.profileSending(stateName(value));
  changed();
  return send('fan', 'set_preset_mode', { preset_mode: value }, 'fan');
}

export function setFanPower(on: boolean) {
  if (!canSwitch() || D.vent.on === on) return;
  if (mode !== 'live') { D.vent.on = on; running(); changed(); return; }
  keepOpen();
  message = L.control.sending;
  changed();
  return send('fan', on ? 'turn_on' : 'turn_off', {}, 'fan');
}

/* ---------- Heizkurve und Lampen ---------- */
const CURVE_ENTITY: Record<keyof Curve, EntityKey> = { cold: 'kCold', warm: 'kWarm', vCold: 'kVlCold', vWarm: 'kVlWarm' };

/** schreibt nur die Werte, die sich geändert haben */
export const applyCurve = (next: Curve) => track(writeCurve(next));
async function writeCurve(next: Curve) {
  const now = ext().curve;
  if (!canSwitch() || !now) return false;
  if (mode !== 'live') { D.extras.curve = { ...next }; message = L.control.appliedSample; changed(); return true; }
  keepOpen();
  for (const k of Object.keys(CURVE_ENTITY) as (keyof Curve)[]) {
    if (Math.abs(next[k] - now[k]) < 0.05) continue;
    // in der Einheit der number-Entität senden
    const own = (rawState(E[CURVE_ENTITY[k]])?.attributes as { unit_of_measurement?: string } | undefined)?.unit_of_measurement ?? units.temp;
    const value = Math.round((own === '°F' ? next[k] * 1.8 + 32 : next[k]) * 10) / 10;
    if (!(await send('number', 'set_value', { value }, CURVE_ENTITY[k]))) return false;
  }
  message = L.control.curveSent;
  changed();
  return true;
}

const LAMP_ENTITY = { wardrobe: 'lampWardrobe', socket: 'lampSocket' } as const;
export const lampName = (lamp: Lamp) =>
  (mode === 'live' && (rawState(E[LAMP_ENTITY[lamp]])?.attributes.friendly_name as string)) || (lamp === 'wardrobe' ? L.control.lampWardrobe : L.control.lampSocket);

/** Lampen schalten direkt: harmlos und mit einem Klick rückgängig */
export async function toggleLamp(lamp: Lamp): Promise<string> {
  const on = ext()[lamp], name = lampName(lamp), now = on ? L.common.off : L.common.on;
  if (mode !== 'live') { manual[lamp] = !on; changed(); return L.control.lampSample(name, now); }
  if (on === null) return L.control.lampGone(name);
  const ok = await send('homeassistant', 'toggle', {}, LAMP_ENTITY[lamp]);
  return ok ? L.control.lamp(name, now) : `${name}: ${message}`;
}

export function setVentPause(paused: boolean) {
  if (!canSwitch() || D.vent.paused === null || D.vent.paused === paused) return;
  if (mode !== 'live') { D.vent.paused = paused; changed(); return; }
  keepOpen();
  message = L.control.sending;
  changed();
  return send('homeassistant', paused ? 'turn_on' : 'turn_off', {}, 'ventPause');
}
