/* Zeitreise: Datum wählen, zurückkehren */
import { mode } from '../state';
import { $ } from '../format';
import { L } from '../i18n';

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function bindTimeTravel(today: () => Date, travel: (date: Date) => void, back: () => void) {
  const box = document.createElement('span');
  box.id = 'travel';
  box.innerHTML = `<button id="travel-back" hidden>${L.travel.back}</button><button id="travel-go">${L.travel.go}</button><input type="date" id="travel-date" aria-label="${L.travel.pick}" hidden>`;
  $('#play').before(box);
  const input = $<HTMLInputElement>('#travel-date');
  $('#travel-go').addEventListener('click', () => {
    const now = today();
    input.max = iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
    input.min = iso(new Date(now.getFullYear() - 3, now.getMonth(), 1));
    input.value = input.value || input.max;
    input.hidden = !input.hidden;
    if (!input.hidden) { try { input.showPicker(); } catch { input.focus(); } }
  });
  input.addEventListener('change', () => {
    const [y, m, d] = input.value.split('-').map(Number);
    if (y > 2000) travel(new Date(y, m - 1, d));
  });
  $('#travel-back').addEventListener('click', () => { input.hidden = true; back(); });
}

export function updateTimeTravel() {
  $('#travel-back').hidden = mode !== 'past';
  document.body.classList.toggle('past', mode === 'past');
}
