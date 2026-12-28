/* Verlauf der letzten 24 Stunden einer beliebigen Entität, für Schilder der 3D-Version, die 2D nicht kennt */
import { esc, nf } from '../format';
import { L } from '../i18n';
import { queryHistory, rawState } from '../data/live';
import { mode } from '../state';
import { theme } from './theme';
import { showChart } from './charts';

interface Row { s?: string; a?: Record<string, unknown>; lu: number }
/** Heizkörper, Warmwassergeräte und Wetterdienste nennen ihren Messwert als Attribut */
const ATTR: Record<string, string> = { climate: 'current_temperature', water_heater: 'current_temperature', weather: 'temperature', fan: 'percentage' };

export async function openEntity(id: string, label: string) {
  if (mode !== 'live' || !/^[a-z_]+\.[a-z0-9_]+$/.test(id)) return;
  const now = Date.now(), start = new Date(now - 24 * 36e5), attr = ATTR[id.split('.')[0]], state = rawState(id);
  const a = (state?.attributes ?? {}) as Record<string, unknown>;
  const unit = attr === 'percentage' ? '%' : String(a.unit_of_measurement ?? (attr ? a.temperature_unit ?? '°' : ''));
  const rows = (await queryHistory<Record<string, Row[]>>({ start_time: start.toISOString(), minimal_response: !attr, no_attributes: !attr, significant_changes_only: false, entity_ids: [id] }).catch(() => ({} as Record<string, Row[]>)))[id] ?? [];
  // Stunden seit Mitternacht, wie in den anderen Diagrammen; gestern ist negativ
  const midnight = new Date(now).setHours(0, 0, 0, 0), hour = (t: number) => (t - midnight) / 36e5;
  let last: Record<string, unknown> = {};
  const data = rows.map((r): [number, number] => { last = r.a ?? last; const v = attr ? last[attr] : r.s; return [Math.max(hour(+start), hour(r.lu * 1000)), v === null || v === undefined || v === '' ? NaN : Number(v)]; }).filter(([, v]) => Number.isFinite(v));
  if (data.length) data.push([hour(now), data[data.length - 1][1]]);
  const dlg = document.createElement('dialog');
  dlg.id = 'lensbox';
  dlg.innerHTML = `<div class="panel" id="lens" style="display:block"><button class="x" aria-label="${L.common.close}">×</button><h2>${esc(label || String(a.friendly_name ?? id))}</h2><div id="chart"></div><p id="lensNote"></p></div>`;
  document.querySelector('#lens')?.remove();
  document.body.append(dlg);
  dlg.querySelector('.x')!.addEventListener('click', () => dlg.close());
  dlg.showModal();
  if (data.length < 2) { dlg.querySelector('#lensNote')!.textContent = L.lens.noHistory; return; }
  const values = data.map((d) => d[1]), span = Math.max(...values) - Math.min(...values);
  showChart(dlg.querySelector<HTMLElement>('#chart')!, { data, color: theme.series.temp, unit, decimals: span < 20 && !values.every(Number.isInteger) ? 1 : 0, from: hour(+start), to: hour(now), cursor: hour(now), zero: !/°/.test(unit) });
  dlg.querySelector('#lensNote')!.textContent = `↓ ${nf(Math.min(...values), 1)} ${unit} · ↑ ${nf(Math.max(...values), 1)} ${unit}`;
}
