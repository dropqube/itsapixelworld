/* Prüft Hausdateien auf der Kommandozeile: node pruefen.mjs haus.json. Englisch: IPW_LANG=en node pruefen.mjs house.json */
import { readFileSync } from 'node:fs';
import { check, forAI } from '../src/check';
import { tr } from '../src/i18n';
import { CAR_FORMAT, checkCar } from '../src/vehicle';
const files = process.argv.slice(2);
if (!files.length) { console.log(tr('Aufruf: node pruefen.mjs haus.json')); process.exit(2); }
let bad = false;
for (const f of files) {
  const text = readFileSync(f, 'utf8');
  if (text.includes(`"${CAR_FORMAT}"`) && !text.includes('"levels"')) { const c = checkCar(text); bad ||= !c.car; console.log(`\n=== ${f}: ${c.car ? tr('lässt sich laden') : tr('FEHLERHAFT')} ===\n${forAI(c.messages, c.early, tr('Autodatei'))}`); continue; }
  const r = check(text); bad ||= !r.house;
  console.log(`\n=== ${f}: ${r.house ? tr('lässt sich laden') : tr('FEHLERHAFT')} ===\n${forAI(r.messages, r.early)}`);
  if (r.report) for (const l of r.report.levels) console.log(`\n${l.name}: ${tr`außen ${l.size}`}, ${l.openings}\n` + l.rooms.map((q) => `  ${q.name}: ${q.net.toFixed(1)} m²${q.plan ? ` (${tr`Plan ${q.plan.toFixed(1)} m²`})` : ''}`).join('\n'));
  if (r.report) console.log([...r.report.open, ...r.report.stairs, ...r.report.roofs].map((s) => '\n' + s).join(''));
}
process.exit(bad ? 1 : 0);
