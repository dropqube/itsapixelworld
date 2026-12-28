// Prüft die Übersetzungen: jeder Text im Quellcode ist übersetzt, Platzhalter und HTML stimmen, nichts Überzähliges. node test/sprache.mjs [en …]
import ts from 'typescript'; import { readFileSync, readdirSync } from 'node:fs';
const root = new URL('../', import.meta.url), read = (f) => readFileSync(new URL(f, root), 'utf8'), keys = new Map(), ui = new Set();
for (const f of [...readdirSync(new URL('src/', root)).filter((n) => n.endsWith('.ts') && n !== 'i18n.ts').map((n) => 'src/' + n), 'scripts/docs.ts', 'scripts/pruefen.ts']) {
  const sf = ts.createSourceFile(f, read(f), ts.ScriptTarget.Latest, true);
  const mine = new Map(), out = { set: (k, v) => { keys.set(k, v); mine.set(k, v); } };
  (function walk(n) {
    if (ts.isCallExpression(n) && n.expression.getText() === 'tr' && ts.isStringLiteralLike(n.arguments[0])) out.set(n.arguments[0].text, f);
    if (ts.isTaggedTemplateExpression(n) && n.tag.getText() === 'tr') { const t = n.template; out.set(ts.isTemplateExpression(t) ? t.head.text + t.templateSpans.map((s, i) => `{${i}}` + s.literal.text).join('') : t.text, f); }
    ts.forEachChild(n, walk);
  })(sf); if (!/check|spec|docs|pruefen|vehicle/.test(f)) for (const k of mine.keys()) ui.add(k); // Prüfberichte und Formatbeschreibung dürfen außer Deutsch Englisch bleiben
}
const page = read('src/index.html').replace(/<(style|script)>[\s\S]*?<\/\1>/g, ''), body = page.slice(page.indexOf('<body>'));
for (const m of body.matchAll(/>([^<>]+)<|(?:aria-label|title)="([^"]+)"/g)) { const t = (m[1] ?? m[2]).trim(); if (/[A-Za-zÄÖÜäöü]{2}/.test(t) && !/^(IT'S A PIXEL WORLD|3D|🎮 2D)$/.test(t)) { keys.set(t, 'src/index.html'); ui.add(t); } }
let bad = 0; const no = (l, w, k) => { bad++; console.log(`FEHLER ${l}: ${w}: ${JSON.stringify(k)} (${keys.get(k) ?? 'nicht im Quellcode'})`); };
for (const l of process.argv.slice(2).length ? process.argv.slice(2) : readdirSync(new URL('src/lang/', root)).map((f) => f.slice(0, -5))) {
  const d = JSON.parse(read(`src/lang/${l}.json`)), set = (s, r) => (s.match(r) ?? []).sort().join('|');
  for (const k of keys.keys()) { if (!(k in d)) { if (l === 'en' || ui.has(k)) no(l, 'fehlt', k); continue; } const v = d[k];
    if (set(k, /\{\d+\}/g) !== set(v, /\{\d+\}/g)) no(l, 'Platzhalter', k); if (set(k, /<\/?\w+/g) !== set(v, /<\/?\w+/g)) no(l, 'HTML', k); if (/^\s*/.exec(k)[0] !== /^\s*/.exec(v)[0] || /\s*$/.exec(k)[0] !== /\s*$/.exec(v)[0]) no(l, 'Leerzeichen am Rand', k); }
  for (const k of Object.keys(d)) if (!keys.has(k)) no(l, 'überzählig', k);
  console.log(`${bad ? '' : 'ok '}${l}: ${keys.size} Texte`);
}
process.exit(bad ? 1 : 0);
