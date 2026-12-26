/* Heizkurve zum Ziehen. Gesendet wird erst mit „Übernehmen“, im Live-Modus nur entsperrt. */
import { H, at, mode } from '../state';
import { ext, type Curve } from '../data/extras';
import { $, nf } from '../format';
import { L } from '../i18n';
import { E } from '../entities';
import { rawState } from '../data/live';
import { applyCurve, canSwitch, message, setUnlocked, unlocked } from '../data/control';
import { tempValue, toC, units } from '../units';

/** Grenzen der vier Einstellwerte: was die number-Entität erlaubt, sonst übliche Werte */
const FALLBACK = { kCold: [-20, 5], kWarm: [10, 20], kVlCold: [17, 65], kVlWarm: [17, 65] };
const round = (v: number) => Math.round(v * 10) / 10;
/** angezeigter Wert, ohne die Reste der Umrechnung */
const shown = (celsius: number) => round(tempValue(celsius));
const convert = (c: Curve, f: (v: number) => number): Curve => ({ cold: f(c.cold), warm: f(c.warm), vCold: f(c.vCold), vWarm: f(c.vWarm) });
function limit(key: keyof typeof FALLBACK): number[] {
  const a = rawState(E[key])?.attributes as { min?: number; max?: number; unit_of_measurement?: string } | undefined;
  return FALLBACK[key].map((fallback, i) => {
    const own = i ? a?.max : a?.min;
    return typeof own === 'number' ? shown(toC(own, a?.unit_of_measurement ?? units.temp)) : shown(fallback);
  });
}
/** Ausschnitt und Rasterlinien je Einheit */
const scale = () => (units.temp === '°F'
  ? { x: [-8, 72], y: [59, 131], tx: [0, 10, 20, 30, 40, 50, 60, 70], ty: [70, 80, 90, 100, 110, 120, 130] }
  : { x: [-22, 22], y: [15, 55], tx: [-20, -15, -10, -5, 0, 5, 10, 15, 20], ty: [20, 25, 30, 35, 40, 45, 50, 55] });
let X = scale().x, Y = scale().y;
const W = 760, Hgt = 380, PL = 46, B = 30;
const px = (t: number) => PL + ((t - X[0]) / (X[1] - X[0])) * (W - PL - 10);
const py = (v: number) => Hgt - B - ((v - Y[0]) / (Y[1] - Y[0])) * (Hgt - B - 14);
const clamp = (v: number, [a, b]: number[]) => Math.max(a, Math.min(b, v));

/** eigene, noch nicht übernommene Kurve */
let draft: Curve | null = null;
let dragging: 'cold' | 'warm' | null = null;

/** Vorlauf bei einer Außentemperatur: zwischen den Punkten geradlinig, außerhalb konstant */
export function flowAt(c: Curve, t: number) {
  if (t <= c.cold) return c.vCold;
  if (t >= c.warm) return c.vWarm;
  return c.vCold + ((t - c.cold) / (c.warm - c.cold)) * (c.vWarm - c.vCold);
}
const path = (c: Curve) => `M${px(X[0])} ${py(c.vCold)} L${px(c.cold)} ${py(c.vCold)} L${px(c.warm)} ${py(c.vWarm)} L${px(X[1])} ${py(c.vWarm)}`;

