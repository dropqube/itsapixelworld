/* Wetterwarte: Warnungen, die nächsten 24 Stunden, Regenradar und Wetterbericht */
import { LEVELS, hours, radarUrl, reference, reportText, warnColor, warnings, type Hour } from '../data/dwd';
import { mode } from '../state';
import { L, locale } from '../i18n';
import { has, realData } from '../config/features';
import { $, WXNAME, esc, nf } from '../format';
import { fmtRain, fmtSpeed, tempValue } from '../units';

let timer = 0;
const dialog = () => $<HTMLDialogElement>('#outlook');
const when = (t: number) => new Date(t).toLocaleString(locale, { weekday: 'short', hour: '2-digit', minute: '2-digit' });

/* ---------- kleine Himmelsbilder ---------- */
function sky(canvas: HTMLCanvasElement, h: Hour) {
  const g = canvas.getContext('2d')!, hour = new Date(h.t).getHours(), night = hour < 7 || hour >= 18;
  const r = (x: number, y: number, w: number, hh: number, c: string) => { g.fillStyle = c; g.fillRect(x, y, w, hh); };
  const c = h.condition;
  r(0, 0, 24, 24, night ? '#16204a' : /sunny|partly/.test(c) ? '#4aa0ea' : '#6c7e98');
  if (/sunny|clear|partly/.test(c)) {
    if (night) { r(8, 5, 8, 10, '#e4ecff'); r(7, 7, 10, 6, '#e4ecff'); r(12, 5, 5, 7, '#16204a'); r(3, 4, 1, 1, '#fff'); r(19, 16, 1, 1, '#fff'); }
    else { r(8, 5, 8, 10, '#ffd23f'); r(7, 6, 10, 8, '#ffd23f'); r(11, 2, 2, 2, '#ffe68a'); r(4, 9, 2, 2, '#ffe68a'); r(18, 9, 2, 2, '#ffe68a'); }
  }
  if (c === 'fog') { for (let y = 8; y < 20; y += 4) r(3, y, 18, 2, '#e4eaf6'); return; }
  if (!/sunny|clear/.test(c)) {
    const col = /pouring|lightning/.test(c) ? '#aab4cc' : '#f0f5ff', y = c === 'partlycloudy' ? 11 : 7;
    r(5, y + 3, 15, 5, col); r(8, y, 8, 4, col); r(3, y + 5, 19, 3, col);
  }
  if (/rain|pouring|hail/.test(c)) for (let x = 6; x < 20; x += c === 'pouring' ? 3 : 5) r(x, 17 + (x % 2), 1, 4, '#8fd4ff');
  if (/snow/.test(c)) for (let x = 6; x < 20; x += 4) r(x, 17 + (x % 3), 2, 2, '#fff');
  if (/lightning/.test(c)) { r(12, 14, 3, 3, '#ffe14a'); r(10, 17, 3, 3, '#ffe14a'); r(11, 20, 2, 3, '#ffe14a'); }
  if (/windy/.test(c)) { r(3, 18, 14, 1, '#fff'); r(8, 21, 13, 1, '#fff'); }
}

/** ohne Verbindung: ein gemaltes Radarbild */
function fakeRadar(canvas: HTMLCanvasElement, wet: boolean) {
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#10243a'; g.fillRect(0, 0, 96, 96);
  g.fillStyle = '#2b4a3a';
  for (let y = 10; y < 90; y += 2) g.fillRect(22 + Math.round(Math.sin(y * 0.2) * 6), y, 52 + Math.round(Math.cos(y * 0.13) * 9), 2);
  if (wet) for (const [x, y, s, c] of [[20, 34, 16, '#3987e5'], [27, 42, 12, '#4cc9f0'], [32, 39, 6, '#ffe14a'], [14, 52, 9, '#3987e5']] as const) {
    g.fillStyle = c; g.fillRect(x, y, s, s * 0.7); g.fillRect(x + 3, y - 3, s - 6, s);
  }
  g.fillStyle = '#fff'; g.fillRect(47, 47, 3, 3);
}

