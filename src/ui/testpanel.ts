/* Test-Schalter: Anlässe und Gerätezustände durchprobieren. Ändert nur die Anzeige. */
import { mode, occasion, seasonOverride, setH, setOccasion, setPlaying, setSeasonOverride } from '../state';
import { test } from '../data/extras';
import { testPet } from '../data/family';
import { L } from '../i18n';
import { carName } from '../config/features';
import { $, esc } from '../format';
import { playAllHints } from './bubble';
import { celebrate } from './celebrate';
import { shootingStar } from '../scene/night';
import { spawnTest } from '../scene/game';
import { simulateFailure } from './caretaker';

type Row = [key: keyof typeof test | 'occasion' | 'season' | 'pet', label: string, options: [string, string][]];
const T = L.test;
const rows = (): Row[] => {
  const asReported: [string, string] = ['auto', T.asReported], byDate: [string, string] = ['auto', T.byDate];
  return [
    ['occasion', T.occasion, [byDate, ['xmas', T.xmas], ['newyear', T.newyear], ['easter', T.easter], ['autumn', T.autumn], ['none', T.noDeco]]],
    ['season', T.season, [byDate, ['spring', T.spring], ['summer', T.summer], ['autumn', T.autumn], ['winter', T.winter]]],
    ['warn', T.warn, [['auto', T.none], ['1', T.level1], ['2', T.level2], ['3', T.level3], ['4', T.level4], ['advance', T.advance]]],
    ['outlook', T.outlook, [['auto', T.likeWeather], ['rain', T.rainIn3], ['frost', T.nightFrost]]],
    ['bin', T.bin, [['auto', T.byCalendar], ['due', T.dueTomorrow]]],
    ['moon', T.moon, [byDate, ['new', T.newMoon], ['waxing', T.crescent], ['half', T.halfMoon], ['full', T.fullMoon], ['waning', T.waning]]],
    ['dish', T.dish, [asReported, ['idle', T.ready], ['run', T.running], ['done', T.done]]],
    ['dryer', T.dryer, [asReported, ['on', T.running], ['off', T.off]]],
    ['lamps', T.lamps, [asReported, ['on', T.on], ['off', T.off]]],
    ['me', T.family, [asReported, ['home', T.allHome], ['kids', T.kidsOnly], ['away', T.nobodyHome]]],
    ['pet', L.setup.family.pet, [['auto', T.asReported], ...Object.entries(L.setup.family.pets)]],
    ['car', carName(), [asReported, ['home', T.atHome], ['away', T.away]]],
  ];
};

/** im Live-Modus gelten die echten Werte, nur der Anlass bleibt wählbar */
export function updateTestPanel() {
  const live = mode === 'live';
  document.querySelectorAll<HTMLSelectElement>('#test select').forEach((s) => { s.disabled = live && s.name !== 'occasion' && s.name !== 'season'; });
  const car = document.querySelector('#test select[name=car]')?.previousSibling;
  if (car) car.textContent = carName();
  const note = $('#test-note');
  if (note) note.textContent = live ? T.live : T.display;
}

export function bindTestPanel(changed: () => void) {
  const panel = document.createElement('div');
  panel.id = 'test';
  panel.className = 'panel';
  panel.hidden = true;
  panel.innerHTML = `<h2>${T.title}</h2>` +
    rows().map(([key, label, options]) => `<label>${esc(label)}<select name="${key}">${options.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>`).join('') +
    `<button id="test-hints">${T.hints}</button><button id="test-party">${T.party}</button><button id="test-star">${T.star}</button><button id="test-find">${T.find}</button><button id="test-fail">${T.fail}</button><p id="test-note"></p>`;
  $('#view').appendChild(panel);
  panel.addEventListener('pointerdown', (e) => e.stopPropagation());
  panel.addEventListener('pointerup', (e) => e.stopPropagation());
  panel.addEventListener('change', (e) => {
    const s = e.target as HTMLSelectElement;
    if (s.name === 'occasion') {
      setOccasion(s.value);
      // Feuerwerk sieht man nur nachts
      if (s.value === 'newyear' && mode === 'demo') { setPlaying(false); setH(23.9); }
    }
    else if (s.name === 'season') setSeasonOverride(s.value);
    else if (s.name === 'pet') testPet.value = s.value;
    else test[s.name as keyof typeof test] = s.value;
    changed();
  });
  $('#test-hints').addEventListener('click', playAllHints);
  $('#test-party').addEventListener('click', () => celebrate(T.partyText));
  $('#test-star').addEventListener('click', shootingStar);
  $('#test-find').addEventListener('click', () => spawnTest());
  $('#test-fail').addEventListener('click', simulateFailure);
  $('#test-open').addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    $<HTMLSelectElement>('#test select[name=occasion]').value = occasion;
    $<HTMLSelectElement>('#test select[name=season]').value = seasonOverride;
    updateTestPanel();
  });
}
