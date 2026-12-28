// vier Ansichten auf einem Bild: node test/grid.mjs datei präfix tag|nacht ansicht [clip x,y,w,h]
import { chromium } from 'playwright'; const [,, file, pre, time, view] = process.argv, u = (f) => new URL(f, import.meta.url).pathname;
const b = await chromium.launch(), p = await b.newPage({ locale: 'de-DE', viewport: { width: 1000, height: 700 } }); p.on('pageerror', (e) => console.log('FEHLER', e.message));
await p.goto('file://' + u('../dist/pixelhaus3d.html')); await p.setInputFiles('#file', file); await p.waitForTimeout(500);
await p.evaluate(([t, v]) => { document.querySelector('dialog[open]')?.close(); proto.scene.setNight(t === 'nacht'); document.querySelector(`[data-v="${v}"]`)?.click(); }, [time, view]);
const out = []; for (let i = 0; i < 4; i++) { await p.waitForTimeout(900); out.push((await p.locator('canvas').first().screenshot()).toString('base64')); await p.evaluate(() => document.querySelector('#right').click()); }
const q = await b.newPage({ locale: 'de-DE', viewport: { width: 1960, height: 1100 } }); await q.setContent('<body style="margin:0;font-size:0">' + out.map((d) => `<img width=980 src="data:image/png;base64,${d}">`).join('')); await q.screenshot({ path: u(`bilder/${pre}.png`), fullPage: true }); await b.close();
