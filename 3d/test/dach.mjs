// Ziegel liegen 0,16 m über der Unterkante, Türrahmen dürfen bis 0,07 m hineinstecken.
// Rechnet nach: Keine Wand ragt durchs Dach, der aufgeschnittene Dachraum liegt frei
import { build } from 'esbuild'; import { readFileSync } from 'node:fs'; const at = (f) => new URL('../' + f, import.meta.url).pathname; let bad = 0;
await build({ stdin: { contents: "export { check } from './src/check'; export { shell, roof } from './src/build'; export { Mesh, STRIDE } from './src/mesh'; export { roofZ, covers, reaches, buildModel } from './src/model';", resolveDir: at(''), loader: 'ts' }, bundle: true, platform: 'node', format: 'esm', outfile: at('dist/dach.mjs'), logLevel: 'error' });
const { check, shell, roof, Mesh, STRIDE, roofZ, covers, reaches, buildModel } = await import(at('dist/dach.mjs')); const ok = (n, c, x = '') => { console.log((c ? 'ok     ' : 'FEHLER ') + n, c ? '' : x); if (!c) bad++; };
for (const f of ['testhaus-spitzboden', 'testhaus-spitzboden-first-y', 'testhaus-spitzboden-walmdach', 'testhaus-krueppelwalm', 'testhaus-krueppelwalm-first-y', 'testhaus-keller-dachgeschoss', 'testhaus-veranda']) {
  const h = check(readFileSync(at(`beispiele/${f}.json`), 'utf8')).house, m = buildModel(h);
  h.levels.forEach((l, li) => { const own = h.roofs.filter((r) => r.eaves > l.elevation + 0.15 || covers(r, l)); for (const inside of [false, true]) { const q = new Mesh(); shell(q, m, li, inside, { x: 1, y: 1 }, 'full', []); let worst = -9;
    for (let i = 0; i < q.n; i++) { const [x, y, z] = q.data.subarray(i * STRIDE, i * STRIDE + 3), t = Math.max(-99, ...own.map((r) => roofZ(r, x, y) ?? -99)); if (t > -99) worst = Math.max(worst, z - t); }
    ok(`${f} ${l.name} ${inside ? 'innen' : 'außen'}: unter der Dachhaut`, worst < 0.23, `ragt ${worst.toFixed(2)} m über die Unterseite`); }
    const over = h.roofs.filter((r) => reaches(r, l)); for (const r of over) { const q = new Mesh(); roof(q, m, r, null, l.elevation + 0.02); q.clip(l.elevation + 0.12); let top = -99; for (let i = 0; i < q.n; i++) top = Math.max(top, q.data[i * STRIDE + 2]); ok(`${f} ${l.name}: Dach endet am Fußboden`, q.n > 0 && top < l.elevation + 0.13, top); } });
}
process.exit(bad ? 1 : 0);
