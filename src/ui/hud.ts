/* Kopfzeile und die drei Felder unten */
import { D, H, mode, at, home } from '../state';
import { $, WXICON, WXNAME, clockS, stateName, esc, nf, power } from '../format';
import { L, locale } from '../i18n';
import { has } from '../config/features';
import { WX } from '../scene/weather';
import { theme } from './theme';
import { money as price } from '../config/money';
import { daySaved, history, midnight } from '../data/records';
import { bestText } from '../data/besttime';
import { fmtTemp, tempValue } from '../units';

export function updateHud() {
  const p = at(H), surplus = Math.min(p.exp, p.pv);
  const S = L.sun;
  $('#say').textContent = !has('house') || (D.silent?.home && Math.abs(H - D.now) < 0.1)
    ? S.idle
    : !has('pv') ? S.noPv(power(home(p)))
    : p.pv < 50
      ? p.dis > 50 ? S.nightBattery : S.nightGrid(power(p.imp))
      : p.imp < 50
        ? surplus > 50 ? S.allSunExport(power(surplus)) : S.allSun
        : S.mixed(power(p.pv), power(p.imp));
  $('#otemp').innerHTML = has('temp') ? `<small>${has('weather') ? WXNAME[WX.cond] || esc(WX.cond) : ''}</small>${fmtTemp(p.tout)}` : '';
  $('#clock').textContent = clockS(H);
  forecast();
  facts();
  timeline();
}

function forecast() {
  const past = mode === 'past', pv = past ? has('yield') : has('forecast'), sky = past ? has('temp') : has('weather');
  // ohne Wetter und Prognose bleibt das Feld leer statt mit Strichen gefüllt
  $('#fc').parentElement!.hidden = !pv && !sky;
  $('#fcTitle').textContent = past ? L.page.forecastAfter : pv ? L.page.forecast : L.page.weatherOnly;
  $('#fcNote').textContent = pv ? bestText() || L.page.forecastNote : '';
  const max = Math.max(...D.fc.map((f) => f[0] || 0), 1);
  $('#fc').innerHTML = D.fc.map(([v, hi, lo, w], i) => {
    const day = i || past ? new Date(D.base.getFullYear(), D.base.getMonth(), D.base.getDate() + i).toLocaleDateString(locale, { weekday: 'short' }) : L.common.today;
    const bar = pv ? `<b>${nf(v, v < 10 ? 1 : 0)}</b><i style="height:${Math.max(3, ((v || 0) / max) * 55)}px"></i>` : '';
    return `<div class="day">${bar}<span>${day}</span>${sky ? `<span title="${WXNAME[w] || ''}">${w ? WXICON[w] || '☁' : '–'}</span><span>${nf(tempValue(hi))}°/${nf(tempValue(lo))}°</span>` : ''}</div>`;
  }).join('');
}