function draw() {
  const list = hours().slice(0, 24), alerts = warnings(), radar = radarUrl(), report = reportText(), live = mode === 'live';

  const O = L.outlook;
  $('#ol-note').textContent = mode === 'past' ? O.past : live ? '' : O.sample;

  $('#ol-warn').innerHTML = alerts.map((w) => `<article style="--w:${warnColor(w)}">
      <b>⚠ ${esc(w.title)}</b>
      <small>${esc(w.advance ? O.advance : LEVELS[w.level])}${w.start ? O.from(when(w.start)) : ''}${w.end ? O.until(when(w.end)) : ''}</small>
      ${w.text ? `<p>${esc(w.text)}</p>` : ''}${w.advice ? `<p><em>${esc(w.advice)}</em></p>` : ''}
    </article>`).join('') || (mode === 'past' || (live && !has('warnings')) ? '' : `<p class="ol-calm">${O.calm}</p>`);

  const most = Math.max(2, ...list.map((h) => h.rain));
  $('#ol-hours').innerHTML = list.map((h) => `<div title="${esc(WXNAME[h.condition] || h.condition)}${h.wind === null ? '' : O.wind(fmtSpeed(h.wind))}">
      <small>${new Date(h.t).getHours()} h</small><canvas width="24" height="24"></canvas><b>${h.temp === null ? '–' : nf(tempValue(h.temp)) + '°'}</b>
      <i><u style="height:${h.rain ? Math.max(8, (h.rain / most) * 100) : 0}%"></u></i>
      <small>${h.rain ? fmtRain(h.rain) : ''}</small><small class="prob">${h.prob === null ? '' : nf(h.prob) + ' %'}</small>
    </div>`).join('') || `<p>${O.noHours}</p>`;
  $('#ol-hours').querySelectorAll('canvas').forEach((c, i) => sky(c, list[i]));

  const box = $('#ol-radar');
  if (radar) {
    let img = box.querySelector('img');
    if (!img) { box.innerHTML = `<img alt="${O.radarAlt}">`; img = box.querySelector('img')!; img.onerror = () => { box.textContent = O.radarFailed; }; }
    img.src = `${radar}&t=${Math.floor(Date.now() / 300_000)}`;
  } else if (live || mode === 'past') box.textContent = O.noRadar;
  else { box.innerHTML = `<canvas width="96" height="96"></canvas><small>${O.sampleImage}</small>`; fakeRadar(box.querySelector('canvas')!, list.some((h) => h.rain > 0)); }
  // ohne verknüpfte Radarkamera gibt es den Abschnitt nicht
  const noRadar = realData() && !radar;
  box.hidden = noRadar;
  (box.previousElementSibling as HTMLElement).hidden = noRadar;

  const details = $<HTMLDetailsElement>('#ol-report');
  details.hidden = !report;
  if (report) details.querySelector('div')!.innerHTML = esc(report.replace(/\r/g, '').replace(/\*\*/g, ''))
    .replace(/^#+\s*(.*)$/gm, '<h4>$1</h4>').replace(/\n{2,}/g, '<br><br>').replace(/\n/g, '<br>');
  dialog().dataset.at = String(reference());
}

export function openOutlook() {
  const dlg = dialog();
  if (dlg.open) return;
  dlg.showModal();
  draw();
  window.clearInterval(timer);
  timer = window.setInterval(() => (dlg.open ? draw() : window.clearInterval(timer)), 60_000);
}

export function bindOutlook() {
  const dlg = document.createElement('dialog');
  dlg.id = 'outlook';
  dlg.className = 'wide';
  const O = L.outlook;
  dlg.innerHTML = `<div class="dlg-head"><h2>${O.title}</h2><button class="close" aria-label="${L.common.close}">×</button></div>
    <p id="ol-note"></p><div id="ol-warn"></div>
    <h3>${O.next24}</h3><div id="ol-hours"></div>
    <h3>${O.radar}</h3><div id="ol-radar"></div>
    <details id="ol-report"><summary>${O.report}</summary><div></div></details>`;
  document.body.appendChild(dlg);
  dlg.querySelector('.close')!.addEventListener('click', () => dlg.close());
}
