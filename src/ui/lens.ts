/* Fenster zum angeklickten Schild: Steuerung (Warmwasser, Heizung, Lüftung) und Statistik */
import { D, H, mode, sel, home, filterOverdue, type Point, type Profile } from '../state';
import { $, stateName, esc, nf } from '../format';
import { L, locale } from '../i18n';
import { carName, has } from '../config/features';
import { canSwitch, changeMode, changeSpeed, changeTemp, message, setFanPower, setProfile, setUnlocked, setVentPause, shownSpeed, shownTarget, unlocked, type Target } from '../data/control';
import { theme } from './theme';
import { showChart } from './charts';
import { openMachine } from './machine';
import { openCurve } from './curve';
import { fmtTemp, tempValue, units } from '../units';

type Def = { title: string; get?: (p: Point) => number | null; unit?: string; dec?: number; zero?: boolean; control?: Target | 'vent' };

const kw = (f: (p: Point) => number | null) => (p: Point) => { const v = f(p); return v === null ? null : v / 1000; };
const PANELS: Record<string, Def> = {
  temp: { title: L.lens.outside, get: (p) => p.tout, unit: '°C', dec: 1, zero: false },
  pv: { title: L.lens.pv, get: kw((p) => p.pv), unit: 'kW', dec: 1 },
  grid: { title: L.lens.grid, get: kw((p) => p.imp - p.exp), unit: 'kW', dec: 1 },
  batt: { title: L.lens.batt, get: (p) => p.soc, unit: '%' },
  home: { title: L.lens.house, get: kw(home), unit: 'kW', dec: 1 },
  wp: { title: L.lens.heatpump, get: kw((p) => p.wp), unit: 'kW', dec: 1 },
  car: { title: '', get: (p) => p.carSoc, unit: '%' },
  dhw: { title: L.lens.water, get: (p) => p.dhw, unit: '°C', zero: false, control: 'water' },
  room: { title: L.lens.heating, get: (p) => p.room, unit: '°C', dec: 1, zero: false, control: 'heat' },
  vent: { title: L.lens.vent, control: 'vent' },
};

let lastControls = '';

const lockRow = () => {
  const lock = mode !== 'live'
    ? `<span>${L.lens.sample}</span>`
    : unlocked
      ? `<span class="open">${L.lens.unlocked}</span><button data-act="lock">${L.lens.lock}</button>`
      : `<span>${L.lens.locked}</span><button data-act="unlock">${L.lens.unlock}</button>`;
  return `<div class="lock">${lock}</div><p class="msg" role="status">${esc(message)}</p>`;
};
function thermoControls(t: Target) {
  const th = D[t], target = shownTarget(t), off = canSwitch() ? '' : 'disabled';
  const dec = th.step < 1 ? 1 : 0;
  return `<div class="thermo">
      <div class="now"><small>${L.lens.current}</small><b>${th.current === null ? '–' : nf(tempValue(th.current), 1)} ${units.temp}</b></div>
      <div class="set"><small>${L.lens.target}</small>
        <button data-act="down" ${off} aria-label="${L.lens.lower}">−</button>
        <b>${target === null ? '–' : nf(tempValue(target), dec)} ${units.temp}</b>
        <button data-act="up" ${off} aria-label="${L.lens.raise}">+</button>
      </div>
    </div>
    <div class="modes">${th.modes.map((m) => `<button data-mode="${esc(m)}" class="${m === th.mode ? 'on' : ''}" ${off}>${esc(stateName(m))}</button>`).join('')}</div>
    ` + lockRow();
}

