// Baut dist/pixelhaus3d.html (eine Datei, ohne Netz), das Prüfwerkzeug, das Schema und die Dokumente
import { build } from 'esbuild';
import { english } from './sample.mjs';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), out = (f, t) => writeFileSync(new URL('../' + f, import.meta.url), t);
mkdirSync(new URL('../dist', import.meta.url), { recursive: true });
await build({ entryPoints: ['scripts/pruefen.ts'], bundle: true, platform: 'node', format: 'esm', outfile: 'dist/pruefen.mjs', banner: { js: '#!/usr/bin/env node' } });
await build({ entryPoints: ['scripts/docs.ts'], bundle: true, platform: 'node', format: 'esm', outfile: 'dist/docs.mjs' });
// Dokumente, Schema und die Texte fürs Programm je Sprache. Die Vorlagen liegen in docs/, erzeugt wird nach dist/.
const FILES = { de: { doc: ['HAUSDATEI', 'KI-PROMPT', 'UNTERLAGEN', 'AUTO-PROMPT'], schema: 'haus', bilder: ['grundriss', 'lageplan', 'handskizze'] }, en: { doc: ['HOUSE-FILE', 'AI-PROMPT', 'DOCUMENTS', 'CAR-PROMPT'], schema: 'house', bilder: ['floor-plan', 'site-plan', 'sketch'] } }, TEXTS = {};
const german = read('beispiele/beispielhaus.json'); out('beispiele/sample-house.json', english(german));
for (const [lang, f] of Object.entries(FILES)) {
  process.env.IPW_LANG = lang; const docs = await import(new URL(`../dist/docs.mjs?${lang}`, import.meta.url)), [format, prompt, papers, car] = f.doc.map((n) => docs.fill(read(`docs/${n}.vorlage.md`)));
  f.doc.forEach((n, i) => out(`dist/${n}.md`, [format, prompt, papers, car][i])); out(`dist/${f.schema}.schema.json`, docs.schema());
  TEXTS[lang] = { sample: lang === 'de' ? german : english(german), prompt: prompt.split('<!-- PROMPT -->')[1].trim(), auto: car.split('<!-- PROMPT -->')[1].trim(), angaben: papers.split('```\n')[1].trim(), bilder: f.bilder.map((n) => 'data:image/png;base64,' + readFileSync(new URL(`../src/bilder/${n}.png`, import.meta.url)).toString('base64')) };
}
// übrige Sprachen nur als Werte, die Schlüssel stehen schon in en.json
const keys = Object.keys(JSON.parse(read('src/lang/en.json'))), MORE = {};
for (const f of readdirSync(new URL('../src/lang', import.meta.url))) if (f !== 'en.json') { const d = JSON.parse(read('src/lang/' + f)); MORE[f.slice(0, -5)] = keys.map((k) => d[k] ?? 0); }
const js = await build({ entryPoints: ['src/main.ts'], bundle: true, minify: true, format: 'iife', target: 'es2021', write: false, define: { TEXTS: JSON.stringify(TEXTS), MORE: JSON.stringify(MORE) } });
const safe = js.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = read('src/index.html').replace('/*CSS*/', () => read('src/styles.css')).replace('/*JS*/', () => safe);
const id = createHash('sha256').update(html).digest('hex').slice(0, 12), page = html.replace('<head>', () => `<head><meta name="itsapixelworld-build" content="${id}">`); if (!page.includes(id)) throw new Error('Kennung fehlt');
out('dist/pixelhaus3d.html', page); out('dist/version-3d.json', JSON.stringify({ build: id }) + '\n');
console.log(`dist/pixelhaus3d.html ${(html.length / 1024).toFixed(0)} KB`);
