/* Einrichtung: Entitäten verknüpfen, Sprache, Name des Autos, Tarife und Tonnenarten */
import { cloudOk, onCloud } from '../data/cloud';
import { BIN_KINDS, detectBinKind, type BinKind } from '../bins';
import { GROUPS } from '../config/fields';
import { HAIRS, KINDS, PETS, PLAYGROUND, STORAGE_KEY, config, emptyConfig, sanitize, setConfig, type Config } from '../config/store';
import { allStates, calendarNames, isConnected, saveSetup, scope, suggestSetup, switchSetup } from '../data/live';
import type { State } from '../config/suggest';
import { $, esc } from '../format';
import { PEOPLE } from '../data/family';
import { L, LANG_KEY, LANGUAGES } from '../i18n';

/** Stand im Dialog, erst „Speichern“ macht ihn gültig */
let draft: Config = emptyConfig();
let states: State[] = [];
/** Einträge des gewählten Abfallkalenders */
let binNames: string[] = [];
let saved: (languageChanged: boolean) => void = () => {};

const dialog = () => $<HTMLDialogElement>('#setup');
const listId = (domains: string) => 'dl-' + domains.replaceAll(' ', '-');
const say = (text: string) => { $('#su-msg').textContent = text; };
const S = L.setup;

const hintFor = (id: string) => {
  if (!id || !states.length) return '';
  const s = states.find((x) => x.entity_id === id);
  return s ? `${s.attributes.friendly_name ?? id}: ${s.state} ${s.attributes.unit_of_measurement ?? ''}`.trim() : S.unknown;
};

function fieldHtml(key: string, domains: string) {
  const id = draft.entities[key] ?? '';
  return `<label class="su-field"><span>${esc(S.fields[key] ?? key)}</span>
    <input type="text" data-key="${key}" list="${listId(domains)}" value="${esc(id)}" placeholder="${domains.split(' ')[0]}.…" spellcheck="false" autocomplete="off">
    <small>${esc(hintFor(id))}</small></label>`;
}

const select = (attr: string, label: string, options: readonly string[], names: Record<string, string>, value: string) =>
  `<label class="su-field"><span>${esc(label)}</span><select ${attr}>${options.map((v) => `<option value="${v}" ${v === value ? 'selected' : ''}>${esc(names[v])}</option>`).join('')}</select></label>`;
/** je Person: Entität, Figur und Haarfarbe; dazu immer eine freie Zeile */
function familyHtml() {
  const F = S.family, o = draft.options, used = PEOPLE.map((k, i) => i === 0 || !!draft.entities[k]), free = used.indexOf(false);
  return PEOPLE.map((key, i) => (used[i] || i === free ? `<div class="su-grid su-person">${fieldHtml(key, 'person')}${used[i]
    ? select(`data-person="${i}" data-part="kind"`, F.figure, KINDS, F.kinds, o.people[i].kind) + select(`data-person="${i}" data-part="hair"`, F.hair, HAIRS, F.hairs, o.people[i].hair) : ''}</div>` : '')).join('') +
    `<div class="su-grid">${select('data-opt="pet"', F.pet, PETS, F.pets, o.pet)}${select('data-opt="playground"', F.playground, PLAYGROUND, F.playgrounds, o.playground)}</div>
    <label class="su-check"><input type="checkbox" data-opt="showNames" ${o.showNames ? 'checked' : ''}> ${esc(F.showNames)}</label>`;
}

function datalists() {
  const all = [...new Set(GROUPS.flatMap((g) => g.fields.map((f) => f[1])))];
  return all.map((domains) => `<datalist id="${listId(domains)}">` + states
    .filter((s) => domains.split(' ').includes(s.entity_id.split('.')[0]))
    .map((s) => `<option value="${esc(s.entity_id)}">${esc(s.attributes.friendly_name ?? '')}</option>`).join('') + '</datalist>').join('');
}

function count(keys: string[]) {
  return S.filled(keys.filter((k) => draft.entities[k]).length, keys.length);
}

const KIND_COLOR: Record<BinKind, string> = { organic: '#3fd16a', paper: '#3d8bff', packaging: '#ffd23f', residual: '#8b93a3' };

