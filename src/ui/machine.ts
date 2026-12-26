/* Maschinenraum: Pixel-Schnitt der Wärmepumpe mit Messwerten an Ort und Stelle */
import { D, H, at, mode } from '../state';
import { ext, type Machine } from '../data/extras';
import { $, nf, power } from '../format';
import { L } from '../i18n';
import { has } from '../config/features';
import { WX } from '../scene/weather';
import { PH, PW, drawPlant, type Phase, type PlantState } from '../scene/machineArt';
import { openCurve } from './curve';
import { deltaValue, flowValue, fmtTemp, tempValue, units } from '../units';

const t = (v: number | null | undefined) => fmtTemp(v);
const num = (v: number | null | undefined, unit: string, digits = 0) => (v === null || v === undefined ? '–' : nf(v, digits) + unit);

/** Messschilder: Mitte in Bildpunkten der Zeichnung */
const SIGNS: Record<keyof typeof L.machine.signs, [number, number]> = {
  air: [30, 40], coil: [33, 250], eev: [70, 160], comp: [126, 249], valve4: [150, 40], gas: [204, 46], liquid: [236, 244], hx: [248, 76], rod: [307, 80], phe: [310, 130], water: [310, 165], valve3: [361, 56], tank: [434, 152], floor: [434, 196],
};

const PHASES = L.machine.phases as unknown as Record<Phase, [string, string]>;

let forced: 'auto' | Phase = 'auto';
let state: PlantState;
let last = '';

function frameHtml() {
  const M = L.machine;
  const options = [['auto', M.asReported], ['heat', M.heat], ['dhw', M.dhw], ['defrost', M.defrost], ['cool', M.cool], ['off', M.standby]];
  return `<div class="dlg-head"><h2>${M.title}</h2><span id="m-state"></span>
      <label id="m-try">${M.try} <select>${options.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select></label>
      <button data-m="curve">${M.curve}</button><button data-m="close" class="close" aria-label="${L.common.close}">×</button></div>
    <div id="m-stage"><canvas width="${PW}" height="${PH}" role="img" aria-label="${M.alt}"></canvas>
      ${Object.entries(SIGNS).map(([k, [x, y]]) => `<div class="msign" id="ms-${k}" style="left:${(x / PW) * 100}%;top:${(y / PH) * 100}%"></div>`).join('')}</div>
    <p id="m-caption"></p>
    <div id="m-balance"></div>
    <div class="m-tiles" id="m-tiles"></div>
    <p class="hint">${M.hint}</p>`;
}

/** Was gerade passiert, aus den Meldungen der Anlage */
function read(m: Machine, watts: number | null) {
  const running = m.compressor ?? (watts ?? 0) > 80;
  const way = m.way ?? 'room';
  let phase: Phase = m.defrost ? 'defrost' : !running ? 'off' : m.cooling ? 'cool' : way === 'tank' ? 'dhw' : 'heat';
  if (mode !== 'live' && forced !== 'auto') phase = forced;
  const test = mode !== 'live' && forced !== 'auto';
  return {
    phase,
    compressor: test ? phase !== 'off' : running,
    pump: test ? phase !== 'off' : m.pump ?? running,
    way: test ? (phase === 'dhw' ? 'tank' : 'room') : way,
  } as const;
}