const PROFILES: Profile[] = ['home', 'away', 'boost'];
function ventControls() {
  const v = D.vent, off = canSwitch() ? '' : 'disabled', T = L.lens;
  const speeds = PROFILES.filter((p) => v.speeds[p] !== null).map((p) => {
    const value = shownSpeed(p), name = T.profiles[p];
    return `<div class="speed ${v.on && v.profile.toLowerCase() === p ? 'on' : ''}"><span>${name}</span>
      <button data-speed="${p}" data-dir="-1" ${off} aria-label="${T.slower(name)}">−</button>
      <i><u style="width:${value ?? 0}%"></u></i><b>${value === null ? '–' : nf(value) + ' %'}</b>
      <button data-speed="${p}" data-dir="1" ${off} aria-label="${T.faster(name)}">+</button></div>`;
  }).join('');
  const auto = v.paused === null ? '' : `<div class="auto"><span>${v.paused
      ? T.autoPaused
      : `${T.autoHolds} <b>${v.autoTarget === null ? '–' : nf(v.autoTarget) + ' %'}</b>${v.autoMode ? ` · ${esc(v.autoMode)}` : ''}`}</span>
    <button data-act="${v.paused ? 'resume' : 'pause'}" ${off}>${v.paused ? T.resume : T.pause}</button></div>`;
  const due = v.filterDue ? new Date(v.filterDue).toLocaleDateString(locale) : null;
  const pair = (label: string, a: number | null, b: number | null) => (a === null && b === null ? '' : `<div><dt>${label}</dt><dd>${fmtTemp(a)} → ${fmtTemp(b)}</dd></div>`);
  return `<div class="modes">${v.profiles.map((m) => `<button data-profile="${esc(m)}" class="${v.on && m === v.profile ? 'on' : ''}" ${off}>${esc(stateName(m))}</button>`).join('')}
      <button data-act="${v.on ? 'fanoff' : 'fanon'}" class="power" ${off}>${v.on ? T.switchOff : T.switchOn}</button></div>
    ${speeds ? `<h3>${T.speedPerProfile}</h3>${speeds}` : ''}${auto}
    <dl class="air">
      ${pair(T.fresh, v.tOutdoor, v.tSupply)}
      ${pair(T.exhaust, v.tExtract, v.tExhaust)}
      ${v.co2 === null && v.hum === null ? '' : `<div><dt>${T.co2hum}</dt><dd>${v.co2 === null ? '–' : nf(v.co2) + ' ppm'} · ${v.hum === null ? '–' : nf(v.hum) + ' %'}</dd></div>`}
      ${v.rpm === null ? '' : `<div><dt>${T.fan}</dt><dd>${T.rpm(nf(v.rpm))}</dd></div>`}
      ${due ? `<div class="${filterOverdue() ? 'warn' : ''}"><dt>${filterOverdue() ? T.filterSince : T.filterNext}</dt><dd>${due}</dd></div>` : ''}
    </dl>` + lockRow();
}
export function renderLens() {
  const box = $('#lens'), def = sel ? PANELS[sel] : undefined;
  box.style.display = def ? 'block' : 'none';
  if (!def || !sel) return;
  $('#lensTitle').textContent = sel === 'car' ? L.lens.car(carName()) : def.title;

  const ctrl = $('#ctrl'), html = mode === 'past' ? '' : def.control === 'vent' ? ventControls() : def.control ? thermoControls(def.control) : '';
  if (html !== lastControls) { ctrl.innerHTML = html; lastControls = html; }
  const extra = $('#lensNote');
  ctrl.dataset.target = def.control || '';

  const temperature = def.unit === '°C';
  const data = def.get
    ? D.pts.map((p) => [p.h, temperature ? tempValue(def.get!(p)) : def.get!(p)] as [number, number | null]).filter((d): d is [number, number] => d[1] !== null)
    : [];
  const el = $('#chart'), hasChart = data.length > 1;
  el.style.display = hasChart ? 'block' : 'none';
  const open = sel === 'wp' && has('machine') ? `<button class="open-btn" data-open="machine">${L.lens.openMachine}</button>`
    : sel === 'room' && has('curve') ? `<button class="open-btn" data-open="curve">${L.lens.openCurve}</button>` : '';
  const note = open || (hasChart || def.control === 'vent' ? '' : L.lens.noHistory);
  if (extra.innerHTML !== note) extra.innerHTML = note;
  if (hasChart)
    showChart(el, {
      data, color: theme.series[sel as keyof typeof theme.series], unit: temperature ? units.temp : def.unit!, decimals: def.dec ?? 0,
      from: D.from, to: D.to, cursor: H, zero: def.zero !== false,
    });
}

export function bindLens(close: () => void) {
  $('#lens .x').addEventListener('click', close);
  $('#lensNote').addEventListener('click', (e) => {
    const to = (e.target as Element).closest<HTMLElement>('[data-open]')?.dataset.open;
    if (to === 'machine') openMachine();
    if (to === 'curve') openCurve();
  });
  $('#ctrl').addEventListener('click', (e) => {
    const button = (e.target as Element).closest('button'), target = $('#ctrl').dataset.target;
    if (!button || !target) return;
    const { act, mode: value, profile, speed, dir } = button.dataset;
    if (act === 'unlock') { setUnlocked(true); return; }
    if (act === 'lock') { setUnlocked(false); return; }
    if (target === 'vent') {
      if (profile) setProfile(profile);
      if (speed) changeSpeed(speed as Profile, dir === '1' ? 1 : -1);
      if (act === 'fanon' || act === 'fanoff') setFanPower(act === 'fanon');
      if (act === 'pause' || act === 'resume') setVentPause(act === 'pause');
      return;
    }
    const t = target as Target;
    if (act === 'up') changeTemp(t, 1);
    if (act === 'down') changeTemp(t, -1);
    if (value) changeMode(t, value);
  });
}
