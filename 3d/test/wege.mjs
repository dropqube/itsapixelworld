// läuft in einem Haus in jeden Raum jeder Ebene, rechnerisch mit fester Schrittweite: node test/wege.mjs datei ...
import { chromium } from 'playwright'; import { readFileSync } from 'node:fs';
const b = await chromium.launch(), p = await b.newPage({ locale: 'de-DE', viewport: { width: 1280, height: 800 } }); p.on('pageerror', (e) => { console.log('FEHLER', e.message); process.exitCode = 1; });
await p.goto('file://' + new URL('../dist/pixelhaus3d.html', import.meta.url).pathname);
for (const f of process.argv.slice(2)) {
  const r = await p.evaluate((t) => { proto.tryLoad(t); const s = proto.scene, m = s.m, g = s.fig, out = []; if (!proto.current.house) return 'nicht geladen';
    const inside = () => { if (g.stair) return false; const i = Math.floor((g.x - m.x0) / 0.1), j = Math.floor((g.y - m.y0) / 0.1); if (!m.levels[g.level].solid[j * m.nx + i]) return false; return !m.levels[g.level].walls.some((w) => { const q = w.wall, l = Math.hypot(q.to[0] - q.from[0], q.to[1] - q.from[1]), a = ((g.x - q.from[0]) * (q.to[0] - q.from[0]) + (g.y - q.from[1]) * (q.to[1] - q.from[1])) / l; return w.ops.some((o) => o.type !== 'window' && a > o.offset - 0.05 && a < o.offset + o.width + 0.05); }); };
    const rooms = m.levels.flatMap((l, li) => l.level.rooms.map((r, ri) => ({ li, ri, name: l.level.name + ': ' + r.name }))), tour = [...rooms, ...rooms.slice().reverse().filter((_, i) => i % 2)];
    for (const q of tour) { let k = -1; const lm = m.levels[q.li]; const free = []; for (let i = 0; i < lm.room.length; i++) if (lm.room[i] === q.ri && !lm.blocked[i]) free.push(i); k = free[free.length >> 1]; const at = [m.x0 + (k % m.nx + 0.5) * 0.1, m.y0 + (Math.floor(k / m.nx) + 0.5) * 0.1];
      const ok = g.goTo(q.li, at); let n = 0, w = 0, len = 0; while (ok && (g.legs.length || g.stair) && n++ < 6000) { const x = g.x, y = g.y; g.update(1 / 60, null); len += Math.hypot(g.x - x, g.y - y); if (inside()) w++; }
      out.push({ name: q.name, ok: ok && g.level === q.li && Math.hypot(g.x - at[0], g.y - at[1]) < 0.15 && !w, len: +len.toFixed(1), w }); } return out; }, readFileSync(f, 'utf8'));
  if (typeof r === 'string') { console.log('FEHLER', f, r); process.exitCode = 1; continue; } const bad = r.filter((q) => !q.ok); console.log(bad.length ? 'FEHLER' : 'ok    ', f, `${r.length} Wege, zusammen ${r.reduce((a, q) => a + q.len, 0).toFixed(0)} m`, bad.length ? JSON.stringify(bad) : ''); if (bad.length) process.exitCode = 1;
}
await b.close();
