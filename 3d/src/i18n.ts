/* Sprachen. Der deutsche Text im Quellcode ist zugleich der Schlüssel; Übersetzungen stehen in src/lang/<kürzel>.json.
   de und en sind vollständig. In den übrigen Sprachen bleiben Prüfberichte und Formatbeschreibung Englisch, passend zum englischen KI-Prompt.
   Neue Sprache: Datei anlegen, hier eintragen, `node test/sprache.mjs` sagt, was fehlt. Fehlt ein Text, erscheint er auf Englisch oder Deutsch. */
import en from './lang/en.json';

/** übrige Sprachen: Texte in der Reihenfolge von en.json, 0 = fehlt; trägt scripts/build.mjs ein */ declare const MORE: Record<string, (string | 0)[]> | undefined;
const more: Record<string, (string | 0)[]> = typeof MORE === 'undefined' ? {} : MORE;

const DICTS: Record<string, Record<string, string>> = { en };
/** Eigenname je Sprache, für die Auswahl */
export const LANGUAGES: Record<string, string> = { de: 'Deutsch', en: 'English', cs: 'Čeština', da: 'Dansk', es: 'Español', fi: 'Suomi', fr: 'Français', it: 'Italiano', nb: 'Norsk', nl: 'Nederlands', pl: 'Polski', pt: 'Português', ru: 'Русский', sv: 'Svenska', 'zh-Hans': '简体中文' };
const SAME: Record<string, string> = { zh: 'zh-Hans', no: 'nb', nn: 'nb' };
/** eigene Wahl in 3D */ export const LANG_KEY = 'pixelhaus3d.lang';
/** Wahl der 2D-Version; sie übernimmt dort die Sprache des Home-Assistant-Profils */ const LANG_2D = 'ipwLang';

const to = (tag: string | null | undefined) => { if (!tag) return null; const k = tag.toLowerCase().split('-')[0], l = SAME[k] ?? k; return l in LANGUAGES ? l : 'en'; };
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
export const lang: string = typeof window === 'undefined' ? to((globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.IPW_LANG) ?? 'de' : to(read(LANG_KEY)) ?? to(read(LANG_2D)) ?? to(navigator.language) ?? 'en';
/** für Zahlen und Uhrzeiten */ export const locale = lang === 'de' ? 'de-DE' : lang === 'en' ? 'en-GB' : lang;
if (more[lang]) DICTS[lang] = Object.fromEntries(Object.keys(en).flatMap((k, i) => (more[lang][i] ? [[k, more[lang][i] as string]] : [])));
const dict = lang === 'de' ? null : DICTS[lang] ?? DICTS.en;
const find = (k: string) => (dict ? dict[k] ?? DICTS.en[k] ?? k : k);

/** tr('Text') oder tr`Text mit ${wert}`; im Schlüssel steht {0}, {1} … für die Werte */
export function tr(s: string | TemplateStringsArray, ...v: unknown[]): string {
  if (typeof s === 'string') return find(s); const k = s.reduce((a, t, i) => a + (i ? `{${i - 1}}` : '') + t, ''); return find(k).replace(/\{(\d+)\}/g, (_, i) => String(v[+i]));
}
/** feste Texte in index.html */
export function translatePage(root: HTMLElement) {
  document.documentElement.lang = lang; if (!dict) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) { const t = n.nodeValue!.trim(); const u = t && (dict[t] ?? DICTS.en[t]); if (u && !/SCRIPT|STYLE/.test(n.parentElement!.tagName)) n.nodeValue = n.nodeValue!.replace(t, () => u); }
  root.querySelectorAll('[aria-label],[title]').forEach((e) => { for (const a of ['aria-label', 'title']) { const t = e.getAttribute(a); const u = t && (dict[t] ?? DICTS.en[t]); if (u) e.setAttribute(a, u); } });
}
