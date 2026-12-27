/* Die Schilder über der Szene */
import { D, H, mode, sel, at, home, binList, filterOverdue } from '../state';
import { $, WXNAME, binColor, stateName, esc, nf, power, shortDate } from '../format';
import { L, locale } from '../i18n';
import { carName, has, type Feature } from '../config/features';
import { shownTarget } from '../data/control';
import { dueBins, ext } from '../data/extras';
import { BINX, GY, HX, MID } from '../scene/constants';
import { K, OY, W, cam } from '../scene/view';
import { WX } from '../scene/weather';
import { ch } from '../scene/moves';
import { theme } from './theme';
import { fmtSpeed, fmtTemp, tempValue, units } from '../units';
import { E } from '../entities';

/** Schlüssel: [x, y, Figur-Position] in Szenen-Pixeln */
export const SIGN: Record<keyof typeof theme.series, [number, number, number]> = {
  temp: [104, 184, 104], bins: [222, 330, 222], wp: [334, 316, 330], pv: [MID, 72, 590], vent: [MID, 148, 590],
  room: [HX + 146, 312, 518], home: [HX + 318, 304, 700], batt: [HX + 63, 424, 440], dhw: [HX + 372, 416, 740],
  car: [934, 268, 934], grid: [1112, 126, 1100],
};
const keys = Object.keys(SIGN) as (keyof typeof SIGN)[];
/** welches Schild zu welchem Teil des Hauses gehört */
const NEEDS: Record<keyof typeof SIGN, Feature> = {
  temp: 'temp', bins: 'bins', wp: 'wp', pv: 'pv', vent: 'vent', room: 'heat', home: 'house', batt: 'batt', dhw: 'tank', car: 'car', grid: 'grid',
};
const shown = (k: keyof typeof SIGN) => has(NEEDS[k]) && !(k === 'bins' && mode === 'past');
const daysTo = (s: string) =>
  Math.round((+new Date(s + 'T00:00:00') - +new Date(D.base.getFullYear(), D.base.getMonth(), D.base.getDate())) / 864e5);

function content(k: keyof typeof SIGN) {
  const p = at(H);
  if (k === 'bins')
    return (dueBins().length ? `<strong>${L.signs.putOut}</strong>` : '') + D.bins.slice(0, 7).map(([n, d]) =>
      `<div><i style="background:${binColor(n)}"></i><span>${esc(n)}</span><span>${new Date(d + 'T00:00:00').toLocaleDateString(locale, { weekday: 'short' })} ${shortDate(d)} · ${L.signs.days(daysTo(d))}</span></div>`).join('');
  const thermo = (now: number | null, t: 'water' | 'heat') => {
    const target = shownTarget(t);
    return now === null ? '–' : `${nf(tempValue(now), 1)} → ${target === null ? '–' : nf(tempValue(target), D[t].step < 1 ? 1 : 0)} ${units.temp}`;
  };
  const S = L.signs, name = esc(carName());
  const t: Record<string, [string, string, string?]> = {
    temp: [S.outside, fmtTemp(p.tout), Math.abs(H - D.now) < 1
      ? [D.hum === null ? '' : `${nf(D.hum)} %`, has('weather') || E.wind ? fmtSpeed(WX.kmh) : ''].filter(Boolean).join(' · ') || undefined
      : has('weather') ? WXNAME[WX.cond] : undefined],
    pv: [S.pv, power(p.pv)],
    grid: [p.exp > p.imp ? S.gridExport : S.gridImport, power(Math.max(p.imp, p.exp))],
    batt: [p.chg > 50 ? S.battCharge : p.dis > 50 ? S.battDischarge : S.battIdle, nf(p.soc) + ' %'],
    home: [S.house, power(home(p))],
    wp: [S.heatpump, power(p.wp)],
    dhw: [`${S.water} ⚙`, thermo(p.dhw, 'water')],
    room: [`${S.heating} ⚙`, thermo(p.room, 'heat')],
    vent: [
      `${S.vent} ${D.vent.on ? esc(stateName(D.vent.profile || 'on')) : ''} ⚙`, D.vent.on ? nf(D.vent.speed) + ' %' : L.common.Off,
      filterOverdue() ? S.filterDue : D.vent.co2 === null ? undefined : `CO₂ ${nf(D.vent.co2)} ppm`,
    ],
    car: !ext().carHome ? [S.carAway(name), p.carSoc === null ? '–' : nf(p.carSoc) + ' %'] : [(p.car ?? 0) > 50 ? S.carCharging(name, power(p.car)) : name, p.carSoc === null ? '–' : nf(p.carSoc) + ' %'],
  };
  if (mode === 'past') {
    // Sollwerte und Lüftung werden nicht aufgezeichnet
    t.dhw = [S.water, fmtTemp(p.dhw)];
    t.room = [S.heating, fmtTemp(p.room)];
    t.vent = [S.vent, '–'];
  }
  const [label, measured, extra] = t[k];
  const value = D.silent?.[k] && Math.abs(H - D.now) < 0.1 ? '–' : measured;
  return `<small>${label}</small><b>${value}</b>${extra ? `<small>${extra}</small>` : ''}`;
}

