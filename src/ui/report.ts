/* Tagesrückblick: heute gegen gestern, als Post aus dem Briefkasten */
import { D } from '../state';
import { $, esc, nf } from '../format';
import { currencySign, money, priceImport } from '../config/money';
import { L, locale } from '../i18n';
import { has, type Feature } from '../config/features';
import { dayAutarky, daySaved, dayUse, loadDays, midnight, type Day } from '../data/records';
import { reportRead } from '../data/party';
import { tempValue, units } from '../units';

type Row = [label: string, get: (d: Day) => number | null, unit: string, digits: number, moreIsGood: boolean | null, needs: Feature];
const R = L.report;
const rows = (): Row[] => [
  [R.pv, (d) => d.pv, 'kWh', 1, true, 'yield'],
  [R.used, (d) => dayUse(d), 'kWh', 1, null, 'consumption'],
  [R.imported, (d) => d.imp, 'kWh', 1, false, 'imported'],
  [R.exported, (d) => d.exp, 'kWh', 1, true, 'exported'],
  [R.autarky, dayAutarky, '%', 0, true, 'balance'],
  [R.saved, daySaved, currencySign(), 2, true, 'balance'],
  [R.cost, (d) => d.imp * priceImport(), currencySign(), 2, false, 'imported'],
  [R.wp, (d) => d.wp, 'kWh', 1, null, 'heatStats'],
  [R.cop, (d) => (d.wp && d.heat ? d.heat / d.wp : null), '', 1, true, 'heatStats'],
  [R.low, (d) => tempValue(d.tMin), units.temp, 1, null, 'outdoor'],
];

/** ein, zwei Sätze zum Tag */
function summary(today: Day, before?: Day) {
  const autarky = dayAutarky(today) ?? 0;
  const first = autarky >= 80 ? R.strong : autarky >= 40 ? R.decent : R.weak;
  if (!before) return first;
  const diff = daySaved(today) - daySaved(before);
  return Math.abs(diff) < 0.2 ? first : `${first} ${(diff > 0 ? R.savedMore : R.savedLess)(money(Math.abs(diff)))}`;
}

export async function openReport() {
  const dlg = $<HTMLDialogElement>('#report');
  if (dlg.open) return;
  reportRead();
  dlg.showModal();
  const body = $('#rp-body');
  body.textContent = R.loading;
  try {
    const { days, live } = await loadDays();
    const now = live ? new Date() : D.base, past = document.body.classList.contains('past');
    const day = past ? D.base : now;
    const today = days.find((d) => d.t === midnight(day));
    const before = days.find((d) => d.t === midnight(new Date(day.getFullYear(), day.getMonth(), day.getDate() - 1)));
    $('#rp-title').textContent = '📬 ' + day.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });
    if (!today) { body.textContent = R.none; return; }
    body.innerHTML = (has('balance') ? `<p class="rp-text">${esc(summary(today, before))}</p>` : '') +
      `<table><thead><tr><th></th><th>${past ? R.thisDay : L.common.today}</th><th>${R.previous}</th><th></th></tr></thead><tbody>` +
      rows().filter((r) => has(r[5])).map(([label, get, unit, digits, good]) => {
        const a = get(today), b = before ? get(before) : null;
        const diff = a === null || b === null ? 0 : a - b;
        const arrow = Math.abs(diff) < 10 ** -digits / 2 ? '' : diff > 0 ? '▲' : '▼';
        const tone = !arrow || good === null ? '' : (diff > 0) === good ? 'good' : 'bad';
        const text = (v: number | null) => (v === null ? '–' : `${nf(v, digits)} ${unit}`);
        return `<tr><th>${label}</th><td>${text(a)}</td><td class="old">${text(b)}</td><td class="${tone}">${arrow}</td></tr>`;
      }).join('') + '</tbody></table>' +
      `<p class="hint">${live ? (past ? '' : R.running) : R.sample}</p>`;
  } catch (err) {
    body.textContent = R.failed((err as { message?: string }).message || String(err));
  }
}

export function bindReport() {
  const dlg = document.createElement('dialog');
  dlg.id = 'report';
  dlg.className = 'wide';
  dlg.innerHTML = `<div class="dlg-head"><h2 id="rp-title">${R.title}</h2><button class="close" aria-label="${L.common.close}">×</button></div><div id="rp-body"></div>`;
  document.body.appendChild(dlg);
  dlg.querySelector('.close')!.addEventListener('click', () => dlg.close());
  $('#st-report').addEventListener('click', () => { $<HTMLDialogElement>('#stats').close(); openReport(); });
}
