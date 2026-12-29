// Einzelbilder für die Animation in der README: node test/animation.mjs <Szene> <de|en> <Ordner> [Bilder], danach test/animation.py
// Nur das erfundene Beispielhaus. Eine künstliche Uhr sorgt für gleichmäßige Bewegung (10 Bilder je Sekunde).
import { chromium } from 'playwright'; import { readFileSync, mkdirSync } from 'node:fs';
const [,, scene, lang, out, count] = process.argv, en = lang === 'en', at = (f) => new URL('../' + f, import.meta.url), h = JSON.parse(readFileSync(at(en ? 'beispiele/sample-house.json' : 'beispiele/beispielhaus.json'), 'utf8'));
h.family = [{ kind: 'man', hair: 'brown' }, { kind: 'boy', hair: 'blond' }, { kind: 'girl', hair: 'black' }];
const S = { // Datum, Voreinstellungen, Ansicht, Vorlauf in Schritten, wer was benutzt
  sommer: { date: '2026-07-10T14:30:00', prefs: { season: 'summer', weather: 'partlycloudy' }, warm: 110, use: { 0: 'mailbox', 1: 'shed', 2: 'play_tower#swing', 3: 'play_tower#slide' }, loop: true, val: { pv: 6200, temp: 24.6, wind: 12, rain: 0 } },
  innen: { date: '2026-07-10T14:30:00', prefs: { season: 'summer', weather: 'sunny' }, view: 0, warm: 110, use: { 0: 'kitchen|stove', 1: 'sofa', 2: 'dining_table', 3: 'cat|tv' }, val: { pv: 6200, temp: 24.6, wind: 12, rain: 0 } },
  gewitter: { date: '2026-07-10T17:30:00', prefs: { season: 'summer', weather: 'lightning-rainy' }, warm: 40, use: { 0: 'bins' }, late: { 1: 'mailbox' }, bolts: [3, 14], val: { pv: 380, temp: 17.3, wind: 38, rain: 8.6 } },
  nebel: { date: '2026-10-20T10:00:00', prefs: { season: 'autumn', weather: 'fog' }, warm: 70, use: { 2: 'play_tower#swing', 0: 'mailbox' }, val: { pv: 740, temp: 7.8, wind: 4, rain: 0.2 } },
  winter: { date: '2026-12-24T18:30:00', prefs: { season: 'winter', weather: 'auto', snow: 'fall' }, night: true, warm: 60, use: {}, car: true, val: { pv: 0, temp: -2.6, wind: 9, rain: 0 } },
}[scene];
for (const v of h.values) for (const [k, n] of Object.entries(S.val)) if (v.kind === k) { v.example = n; v.exampleNight = n; }
mkdirSync(out, { recursive: true });
const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 860, height: 530 }, deviceScaleFactor: 1, locale: en ? 'en-GB' : 'de-DE', timezoneId: 'Europe/Berlin' })).newPage(); p.on('pageerror', (e) => console.log('FEHLER', e.message));
await p.addInitScript(([date, prefs]) => {
  const D = Date, base = new D(date).getTime(); let t = 1000, q = [], id = 0, s = 7;
  class Fake extends D { constructor(...a) { a.length ? super(...a) : super(base + t); } static now() { return base + t; } } window.Date = Fake; performance.now = () => t;
  Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  window.requestAnimationFrame = (f) => { q.push(f); return ++id; }; window.tick = (n = 1, ms = 100) => { for (let i = 0; i < n; i++) { t += ms; const l = q; q = []; l.forEach((f) => f(t)); } };
  localStorage.setItem('pixelhaus3d', JSON.stringify({ self: false, depth: 'on', hints: false, party: prefs.season === 'winter' ? 'xmas' : 'none', ...prefs }));
}, [S.date, S.prefs]);
await p.goto(at('dist/pixelhaus3d.html').href); await p.addStyleTag({ content: 'body>header,body>footer,#menu,.bar,#bubble,#stats,#hint,.hint{display:none!important} body{margin:0!important;padding:0!important;gap:0!important} #stage{position:fixed!important;inset:0!important} #view{position:absolute!important;inset:0!important;border:0!important}' });
await p.setInputFiles('#file', { name: 'h.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(h)) }); await p.waitForTimeout(700);
const info = await p.evaluate(async (S) => {
  document.querySelector('#dlg').close(); const s = proto.scene; s.resize(document.querySelector('#view').clientWidth, document.querySelector('#view').clientHeight, 1); tick(3); if (S.night) document.querySelector('[data-n="1"]').click(); else document.querySelector('[data-n="0"]').click(); if (S.view !== undefined) document.querySelector(`[data-v="${S.view}"]`).click(); tick(5);
  const all = s.usable(true), log = {}; for (const [i, t] of Object.entries(S.use)) { const it = t.split('|').map((k) => all.find((x) => x.type + (x.part ? '#' + x.part : '') === k)).find(Boolean); log[t] = it ? s.use(it, false, s.crew.people[i]) : 'fehlt'; }
  if (S.car) { document.querySelector('#life').click(); document.querySelector('#trip-car').click(); document.querySelector('#dlg').close(); }
  return [log, s.zoom, [...new Set(all.map((i) => i.type))].join(), s.crew.people.length, s.K, s.cam.W, s.cam.H];
}, S); console.log(scene, JSON.stringify(info));
for (let i = 0; i < S.warm; i += 10) await p.evaluate(() => tick(10));
if (S.car) { await p.evaluate(() => { tick(60); document.querySelector('#life').click(); document.querySelector('#trip-car').click(); document.querySelector('#dlg').close(); proto.scene.zoom = 1; proto.scene.dirty = true; tick(12); }); }
if (S.late) await p.evaluate((S) => { const s = proto.scene; for (const [i, t] of Object.entries(S.late)) s.use(s.usable(true).find((x) => x.type === t), false, s.crew.people[i]); tick(15); }, S);
for (let i = 0; i < Number(count ?? 30); i++) { await p.evaluate(([S, i]) => { if (S.bolts?.includes(i)) proto.scene.nextBolt = 0; else if (S.bolts) proto.scene.nextBolt = 9; tick(1); }, [S, i]); await p.screenshot({ path: `${out}/${scene}-${String(i).padStart(3, '0')}.png` }); }
await b.close();
