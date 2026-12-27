// Kabel- und Obsttest ohne Browser: node test/kabel.mjs haus.json …  Stellt Auto und Wallbox an viele Stellen und prüft, dass das Kabel nie durch Wand,
// Hütte, Pfosten oder Teich läuft. Danach werden alle Obstbäume geschüttelt: Nichts darf im Haus, im Wasser oder auf einem Dach landen.
import { build } from 'esbuild'; import { readFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const u = (f) => new URL(f, import.meta.url).pathname, out = join(tmpdir(), `kabel-${process.pid}.mjs`);
await build({ stdin: { contents: `export { check } from './check'; export { Life } from './life'; export { Acts } from './acts'; export { Figure } from './figure'; export * from './cable'; export * from './fruit'; export * from './model';`, resolveDir: u('../src'), loader: 'ts' }, bundle: true, format: 'esm', outfile: out, logLevel: 'error' });
const M = await import(out); let bad = 0, seed = 7; Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
for (const f of process.argv.slice(2)) {
  const raw = JSON.parse(readFileSync(f, 'utf8')), errs = new Map(), note = (k, x) => errs.set(k, [...(errs.get(k) ?? []), x]); let tried = 0, laid = 0, far = 0, none = 0, longest = 0;
  const base = M.check(JSON.stringify(raw)).model, [px, py, pw, pd] = base.house.plot, g0 = base.levels[base.ground];
  for (let n = 0; n < 60; n++) {
    const j = structuredClone(raw), o = (j.outside ??= {}); o.items = (o.items ?? []).filter((i) => i.type !== 'car' && i.type !== 'wallbox'); j.values = (j.values ?? []).filter((v) => !(raw.outside?.items ?? []).some((i) => (i.type === 'car' || i.type === 'wallbox') && i.id === v.at));
    let c; for (let i = 0; i < 200 && !c; i++) { const q = [px + 1.3 + Math.random() * (pw - 2.6), py + 1.3 + Math.random() * (pd - 2.6)]; if ([[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, 1], [1, -1], [-1, -1]].every(([a, b]) => { const k = M.cellOf(base, q[0] + a, q[1] + b); return k >= 0 && g0.room[k] < 0 && !g0.solid[k]; })) c = q; } if (!c) break;
    o.items.push({ id: 'tauto', type: 'car', at: c.map((x) => +x.toFixed(2)), facing: ['bottom', 'left', 'top', 'right'][n % 4] });
    // Wallbox außen an eine zufällige Hauswand oder an die Hütte
    const wl = g0.walls[Math.floor(Math.random() * g0.walls.length)], w = wl.wall ?? wl, sides = [[0, -1, 'top'], [0, 1, 'bottom'], [-1, 0, 'left'], [1, 0, 'right']], t = 0.2 + Math.random() * 0.6, mx = w.from[0] + (w.to[0] - w.from[0]) * t, my = w.from[1] + (w.to[1] - w.from[1]) * t, s = sides.find(([a, b]) => { const k = M.cellOf(base, mx + a * 0.5, my + b * 0.5); return Math.abs(a * (w.to[0] - w.from[0]) + b * (w.to[1] - w.from[1])) < 0.01 && k >= 0 && g0.room[k] < 0 && !g0.solid[k]; }); const shed = o.items.find((i) => i.type === 'shed');
    if (n % 3 === 0 && shed) o.items.push({ id: 'tbox', type: 'wallbox', on: shed.id, facing: sides[n % 4][2] }); else if (s) o.items.push({ id: 'tbox', type: 'wallbox', at: [+(mx + s[0] * (w.thickness / 2 + 0.08)).toFixed(3), +(my + s[1] * (w.thickness / 2 + 0.08)).toFixed(3)], facing: s[2] }); else continue;
    const { model: m } = M.check(JSON.stringify(j)); if (!m) continue; tried++; const h = m.house, g = m.levels[m.ground], box = h.outside.items.find((i) => i.id === 'tbox'), car = h.outside.items.find((i) => i.id === 'tauto'), r = M.route(m, box, car); if (!r) { none++; continue; } laid++; if (r.length > M.REACH) far++; longest = Math.max(longest, r.length);
    r.points.slice(9, -6).forEach(([x, y]) => { const k = M.cellOf(m, x, y); if (k < 0 || g.solid[k] || g.room[k] >= 0) note('Kabel in Haus oder Wand', [n, x, y]); for (const i of h.outside.items) if (!M.isFlat(i) && !M.isMounted(i) && i.type !== 'carport' && !i.on && (i.type === 'play_tower' ? M.playRects(i) : [M.itemRect(i)]).some((r) => M.rectDist(r, x, y) < -0.02)) note('Kabel durch ' + i.type, [n, x, y]); if (h.outside.areas.some((a) => a.type === 'water' && M.inPoly(a.outline, x, y))) note('Kabel im Teich', [n, x, y]); });
    const e = r.points.at(-1); if (Math.abs(M.rectDist(M.itemRect(car), e[0], e[1])) > 0.12) note('Kabel endet nicht am Auto', [n, ...e]);
  }
  // Obst
  let fruit = 0, hits = 0, eaten = 0; const h = base.house;
  for (const season of ['spring', 'summer', 'autumn', 'winter']) {
    const life = new M.Life(base, season), fig = new M.Figure(base), acts = new M.Acts(base, fig, life), bonk = life.bonk; life.bonk = () => { hits++; bonk(); };
    for (const it of h.outside.items.filter((i) => i.type === 'tree')) for (let turn = 0; turn < 4; turn++) { life.side = [Math.cos(turn * 1.571 - 0.785), Math.sin(turn * 1.571 - 0.785)]; const k = M.fruitOf(base, it), has = k && M.ripe(k, season); let said = ''; acts.say = (t) => { said = t; }; if (!acts.start(it, base.ground)) { note('kommt nicht zum Baum', [season, it.id]); continue; } const n0 = eaten; let was = null;
      for (let t = 0; t < 45; t += 1 / 15) { fig.update(1 / 15, null); acts.update(1 / 15, t + turn * 100); life.update(1 / 15, [fig.x, fig.y], false); if (acts.cur?.eat && acts.cur !== was) eaten++; was = acts.cur; for (const d of life.fruits.drops) { const c = M.cellOf(base, d.at[0], d.at[1]); if (d.at[2] > 0.01) { if (life.top(d.at[0], d.at[1]) > d.at[2] + 0.03) note('Obst fällt durch ein Dach', [season, it.id, ...d.at]); } else if (!life.fruits.lies(d.at[0], d.at[1])) note('Obst liegt falsch', [season, it.id, ...d.at, c]); } } fruit += life.fruits.drops.length;
      if (has && turn === 0 && eaten === n0) note('kein Obst gegessen', [season, it.id, said]); if (!has && eaten > n0 && !life.fruits.drops.length) note('Obst zur falschen Zeit', [season, it.id]); }
    life.dispose();
  }
  if (errs.size) bad++; console.log(`${errs.size ? 'FEHLER' : 'ok    '} ${f.split('/').pop()}: ${laid} Kabel in ${tried} Aufstellungen (${none} ohne Weg, ${far} zu lang, längstes ${longest.toFixed(1)} m), ${eaten} Früchte gegessen, ${hits} Kopftreffer` + [...errs].map(([k, v]) => `\n         ${k}: ${v.length}×, z. B. ${JSON.stringify(v[0].map((x) => (typeof x === 'number' ? +x.toFixed(2) : x)))}`).join(''));
}
process.exit(bad ? 1 : 0);
