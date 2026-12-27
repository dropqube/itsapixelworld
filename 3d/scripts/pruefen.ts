/* Prüft Hausdateien auf der Kommandozeile: node pruefen.mjs haus.json */
import { readFileSync } from 'node:fs';
import { check, forAI } from '../src/check';
const files = process.argv.slice(2);
if (!files.length) { console.log('Aufruf: node pruefen.mjs haus.json'); process.exit(2); }
let bad = false;
for (const f of files) {
  const r = check(readFileSync(f, 'utf8')); bad ||= !r.house;
  console.log(`\n=== ${f}: ${r.house ? 'lässt sich laden' : 'FEHLERHAFT'} ===\n${forAI(r.messages, r.early)}`);
  if (r.report) for (const l of r.report.levels) console.log(`\n${l.name}: außen ${l.size}, ${l.openings}\n` + l.rooms.map((q) => `  ${q.name}: ${q.net.toFixed(1)} m²${q.plan ? ` (Plan ${q.plan.toFixed(1)} m²)` : ''}`).join('\n'));
  if (r.report) console.log([...r.report.open, ...r.report.stairs, ...r.report.roofs].map((s) => '\n' + s).join(''));
}
process.exit(bad ? 1 : 0);
