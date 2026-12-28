// Programm und Gestaltung in die index.html einbetten (Teil von npm run build).
// Home Assistant lässt Browser alles unter /local/ 31 Tage zwischenspeichern. Mit getrennten Dateien verweist eine alte,
// gespeicherte index.html nach einem Update auf Dateien, die es nicht mehr gibt, und die Seite erscheint ohne Gestaltung.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const D = 'dist/', read = (f) => readFileSync(D + f, 'utf8');
let html = read('index.html');
const js = html.match(/<script type="module" crossorigin src="\.\/(assets\/[^"]+\.js)"><\/script>/), css = html.match(/<link rel="stylesheet" crossorigin href="\.\/(assets\/[^"]+\.css)">/);
if (!js || !css) throw new Error('index.html: Verweis auf Programm oder Gestaltung nicht gefunden');
const code = read(js[1]).replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--'), style = read(css[1]);
if (/<\/style/i.test(style) || /url\((?!["']?data:)/.test(style)) throw new Error('Gestaltung lässt sich nicht einbetten');
const texts = JSON.stringify(Object.fromEntries(['index', 'en', 'de'].map((n) => [n, JSON.parse(read(`lang/${n}.json`))]))).replace(/</g, '\\u003c');
html = html.replace(js[0], () => `<script type="application/json" id="texts">${texts}</script>\n  <script type="module">${code}</script>`).replace(css[0], () => `<style>${style}</style>`);
if (/(src|href)="\.\/assets\//.test(html)) throw new Error('index.html verweist noch auf assets/');
const build = createHash('sha256').update(html).digest('hex').slice(0, 12);
html = html.replace('<head>', () => `<head>\n  <meta name="itsapixelworld-build" content="${build}">`);
if (!html.includes(build)) throw new Error('index.html: Kennung fehlt');
writeFileSync(D + 'index.html', html);
writeFileSync(D + 'version-2d.json', JSON.stringify({ build }) + '\n');

// Namen, auf die früher ausgelieferte Seiten verweisen: von dort zur neuen Seite, an jedem Zwischenspeicher vorbei
const OLD = ['YEralqZ6', 'Bd8FM3KU', 'DgX8oAPs', 'Bv4loWWz', 'OxoT9GjU', 'CNNJX9c9', 'DweDdWLF', 'BBsoX0m5'];
rmSync(D + 'assets', { recursive: true }); mkdirSync(D + 'assets');
for (const name of OLD) writeFileSync(`${D}assets/index-${name}.js`, `// Weiterleitung für alte, vom Browser gespeicherte Seiten
fetch('index.html', { cache: 'reload' }).catch(() => {}).finally(() => { const u = new URL(location.href); if (u.searchParams.has('neu')) return; u.searchParams.set('neu', Date.now()); location.replace(u.href); });
`);
console.log(`dist/index.html ${Math.round(html.length / 1024)} KB, eine Datei`);
