// Kollisionstest: node test/leben.mjs haus.json …  Lässt Tiere, Maulwurf, Mähroboter und eine umherirrende Figur in jedem Haus und jeder Jahreszeit laufen
// und prüft bei jedem Schritt: niemand steckt in Wand, Möbel, Beet oder Teich, kein Vogel fliegt durchs Haus, jedes benutzbare Ding ist erreichbar.
import { build } from 'esbuild'; import { readFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const u = (f) => new URL(f, import.meta.url).pathname, out = join(tmpdir(), `leben-${process.pid}.mjs`);
await build({ stdin: { contents: `export { check } from './check'; export { Life } from './life'; export { Acts, kindOf } from './acts'; export { parts } from './play'; export { Figure } from './figure'; export * from './model';`, resolveDir: u('../src'), loader: 'ts' }, bundle: true, format: 'esm', outfile: out, logLevel: 'error' });
const M = await import(out); let bad = 0, seed = 1; Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const files = process.argv.slice(2), MIN = 6, DT = 1 / 15;
for (const f of files) {
  const { model: m } = M.check(readFileSync(f, 'utf8')); if (!m) { console.log('FEHLER ' + f + ' lädt nicht'); bad++; continue; }
  const g = m.levels[m.ground], h = m.house, errs = new Map(), note = (k, x) => errs.set(k, [...(errs.get(k) ?? []), x]); let steps = 0, flights = 0, mounds = 0, hops = 0, bugs = 0, most = 0, trips = 0;
  const before = g.blocked.slice(), pond = h.outside.areas.filter((a) => a.type === 'water');
  const bad1 = (x, y) => { const k = M.cellOf(m, x, y); return k < 0 || g.room[k] >= 0 || g.solid[k] || h.outside.areas.some((a) => a.type !== 'sand' && M.inPoly(a.outline, x, y)) || h.outside.items.some((i) => !M.isFlat(i) && !M.isMounted(i) && i.type !== 'carport' && (i.type === 'play_tower' ? M.playRects(i) : [M.itemRect(i)]).some((r) => M.rectDist(r, x, y) < 0)); };
  for (const season of ['spring', 'summer', 'autumn', 'winter']) {
    const life = new M.Life(m, season), fig = new M.Figure(m); let was = life.mole.state;
    for (let t = 0; t < MIN * 60; t += DT) {
      steps++; const night = t % 120 > 80; if (!fig.legs.length && !fig.stair && Math.random() < 0.02) { for (let i = 0; i < 5; i++) if (fig.goTo(m.ground, [m.x0 + Math.random() * m.nx * 0.1, m.y0 + Math.random() * m.ny * 0.1])) break; }
      fig.update(DT, null); const at = fig.level === m.ground && fig.room() < 0 ? [fig.x, fig.y] : null; life.update(DT, at, night);
      if (at && [life.pile, life.snowman].some((p) => p && Math.hypot(p[0] - fig.x, p[1] - fig.y) < 0.3)) note('Figur läuft durch Laubhaufen oder Schneemann', [season, ...at]);
      for (const r of life.rabbits) { if (bad1(r.x, r.y)) note('Hase steckt fest', [season, r.x, r.y]); if (r.hop < 0.1) hops++; }
      const e = life.hedgehog; if (e && !e.inside && bad1(e.x, e.y)) note('Igel steckt fest', [season, e.x, e.y]);
      for (const w of life.mowers) if (bad1(w.x, w.y)) note('Mähroboter steckt fest', [season, w.x, w.y]);
      if (life.duck && !pond.some((a) => M.inPoly(a.outline, life.duck.x, life.duck.y))) note('Ente auf dem Trockenen', [season]);
      for (const b of life.birds) { const top = life.top(b.at[0], b.at[1]); if (b.t > 0 && b.t < 1) { if (b.t < 0.05) flights++; if (b.at[2] < top - 0.02) note('Vogel fliegt durchs Haus', [season, ...b.at, top]); } else if (b.t === 1 && b.ground && bad1(b.at[0], b.at[1])) note('Vogel sitzt in etwas', [season, ...b.at]); }
      if (life.mole.state === 'dig' && was !== 'dig') { mounds++; if (bad1(life.mole.x, life.mole.y)) note('Maulwurf gräbt an falscher Stelle', [season, life.mole.x, life.mole.y]); } was = life.mole.state; most = Math.max(most, life.mounds.length);
      for (const q of life.insects.flies) { bugs++; if (life.top(q.at[0], q.at[1]) > Math.max(0.21, q.at[2])) note('Insekt in Haus, Hecke oder Auto', [season, q.bug, ...q.at]); if (q.bug === 'dragonfly' && !pond.some((a) => M.inPoly(a.outline, q.at[0], q.at[1])) && !pond.some((a) => [[.2, 0], [-.2, 0], [0, .2], [0, -.2]].some(([x, y]) => M.inPoly(a.outline, q.at[0] + x, q.at[1] + y)))) note('Libelle weg vom Teich', [season, ...q.at]); }
      for (const q of life.mounds) if (life.snowman && Math.hypot(q.x - life.snowman[0], q.y - life.snowman[1]) < 0.4) note('Hügel im Schneemann', [season]);
    }
    if (life.mounds.some((q) => q.size > 1 || q.size < 0)) note('Hügelgröße', [season]);
    // Trotz Laubhaufen und Schneemann: von der Startstelle zu jedem Raum und jedem benutzbaren Ding
    const start = new M.Figure(m), acts = new M.Acts(m, start, life);
    m.levels.forEach((l, li) => [...l.level.furniture, ...(li === m.ground ? h.outside.items.flatMap(M.parts) : [])].forEach((it) => { if (!M.kindOf(it) || it.on && it.type !== 'weather_station' && !M.hangs(h, it)) return; const s = acts.spot(it, li); if (!s) return note('kein Platz vor', [it.id]); trips++; if (!M.findPath(m, start.level, [start.x, start.y], { level: li, at: s })) note('kein Weg zu', [season, it.id]); }));
    life.dispose();
  }
  if (before.some((v, k) => v !== g.blocked[k])) note('Sperrflächen nicht zurückgenommen', []);
  const hard = [...errs].filter(([k]) => k !== 'kein Platz vor'); if (hard.length) bad++;
  console.log(`${hard.length ? 'FEHLER' : 'ok    '} ${f.split('/').pop()}: ${steps} Schritte, ${flights} Flugstarts, ${mounds} Hügel (höchstens ${most} zugleich), ${trips} Wege zu Dingen` + [...errs].map(([k, v]) => `\n         ${k}: ${v.length}×, z. B. ${JSON.stringify(v[0].map((x) => (typeof x === 'number' ? +x.toFixed(2) : x)))}`).join(''));
}
process.exit(bad ? 1 : 0);
