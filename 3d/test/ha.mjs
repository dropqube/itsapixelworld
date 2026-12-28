// Umschalten 2D/3D gegen ein laufendes Test-Home-Assistant mit erfundenen Entitäten: HA_TOKEN=<Datei> node test/ha.mjs <Bilderordner>
import { chromium } from 'playwright'; import { readFileSync } from 'node:fs';
const H = 'http://127.0.0.1:8123', B = H + '/local/itsapixelworld/', T = readFileSync(process.env.HA_TOKEN, 'utf8').trim(), out = process.argv[2];
let bad = 0; const ok = (c, n, x = '') => { console.log((c ? 'ok     ' : 'FEHLER ') + n + (c ? '' : ' ' + JSON.stringify(x))); if (!c) bad++; };
const set = (id, value) => fetch(`${H}/api/services/${id.split('.')[0]}/${typeof value === 'boolean' ? (value ? 'turn_on' : 'turn_off') : 'set_value'}`, { method: 'POST', headers: { authorization: 'Bearer ' + T, 'content-type': 'application/json' }, body: JSON.stringify({ entity_id: id, ...(typeof value === 'boolean' ? {} : { value }) }) });
// Ausgangswerte, damit der Test mehrfach laufen kann
await set('input_boolean.plug', false); await set('input_boolean.avail', true); await set('input_number.pv', 4.2); await set('input_number.soc', 73);
const calls = [], b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, locale: 'de-DE' }), p = await ctx.newPage(); await p.addInitScript(() => localStorage.setItem('pixelhaus3d.lang', 'de'));
p.on('pageerror', (e) => ok(false, 'Skriptfehler', e.message));
p.on('console', (m) => { if (m.type() === 'error' && !/mein-haus\.css|favicon/.test(m.text() + m.location().url)) ok(false, 'Konsole', m.text() + ' ' + m.location().url); });
p.on('websocket', (w) => { const is3d = p.url().includes('3d'); w.on('framesent', (f) => { try { for (const m of [JSON.parse(f.payload)].flat()) calls.push([is3d, m.type, m.service ?? m.key ?? '']); } catch { /* egal */ } }); });
const shot = (n) => out && p.screenshot({ path: `${out}/ha-${n}.png` }), txt = (s) => p.innerText(s), wait = (f) => p.waitForFunction(f, null, { timeout: 12000 }).then(() => true, () => false), shut = () => p.evaluate(() => document.querySelector('#dlg').close());
const signs = () => p.$$eval('.sign', (l) => l.filter((e) => e.innerHTML).map((e) => e.innerText.replace(/\n/g, ' ')));
const isLive = () => wait(() => /· live$/.test(document.querySelector('#say').textContent));

// 1. 3D ohne Anmeldung
await p.goto(B + 'pixelhaus3d.html'); await p.waitForTimeout(900);
ok(/erfundene Beispielwerte/.test(await txt('#say')), '3D ohne Anmeldung: Beispielwerte', await txt('#say')); ok(await p.isVisible('#to2d'), '3D: Knopf 2D ist da');
await p.click('#values'); await p.waitForTimeout(200); ok(/Öffne 2D/.test(await txt('#dlg')), 'Dialog verweist auf die Anmeldung in 2D'); await shot('login');
await p.click('#dlg a.btn.main'); await p.waitForURL(/index\.html/); await p.waitForTimeout(1200); ok(await p.isVisible('#to-3d'), '2D: Knopf 3D ist da'); await shot('2d');