export function renderCurve() {
  const dlg = $<HTMLDialogElement>('#curve');
  if (!dlg.open) return;
  const metric = ext().curve;
  if (!metric) {
    $('#k-body').innerHTML = `<p>${L.curve.gone}</p>`;
    return;
  }
  const real = convert(metric, shown), { tx, ty } = scale();
  X = scale().x;
  Y = scale().y;
  const c = draft || real;
  const changed = !!draft && (Object.keys(real) as (keyof Curve)[]).some((k) => real[k] !== draft![k]);
  const outside = at(H).tout, out = outside === null ? null : tempValue(outside);
  const grid = tx.map((t) => `<line class="grid" x1="${px(t)}" y1="${py(Y[1])}" x2="${px(t)}" y2="${py(Y[0])}"/><text x="${px(t)}" y="${Hgt - 10}">${t}°</text>`).join('') +
    ty.map((v) => `<line class="grid" x1="${PL}" y1="${py(v)}" x2="${W - 10}" y2="${py(v)}"/><text x="${PL - 8}" y="${py(v) + 4}" class="end">${v}°</text>`).join('');
  const handle = (k: 'cold' | 'warm', t: number, v: number) =>
    `<g class="handle" data-h="${k}" transform="translate(${px(t)} ${py(v)})"><circle r="18" class="hit"/><rect x="-7" y="-7" width="14" height="14"/><text y="-14">${t}° → ${v}°</text></g>`;
  const marker = out === null ? '' : `<line class="now" x1="${px(clamp(out, X))}" y1="${py(Y[1])}" x2="${px(clamp(out, X))}" y2="${py(Y[0])}"/>
      <rect class="nowdot" x="${px(clamp(out, X)) - 4}" y="${py(flowAt(c, out)) - 4}" width="8" height="8"/>`;

  const diff: string[] = [];
  if (changed) {
    if (real.cold !== c.cold || real.vCold !== c.vCold) diff.push(L.curve.coldPoint(`${real.cold}° → ${real.vCold}°`, `${c.cold}° → ${c.vCold}°`));
    if (real.warm !== c.warm || real.vWarm !== c.vWarm) diff.push(L.curve.mildPoint(`${real.warm}° → ${real.vWarm}°`, `${c.warm}° → ${c.vWarm}°`));
    if (out !== null) diff.push(L.curve.flowNow(nf(out, 1), nf(flowAt(real, out), 1), nf(flowAt(c, out), 1)));
    if (c.vCold < c.vWarm) diff.push(L.curve.inverted);
  }
  const lock = mode !== 'live'
    ? `<span>${L.lens.sample}</span>`
    : unlocked ? `<span class="open">${L.curve.unlocked}</span><button data-k="lock">${L.lens.lock}</button>` : `<span>${L.lens.locked}</span><button data-k="unlock">${L.lens.unlock}</button>`;

  $('#k-body').innerHTML = `<svg id="k-plot" viewBox="0 0 ${W} ${Hgt}">${grid}
      <text x="${W - 10}" y="${Hgt - B - 6}" class="end">${L.curve.outside}</text><text x="${PL + 6}" y="12" class="start">${L.curve.flow}</text>
      ${changed ? `<path class="old" d="${path(real)}"/>` : ''}<path class="curve" d="${path(c)}"/>${marker}
      ${handle('cold', c.cold, c.vCold)}${handle('warm', c.warm, c.vWarm)}</svg>
    <div class="k-diff">${changed ? diff.map((d) => `<div>${d}</div>`).join('') : `<div>${L.curve.drag}</div>`}</div>
    <div class="lock">${lock}<button data-k="reset" ${changed ? '' : 'disabled'}>${L.curve.discard}</button><button data-k="apply" class="primary" ${changed && canSwitch() ? '' : 'disabled'}>${L.curve.apply}</button></div>
    <p class="msg" role="status">${message}</p>`;
}

export function openCurve() {
  const dlg = $<HTMLDialogElement>('#curve');
  if (dlg.open) return;
  draft = null;
  dlg.showModal();
  renderCurve();
}

export function bindCurve() {
  const dlg = document.createElement('dialog');
  dlg.id = 'curve';
  dlg.className = 'wide';
  dlg.innerHTML = `<div class="dlg-head"><h2>${L.curve.title}</h2><button data-k="close" class="close" aria-label="${L.common.close}">×</button></div><div id="k-body"></div>`;
  document.body.appendChild(dlg);

  dlg.addEventListener('pointerdown', (e) => {
    const h = (e.target as Element).closest<SVGElement>('[data-h]');
    if (!h || !ext().curve) return;
    dragging = h.dataset.h as 'cold' | 'warm';
    draft = draft || convert(ext().curve!, shown);
    dlg.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  dlg.addEventListener('pointermove', (e) => {
    if (!dragging || !draft) return;
    const box = $('#k-plot').getBoundingClientRect();
    const t = Math.round(X[0] + ((((e.clientX - box.left) / box.width) * W - PL) / (W - PL - 10)) * (X[1] - X[0]));
    const v = Math.round(Y[0] + ((Hgt - B - ((e.clientY - box.top) / box.height) * Hgt) / (Hgt - B - 14)) * (Y[1] - Y[0]));
    if (dragging === 'cold') { draft.cold = clamp(t, limit('kCold')); draft.vCold = clamp(v, limit('kVlCold')); }
    else { draft.warm = clamp(t, limit('kWarm')); draft.vWarm = clamp(v, limit('kVlWarm')); }
    renderCurve();
  });
  const drop = () => { dragging = null; };
  dlg.addEventListener('pointerup', drop);
  dlg.addEventListener('pointercancel', drop);
  dlg.addEventListener('click', async (e) => {
    const action = (e.target as Element).closest<HTMLElement>('button')?.dataset.k;
    if (action === 'close') dlg.close();
    if (action === 'reset') { draft = null; renderCurve(); }
    if (action === 'unlock') { setUnlocked(true); renderCurve(); }
    if (action === 'lock') { setUnlocked(false); renderCurve(); }
    if (action === 'apply' && draft) {
      if (await applyCurve(convert(draft, (v) => toC(v, units.temp)))) draft = null;
      renderCurve();
    }
  });
}