export function buildSigns() {
  $('#signs').innerHTML = keys
    .map((k) => `<button class="sign ${k === 'bins' ? 'board' : ''}" id="s-${k}" data-k="${k}" style="--c:${theme.series[k]}"></button>`)
    .join('') + '<div id="dates"></div>';
}

export function updateSigns() {
  for (const k of keys) {
    const e = $('#s-' + k);
    e.innerHTML = content(k);
    e.classList.toggle('sel', sel === k);
    e.hidden = !shown(k);
    if (k === 'bins') e.classList.toggle('due', dueBins().length > 0);
  }
}

export function placeSigns() {
  const width = $('#view').clientWidth;
  for (const k of keys) {
    const [x, y] = SIGN[k], e = $('#s-' + k), half = e.offsetWidth / 2, px = (x - cam) * K;
    const visible = px > -half && px < W * K + half;
    let left = visible ? Math.max(half + 2, Math.min(width - half - 2, px)) : px;
    // die Terminliste ist je nach Sprache breiter: nicht über das Wärmepumpen-Schild ragen
    if (k === 'bins' && visible && shown('wp')) {
      const wp = $('#s-wp');
      left = Math.max(half + 2, Math.min(left, (SIGN.wp[0] - cam) * K - wp.offsetWidth / 2 - half - 4));
    }
    e.style.left = left + 'px';
    e.style.top = (y + OY) * K + 'px';
  }
  $('#dates').innerHTML = (shown('bins') ? binList() : [])
    .map(([n, d], i) => `<span class="date" style="left:${(BINX(i) + 12 - cam) * K}px;top:${(GY + 9 + OY) * K}px;color:${binColor(n)}">${shortDate(d)}</span>`)
    .join('');
}

/** hebt das Schild hervor, vor dem die Figur steht */
export function highlightNear() {
  let best: string | null = null, dist = 40;
  for (const k of keys.filter(shown)) {
    const d = Math.abs(ch.x - SIGN[k][2]) - (k === 'pv' ? 0 : 0.1);
    if (d < dist) { dist = d; best = k; }
  }
  document.querySelectorAll<HTMLElement>('.sign').forEach((e) => e.classList.toggle('near', e.dataset.k === best));
  // auf der Leiter und im Obergeschoss: Schilder vor der Figur werden durchsichtig
  for (const k of keys) {
    const e = $('#s-' + k), [x, y] = SIGN[k], feet = GY - ch.lift;
    e.classList.toggle('behind', ch.lift > 0 && Math.abs(ch.x - x) < e.offsetWidth / 2 / K + 12 && y > feet - 48 && y - e.offsetHeight / K < feet);
  }
}
