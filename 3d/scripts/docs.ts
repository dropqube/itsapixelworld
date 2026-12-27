/* Tabellen und Kurzreferenz aus der Formatdefinition */
import { LOD2 } from '../src/lod2';
import { AREAS, FACADES, FLOORS, GROUND, ITEMS, KINDS, OPENINGS, SPEC, USES, WALL_STYLES, jsonSchema, typeText } from '../src/spec';
const n = (v: number) => String(v).replace('.', ',');
const tables = () => Object.entries(SPEC).map(([k, o]) => `### ${o.de}${k === 'house' ? '' : ` (\`${k}\`)`}\n\n| Feld | Pflicht | Inhalt | Bedeutung |\n| --- | --- | --- | --- |\n${Object.entries(o.fields).map(([f, d]) => `| \`${f}\` | ${d.opt ? 'nein' : 'ja'} | ${k === 'item' && f === 'type' ? 'siehe Katalog' : typeText(d).replace(/\|/g, '/')} | ${d.doc}${d.opt && d.def !== undefined && typeof d.def !== 'object' && d.def !== '' ? ` Vorgabe: \`${d.def}\`.` : ''} |`).join('\n')}`).join('\n\n');
const catalog = () => `| type | Bedeutung | Breite × Tiefe × Höhe in m |\n| --- | --- | --- |\n${Object.entries(ITEMS).map(([k, i]) => `| \`${k}\` | ${i.de}${i.place === 'wall' ? ', hängt an der Wand' : ''} | ${n(i.size[0])} × ${n(i.size[1])} × ${n(i.h)} |`).join('\n')}`;
const openings = () => `| type | Bedeutung | Breite × Höhe, Brüstung in m |\n| --- | --- | --- |\n${Object.entries(OPENINGS).map(([k, i]) => `| \`${k}\` | ${i.de} | ${n(i.width)} × ${n(i.height)}, ${n(i.sill)} |`).join('\n')}`;
const uses = () => `| use | Bedeutung | Boden | Wand |\n| --- | --- | --- | --- |\n${Object.entries(USES).map(([k, u]) => `| \`${k}\` | ${u.de} | \`${u.floor}\` | \`${u.wallStyle}\` ${u.wallColor} |`).join('\n')}`;
const list = (o: Record<string, string>) => Object.entries(o).map(([k, v]) => `\`${k}\` (${v})`).join(', ');
/** knappe Fassung für den Prompt: ? = optional */
const short = () => Object.entries(SPEC).map(([k, o]) => `${k === 'house' ? 'DATEI' : k}:\n${Object.entries(o.fields).filter(([f]) => f !== 'entity').map(([f, d]) => `  ${f}${d.opt ? '?' : ''}: ${k === 'item' && f === 'type' ? 'siehe MÖBELKATALOG' : typeText(d).replace(/`/g, '')}. ${d.doc}`).join('\n')}`).join('\n');
const shortItems = () => Object.entries(ITEMS).map(([k, i]) => `${k} = ${i.de} ${i.size[0]}×${i.size[1]}×${i.h}`).join('; ');
const shortOpen = () => Object.entries(OPENINGS).map(([k, i]) => `${k} = ${i.de} (sonst ${i.width} breit, ${i.height} hoch${i.sill ? `, Brüstung ${i.sill}` : ''})`).join('; ');
const plain = (o: Record<string, { de: string } | string>) => Object.entries(o).map(([k, v]) => `${k} = ${typeof v === 'string' ? v : v.de}`).join('; ');
const fill = (t: string, m: Record<string, () => string>) => t.replace(/\{\{(\w+)\}\}/g, (_, k) => { if (!m[k]) throw new Error('Platzhalter ' + k); return m[k](); });
const all = { LOD2: () => LOD2.map(([n, u]) => `- **${n}:** <${u}>`).join('\n'), TABELLEN: tables, KATALOG: catalog, OEFFNUNGEN: openings, NUTZUNGEN: uses, BOEDEN: () => list(FLOORS), BOEDENAUSSEN: () => list(GROUND), WANDMUSTER: () => list(WALL_STYLES), FLAECHEN: () => list(AREAS), WERTE: () => list(KINDS), FASSADEN: () => list(Object.fromEntries(Object.entries(FACADES).map(([k, v]) => [k, v.de]))), KURZ: short, MOEBEL: shortItems, OEFFNUNGEN_KURZ: shortOpen, NUTZUNGEN_KURZ: () => plain(USES) };
export const format = (t: string) => fill(t, all);
export const prompt = (t: string) => fill(t, all);
export const schema = () => JSON.stringify(jsonSchema(), null, 2) + '\n';
