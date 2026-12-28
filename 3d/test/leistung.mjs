// Messung der eingebauten Leistungsprüfung, auch mit gedrosseltem Prozessor
import { chromium } from 'playwright'; import { cpus } from 'node:os';
const b = await chromium.launch(); console.log(cpus()[0].model, cpus().length, 'Kerne');
for (const [n, w, h, d, rate] of [['Tablet 1280×800', 1280, 800, 1, 1], ['Tablet 1280×800, CPU 4× gedrosselt', 1280, 800, 1, 4], ['Tablet 1280×800, dpr 2', 1280, 800, 2, 1]]) {
  const p = await b.newPage({ locale: 'de-DE', viewport: { width: w, height: h }, deviceScaleFactor: d }); await p.goto('file://' + new URL('../dist/pixelhaus3d.html', import.meta.url).pathname); await p.waitForTimeout(500);
  const c = await p.context().newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate }); await p.evaluate(() => { delete window.result; proto.startBench(); });
  await p.waitForFunction(() => window.result, null, { timeout: 40000 }); console.log(n, JSON.stringify(await p.evaluate(() => window.result)));
  if (n === 'Tablet 1280×800') await p.screenshot({ path: new URL('bilder/leistung.png', import.meta.url).pathname }); await p.close();
}
await b.close();
