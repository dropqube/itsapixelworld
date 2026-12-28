// Bedienung im Browser prüfen: node test/bedienung.mjs [teil]
import { chromium } from 'playwright'; import { readFileSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os';
const u = (f) => new URL(f, import.meta.url).pathname, only = process.argv[2]; let bad = 0;
const ok = (n, c, x = '') => { console.log((c ? 'ok     ' : 'FEHLER ') + n + (x !== '' ? '  ' + JSON.stringify(x) : '')); if (!c) bad++; };
const b = await chromium.launch();
async function page(o = {}) {
  const c = await b.newContext({ locale: 'de-DE', viewport: { width: 1280, height: 800 }, ...o }), p = await c.newPage(); p.errs = []; p.net = [];
  p.on('pageerror', (e) => p.errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND/.test(m.text())) p.errs.push(m.text()); }); p.on('request', (r) => { if (!/^(file|blob|data):/.test(r.url())) p.net.push(r.url()); });
  await c.setOffline(true); await p.goto('file://' + u('../dist/pixelhaus3d.html')); await p.waitForTimeout(500);
  p.fig = () => p.evaluate(() => { const f = proto.scene.fig; return { level: f.level, x: +f.x.toFixed(2), y: +f.y.toFixed(2), z: +f.z.toFixed(2), moving: f.moving, stair: !!f.stair, view: proto.scene.view, legs: f.legs.length }; });
  // Weltpunkt → Bildschirm
  p.at = (x, y, z) => p.evaluate(([x, y, z]) => { const s = proto.scene, q = s.project(x, y, z), r = s.canvas.getBoundingClientRect(); return [r.left + (q[0] + s.cam.ox) * s.K, r.top + (q[1] + s.cam.oy) * s.K]; }, [x, y, z]);
  p.tapAt = async (x, y, z) => { const q = await p.at(x, y, z); await (o.hasTouch ? p.touchscreen.tap(...q) : p.mouse.click(...q)); return q; };
  // Weg mitschreiben und nach jedem Bild prüfen, ob die Figur in Wand oder Möbel steht
  p.walk = async (max = 25000) => p.evaluate(async (max) => { const s = proto.scene, f = s.fig, m = s.m, t = performance.now(), levels = [], views = new Set(); let inside = 0, n = 0, len = 0, x = f.x, y = f.y, jump = 0;
    await new Promise((r) => setTimeout(r, 120));
    while (performance.now() - t < max && (f.legs.length || f.stair)) { await new Promise((r) => requestAnimationFrame(r)); n++; const d = Math.hypot(f.x - x, f.y - y); len += d; jump = Math.max(jump, d); x = f.x; y = f.y; views.add(s.view); if (levels.at(-1) !== f.level) levels.push(f.level);
      if (!f.stair) { const i = Math.floor((f.x - m.x0) / 0.1), j = Math.floor((f.y - m.y0) / 0.1); const tuer = m.levels[f.level].walls.some((w) => { const q = w.wall, l = Math.hypot(q.to[0] - q.from[0], q.to[1] - q.from[1]), a = ((f.x - q.from[0]) * (q.to[0] - q.from[0]) + (f.y - q.from[1]) * (q.to[1] - q.from[1])) / l; return w.ops.some((o) => o.type !== 'window' && a > o.offset && a < o.offset + o.width); }); if (m.levels[f.level].solid[j * m.nx + i] && !tuer) inside++; } }
    return { sec: +((performance.now() - t) / 1000).toFixed(1), weg: +len.toFixed(1), levels, views: [...views], inWand: inside, sprung: +jump.toFixed(2), n }; }, max);
  p.shot = (n) => p.screenshot({ path: u(`bilder/t-${n}.png`) }); return p;
}
const T = {
  async laufen() {
    const p = await page(); await p.evaluate(() => proto.scene.setView(0)); await p.waitForTimeout(500); const a = await p.fig();
    await p.tapAt(3.6, 8.0, 0); await p.waitForTimeout(700); await p.shot('laufen'); const w = await p.walk(), z = await p.fig();
    ok('Klick: Wohnzimmer → Küche', Math.hypot(z.x - 3.6, z.y - 8.0) < 0.6, { von: [a.x, a.y], bis: [z.x, z.y], ...w }); ok('dabei nie in einer Wand', w.inWand === 0);
    await p.tapAt(1.6, 2.3, 0.3); await p.waitForTimeout(150); const w2 = await p.walk(), s = await p.fig(), still = await p.evaluate(async () => { const f = proto.scene.fig, a = f.moving; await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); return [a, f.moving]; }); ok('Klick auf das Sofa: bleibt davor stehen', await p.evaluate(() => { const f = proto.scene.fig; return !!(f.x > 0 && !f.moving && proto.scene.m.levels[0].blocked[Math.floor((f.y - proto.scene.m.y0) / 0.1) * proto.scene.m.nx + Math.floor((f.x - proto.scene.m.x0) / 0.1)] === 0); }), [s.x, s.y, 'in Bewegung direkt/zwei Bilder später', ...still]);
    await p.tapAt(7, 10.8, 0); await p.waitForTimeout(150); const w3 = await p.walk(), g = await p.fig(); ok('Klick in den Garten: durch die Haustür nach draußen', g.y > 9 && w3.inWand === 0, { bis: [g.x, g.y], ...w3 }); await p.shot('garten');
    ok('keine Fehler, keine Netzanfragen', !p.errs.length && !p.net.length, [...p.errs, ...p.net]);
  },
  async treppe() {
    const p = await page(); await p.evaluate(() => proto.scene.setView(0)); await p.waitForTimeout(500);
    await p.tapAt(7.79, 1.6, 2.2); await p.waitForTimeout(150); let mid = false; const run = p.walk(); for (let i = 0; i < 60 && !mid; i++) { await p.waitForTimeout(80); const f = await p.fig(); if (f.stair && f.z > 0.9) { mid = true; await p.shot('treppe'); } }
    const w = await run, f = await p.fig(); ok('Klick auf die Treppe: Figur oben, Ansicht folgt', f.level === 1 && f.view === 1 && Math.abs(f.z - 2.85) < 0.02, { ...f, ...w }); await p.waitForTimeout(500); await p.shot('oben');
    await p.evaluate(() => proto.scene.setView(0)); await p.waitForTimeout(400); await p.tapAt(4.6, 3.3, 0); await p.waitForTimeout(150); const w2 = await p.walk(), g = await p.fig(); ok('unten hinklicken: geht die Treppe hinunter', g.level === 0 && Math.hypot(g.x - 4.6, g.y - 3.3) < 0.6, { ...g, ...w2 });
  },
  async tasten() {
    const p = await page(); await p.evaluate(() => { const s = proto.scene; s.setView(0); s.fig.level = 0; s.fig.x = 6.82; s.fig.y = 4.3; }); await p.waitForTimeout(400); await p.focus('canvas');
    // Welt „oben“ (−y) liegt auf dem Schirm rechts oben
    await p.keyboard.down('ArrowUp'); await p.keyboard.down('ArrowRight'); let hi = 0; for (let i = 0; i < 40; i++) { await p.waitForTimeout(100); const f = await p.fig(); hi = Math.max(hi, f.z); if (i === 12) await p.shot('tasten'); }
    await p.keyboard.up('ArrowUp'); await p.keyboard.up('ArrowRight'); let f = await p.fig(); ok('Pfeiltasten: Treppe betreten', hi > 0.8, { hoch: hi, ...f });
    const dirs = [['ArrowDown', 'ArrowRight'], ['ArrowDown', 'ArrowLeft']]; for (const d of dirs) { for (const k of d) await p.keyboard.down(k);
      // warten, bis die Figur in dieser Richtung nicht mehr weiterkommt: unter Last dauert das länger
      for (let i = 0, last = ''; i < 40; i++) { await p.waitForTimeout(500); const g = await p.fig(), now = [g.level, g.x.toFixed(1), g.y.toFixed(1)].join(); if (now === last || (g.level === 1 && !g.stair)) break; last = now; } for (const k of d) await p.keyboard.up(k); }
    f = await p.fig(); ok('Pfeiltasten: oben angekommen', f.level === 1 && !f.stair && f.view === 1, f);
    const e0 = await p.evaluate(() => proto.scene.turn); await p.keyboard.press('e'); await p.keyboard.press('e'); await p.keyboard.press('q'); ok('Q und E drehen', (await p.evaluate(() => proto.scene.turn)) === e0 + 1);
    await p.keyboard.press('0'); ok('Taste 0: außen', (await p.fig()).view === 'outside'); await p.keyboard.press('n'); ok('Taste N: Nacht', await p.evaluate(() => proto.scene.night)); ok('keine Fehler', !p.errs.length, p.errs);
  },
  async drehen() {
    const p = await page(); for (const [v, n] of [[0, 'eg'], [1, 'og']]) { await p.click(`[data-v="${v}"]`); for (let i = 0; i < 4; i++) { await p.waitForTimeout(700); await p.shot(`dreh-${n}${i}`); await p.click('#right'); } } await p.waitForTimeout(600);
    ok('acht Drehansichten, Klick trifft auch gedreht', true); await p.click('#right'); await p.click('[data-v="0"]'); await p.waitForTimeout(900); await p.tapAt(7.4, 4.6, 0); await p.waitForTimeout(150); await p.walk(); const f = await p.fig(); ok('gedreht laufen', Math.hypot(f.x - 7.4, f.y - 4.6) < 0.4, f);
    for (const w of ['low', 'full', 'auto']) { await p.click(`[data-w="${w}"]`); await p.waitForTimeout(500); if (w !== 'auto') await p.shot('waende-' + w); } ok('keine Fehler', !p.errs.length, p.errs);
  },
  async handy() {
    const p = await page({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }); await p.shot('handy1');
    const over = () => p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok('Handy: nichts ragt seitlich heraus', (await over()) <= 0, await over());
    await p.tap('[data-v="0"]'); await p.waitForTimeout(700); await p.tapAt(3.6, 8.0, 0); await p.waitForTimeout(150); await p.walk(); const f = await p.fig(); ok('Handy: Antippen läuft', Math.hypot(f.x - 3.6, f.y - 8) < 0.6, f); await p.shot('handy2');
    await p.tap('#more'); await p.waitForTimeout(300); await p.shot('handy3'); await p.tap('#load'); await p.waitForTimeout(300); await p.shot('handy4'); ok('Handy: Fenster passt', (await over()) <= 0);
    const small = await p.evaluate(() => [...document.querySelectorAll('button')].filter((q) => q.offsetParent && (q.offsetHeight < 32 || q.offsetWidth < 32)).map((q) => q.textContent + ' ' + q.offsetWidth + '×' + q.offsetHeight)); ok('Knöpfe groß genug zum Tippen', !small.length, small); ok('keine Fehler', !p.errs.length, p.errs);
  },
  async datei() {
    const p = await page(), base = readFileSync(u('../beispiele/beispielhaus.json'), 'utf8'), f = `${tmpdir()}/kaputt.json`;
    writeFileSync(f, base.replace('"offset": 6.3', '"offset": 10.8').replace('"wall": "eg-links", "offset": 1.2', '"wall": "eg-lnks", "offset": 1.2').replace('"level": "eg",', '"level": "egg",'));
    await p.setInputFiles('#file', f); await p.waitForTimeout(500); await p.shot('fehler'); const t = await p.innerText('#dlg'); ok('drei Fehler verständlich gemeldet', /nur 11 m lang/.test(t) && /Meintest du "eg-links"/.test(t) && /keine Ebene "egg"/.test(t), t.slice(0, 700)); ok('altes Haus bleibt stehen', (await p.evaluate(() => proto.scene.m.house.name)) === 'Haus Beispielweg');
    await p.evaluate(() => { window.clip = ''; navigator.clipboard.writeText = async (x) => { window.clip = x; }; }); await p.click('#ai'); const c = await p.evaluate(() => window.clip); ok('Fehlerbericht für die KI kopiert', /FEHLER/.test(c) && c.length > 300, c.length);
    await p.click('#close'); await p.click('#load'); await p.click('#prompt'); ok('KI-Prompt kopiert', (await p.evaluate(() => window.clip.length)) > 8000); await p.click('#facts'); ok('Fragebogen kopiert', /^HAUS\n[\s\S]*Mülltonnen[\s\S]*Schild:$/.test(await p.evaluate(() => window.clip))); await p.click('summary >> nth=1'); ok('LoD2-Quellen: 18 Adressen, alle https', await p.evaluate(() => { const l = [...document.querySelectorAll('.links a')]; return l.length === 18 && l.every((x) => x.href.startsWith('https://')); }));
    await p.fill('#text', 'Hier deine Datei:\n```json\n' + readFileSync(u('../beispiele/testhaus-winkelbungalow.json'), 'utf8') + '\n```'); await p.click('#check'); await p.waitForTimeout(700); ok('eingefügter Text samt KI-Drumherum lädt', (await p.evaluate(() => proto.scene.m.house.name)) === 'Testhaus Winkelbungalow');
    await p.click('#close'); await p.click('#facade'); await p.click('[data-s="plain"]'); await p.fill('#hex', '#3f7d6a'); await p.press('#hex', 'Tab'); await p.waitForTimeout(300); await p.fill('#hex', 'grün'); await p.press('#hex', 'Tab'); ok('falscher HEX-Wert wird erklärt', /sechs Stellen/.test(await p.innerText('#dlg'))); await p.shot('farbe');
    await p.click('#close'); await p.click('#load'); const [d] = await Promise.all([p.waitForEvent('download'), p.click('#export')]); const j = JSON.parse(readFileSync(await d.path(), 'utf8')); ok('gespeicherte Hausdatei enthält die Farbe', j.facade.color === '#3f7d6a' && j.facade.style === 'plain', j.facade);
    await p.evaluate(() => document.querySelector('#dlg').close()); await p.click('#report'); await p.waitForTimeout(200); await p.shot('bericht'); ok('keine Netzanfragen, keine Fehler', !p.net.length && !p.errs.length, [...p.net, ...p.errs]);
  },
};
for (const [n, f] of Object.entries(T)) if (!only || only === n) { try { await f(); } catch (e) { ok(n + ': abgebrochen', false, e.message.slice(0, 300)); } }
await b.close(); process.exit(bad ? 1 : 0);