function facts() {
  const d = D.day, use = d.pv + d.imp - d.exp, F = L.facts;
  const fact = (a: string, b: string, show = true) => (show ? `<div><span>${a}</span>${b}</div>` : '');
  // Ersparnis aus den Tageswerten: heute, laufender Monat, laufendes Jahr
  const sum = (from: number, to: number) => history.days.filter((x) => x.t >= from && x.t <= to).reduce((s, x) => s + daySaved(x), 0);
  const today = midnight(D.base), y = D.base.getFullYear(), known = history.days.length > 0;
  const solar = has('yield'), imported = has('imported'), exported = has('exported'), balance = has('balance');
  const money = fact(mode === 'past' ? F.savedDay : F.saved(d.label.toLowerCase()), known ? price(sum(today, today)) : '–', balance) +
    fact(history.live ? F.monthYear : F.monthYearSample, known ? price(sum(+new Date(y, D.base.getMonth(), 1), today), 0) + ' / ' + price(sum(+new Date(y, 0, 1), today), 0) : '–', balance);
  if (mode === 'past') {
    $('#facts').innerHTML = fact(F.pv, nf(d.pv, 1) + ' kWh', solar) + fact(F.imported, nf(d.imp, 1) + ' kWh', imported) + fact(F.exported, nf(d.exp, 1) + ' kWh', exported) +
      fact(F.usedAbout, nf(use, 1) + ' kWh', has('consumption')) + money + fact(F.stand, esc(D.stamp));
    return;
  }
  const given = (v: number | null) => v !== null;
  $('#facts').innerHTML = money +
    fact(F.dayPv(d.label), nf(d.pv, 1) + ' kWh', solar) + fact(F.dayImport(d.label), nf(d.imp, 1) + ' kWh', imported) +
    fact(F.exported, nf(d.exp, 1) + ' kWh', exported) + fact(F.autarky, use > 0 ? nf(Math.max(0, 1 - d.imp / use) * 100) + ' %' : '–', balance) +
    fact(F.total, nf(D.total / 1000, 2) + ' MWh', solar) + fact(F.rest, nf(D.rest, 1) + ' kWh', given(D.rest)) +
    fact(F.soon, power(D.in30) + ' / ' + power(D.in60), given(D.in30) || given(D.in60)) + fact(F.second, nf(D.meteo, 1) + ' kWh', given(D.meteo)) +
    fact(F.sg, (D.sg1 ? L.common.on : L.common.off) + ' / ' + (D.sg2 ? L.common.on : L.common.off), has('sg')) + fact(F.system, esc(stateName(D.anlage)), has('system')) +
    fact(F.heating, esc(stateName(D.heat.mode)), has('heat')) + fact(F.water, esc(stateName(D.water.mode)), has('tank')) +
    fact(F.living, D.living === null ? L.common.unavailable : fmtTemp(D.living), has('living')) + fact(F.chargeTime, F.minutes(nf(D.carRest)), has('car') && given(D.carRest)) +
    fact(F.stand, esc(D.stamp));
}

function timeline() {
  const T = L.timeline;
  $('#tlTitle').textContent = mode === 'past' ? T.travel(D.stamp) : mode === 'live' ? T.last24 : T.sample;
  const el = $<SVGSVGElement>('#tl'), width = el.clientWidth || 600, base = 118, pts = D.pts;
  const x = (h: number) => 8 + ((h - D.from) / (D.to - D.from)) * (width - 16);
  const solar = has('pv'), house = has('house');
  const max = Math.max(2000, ...pts.map((p) => Math.max(solar ? p.pv : 0, house ? home(p) : 0)));
  const y = (v: number) => base - (v / max) * 94;
  const { pv, home: use } = theme.series;
  let s = '';
  if (pts.length && solar)
    s += `<path d="M${x(pts[0].h)} ${base}L${pts.map((p) => x(p.h) + ' ' + y(p.pv)).join('L')}L${x(pts[pts.length - 1].h)} ${base}Z" fill="${pv}" opacity="${theme.timeline.solarOpacity}"/>`;
  if (pts.length && house)
    s += `<polyline points="${pts.map((p) => x(p.h) + ',' + y(home(p))).join(' ')}" fill="none" stroke="${use}" stroke-width="${theme.timeline.useWidth}"/>`;
  s += `<line x1="8" x2="${width - 8}" y1="${base}" y2="${base}" stroke="${theme.accent}55"/>`;
  if (D.now < D.to - 1) s += `<rect x="${x(D.now)}" y="16" width="${x(D.to) - x(D.now)}" height="${base - 16}" fill="#050812" opacity=".55"/><text x="${x(D.now) + 6}" y="28">${T.forecast}</text>`;
  for (let t = Math.ceil(D.from / 3) * 3; t <= D.to; t += 3) s += `<text x="${x(t)}" y="132" text-anchor="middle">${t % 24}h</text>`;
  const legend = solar && house ? T.legend(nf(max / 1000, 1)) : solar || house ? nf(max / 1000, 1) + ' kW' : '';
  s += `<text x="8" y="10">${legend}</text><line x1="${x(H)}" x2="${x(H)}" y1="14" y2="${base}" stroke="${theme.accent}" stroke-width="2"/><rect x="${x(H) - 5}" y="10" width="10" height="10" fill="${theme.accent}"/>`;
  el.innerHTML = s;
}
