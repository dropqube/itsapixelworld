// Lädt sich eine vom Browser aufgehobene alte Fassung nach dem Update selbst neu? Eigener kleiner Server, der wie Home Assistant 31 Tage Aufheben erlaubt.
// node test/version.mjs [Ordner der 2D-Version, z. B. ../2d/dist]
import { createServer } from 'node:http'; import { readFileSync, existsSync } from 'node:fs'; import { chromium } from 'playwright';
const u = (f) => new URL(f, import.meta.url).pathname; let bad = 0; const ok = (c, n, x = '') => { console.log((c ? 'ok     ' : 'FEHLER ') + n + (c ? '' : ' ' + JSON.stringify(x))); if (!c) bad++; };
const b = await chromium.launch(), META = /(<meta name="itsapixelworld-build" content=")[^"]*/;
async function run(name, dir, page, info) {
  const now = readFileSync(dir + page, 'utf8'), build = JSON.parse(readFileSync(dir + info, 'utf8')).build; ok(now.match(META)?.[0].endsWith(build), `${name}: Seite und ${info} tragen dieselbe Kennung`, build);
  let html = now.replace(META, '$1alt'), tag = 'alt', gone = false; const hits = [];
  const srv = createServer((q, r) => { const f = decodeURIComponent(q.url.split('?')[0]).slice(1); if (f === page) hits.push(q.url);
    const body = f === page ? html : f === info ? (gone ? null : JSON.stringify({ build: tag })) : existsSync(dir + f) && !f.endsWith('/') && f ? readFileSync(dir + f) : null; r.writeHead(body === null ? 404 : 200, { 'content-type': f.endsWith('.html') ? 'text/html' : f.endsWith('.js') ? 'text/javascript' : 'application/json', 'cache-control': 'public, max-age=2678400' }); r.end(body ?? ''); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${srv.address().port}/${page}`, c = await b.newContext(), p = await c.newPage(); let loads = 0; p.on('load', () => loads++);
  const shown = () => p.evaluate(() => document.querySelector('meta[name="itsapixelworld-build"]').content), visit = async (ms = 3500) => { loads = 0; await p.goto(url); await p.waitForTimeout(ms); };
  await visit(1500); ok((await shown()) === 'alt' && loads === 1, `${name}: gleiche Fassung lädt nicht neu`, loads);
  gone = true; await visit(1500); ok(loads === 1, `${name}: fehlt die Kennungsdatei, passiert nichts`, loads); gone = false;
  html = now; tag = build; await visit(); ok((await shown()) === build && loads === 2, `${name}: nach dem Update einmal neu geladen, neue Fassung zu sehen`, [await shown(), loads]);
  await visit(1500); ok((await shown()) === build && loads === 1, `${name}: danach Ruhe`, loads);
  tag = 'nur-die-datei-ist-neu'; await visit(4500); ok(loads <= 2, `${name}: halb kopiertes Update führt zu keiner Schleife`, loads); await visit(2000); ok(loads === 1, `${name}: auch beim nächsten Öffnen nicht`, loads);
  await c.setOffline(true); await p.waitForTimeout(300); ok(!!(await shown()), `${name}: ohne Netz bleibt die Seite stehen`); srv.closeAllConnections(); srv.close(); await c.close();
}
const two = process.argv[2] ? process.argv[2].replace(/\/?$/, '/') : null;
await Promise.all([run('3D', u('../dist/'), 'pixelhaus3d.html', 'version-3d.json'), ...(two ? [run('2D', two, 'index.html', 'version-2d.json')] : [])]); await b.close(); process.exit(bad ? 1 : 0);
