// Bilder für die eigene Sichtprüfung: node test/szene.mjs datei.png "vorher-js" wartezeit [breite höhe] …  Mehrere Fälle als JSON auf stdin: [{n,js,t,w,h,clip}]
import { chromium } from 'playwright'; import { readFileSync } from 'node:fs';
const list = JSON.parse(readFileSync(0, 'utf8')), b = await chromium.launch(), u = (f) => new URL(f, import.meta.url).pathname;
await Promise.all([0, 1, 2].map(async (k) => { for (const q of list.filter((_, i) => i % 3 === k)) {
  const p = await b.newPage({ locale: 'de-DE', viewport: { width: q.w ?? 900, height: q.h ?? 640 } }); p.on('pageerror', (e) => console.log('[fehler]', q.n, e.message)); p.on('console', (m) => m.type() === 'error' && !/ERR_FILE_NOT_FOUND/.test(m.text()) && console.log('[konsole]', q.n, m.text()));
  await p.goto('file://' + u('../dist/pixelhaus3d.html')); await p.waitForTimeout(400); await p.evaluate(() => { proto.scene.selfLife = false; window.T = (id) => { const s = proto.scene, l = s.usable(true).find((i) => i.id === id || i.type === id), lv = s.levelOf(l), a = s.acts.spot(l, lv); s.fig.level = lv; [s.fig.x, s.fig.y] = a; s.fig.z = s.fig.floor(); return s.use(l); }; });
  if (q.js) { const r = await p.evaluate(q.js); if (r !== undefined) console.log(q.n, JSON.stringify(r)); } await p.waitForTimeout(q.t ?? 1200); await p.screenshot({ path: u(`bilder/${q.n}.png`), clip: q.clip }); await p.close(); } }));
await b.close();