// 2. In 2D über Home Assistant anmelden, Einrichtung ablegen
await p.click('[data-m=live]'); await p.waitForTimeout(2500);
if (/auth\/authorize/.test(p.url())) { await p.waitForSelector('input[name=username]', { timeout: 20000 }); await p.fill('input[name=username]', 'test'); await p.fill('input[name=password]', 'test-1234'); await p.keyboard.press('Enter'); await p.waitForURL(/itsapixelworld\/index/, { timeout: 20000 }); await p.waitForTimeout(2500); }
ok(await p.evaluate(() => !!localStorage.ipwAuth), '2D ist über Home Assistant angemeldet');
const setup = { version: 1, entities: { pv: 'sensor.mock_pv', gridPower: 'sensor.mock_grid', batteryPower: 'sensor.mock_battery', soc: 'sensor.mock_soc', wp: 'sensor.mock_heatpump', dhw: 'sensor.mock_dhw', car: 'sensor.mock_car_power', carSoc: 'sensor.mock_car_soc', carPlug: 'binary_sensor.mock_plug', tout: 'sensor.mock_outside', wind: 'sensor.mock_wind', wsDir: 'sensor.mock_winddir', wsRainDay: 'sensor.mock_rain', living: 'sensor.mock_living', me: 'person.testperson' }, options: { people: [{ kind: 'man', hair: 'red' }] } };
const keep = (key, value) => p.evaluate(([k, v]) => new Promise((done, no) => { const w = new WebSocket(location.origin.replace('http', 'ws') + '/api/websocket'); w.onmessage = (e) => { const m = JSON.parse(e.data); if (m.type === 'auth_required') w.send(JSON.stringify({ type: 'auth', access_token: JSON.parse(localStorage.ipwAuth).access_token })); if (m.type === 'auth_ok') w.send(JSON.stringify({ id: 1, type: k === 'itsapixelworld' ? 'frontend/set_system_data' : 'frontend/set_user_data', key: k, value: v })); if (m.type === 'result') { w.close(); m.success ? done() : no(new Error(JSON.stringify(m))); } }; }), [key, value]);
await keep('itsapixelworld', setup); await keep('itsapixelworld3d', null); await p.reload(); await p.waitForTimeout(3000); await shot('2d-live');

// 3. Umschalten: Werte kommen ohne weitere Eingabe
await p.click('#to-3d'); await p.waitForURL(/pixelhaus3d/); ok(await isLive(), '3D ist nach dem Umschalten live, ohne neue Anmeldung', await txt('#say')); await p.waitForTimeout(700);
const s = await signs(), has = (t) => s.some((q) => q.includes(t)); console.log(s.join(' | '));
ok(has('4,2 kW'), 'PV-Leistung'); ok(has('73 %'), 'Akkustand'); ok(has('640 W'), 'Wärmepumpe'); ok(has('48,5 °C'), 'Warmwasser'); ok(has('61 %'), 'Auto'); ok(has('21,6 °C'), 'Wohnzimmer aus 2D');
ok(has('17,3 °C') && has('18 km/h') && has('SW'), 'Wetterstation: 5 m/s = 18 km/h aus SW'); ok(!has('Schlaf'), 'nicht verknüpfte Räume bleiben ausgeblendet'); await shot('3d-live');
ok(await p.evaluate(() => proto.scene.acts.plugged === null), 'Kabel ist ab, wie in Home Assistant gemeldet'); await set('input_boolean.plug', true); ok(await wait(() => proto.scene.acts.plugged !== null), 'Kabel steckt, sobald Home Assistant es meldet');
await set('input_number.pv', 0.8); ok(await wait(() => [...document.querySelectorAll('.sign')].some((e) => /800 W/.test(e.textContent))), 'neuer PV-Wert erscheint von selbst'); await set('input_number.soc', 12); ok(await wait(() => proto.scene.soc() === 12), 'Speicherbalken folgt');
const dark = await p.evaluate(() => [proto.live.dark, proto.scene.night]); ok(dark[0] !== null && dark[0] === dark[1], 'Tag und Nacht folgen der Sonne in Home Assistant', dark);

