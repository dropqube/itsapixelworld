// Lampen im Beispielhaus: Klick auf 💡 und auf eine Leuchte. node test/lampen.mjs <Bilderordner>
import { chromium } from 'playwright';
const out = process.argv[2]; let bad = 0; const ok = (c, n, x = '') => { console.log((c ? 'ok     ' : 'FEHLER ') + n + (c ? '' : ' ' + JSON.stringify(x))); if (!c) bad++; };
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1360, height: 820 }, locale: 'de-DE' }); p.on('pageerror', (e) => ok(false, 'Skriptfehler', e.message));
await p.goto(new URL('../dist/pixelhaus3d.html', import.meta.url).href); await p.waitForTimeout(800);
const shot = (n) => out && p.screenshot({ path: `${out}/lampe-${n}.png` }), dead = () => p.evaluate(() => [...proto.scene.dead]);
await p.click('[data-n="1"]'); await p.waitForTimeout(900); await shot('aussen-an');
await p.click('#views button[data-v="0"]'); await p.waitForTimeout(700); await shot('innen-an');
const spots = () => p.evaluate(() => [...document.querySelectorAll('.sign.lamp')].filter((e) => !e.hidden && e.innerHTML.includes('💡')).map((e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }));
const l = await spots(); ok(l.length > 1, '💡 in den Räumen der Ebene', l.length);
await p.mouse.click(...l[0]); await p.waitForTimeout(300); const d1 = await dead(); ok(d1.length === 1, 'Klick auf 💡 macht das Licht aus', d1); ok(/aus \(Beispiel\)/.test(await p.innerText('#bubble')), 'Figur sagt es', await p.innerText('#bubble'));
await p.mouse.click(...l[1]); await p.waitForTimeout(900); await shot('innen-aus'); ok((await dead()).length === 2, 'zweites Licht aus');
await p.click('#views button[data-v="outside"]'); await p.waitForTimeout(900); await shot('aussen-aus');
await p.click('#views button[data-v="0"]'); await p.waitForTimeout(700); const l2 = await spots(); await p.mouse.click(...l2[0]); await p.waitForTimeout(300); ok((await dead()).length === 1, 'noch ein Klick macht es wieder an');
// eine Leuchte draußen direkt antippen
await p.click('#views button[data-v="outside"]'); await p.waitForTimeout(900);
const q = await p.evaluate(() => { const s = proto.scene, all = proto.lamps.filter((l) => !l.room && s.m.house.outside.items.some((i) => i.id === l.id)); for (let t = 0; t < 4; t++) { for (const l of all) { const i = l.item, a = s.project(i.at[0], i.at[1], i.z + i.height * 0.6), x = (a[0] + s.cam.ox) * s.K, y = (a[1] + s.cam.oy) * s.K, h = s.pick(x, y); if (h?.item?.id === l.id) return [l.id, x, y]; } } return null; });
ok(!!q, 'eine Außenleuchte ist direkt antippbar'); if (q) { const r = await p.evaluate(() => { const c = document.querySelector('#c').getBoundingClientRect(); return [c.x, c.y]; }); await p.mouse.click(r[0] + q[1], r[1] + q[2]); await p.waitForTimeout(400); ok((await dead()).includes(q[0]), 'Klick auf die Leuchte schaltet sie aus', [q, await dead()]); await shot('leuchte-aus'); }
ok(await p.evaluate(() => !proto.scene.acts.next && !proto.scene.acts.cur), 'die Figur bleibt dabei stehen');
await b.close(); process.exit(bad ? 1 : 0);