export function updateMachine() {
  const dlg = $<HTMLDialogElement>('#machine');
  if (!dlg.open) return;
  const m = ext().machine, p = at(H), now = read(m, p.wp);
  const air = m.air ?? p.tout, h = ((H % 24) + 24) % 24;
  state = {
    ...now, speed: Math.min(1, (m.hz ?? 30) / 90), backup: !!m.backup, booster: !!m.booster, tank: p.dhw,
    night: h < D.rise || h > D.set, rain: !!WX.rain, snow: !!WX.snow, cold: air !== null && air < 3,
  };
  const key = JSON.stringify([m, p.wp, p.tout, p.dhw, state]);
  if (key === last) return;
  last = key;

  const M = L.machine;
  const value: Record<keyof typeof SIGNS, string> = {
    air: t(air),
    coil: m.fanRpm === undefined || m.fanRpm === null ? M.fanUnknown : num(state.compressor && state.phase !== 'defrost' ? m.fanRpm : 0, M.rpm),
    eev: num(m.eev, M.steps),
    comp: `${num(state.compressor ? m.hz : 0, ' Hz')} · ${t(m.discharge)}`,
    valve4: state.phase === 'defrost' || state.phase === 'cool' ? M.switched : M.heating,
    gas: t(m.evaOut),
    liquid: t(m.evaIn),
    hx: m.phe !== null && m.ret !== null && state.pump ? `ΔT ${nf(deltaValue(m.phe - m.ret), 1)} ${units.temp === '°F' ? '°F' : 'K'}` : 'ΔT –',
    rod: state.backup ? M.rodOn : M.rodOff,
    phe: t(m.phe),
    water: `${t(m.ret)} · ${num(flowValue(state.pump ? m.litres : 0), ' ' + units.flow, 1)}${m.pumpPct === undefined || m.pumpPct === null ? '' : ` · ${nf(m.pumpPct)} %`}`,
    valve3: state.way === 'tank' ? M.toTank : M.toHeating,
    tank: t(p.dhw) + (state.booster ? M.booster : ''),
    floor: M.flow(t(m.flow)) + (m.target === undefined || m.target === null ? '' : M.setpoint(nf(tempValue(m.target)))),
  };
  for (const k of Object.keys(SIGNS) as (keyof typeof SIGNS)[]) $('#ms-' + k).innerHTML = `<small>${M.signs[k]}</small><b>${value[k]}</b>`;

  const [title, text] = PHASES[state.phase];
  $('#m-state').textContent = title;
  $('#m-caption').textContent = text;
  $('#m-try').hidden = mode === 'live';

  // Energiebilanz: Wärme aus Durchfluss × Spreizung, der Rest über dem Strom kommt aus der Luft
  const heat = state.phase === 'heat' || state.phase === 'dhw' ? ((m.litres ?? 0) * 4.18 * ((m.phe ?? 0) - (m.ret ?? 0))) / 60 : 0;
  const electric = (p.wp ?? 0) / 1000;
  const known = state.compressor && heat > 0.1 && electric > 0.05 && heat > electric;
  $('#m-balance').innerHTML = known
    ? `<div class="bar"><i class="el" style="flex:${electric}">${M.electric(nf(electric, 1))}</i><i class="env" style="flex:${heat - electric}">${M.ambient(nf(heat - electric, 1))}</i></div>
       <b>${M.result(nf(heat, 1))}</b><small>${M.computed}</small>`
    : '';

  const tile = (label: string, v: string, big = false) => `<div class="tile ${big ? 'big' : ''}"><span>${label}</span><b>${v}</b></div>`;
  $('#m-tiles').innerHTML = tile(M.copNow, nf(state.compressor ? m.cop : null, 1), true) + tile(M.copRecent, nf(m.copAvg, 1)) +
    tile(M.copToday, nf(m.copDay, 1)) + tile(M.power, power(p.wp)) + tile(M.starts, nf(m.starts)) + tile(M.defrosts, num(m.defrosts, ''));
  dlg.querySelector<HTMLElement>('[data-m="curve"]')!.hidden = !has('curve');
}

export function openMachine() {
  const dlg = $<HTMLDialogElement>('#machine');
  if (dlg.open || !has('machine')) return;
  last = '';
  dlg.showModal();
  updateMachine();
  const g = dlg.querySelector('canvas')!.getContext('2d')!;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const frame = (ms: number) => {
    if (!dlg.open) return;
    drawPlant(g, state, still ? 0 : ms / 1000);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

export function bindMachine() {
  const dlg = document.createElement('dialog');
  dlg.id = 'machine';
  dlg.className = 'wide';
  dlg.innerHTML = frameHtml();
  document.body.appendChild(dlg);
  dlg.addEventListener('click', (e) => {
    const action = (e.target as Element).closest<HTMLElement>('button')?.dataset.m;
    if (action === 'close') dlg.close();
    if (action === 'curve') { dlg.close(); openCurve(); }
  });
  dlg.querySelector('select')!.addEventListener('change', (e) => {
    forced = (e.target as HTMLSelectElement).value as typeof forced;
    updateMachine();
  });
}
