// node test/haus.mjs datei.json präfix "name=js" ... : lädt eine Hausdatei und macht Bilder
import { chromium } from 'playwright'; import { readFileSync } from 'node:fs';
const [,, file, pre, ...shots] = process.argv, u = (f) => new URL(f, import.meta.url).pathname;
const b = await chromium.launch(), p = await b.newPage({ locale: 'de-DE', viewport: { width: 1280, height: 800 } });
p.on('pageerror', (e) => console.log('[fehler]', e.message));
await p.goto('file://' + u('../dist/pixelhaus3d.html')); await p.waitForTimeout(500);
await p.setInputFiles('#file', file); await p.waitForTimeout(900);
console.log(await p.evaluate(() => [proto.current?.house?.name ?? Object.keys(proto.current ?? {}).join(), document.querySelector('dialog[open]')?.innerText?.slice(0, 400)]));
await p.evaluate(() => document.querySelector('dialog[open]')?.close());
for (const s of shots) { const i = s.indexOf('='); const r = await p.evaluate(s.slice(i + 1)); if (r !== undefined && r !== null) console.log(s.slice(0, i), JSON.stringify(r)); await p.waitForTimeout(1300); await p.screenshot({ path: u(`bilder/${pre}-${s.slice(0, i)}.png`) }); }
await b.close();
