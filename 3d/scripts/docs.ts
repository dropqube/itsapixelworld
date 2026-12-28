/* Tabellen und Kurzreferenz aus der Formatdefinition. Die Sprache kommt aus IPW_LANG, siehe scripts/build.mjs */
import { lang, tr } from '../src/i18n';
import { LOD2 } from '../src/lod2';
import { CARS, CAR_SPEC } from '../src/vehicle';
import { AREAS, FACADES, FLOORS, GROUND, ITEMS, KINDS, OPENINGS, SPEC, USES, WALL_STYLES, jsonSchema, typeText } from '../src/spec';
const n = (v: number) => (lang === 'de' ? String(v).replace('.', ',') : String(v));
const row = (...c: string[]) => `| ${c.join(' | ')} |`, table = (head: string[], rows: string[][]) => [row(...head), row(...head.map(() => '---')), ...rows.map((r) => row(...r))].join('\n');
const tables = () => Object.entries(SPEC).map(([k, o]) => `### ${o.de}${k === 'house' ? '' : ` (\`${k}\`)`}\n\n${table([tr('Feld'), tr('Pflicht'), tr('Inhalt'), tr('Bedeutung')], Object.entries(o.fields).map(([f, d]) => [`\`${f}\``, d.opt ? tr('nein') : tr('ja'), k === 'item' && f === 'type' ? tr('siehe Katalog') : typeText(d).replace(/\|/g, '/'), `${d.doc}${d.opt && d.def !== undefined && typeof d.def !== 'object' && d.def !== '' ? ` ${tr('Vorgabe:')} \`${d.def}\`.` : ''}`]))}`).join('\n\n');
const catalog = () => table(['type', tr('Bedeutung'), tr('Breite × Tiefe × Höhe in m')], Object.entries(ITEMS).map(([k, i]) => [`\`${k}\``, i.de + (i.place === 'wall' ? tr(', hängt an der Wand') : ''), `${n(i.size[0])} × ${n(i.size[1])} × ${n(i.h)}`]));
const openings = () => table(['type', tr('Bedeutung'), tr('Breite × Höhe, Brüstung in m')], Object.entries(OPENINGS).map(([k, i]) => [`\`${k}\``, i.de, `${n(i.width)} × ${n(i.height)}, ${n(i.sill)}`]));
const uses = () => table(['use', tr('Bedeutung'), tr('Boden'), tr('Wand')], Object.entries(USES).map(([k, u]) => [`\`${k}\``, u.de, `\`${u.floor}\``, `\`${u.wallStyle}\` ${u.wallColor}`]));
const list = (o: Record<string, string>) => Object.entries(o).map(([k, v]) => `\`${k}\` (${v})`).join(', ');
/** knappe Fassung für den Prompt: ? = optional */
const short = (spec: typeof SPEC = SPEC) => Object.entries(spec).map(([k, o]) => `${k === 'house' || spec === CAR_SPEC && k === 'car' ? tr('DATEI') : k}:\n${Object.entries(o.fields).filter(([f]) => f !== 'entity').map(([f, d]) => `  ${f}${d.opt ? '?' : ''}: ${k === 'item' && f === 'type' ? tr('siehe MÖBELKATALOG') : typeText(d, spec).replace(/`/g, '')}${spec === CAR_SPEC && d.opt && d.def !== undefined && typeof d.def !== 'object' ? ` (${d.def})` : ''}. ${d.doc}`).join('\n')}`).join('\n');
const shortItems = () => Object.entries(ITEMS).map(([k, i]) => `${k} = ${i.de} ${i.size[0]}×${i.size[1]}×${i.h}`).join('; ');
const shortOpen = () => Object.entries(OPENINGS).map(([k, i]) => `${k} = ${i.de} (${tr`sonst ${i.width} breit, ${i.height} hoch`}${i.sill ? tr`, Brüstung ${i.sill}` : ''})`).join('; ');
const plain = (o: Record<string, { de: string } | string>) => Object.entries(o).map(([k, v]) => `${k} = ${typeof v === 'string' ? v : v.de}`).join('; ');
const all: Record<string, () => string> = { LOD2: () => LOD2.map(([n, u]) => `- **${n}:** <${u}>`).join('\n'), TABELLEN: tables, KATALOG: catalog, OEFFNUNGEN: openings, NUTZUNGEN: uses, BOEDEN: () => list(FLOORS), BOEDENAUSSEN: () => list(GROUND), WANDMUSTER: () => list(WALL_STYLES), FLAECHEN: () => list(AREAS), WERTE: () => list(KINDS), FASSADEN: () => list(Object.fromEntries(Object.entries(FACADES).map(([k, v]) => [k, v.de]))), KURZ: () => short(), AUTOKURZ: () => short(CAR_SPEC), AUTOBEISPIEL: () => { const o = CARS.wagon.raw as Record<string, unknown>, one = (v: unknown) => JSON.stringify(v); return `{\n${Object.entries(o).map(([k, v]) => ` "${k}": ${k === 'details' ? `[\n${(v as unknown[]).map((q) => '  ' + one(q)).join(',\n')}\n ]` : one(v)}`).join(',\n')}\n}`; }, MOEBEL: shortItems, OEFFNUNGEN_KURZ: shortOpen, NUTZUNGEN_KURZ: () => plain(USES) };
/** {{NAME}} in einer Vorlage ersetzen */
export const fill = (t: string) => t.replace(/\{\{(\w+)\}\}/g, (_, k) => { if (!all[k]) throw new Error('Platzhalter ' + k); return all[k](); });
export const schema = () => JSON.stringify(jsonSchema(), null, 2) + '\n';
