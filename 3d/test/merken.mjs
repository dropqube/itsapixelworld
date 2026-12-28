// Browsertest: das eigene Haus wird gemerkt, überlebt Neustart und Update und lässt sich vergessen
import { chromium } from 'playwright';
import { mkdtempSync, copyFileSync, readFileSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
const u = (f) => new URL(f, import.meta.url).pathname; let bad = 0;
const ok = (c, t, x = '') => { console.log(`${c ? 'ok    ' : 'FEHLER'} ${t}${c || x === '' ? '' : ' → ' + JSON.stringify(x)}`); if (!c) bad++; };
const dir = mkdtempSync(join(tmpdir(), 'merken-')), page = join(dir, 'app', 'pixelhaus3d.html'), prof = join(dir, 'profil'); mkdirSync(join(dir, 'app')); copyFileSync(u('../dist/pixelhaus3d.html'), page);
let c, p; const boot = async () => { c = await chromium.launchPersistentContext(prof, { locale: 'de-DE', viewport: { width: 1100, height: 760 } }); p = await c.newPage(); p.on('pageerror', (e) => ok(false, 'Seitenfehler', e.message)); p.on('console', (m) => m.type() === 'error' && !/ERR_FILE_NOT_FOUND/.test(m.text()) && ok(false, 'Konsole', m.text())); await p.goto('file://' + page); await p.waitForTimeout(500); };
const name = () => p.evaluate(() => proto.current.house.name), close = () => p.evaluate(() => document.querySelector('dialog').close()), again = async () => { await p.reload(); await p.waitForTimeout(500); }, store = () => p.evaluate(() => JSON.parse(localStorage.getItem('pixelhaus3d.haus')));
const file = u('../beispiele/testhaus-veranda.json'), own = JSON.parse(readFileSync(file, 'utf8')).name;
try {
  await boot(); const sample = await name();
  await p.click('#facade'); await p.click('[data-s=plain]'); await close(); ok((await store()) === null, 'Änderungen am Beispielhaus werden nicht gemerkt'); await again(); ok((await name()) === sample, 'ohne eigenes Haus startet das Beispielhaus');
  await p.setInputFiles('#file', file); await p.waitForTimeout(500); ok((await name()) === own && /gemerkt/.test(await p.innerText('#body')), 'eigene Datei geladen und gemerkt'); await p.screenshot({ path: u('bilder/m-1.png') }); await close();
  await again(); ok((await name()) === own && !(await p.evaluate(() => document.querySelector('dialog').open)), 'nach dem Neuladen öffnet sich das eigene Haus, ohne Fenster');
  // Wandfarbe, Gerät und Boden
  await p.click('#facade'); await p.fill('#hex', '#123abc'); await p.press('#hex', 'Tab'); await p.waitForTimeout(200); ok(/merkt sich die Änderung/.test(await p.innerText('#body')), 'Hinweis im Farbfenster'); await close();
  const g = await p.evaluate(() => { const s = proto.scene, l = s.m.house.outside; return l.areas.length; });
  if (g) { await p.click('#device'); await p.selectOption('[data-area="0"]', 'gravel'); await close(); }
  await p.click('#device'); await p.click('[data-add="tree"]'); const spots = await p.evaluate(() => { const s = proto.scene, r = document.querySelector('canvas').getBoundingClientRect(), o = []; for (let a = -8; a < 22; a += 1) for (let b = -8; b < 22; b += 1) { const q = s.project(a, b, 0), X = (q[0] + s.cam.ox) * s.K, Y = (q[1] + s.cam.oy) * s.K; if (X > 5 && Y > 5 && X < r.width - 5 && Y < r.height - 5 && typeof s.place(X, Y, 'tree') !== 'string') o.push([X + r.x, Y + r.y]); } return o; }); await p.mouse.click(...spots[0]); await p.waitForTimeout(300); ok(await p.isVisible('#keep'), 'Baum aufgestellt', spots.length); await close();
  // Browser ganz beenden, Update über die alte Datei kopieren, neu starten
  await c.close(); writeFileSync(page, readFileSync(page, 'utf8') + '\n<!-- neue Fassung -->\n'); await boot();
  const h = await p.evaluate(() => { const h = proto.current.house; return { n: h.name, c: h.facade.color, f: h.outside.areas[0]?.floor, t: h.outside.items.some((i) => i.id === 'tree') }; }); ok(h.n === own && h.c === '#123abc' && (!g || h.f === 'gravel') && h.t, 'Haus samt Farbe, Boden und Baum nach Browserneustart und Update da', h);
  await p.click('#load'); ok(/noch nicht als Datei gesichert/.test(await p.innerText('#body')), 'erinnert an ungesicherte Änderungen'); await p.screenshot({ path: u('bilder/m-2.png') });
  // Beispielhaus ansehen verdrängt das eigene nicht
  await p.click('#sample'); await p.waitForTimeout(400); ok((await name()) === sample && (await p.isVisible('#homeOpen')), 'Beispielhaus geladen, eigenes bleibt gemerkt'); await close();
  await p.click('#facade'); await p.click('[data-s=plain]'); await close(); await p.click('#load'); await p.click('#homeOpen'); await p.waitForTimeout(400); ok((await name()) === own && (await p.evaluate(() => proto.current.house.facade.color)) === '#123abc' && (await store()).unsaved, '„Mein Haus öffnen“ holt es mit allen Änderungen zurück');
  const dl = p.waitForEvent('download'); await p.click('#homeSave'); const d = JSON.parse(readFileSync(await (await dl).path(), 'utf8')); ok(d.facade.color === '#123abc' && !(await store()).unsaved && !/noch nicht als Datei/.test(await p.innerText('#body')), 'Speichern sichert die Datei und nimmt die Erinnerung weg');
  // fehlerhafte Datei ersetzt das gemerkte Haus nicht
  await p.fill('#text', '{"format":"itsapixelworld-house","version":1}'); await p.click('#check'); await p.waitForTimeout(200); ok(JSON.parse((await store()).text).name === own, 'fehlerhafte Datei verdrängt das gemerkte Haus nicht'); await close();
  // voller Speicher
  await p.evaluate(() => { Storage.prototype.old = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new Error('voll'); }; }); await p.click('#facade'); await p.click('[data-s=plain]'); ok(/konnte die Änderung nicht merken/.test(await p.innerText('#body')), 'voller Speicher wird gemeldet'); await close(); await p.evaluate(() => { Storage.prototype.setItem = Storage.prototype.old; });
  // unlesbares gemerktes Haus
  const good = await store(); await p.evaluate((k) => { const j = JSON.parse(k.text); j.levels[0].height = 'hoch'; localStorage.setItem('pixelhaus3d.haus', JSON.stringify({ text: JSON.stringify(j) })); }, good); await again(); ok((await name()) === sample && /ließ sich nicht öffnen/.test(await p.innerText('#body')) && !!(await store()), 'unlesbares Haus: Beispielhaus mit Bericht, nichts gelöscht'); await p.screenshot({ path: u('bilder/m-3.png') });
  await p.evaluate(() => localStorage.setItem('pixelhaus3d.haus', '{kaputt')); await again(); ok((await name()) === sample, 'zerstörter Speicher: Beispielhaus startet');
  // Vergessen
  await p.evaluate((k) => localStorage.setItem('pixelhaus3d.haus', JSON.stringify(k)), good); await again(); await p.click('#load'); await p.click('#homeForget'); ok(!!(await store()), 'Vergessen fragt erst nach'); await p.click('#homeForget'); ok((await store()) === null && (await name()) === own, 'vergessen, Haus bleibt bis zum Neuladen offen'); await close(); await p.click('#facade'); await p.click('[data-s=plain]'); await close(); ok((await store()) === null, 'nach dem Vergessen wird nichts mehr gemerkt'); await again(); ok((await name()) === sample, 'danach startet wieder das Beispielhaus');
  // Wer kann mitlesen? Andere lokale Seite im selben Browser (nur Auskunft)
  await p.evaluate(() => localStorage.setItem('probe', 'ja')); mkdirSync(join(dir, 'fremd')); writeFileSync(join(dir, 'fremd', 'x.html'), '<p>x</p>'); const q = await c.newPage(); await q.goto('file://' + join(dir, 'fremd', 'x.html')); console.log('Auskunft: andere lokale HTML-Datei sieht den Speicher:', await q.evaluate(() => localStorage.getItem('probe')));
} catch (e) { ok(false, 'Test abgebrochen', e.message.slice(0, 400)); }
await c?.close(); rmSync(dir, { recursive: true, force: true }); process.exit(bad ? 1 : 0);
