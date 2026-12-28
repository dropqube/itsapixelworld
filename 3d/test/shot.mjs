// kleine Hilfe: node test/shot.mjs name "js" [breite höhe dpr]
import { chromium } from 'playwright';
const [,, name, js, w='1280', h='800', d='1'] = process.argv;
const b = await chromium.launch(), p = await b.newPage({ locale: 'de-DE', viewport: { width: +w, height: +h }, deviceScaleFactor: +d });
p.on('console', (m) => console.log('[konsole]', m.text())); p.on('pageerror', (e) => console.log('[fehler]', e.message));
await p.goto('file://' + new URL('../dist/pixelhaus3d.html', import.meta.url).pathname); await p.waitForTimeout(700);
if (js) { const r = await p.evaluate(js); if (r !== undefined) console.log(r); await p.waitForTimeout(1100); }
await p.screenshot({ path: new URL('./bilder/' + name + '.png', import.meta.url).pathname }); await b.close();
