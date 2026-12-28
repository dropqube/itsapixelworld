/* Sprache: feste Wahl aus der Einrichtung, sonst die von Home Assistant, sonst die des Browsers.
   Die Texte liegen als Sprachdateien unter lang/ und werden beim Start geladen; was einer Datei
   fehlt, kommt aus der englischen. Ein Wechsel lädt die Seite neu. */
import type { Dict } from './types';
import { PARAMS } from './params';
import { wish } from '../ui/embed';

export const LANG_KEY = 'ipwLang';
type Tree = { [key: string]: unknown };

/** Englisch und Deutsch stecken auch in der index.html selbst (scripts/one-file.mjs), in der Entwicklung leer */
const embeddedTexts = JSON.parse(document.querySelector('#texts')?.textContent || '{}') as Record<string, Tree>;

async function file(name: string): Promise<Tree | null> {
  try {
    const response = await fetch(`./lang/${name}.json`, { cache: 'no-cache' });
    if (response.ok) return await response.json();
  } catch { /* vom PC geöffnet oder Datei fehlt: eingebettete Fassung */ }
  return embeddedTexts[name] ?? null;
}

/** verfügbare Sprachen aus lang/index.json: Kürzel und Eigenname */
export const LANGUAGES = Object.entries((await file('index')) ?? { en: 'English' }) as [string, string][];

/** passende Sprachdatei zu einem Kürzel wie „de-AT“, „zh-CN“ oder „no“ */
export function toLang(tag: string | null | undefined): string | null {
  if (!tag) return null;
  const wanted = tag.toLowerCase(), base = wanted.split('-')[0].replace(/^no$/, 'nb');
  const codes = LANGUAGES.map(([code]) => code);
  return codes.find((c) => c.toLowerCase() === wanted) ?? codes.find((c) => c.toLowerCase() === base) ?? codes.find((c) => c.toLowerCase().split('-')[0] === base) ?? 'en';
}

// in der 3D-Version eingeblendet gilt deren Sprache
export const lang = toLang(wish('lang')) ?? toLang(localStorage.getItem(LANG_KEY)) ?? toLang(navigator.language) ?? 'en';

const isTree = (v: unknown): v is Tree => !!v && typeof v === 'object' && !Array.isArray(v);

/** die gewählte Sprache über die englische legen */
function merge(base: unknown, over: unknown, path: string): unknown {
  if (over === undefined || over === null) return base;
  if (isTree(base) && !(path in PARAMS)) {
    const extra = isTree(over) ? over : {};
    return Object.fromEntries(Object.entries(base).map(([k, v]) => [k, merge(v, extra[k], path ? `${path}.${k}` : k)]));
  }
  if (Array.isArray(base)) return Array.isArray(over) && over.length === base.length ? over : base;
  return typeof over === typeof base || path in PARAMS ? over : base;
}

/** Texte mit Platzhaltern werden zu Funktionen; Mehrzahlformen wählt die Sprache selbst */
function build(value: unknown, path: string, plural: Intl.PluralRules): unknown {
  const names = (PARAMS as Record<string, readonly string[]>)[path];
  if (names) {
    return (...args: (string | number)[]) => {
      const forms = value as string | Record<string, string>;
      const text = typeof forms === 'string' ? forms : forms[plural.select(Number(args[names.indexOf('n')]))] ?? forms.other;
      return text.replace(/\{(\w+)\}/g, (all, name) => (names.includes(name) ? String(args[names.indexOf(name)]) : all));
    };
  }
  if (!isTree(value)) return value;
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, build(v, path ? `${path}.${k}` : k, plural)]));
}

const english = await file('en');
if (!english) {
  document.body.textContent = 'lang/en.json is missing.';
  throw new Error('lang/en.json is missing');
}
const chosen = merge(english, lang === 'en' ? null : await file(lang), '') as Tree;

function supported(tag: string) {
  try { return Intl.DateTimeFormat.supportedLocalesOf(tag).length ? tag : 'en-GB'; } catch { return 'en-GB'; }
}
export const locale = supported(String(chosen.locale));
export const L = build(chosen, '', new Intl.PluralRules(locale)) as Dict;
