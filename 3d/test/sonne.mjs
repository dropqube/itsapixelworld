// Sonne, Schatten, Aufleuchten, Höhe, Kamin, Energiefluss und Unwetter im Browser. node test/sonne.mjs [sonne|garten|tonnen|kamin|fluss|wetter]
import { chromium } from 'playwright';
const part = process.argv[2]; let bad = 0; const ok = (c, n, x = '') => { console.log((c ? 'ok     ' : 'FEHLER ') + n + (c ? '' : ' ' + JSON.stringify(x)?.slice(0, 500))); if (!c) bad++; };
const b = await chromium.launch(), url = 'file://' + new URL('../dist/pixelhaus3d.html', import.meta.url).pathname;
async function open(prefs = {}) {
  const p = await b.newPage({ viewport: { width: 1100, height: 760 }, locale: 'de-DE' }); p.on('pageerror', (e) => ok(false, 'Skriptfehler', e.message)); p.on('console', (m) => m.type() === 'error' && !/ERR_FILE/.test(m.text()) && ok(false, 'Konsole', m.text()));
  await p.addInitScript((x) => { localStorage.setItem('pixelhaus3d.lang', 'de'); localStorage.setItem('pixelhaus3d', JSON.stringify({ season: 'summer', self: false, party: 'none', ...x })); }, prefs); await p.goto(url); await p.waitForTimeout(900); return p;
}
const life = (p, s) => p.evaluate((s) => { document.querySelector('#life').click(); document.querySelector(s).click(); document.querySelector('dialog').close(); }, s), garden = (p, s) => p.evaluate((s) => { if (!document.querySelector('dialog').open) [...document.querySelectorAll('button')].find((b) => b.textContent.includes('Garten')).click(); document.querySelector(s).click(); }, s);
const T = {
  async sonne() {
    const p = await open(); ok(await p.evaluate(() => { const s = proto.scene.sun; return s.el >= -90 && s.el <= 90 && s.az >= 0 && s.az <= 360; }), 'Sonnenstand gesetzt');
    // Bildhelligkeit: mit Schatten dunkler als bei bedecktem Himmel an denselben Rasenstellen, morgens und abends an anderen Stellen
    const pic = (el, az) => p.evaluate(([el, az]) => { const s = proto.scene; s.setSun = () => {}; s.sun = { el, az, clear: true }; s.dirty = true; proto.step?.(performance.now(), 0); return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => { const c = document.querySelector('#c'), k = document.createElement('canvas'); k.width = 220; k.height = 150; const g = k.getContext('2d'); requestAnimationFrame(() => { g.drawImage(c, 0, 0, 220, 150); r([...g.getImageData(0, 0, 220, 150).data].filter((_, i) => i % 4 === 1)); }); }))); }, [el, az]);
    const a = await pic(25, 100), c = await pic(25, 260), diff = a.filter((v, i) => Math.abs(v - c[i]) > 25).length; ok(diff > 150, 'Schatten morgens und abends an anderen Stellen', diff);
    const q = await open(); await life(q, '[data-sun]'); await q.waitForTimeout(300); ok(await q.isVisible('#sunbar'), 'Tageslauf: Leiste sichtbar'); const t0 = await q.textContent('#sun-clock'); await q.waitForTimeout(1200); ok((await q.textContent('#sun-clock')) !== t0, 'die Uhr läuft', t0); await q.click('#sun-end'); ok(!(await q.isVisible('#sunbar')), 'zurück zu jetzt');
  },
  async garten() {
    const p = await open(), id = await p.evaluate(() => proto.scene.m.house.outside.items.find((i) => i.type === 'tree').id); await garden(p, 'summary'); await p.evaluate(() => document.querySelectorAll('dialog details').forEach((d) => { d.open = true; })); ok(await p.isVisible(`[data-tall="${id}"]`), 'Höhenregler beim Baum');
    await p.evaluate((i) => { const r = document.querySelector(`[data-tall="${i}"]`); r.value = '9'; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); }, id); await p.waitForTimeout(500); ok((await p.evaluate((i) => proto.scene.m.house.outside.items.find((q) => q.id === i).height, id)) === 9, 'Baum ist jetzt 9 m hoch');
    await p.click(`[data-move="${id}"]`); await p.waitForTimeout(300); ok((await p.evaluate(() => proto.scene.spot?.id)) === id && /leuchtet/.test(await p.textContent('#banner')), 'beim Versetzen leuchtet der Baum', await p.textContent('#banner')); await p.evaluate(() => document.querySelector('#banner button').click()); ok(!(await p.evaluate(() => proto.scene.spot)), 'nach Abbrechen nicht mehr');
  },
  async tonnen() {
    const p = await open(); ok((await p.evaluate(() => proto.scene.due.length)) === 0 && !(await p.$('.due')), 'ohne Kalender leuchtet nichts'); await life(p, '#bin-try'); await p.waitForTimeout(500);
    ok((await p.$$eval('.due', (l) => l.map((e) => e.textContent).join())) === 'morgen,in 3 Tagen', 'Probe: zwei Hinweise', await p.$$eval('.due', (l) => l.map((e) => e.textContent)));
    const r = await p.evaluate(() => { const b = [...document.querySelectorAll('.due')].map((e) => e.getBoundingClientRect()), v = document.querySelector('#view').getBoundingClientRect(); return { apart: b[0].top >= b[1].bottom || b[1].top >= b[0].bottom, inside: b.every((q) => q.left >= v.left && q.right <= v.right && q.top >= v.top) }; }); ok(r.apart && r.inside, 'nicht übereinander, im Bild', r); await p.evaluate(() => { proto.scene.setView(1); }); await p.waitForTimeout(400); await p.evaluate(() => proto.scene.rotate(1)); await p.waitForTimeout(900);
    ok(await p.evaluate(() => [...document.querySelectorAll('.due')].every((e) => e.hidden === !proto.scene.dueAt(0))), 'verdeckte Tonnen zeigen keinen Hinweis'); await life(p, '[data-bin="0"]'); ok((await p.evaluate(() => JSON.parse(localStorage.getItem('pixelhaus3d')).binDays)) === 0, 'Einstellung „Nie“ gemerkt');
  },
  async kamin() {
    const p = await open(); await garden(p, '[data-add=fireplace]'); ok((await p.evaluate(() => proto.scene.view)) === 0, 'Kamin: wechselt ins Haus');
    const find = (type, skip = 0) => p.evaluate(([type, skip]) => { const s = proto.scene, c = document.querySelector('#c').getBoundingClientRect(); for (let x = 0; x < 13; x += 0.35) for (let y = 0; y < 11; y += 0.35) { const [X, Y] = s.project(x, y, s.m.levels[s.view].level.elevation), q = s.placeInside(X + s.cam.ox, Y + s.cam.oy, type); if (typeof q !== 'string' && !skip--) return [c.left + (X + s.cam.ox) * s.K, c.top + (Y + s.cam.oy) * s.K, q]; } }, [type, skip]), n = () => p.evaluate(() => proto.scene.m.levels.flatMap((l) => l.level.furniture).filter((i) => i.type === 'fireplace' || i.type === 'wood_stove').length);
    let k = await find('fireplace'); ok(!!k, 'es gibt eine freie Wand'); for (let i = 0; i < 12 && !(await n()); i++) { k = await find('fireplace', i * 3); if (k) await p.mouse.click(k[0], k[1]); await p.waitForTimeout(150); } ok((await n()) === 1, 'Kamin steht', await p.textContent('#banner')); await p.evaluate(() => document.querySelector('dialog').close());
    const it = await p.evaluate(() => proto.scene.hearths.list[0].it.id); ok(!(await p.evaluate(() => proto.scene.hearths.any)), 'er ist zuerst aus'); await p.evaluate(() => proto.scene.use(proto.scene.hearths.list[0].it)); ok(await p.waitForFunction(() => proto.scene.hearths.any, 0, { timeout: 25000 }).then(() => true, () => false), 'die Figur geht hin und zündet ihn an');
    await garden(p, `[data-del="${it}"]`); await p.waitForTimeout(400); ok((await n()) === 0, 'und lässt sich wieder entfernen');
    const w = await open({ season: 'winter' }); await garden(w, '[data-add=wood_stove]'); await w.waitForTimeout(200); await w.evaluate(() => document.querySelector('#banner button').click()); ok(await w.evaluate(() => !proto.scene.spot), 'Aufstellen lässt sich abbrechen');
  },
  async fluss() {
    const p = await open(); for (const s of ['pipes', 'devices', 'dots']) { await life(p, `[data-flow=${s}]`); ok((await p.evaluate(() => proto.scene.flowStyle)) === s, 'Energiefluss: ' + s); for (const v of ['outside', 0, 1]) { await p.evaluate((v) => proto.scene.setView(v), v); await p.waitForTimeout(250); } await p.evaluate(() => proto.scene.setView('outside')); }
    await life(p, '[data-flow=pipes]'); ok((await p.evaluate(() => Object.keys(proto.scene.flow.lines ?? {}).length)) === 5, 'Leitungswege gefunden', await p.evaluate(() => Object.keys(proto.scene.flow.lines ?? {})));
    ok(await p.evaluate(() => { const s = proto.scene, l = s.flow.lines, m = s.m; for (const k in l) for (let i = 1; i < l[k].length; i++) { const a = l[k][i - 1], b = l[k][i]; if (a.some((v) => !Number.isFinite(v)) || b.some((v) => !Number.isFinite(v))) return false; } return !!m; }), 'alle Punkte gültig'); await p.reload(); await p.waitForTimeout(700);
  },
  async wetter() {
    const p = await open(); for (const [k, f] of [['pouring', 'rain'], ['hail', 'hail'], ['storm', 'gale'], ['blizzard', 'snow']]) { await life(p, `[data-wx=${k}]`); await p.waitForTimeout(400); ok((await p.evaluate((f) => proto.scene.weather[f], f)) > 0.4, 'Wetter: ' + k, await p.evaluate(() => proto.scene.weather)); }
    ok(await p.evaluate(() => proto.scene.weather.gale > 0.4 && proto.scene.season === 'winter'), 'Schneesturm bringt Winter und Sturm'); await life(p, '[data-wx=auto]'); await p.waitForTimeout(300); ok((await p.evaluate(() => proto.scene.weather.gale)) === 0, 'danach wieder ruhig');
  },
};
await Promise.all((part ? [part] : Object.keys(T)).map((k) => T[k]())); await b.close(); process.exit(bad ? 1 : 0);
