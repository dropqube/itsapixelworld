/* Erfolge im Spielstil */
import { D } from '../state';
import { $, esc } from '../format';
import { loadDays, trophies } from '../data/records';
import { isConnected } from '../data/live';
import { PER_DAY, TREASURES, album } from '../data/finds';
import { L } from '../i18n';

const T = L.trophies;

function renderAlbum() {
  const a = album(), found = TREASURES.filter((t) => a.found[t.id]).length;
  $('#tr-finds').innerHTML = `<h2>✨ ${T.album} <span>${T.albumCount(found, TREASURES.length, a.fireflies, Math.max(0, PER_DAY.treasures - a.today.treasures))}</span></h2><div class="finds">` +
    TREASURES.map((t) => a.found[t.id]
      ? `<div class="find"><i>${t.icon}</i><b>${t.name}</b><small>${T.timesFound(a.found[t.id])}</small></div>`
      : `<div class="find missing"><i>❔</i><b>???</b><small>${t.where}</small></div>`).join('') + '</div>';
}

export async function openTrophies() {
  const dlg = $<HTMLDialogElement>('#trophies');
  if (dlg.open) return;
  dlg.showModal();
  renderAlbum();
  const source = $('#tr-source'), list = $('#tr-list'), live = isConnected();
  list.innerHTML = '';
  source.textContent = live ? T.loading : T.sample;
  source.classList.toggle('sample', !live);
  try {
    const { days } = await loadDays();
    const all = trophies(days, D.total);
    const count = (level: number) => all.filter((t) => !t.secret && t.level === level).length;
    if (live) source.textContent = T.fromDays(days.length);
    source.textContent += ` · 🥇 ${count(3)} · 🥈 ${count(2)} · 🥉 ${count(1)}`;
    list.innerHTML = all
      .map((t) => `<div class="trophy l${t.level} ${t.secret ? 'secret' : ''}"><i>${t.secret && !t.level ? '❔' : t.icon}</i>` +
        `<small>${t.secret && !t.level ? T.secret : esc(t.title)}</small><b>${esc(t.value)}</b><small>${esc(t.detail)}</small>` +
        (t.secret ? '' : `<span class="bar"><span style="width:${Math.round(t.progress * 100)}%"></span></span><small>${esc(t.next)}</small>`) + '</div>')
      .join('');
  } catch (err) {
    source.textContent = T.failed((err as { message?: string }).message || String(err));
  }
}

export function bindTrophies() {
  const dlg = document.createElement('dialog');
  dlg.id = 'trophies';
  dlg.className = 'wide';
  dlg.innerHTML = `<div class="dlg-head"><h2>${T.title}</h2><button class="close" aria-label="${L.common.close}">×</button></div><p id="tr-source"></p><div id="tr-list"></div><div id="tr-finds"></div>`;
  document.body.appendChild(dlg);
  dlg.querySelector('.close')!.addEventListener('click', () => dlg.close());
  $('#st-trophies').addEventListener('click', () => { $<HTMLDialogElement>('#stats').close(); openTrophies(); });
}
