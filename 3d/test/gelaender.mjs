// Rechnet alle Laufwege (jeder Raum zu jedem Raum, samt Treppen) gegen alle Geländer
import { build } from 'esbuild'; import { readFileSync, readdirSync } from 'node:fs'; const at = (f) => new URL('../' + f, import.meta.url).pathname; let bad = 0;
await build({ stdin: { contents: "export { check } from './src/check'; export { railLines } from './src/build'; export { buildModel, findPath, cellPos } from './src/model';", resolveDir: at(''), loader: 'ts' }, bundle: true, platform: 'node', format: 'esm', outfile: at('dist/gelaender.mjs'), logLevel: 'error' });
const { check, railLines, buildModel, findPath, cellPos } = await import(at('dist/gelaender.mjs'));
const dist = (p, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1))); return Math.hypot(p[0] - a[0] - x * t, p[1] - a[1] - y * t); };
const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), cross = (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
for (const f of readdirSync(at('beispiele')).filter((f) => f.endsWith('.json'))) {
  const h = check(readFileSync(at('beispiele/' + f), 'utf8')).house, m = buildModel(h), rails = m.levels.map((_, i) => railLines(m, i)), hits = new Set(); let ways = 0, near = 9;
  const rooms = m.levels.flatMap((l, li) => l.level.rooms.map((r, ri) => { const k = []; l.room.forEach((v, i) => { if (v === ri && !l.blocked[i]) k.push(i); }); return k.length && { li, p: cellPos(m, k[k.length >> 1]), n: r.id }; })).filter(Boolean);
  const test = (l, a, b, n) => { for (const r of rails[l]) { if (cross(a, b, r.a, r.b)) hits.add(n); near = Math.min(near, dist(a, r.a, r.b), dist(b, r.a, r.b), dist(r.a, a, b), dist(r.b, a, b)); } };
  for (const s of m.stairs) { const p = s.stair.path; test(s.from, s.foot, p[0], s.stair.id + ' Antritt'); test(s.to, p[p.length - 1], s.head, s.stair.id + ' Austritt');
    const top = m.levels[s.to].level.elevation; for (let d = 0; d < s.len; d += 0.05) { const u = s.at(d), v = s.at(d + 0.05); if (u.z > top - 2) test(s.to, [u.x, u.y], [v.x, v.y], s.stair.id + ' quer über der Treppe'); } }
  for (const a of rooms) for (const b of rooms) if (a !== b) { const legs = findPath(m, a.li, a.p, { level: b.li, at: b.p }); if (!legs) { hits.add('kein Weg ' + a.n + '-' + b.n); continue; } ways++; for (const g of legs) if (g.type === 'walk') for (let i = 1; i < g.points.length; i++) test(g.level, g.points[i - 1], g.points[i], a.n + '-' + b.n); }
  console.log((hits.size ? 'FEHLER ' : 'ok     ') + f, `${ways} Wege, ${rails.flat().length} Geländerstücke, kleinster Abstand ${near < 9 ? near.toFixed(2) : '-'} m`, [...hits].slice(0, 6).join(', ')); if (hits.size) bad++;
}
process.exit(bad ? 1 : 0);