// 4. Räume selbst verknüpfen, Figur übernehmen
await p.click('#values'); await p.waitForSelector('.link'); await shot('dialog'); ok(/aus 2D: PV-Leistung/.test(await p.innerHTML('#dlg')), 'Dialog nennt die Quelle');
const row = await p.$$eval('.link', (l) => l.findIndex((e) => /Schlaf/.test(e.querySelector('span').textContent))); await (await p.$$('.link select'))[row].selectOption('sensor.mock_bed'); await p.click('#v-save'); await p.waitForTimeout(900);
ok(/18,4/.test(await p.$$eval('.link b', (l, r) => l[r].textContent, row)), 'eigene Entität für das Schlafzimmer'); await p.click('#v-people'); await p.waitForTimeout(500); ok(await p.evaluate(() => { const f = proto.scene.m.house.figure; return f.kind === 'man' && f.hair === 'red'; }), 'Figur aus 2D übernommen'); await shut();

// 5. Haus im Home-Assistant-Benutzer
const house = JSON.parse(readFileSync(new URL('../beispiele/testhaus-veranda.json', import.meta.url), 'utf8')); house.name = 'Haus Grünspan'; await p.setInputFiles('#file', { name: 'h.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(house)) }); await p.waitForTimeout(800); await shut();
await p.click('#load'); await p.waitForSelector('#c-keep'); await p.click('#c-keep'); ok(await wait(() => /✔ Für alle Benutzer/.test(document.querySelector('#dlg').textContent)), 'Haus liegt in Home Assistant, für alle');
await p.evaluate(() => localStorage.removeItem('pixelhaus3d.haus')); await p.goto(B + 'pixelhaus3d.html'); ok(await wait(() => proto.scene.m.house.name === 'Haus Grünspan'), 'Browser ohne gemerktes Haus bekommt es von dort');

// 6. Aussetzer, Beispielwerte
await isLive(); await set('input_boolean.avail', false); ok(await wait(() => [...document.querySelectorAll('.sign')].some((e) => /–/.test(e.textContent))), 'Sensor ohne Wert zeigt „–“ statt einer Zahl', await signs()); await set('input_boolean.avail', true);
await p.click('#values'); await p.click('#v-live'); await p.waitForTimeout(400); ok(/erfundene/.test(await txt('#say')), 'auf Beispielwerte umschaltbar'); await p.click('#v-live'); ok(await isLive(), 'und wieder live'); await p.waitForTimeout(500); await shut();
const mine = calls.filter((c) => c[0]); ok(mine.length > 0 && !mine.some((c) => /call_service/.test(c[1])), '3D hat keinen Dienst aufgerufen', mine.length); console.log('3D hat gesendet: ' + [...new Set(mine.map((c) => c.slice(1).join(' ').trim()))].join(', '));

// 7. Zurück, Wandtablet, abgelaufene Anmeldung, Handy
await p.click('#to2d'); await p.waitForURL(/index\.html/); await p.waitForTimeout(2500); ok(await p.evaluate(() => !!localStorage.ipwAuth), 'zurück in 2D, noch angemeldet');
await p.click('#wall-open'); await p.waitForTimeout(300); await p.mouse.click(640, 500); await p.waitForTimeout(300); ok(await p.isVisible('#wallbar a'), '2D-Wandtablet: 3D-Knopf nach dem Antippen'); await shot('2d-wand');
await p.evaluate(() => { localStorage.removeItem('ipwWall'); const a = JSON.parse(localStorage.ipwAuth); a.expires = 1; a.access_token = 'abgelaufen'; localStorage.ipwAuth = JSON.stringify(a); }); await p.goto(B + 'pixelhaus3d.html'); ok(await isLive(), 'abgelaufene Anmeldung wird erneuert'); ok(await p.evaluate(() => JSON.parse(localStorage.ipwAuth).access_token !== 'abgelaufen'), 'und für 2D zurückgeschrieben');
await p.setViewportSize({ width: 390, height: 800 }); await p.waitForTimeout(500); await p.click('#more'); await shot('handy'); await p.click('#values'); await p.waitForTimeout(500); await shot('handy-dialog');
await b.close(); process.exit(bad ? 1 : 0);
