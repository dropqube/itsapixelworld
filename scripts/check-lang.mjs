// Prüft die Sprachdateien gegen die englische: fehlende Texte, Platzhalter, verbotene Zeichen  (Teil von npm run build)
import { readFileSync, readdirSync } from 'node:fs';

const DIR = 'public/lang/';
const read = (f) => JSON.parse(readFileSync(DIR + f, 'utf8'));
const english = read('en.json'), index = read('index.json');
const files = readdirSync(DIR).filter((f) => f.endsWith('.json') && f !== 'index.json');
const problems = [];

const placeholders = (v) => [...new Set([...String(v).matchAll(/\{\w+\}/g)].map((m) => m[0]))].sort().join();
const isPlural = (v) => v && typeof v === 'object' && !Array.isArray(v) && typeof v.other === 'string';

function compare(a, b, path, file) {
  const report = (what) => problems.push(`${file}: ${path} – ${what}`);
  if (b === undefined) return report('fehlt');
  if (typeof a === 'string' || isPlural(a)) {
    if (typeof a === 'string' && typeof b !== 'string') return report('sollte Text sein');
    if (isPlural(a) && !isPlural(b)) return report('braucht Mehrzahlformen mit "other"');
    const texts = typeof b === 'string' ? [b] : Object.values(b);
    if (texts.some((t) => /[<>"]/.test(t))) report('enthält < > oder "');
    const wanted = placeholders(isPlural(a) ? a.other : a), got = placeholders(isPlural(a) ? b.other : b);
    if (wanted !== got) report(`Platzhalter ${got || '(keine)'} statt ${wanted || '(keine)'}`);
    return;
  }
  if (Array.isArray(a)) {
    if (!Array.isArray(b) || b.length !== a.length) return report(`braucht ${a.length} Einträge`);
    return a.forEach((v, i) => compare(v, b[i], `${path}[${i}]`, file));
  }
  for (const [k, v] of Object.entries(a)) compare(v, b[k], path ? `${path}.${k}` : k, file);
  for (const k of Object.keys(b)) if (!(k in a)) problems.push(`${file}: ${path}.${k} – unbekannter Schlüssel`);
}

for (const f of files) {
  compare(english, read(f), '', f);
  if (!(f.replace('.json', '') in index)) problems.push(`${f}: fehlt in index.json`);
}
for (const code of Object.keys(index)) if (!files.includes(code + '.json')) problems.push(`index.json: ${code}.json gibt es nicht`);

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`${files.length} Sprachdateien vollständig.`);