function binTypes() {
  const chosen = draft.options.binKinds;
  const names = [...new Set([...binNames, ...Object.keys(chosen)])];
  if (!names.length) return '';
  return `<p class="hint">${esc(S.binHint)}</p><div class="su-grid">${names.map((name) => {
    const own = Object.hasOwn(chosen, name) ? chosen[name] : '', kind = own || detectBinKind(name);
    const options = [['', S.binAuto(L.bins[detectBinKind(name)])], ...BIN_KINDS.map((k) => [k, L.bins[k]])];
    return `<label class="su-field"><span><i style="background:${KIND_COLOR[kind]}"></i> ${esc(name)}</span>
      <select data-bin="${esc(name)}">${options.map(([v, t]) => `<option value="${v}" ${own === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  }).join('')}</div>`;
}

/** Kalendereinträge holen; ohne Verbindung bleibt nur, was schon gewählt ist */
async function loadBins() {
  const id = draft.entities.cal;
  binNames = [];
  if (id && isConnected()) {
    try { binNames = await calendarNames(id); } catch { binNames = []; }
  }
  if (id === draft.entities.cal) render();
}

/** neu aufbauen, ohne jemanden beim Tippen zu unterbrechen */
function render() {
  const active = document.activeElement as HTMLInputElement | null, typing = active?.closest('#su-body') && active.matches('input[type=text]') ? active : null;
  const typed = typing && { field: typing.dataset.key ? `[data-key="${typing.dataset.key}"]` : `[data-opt="${typing.dataset.opt}"]`, value: typing.value, from: typing.selectionStart, to: typing.selectionEnd };
  // das Getippte ist noch nicht über „change“ gemeldet
  if (typing?.dataset.key) {
    if (typing.value.trim()) draft.entities[typing.dataset.key] = typing.value.trim().toLowerCase();
    else delete draft.entities[typing.dataset.key];
  } else if (typing?.dataset.opt === 'carName') draft.options.carName = typing.value;
  build();
  const field = typed && $('#su-body').querySelector<HTMLInputElement>(typed.field);
  if (!typed || !field) return;
  field.focus();
  field.value = typed.value;
  field.setSelectionRange(typed.from, typed.to);
}

function build() {
  const o = draft.options;
  const open = new Set([...dialog().querySelectorAll<HTMLDetailsElement>('details[open]')].map((d) => d.dataset.g));
  const check = (key: 'invertGrid' | 'invertBattery', label: string) => `<label class="su-check"><input type="checkbox" data-opt="${key}" ${o[key] ? 'checked' : ''}> ${label}</label>`;
  const number = (key: 'priceImport' | 'priceExport', label: string) => `<label class="su-field"><span>${label}</span><input type="number" min="0" step="0.001" data-opt="${key}" value="${o[key]}"></label>`;
  $('#su-body').innerHTML = `<details data-g="general" ${open.has('general') ? 'open' : ''}><summary>${S.general}</summary><div class="su-grid">
      <label class="su-field"><span>${S.language}</span><select data-opt="language">${[['auto', S.automatic], ...LANGUAGES].map(([v, t]) => `<option value="${v}" ${o.language === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
      <label class="su-field"><span>${S.carName}</span><input type="text" data-opt="carName" value="${esc(o.carName)}" maxlength="40"></label>
      ${number('priceImport', S.priceImport)}${number('priceExport', S.priceExport)}
    </div></details>` +
    GROUPS.map((g) => {
      const keys = g.fields.map((f) => f[0]);
      return `<details data-g="${g.id}" ${open.has(g.id) ? 'open' : ''}><summary>${esc(S.groups[g.id as keyof typeof S.groups])} <small>${count(keys)}</small></summary>
        ${S.hints[g.id] ? `<p class="hint">${esc(S.hints[g.id])}</p>` : ''}
        ${g.id === 'family' ? familyHtml() : `<div class="su-grid">${g.fields.map(([k, d]) => fieldHtml(k, d)).join('')}</div>`}
        ${g.id === 'bins' ? binTypes() : ''}
        ${g.id === 'energy' ? check('invertGrid', S.invertGrid) : g.id === 'battery' ? check('invertBattery', S.invertBattery) : ''}</details>`;
    }).join('') + datalists();
}

function download() {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' }));
  link.download = 'itsapixelworld-setup.json';
  link.click();
  URL.revokeObjectURL(link.href);
}

async function store() {
  const before = config.options.language;
  const next = structuredClone(draft);
  // die feste Sprachwahl gilt ab dem nächsten Laden
  if (next.options.language === 'auto') localStorage.removeItem(LANG_KEY);
  else localStorage.setItem(LANG_KEY, next.options.language);
  if (isConnected()) {
    const where = await saveSetup(next, $<HTMLInputElement>('#su-only').checked);
    say(where === 'browser' ? S.savedLocal : where === 'all' ? S.savedAll : scope.able ? S.savedMine : S.saved);
    scopeLine();
  }
  else { setConfig(next); say(S.saved); }
  saved(before !== next.options.language);
}

/** sagt, ob auch alles außerhalb der Einrichtung in Home Assistant liegt */
function cloudLine() {
  const line = $('#su-cloud'), known = isConnected() && cloudOk !== null;
  line.hidden = !known;
  line.classList.toggle('bad', cloudOk === false);
  if (known) line.textContent = cloudOk ? S.cloudSaved : S.cloudFailed;
}

/** für wen die Einrichtung gilt und wer sie ändern darf */
function scopeLine() {
  const on = isConnected(), line = $('#su-scope');
  line.hidden = !on || !(scope.able || scope.shared);
  line.textContent = scope.personal ? S.scopeMine : !scope.shared ? S.scopeNone : scope.admin ? S.scopeAll : S.scopeRead;
  $('#su-only').closest<HTMLElement>('label')!.hidden = !on || !scope.able || !scope.admin;
  $<HTMLInputElement>('#su-only').checked = scope.personal;
  $('[data-su=shared]').hidden = !on || !scope.shared || !scope.personal;
  $('[data-su=own]').hidden = !on || !scope.earlier;
}

export async function openSetup() {
  const dlg = dialog();
  if (dlg.open) return;
  // ohne Verbindung zählt, was zuletzt in diesem Browser gemerkt wurde
  draft = structuredClone(localStorage.getItem(STORAGE_KEY) ? config : emptyConfig());
  states = [];
  binNames = [];
  const online = isConnected();
  $('#su-intro').textContent = online ? S.intro : S.offline;
  cloudLine();
  scopeLine();
  $<HTMLButtonElement>('#su-suggest').disabled = !online;
  say('');
  render();
  dlg.showModal();
  if (!online) return;
  try {
    states = await allStates();
    states.sort((a, b) => a.entity_id.localeCompare(b.entity_id));
    render();
    await loadBins();
  } catch (err) {
    say((err as { message?: string }).message || String(err));
  }
}

export function bindSetup(onSaved: (languageChanged: boolean) => void) {
  saved = onSaved;
  const dlg = document.createElement('dialog');
  dlg.id = 'setup';
  dlg.className = 'wide';
  dlg.innerHTML = `<div class="dlg-head"><h2>${S.title}</h2><button class="close" data-su="close" aria-label="${L.common.close}">×</button></div>
    <p id="su-intro"></p>
    <p id="su-scope"></p>
    <p id="su-cloud" role="status"></p>
    <div class="su-actions">
      <button id="su-suggest" data-su="suggest">${S.suggest}</button>
      <button data-su="export">${S.export}</button>
      <button data-su="import">${S.import}</button>
      <input type="file" id="su-file" accept=".json,application/json" hidden>
      <button data-su="shared" hidden>${S.useShared}</button>
      <button data-su="own" hidden>${S.useOwn}</button>
    </div>
    <div id="su-body"></div>
    <div class="su-foot"><p id="su-msg" role="status"></p><label class="su-check"><input type="checkbox" id="su-only"> ${S.onlyMe}</label><button data-su="save" class="primary">${S.save}</button></div>`;
  document.body.appendChild(dlg);
  onCloud(cloudLine);

  dlg.addEventListener('click', async (e) => {
    const action = (e.target as Element).closest<HTMLElement>('button')?.dataset.su;
    if (action === 'close') dlg.close();
    if (action === 'save') await store();
    if (action === 'shared' || action === 'own') {
      if (!(await switchSetup(action === 'own'))) return say(L.live.noConnection);
      draft = structuredClone(config);
      render();
      scopeLine();
      saved(false);
      await loadBins();
    }
    if (action === 'export') download();
    if (action === 'import') $<HTMLInputElement>('#su-file').click();
    if (action === 'suggest') {
      try {
        const result = await suggestSetup(draft);
        draft = result.config;
        render();
        say(S.suggested(result.added));
        await loadBins();
      } catch (err) {
        say((err as { message?: string }).message || String(err));
      }
    }
  });
  dlg.addEventListener('change', async (e) => {
    const el = e.target as HTMLInputElement;
    const key = el.dataset.key, opt = el.dataset.opt as keyof Config['options'] | undefined;
    if (el.dataset.bin !== undefined) {
      const kinds = { ...draft.options.binKinds };
      if (el.value) kinds[el.dataset.bin] = el.value as BinKind;
      else delete kinds[el.dataset.bin];
      draft = { ...draft, options: { ...draft.options, binKinds: kinds } };
      render();
    } else if (el.dataset.person !== undefined) {
      const people = draft.options.people.map((p, i) => (i === Number(el.dataset.person) ? { ...p, [el.dataset.part!]: el.value } : p));
      draft = { ...draft, options: { ...draft.options, people } };
    } else if (key) {
      const id = el.value.trim().toLowerCase();
      if (id) draft.entities[key] = id;
      else delete draft.entities[key];
      el.value = id;
      el.parentElement!.querySelector('small')!.textContent = hintFor(id);
      if (key === 'cal') await loadBins();
      if ((PEOPLE as readonly string[]).includes(key)) render();
    } else if (opt) {
      const value = el.type === 'checkbox' ? el.checked : el.type === 'number' ? Number(el.value) : el.value;
      draft = { ...draft, options: { ...draft.options, [opt]: value } };
    } else if (el.id === 'su-file' && el.files?.[0]) {
      let next: Config | null = null;
      try { next = el.files[0].size < 1e6 ? sanitize(JSON.parse(await el.files[0].text())) : null; } catch { next = null; }
      el.value = '';
      if (!next) return say(S.importFailed);
      draft = next;
      render();
      say(S.imported);
      await loadBins();
    }
  });
}
