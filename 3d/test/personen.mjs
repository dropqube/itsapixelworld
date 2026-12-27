// Mehrere Personen: node test/personen.mjs haus.json …  Sechs Leute laufen kreuz und quer durch jedes Haus, benutzen Dinge, treffen sich in Türen und auf Treppen.
// Geprüft: niemand steckt in einer Wand, niemand läuft durch einen anderen, kein Ding ist doppelt besetzt, niemand bleibt für immer stehen.
import { build } from 'esbuild'; import { readFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const u = (f) => new URL(f, import.meta.url).pathname, out = join(tmpdir(), `personen-${process.pid}.mjs`);
await build({ stdin: { contents: `export { check } from './check'; export { Life } from './life'; export { kindOf } from './acts'; export { parts } from './play'; export * from './crew'; export * from './model';`, resolveDir: u('../src'), loader: 'ts' }, bundle: true, format: 'esm', outfile: out, logLevel: 'error' });
const M = await import(out); let bad = 0, seed = 11; Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const DT = 1 / 20, MIN = +(process.env.MIN ?? 6);
for (const f of process.argv.slice(2)) {
  const j = JSON.parse(readFileSync(f, 'utf8')); j.family = ['man', 'girl', 'boy', 'woman', 'classic'].map((kind) => ({ kind })); const { model: m, messages } = M.check(JSON.stringify(j)); if (!m) { console.log('FEHLER ' + f, messages[0]); bad++; continue; }
  const life = new M.Life(m, 'summer'), c = new M.Crew(m, life), errs = new Map(), note = (k, x) => errs.set(k, [...(errs.get(k) ?? []), x]); let done = 0, walks = 0, yields = 0, touch = 0; const wait = c.people.map(() => 0), had = c.people.map(() => false), last = c.people.map(() => '');
  c.people.forEach((p, i) => { p.acts.say = () => {}; if (!M.free(m, p.fig.level, p.fig.x, p.fig.y)) note('Startplatz belegt', [i]); });
  const things = m.levels.flatMap((l, li) => [...l.level.furniture, ...(li === m.ground ? m.house.outside.items.flatMap(M.parts) : [])].filter((i) => M.kindOf(i) && (!i.on || M.hangs(m.house, i))).map((i) => [i, li]));
  for (let t = 0; t < MIN * 60; t += DT) {
    c.people.forEach((p, i) => { const a = p.acts, idle = !p.fig.legs.length && !a.next && !p.fig.stair && !p.aside; if (a.cur && a.cur.t > 6 && a.cur.kind.dur > 100) a.stop();
      if (idle && !a.cur && Math.random() < 0.03) { const r = Math.random(); if (r < 0.1) a.sow(true) && walks++; else if (r < 0.7) { const [it, li] = things[Math.floor(Math.random() * things.length)]; a.start(it, li, true) && walks++; } else { const l = Math.floor(Math.random() * m.levels.length), q = m.levels[l].level.rooms[Math.floor(Math.random() * m.levels[l].level.rooms.length)].outline, at = M.nearestFree(m, l, (q[0][0] + q[2 % q.length][0]) / 2, (q[0][1] + q[2 % q.length][1]) / 2, 1.5); if (at && p.fig.goTo(l, at)) walks++; } }
      if (!had[i] && p.aside) yields++; had[i] = !!p.aside; });
    c.update(DT, null, t); life.update(DT, c.people.filter((p) => p.fig.level === m.ground && p.fig.room() < 0).map((p) => [p.fig.x, p.fig.y]), false);
    c.people.forEach((p, i) => { const g = p.fig, pos = [g.level, g.x.toFixed(2), g.y.toFixed(2), g.stair?.s.toFixed(2)].join(); if (p.acts.cur) done++; if ((g.legs.length || p.aside) && pos === last[i]) wait[i] += DT; else wait[i] = 0; last[i] = pos; if (wait[i] > 9) { note('kommt nicht weiter', [i, g.level, g.x, g.y]); wait[i] = 0; }
      /* auf den letzten Schritten zur Stufe liegt der Weg schon auf der gesperrten Treppe */ const step = m.stairs.some((s) => [s.from === g.level && [s.foot, s.stair.path[0]], s.to === g.level && [s.head, s.stair.path.at(-1)]].some((e) => e && M.segDist(g.x, g.y, ...e) < 0.12));
      if (!g.stair && !step) { if (![[0, 0], [0.08, 0], [-0.08, 0], [0, 0.08], [0, -0.08]].some(([x, y]) => M.free(m, g.level, g.x + x, g.y + y))) note('steckt in der Wand', [i, g.level, g.x, g.y]); }
      for (const o of c.people.slice(i + 1)) if (o.fig.level === g.level && c.body(p) && c.body(o) && !p.squeeze && !o.squeeze) { const d = Math.hypot(o.fig.x - g.x, o.fig.y - g.y); if (d < 0.26) touch++; }
      for (const o of c.people.slice(i + 1)) { const a = p.acts.cur, b = o.acts.cur; if (a && b && !a.eat && !b.eat && !a.sow && !b.sow) { if (Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) < 0.3 && a.level === b.level) note('zwei am selben Platz', [a.it.id, b.it.id, a.seat?.id, b.seat?.id]); } } });
  }
  const share = touch / (MIN * 60 / DT); if (share > 0.01) note('laufen ineinander', [share]); if (errs.size) bad++;
  console.log(`${errs.size ? 'FEHLER' : 'ok    '} ${f.split('/').pop()}: ${walks} Vorhaben, ${yields}× ausgewichen, ${c.squeezed}× vorbeigequetscht, Berührung in ${(share * 100).toFixed(2)} % der Zeit` + [...errs].map(([k, v]) => `\n         ${k}: ${v.length}×, z. B. ${JSON.stringify(v[0])}`).join(''));
}
process.exit(bad ? 1 : 0);
