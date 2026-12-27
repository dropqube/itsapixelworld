// Baut dist/pixelhaus3d.html (eine Datei, ohne Netz), das Prüfwerkzeug, das Schema und die Dokumente
import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), out = (f, t) => writeFileSync(new URL('../' + f, import.meta.url), t);
mkdirSync(new URL('../dist', import.meta.url), { recursive: true });
await build({ entryPoints: ['scripts/pruefen.ts'], bundle: true, platform: 'node', format: 'esm', outfile: 'dist/pruefen.mjs', banner: { js: '#!/usr/bin/env node' } });
await build({ entryPoints: ['scripts/docs.ts'], bundle: true, platform: 'node', format: 'esm', outfile: 'dist/docs.mjs' });
const docs = await import(new URL('../dist/docs.mjs', import.meta.url));
const schema = docs.schema(), format = docs.format(read('docs/HAUSDATEI.vorlage.md')), prompt = docs.prompt(read('docs/KI-PROMPT.vorlage.md'));
out('dist/haus.schema.json', schema); out('dist/HAUSDATEI.md', format); out('dist/KI-PROMPT.md', prompt); out('dist/UNTERLAGEN.md', docs.format(read('docs/UNTERLAGEN.vorlage.md')));
const only = prompt.split('<!-- PROMPT -->')[1].trim();
const BILDER = JSON.stringify(['grundriss', 'lageplan', 'handskizze'].map((n) => 'data:image/png;base64,' + readFileSync(new URL(`../src/bilder/${n}.png`, import.meta.url)).toString('base64')));
const js = await build({ entryPoints: ['src/main.ts'], bundle: true, minify: true, format: 'iife', target: 'es2021', write: false, define: { BILDER, SAMPLE: JSON.stringify(read('beispiele/beispielhaus.json')), PROMPT: JSON.stringify(only), ANGABEN: JSON.stringify(read('docs/UNTERLAGEN.vorlage.md').split('```\n')[1].trim()) } });
const safe = js.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = read('src/index.html').replace('/*CSS*/', () => read('src/styles.css')).replace('/*JS*/', () => safe);
out('dist/pixelhaus3d.html', html);
console.log(`dist/pixelhaus3d.html ${(html.length / 1024).toFixed(0)} KB`);
