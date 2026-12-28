/* Das Format der Autodatei an EINER Stelle: Felder, Prüfung, mitgelieferte Autos.
   Daraus entstehen Dialog, Formatbeschreibung und KI-Prompt. Gezeichnet wird in car.ts. */
import { locale, tr } from './i18n';
import { readText, structure, type Message } from './check';
import type { P2, Spec } from './spec';

export const CAR_FORMAT = 'itsapixelworld-car';
const m = 'm', WORDS = /^(#[0-9a-fA-F]{6}|paint|trim|glass|roof)$/;
export const CAR_SPEC: Spec = {
  car: {
    de: tr('Autodatei'),
    fields: {
      format: { t: 'const', value: CAR_FORMAT, doc: tr('Kennung des Formats.') }, version: { t: 'const', value: 1, doc: tr('Version des Formats.') },
      name: { t: 'str', doc: tr('Name des Autos.') },
      length: { t: 'num', min: 2, max: 7, unit: m, doc: tr('Länge über alles.') }, width: { t: 'num', min: 1.2, max: 2.4, unit: m, doc: tr('Breite ohne Außenspiegel.') }, height: { t: 'num', min: 1, max: 3, unit: m, doc: tr('Höhe über alles.') },
      paint: { t: 'color', doc: tr('Lackfarbe. Schwarz nicht als "#000000", sondern als dunkles Grau wie "#23262e", sonst verschwinden die Formen.') },
      roofColor: { t: 'color', opt: true, doc: tr('Farbe des Dachs, zum Beispiel bei schwarzem Dach oder Glasdach. Fehlt sie, hat das Dach die Lackfarbe.') },
      trim: { t: 'color', opt: true, def: '#14161c', doc: tr('Farbe von Schwellern, Kunststoff und Fugen.') },
      glass: { t: 'color', opt: true, def: '#2c426c', doc: tr('Farbe der Scheiben.') },
      clearance: { t: 'num', opt: true, def: 0.2, min: 0.08, max: 0.6, unit: m, doc: tr('Unterkante der Karosserie über der Straße.') },
      top: { t: 'poly', minItems: 3, doc: tr('Oberkante der Karosserie OHNE Kabine in der Seitenansicht, von vorn nach hinten: Stoßfänger, Motorhaube, Fensterunterkante, Heck. Beginnt bei x = 0 und endet bei x = length.') },
      plan: { t: 'points', opt: true, def: [], doc: tr('Halbe Breite von oben gesehen, von vorn nach hinten: [[0, 0.75], [0.5, 0.92], …]. Fehlt sie, werden Front und Heck normal gerundet.') },
      cabin: { t: 'obj', of: 'cabin', doc: tr('Kabine mit Dach und Scheiben.') },
      wheels: { t: 'obj', of: 'wheels', doc: tr('Räder.') },
      mirrors: { t: 'obj', of: 'mirrors', opt: true, doc: tr('Außenspiegel.') },
      rails: { t: 'color', opt: true, doc: tr('Farbe der Dachreling. Weglassen, wenn es keine gibt.') },
      details: { t: 'list', of: 'detail', doc: tr('Alles, was auf der Karosserie sitzt: Seitenfenster, Scheinwerfer, Kühlergrill, Rückleuchten, Kennzeichen, Türfugen, Griffe. Spätere Einträge liegen über früheren.') },
    },
  },
  cabin: {
    de: tr('Kabine'),
    fields: {
      roof: { t: 'poly', minItems: 4, doc: tr('Dachlinie in der Seitenansicht, vom unteren Rand der Frontscheibe über das Dach bis zum unteren Rand der Heckscheibe. Der höchste Punkt ist height. Beginnt und endet auf der Oberkante der Karosserie.') },
      windscreen: { t: 'point', doc: tr('Frontscheibe: [x unten, x oben].') }, rearWindow: { t: 'point', doc: tr('Heckscheibe: [x oben, x unten].') },
      pillar: { t: 'num', opt: true, def: 0.08, min: 0.02, max: 0.3, unit: m, doc: tr('Breite der Dachsäulen neben Front- und Heckscheibe.') },
      inset: { t: 'num', opt: true, def: 0.09, min: 0, max: 0.35, unit: m, doc: tr('So weit steht die Kabine unten auf jeder Seite gegenüber der Karosserie zurück.') },
      lean: { t: 'num', opt: true, def: 0.17, min: 0, max: 0.4, unit: m, doc: tr('So weit neigen sich die Seitenscheiben bis zum Dach nach innen.') },
    },
  },
  wheels: {
    de: tr('Räder'),
    fields: {
      front: { t: 'num', min: 0.2, max: 3, unit: m, doc: tr('x der Vorderachse.') }, rear: { t: 'num', min: 1, max: 6.8, unit: m, doc: tr('x der Hinterachse. Abstand zur Vorderachse = Radstand.') },
      radius: { t: 'num', min: 0.2, max: 0.6, unit: m, doc: tr('Halber Durchmesser des Rads mit Reifen, meist 0,30 bis 0,37.') },
      rim: { t: 'color', opt: true, def: '#dfe6f4', doc: tr('Farbe der Felgen.') }, edge: { t: 'color', opt: true, doc: tr('Farbe des Felgenrands, falls abweichend.') },
      spokes: { t: 'int', opt: true, def: 5, min: 0, max: 15, doc: tr('Zahl der Speichen. 0 = glatte Scheibe oder Radkappe.') },
    },
  },
  mirrors: { de: tr('Außenspiegel'), fields: { at: { t: 'point', doc: tr('Mitte des Spiegels [x, Höhe]. Er sitzt auf beiden Seiten.') }, color: { t: 'color', opt: true, doc: tr('Farbe. Fehlt sie, gilt die Lackfarbe.') } } },
  detail: {
    de: tr('Detail'),
    fields: {
      note: { t: 'str', opt: true, doc: tr('Was es ist, zum Beispiel "Scheinwerfer". Nur für Menschen.') },
      view: { t: 'enum', values: ['sides', 'left', 'right', 'front', 'rear', 'top'], doc: tr('Ansicht, in der die Form gezeichnet ist. sides = beide Seiten gleich, left und right = nur eine Seite, in Fahrtrichtung gesehen.') },
      kind: { t: 'enum', values: ['area', 'line', 'dots'], opt: true, def: 'area', doc: tr('area = gefüllte Fläche, line = Linie durch die Punkte, dots = Punktmuster in der Fläche.') },
      color: { t: 'str', pattern: WORDS, hint: tr('Erlaubt sind "#rrggbb", "paint", "trim", "glass" und "roof".'), doc: tr('"#rrggbb" oder "paint", "trim", "glass", "roof". Fenster haben "glass".') },
      shape: { t: 'poly', minItems: 2, doc: tr('Punkte der Form in der gewählten Ansicht, siehe Koordinaten.') },
      both: { t: 'bool', opt: true, def: true, doc: tr('Nur bei front, rear und top: gespiegelt auch auf der anderen Seite. false bei allem, was nur einmal vorkommt und nicht in der Mitte sitzt.') },
      light: { t: 'enum', values: ['none', 'front', 'rear', 'glow'], opt: true, def: 'none', doc: tr('Leuchtet, wenn das Licht an ist. front = Scheinwerfer, rear = Rückleuchte, glow = leuchtet nur selbst, zum Beispiel ein Leuchtenband.') },
      width: { t: 'num', opt: true, def: 0.05, min: 0.03, max: 0.4, unit: m, doc: tr('Strichstärke bei line, Größe der Punkte bei dots.') },
      gap: { t: 'num', opt: true, def: 0.13, min: 0.08, max: 0.6, unit: m, doc: tr('Abstand der Punkte bei dots.') },
    },
  },
};
export interface Detail { note?: string; view: 'sides' | 'left' | 'right' | 'front' | 'rear' | 'top'; kind: 'area' | 'line' | 'dots'; color: string; shape: P2[]; both: boolean; light: 'none' | 'front' | 'rear' | 'glow'; width: number; gap: number }
export interface Vehicle {
  format: string; version: number; name: string; length: number; width: number; height: number; paint: string; roofColor?: string; trim: string; glass: string; clearance: number; top: P2[]; plan: P2[];
  cabin: { roof: P2[]; windscreen: P2; rearWindow: P2; pillar: number; inset: number; lean: number }; wheels: { front: number; rear: number; radius: number; rim: string; edge?: string; spokes: number }; mirrors?: { at: P2; color?: string }; rails?: string; details: Detail[];
}
/** Wert einer Linie an der Stelle x */
export const along = (l: P2[], x: number) => { if (x <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (x <= l[i][0]) { const [a, b] = [l[i - 1], l[i]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1); } return l[l.length - 1][1]; };
const n = (v: number) => v.toLocaleString(locale, { maximumFractionDigits: 2 }) + ' m';

/** Prüfen und Voreinstellungen ausfüllen. path = Stelle in der Hausdatei, falls das Auto dort eingebettet ist */
export function readCar(data: unknown, out: Message[], path = ''): Vehicle | null {
  const mine: Message[] = [], at = (p: string) => (path ? `${path}.${p}` : p), v = structure(data, mine, CAR_SPEC, 'car') as unknown as Vehicle;
  const err = (p: string, text: string, hint?: string) => { mine.push({ kind: 'error', path: p, text, hint }); }, warn = (p: string, text: string, hint?: string) => { mine.push({ kind: 'warn', path: p, text, hint }); };
  const done = () => { out.push(...mine.map((q) => ({ ...q, path: at(q.path) }))); return mine.some((q) => q.kind === 'error') ? null : v; };
  if (mine.some((q) => q.kind === 'error')) return done();
  const L = v.length, H = v.height, rising = (l: P2[], p: string) => { const i = l.findIndex((q, k) => k > 0 && q[0] < l[k - 1][0]); if (i > 0) err(`${p}[${i}]`, tr`x läuft hier rückwärts, von ${n(l[i - 1][0])} auf ${n(l[i][0])}.`, tr('Die Punkte laufen von vorn (x = 0) nach hinten.')); return i < 0; };
  rising(v.top, 'top'); rising(v.plan, 'plan'); rising(v.cabin.roof, 'cabin.roof');
  if (v.top[0][0] > 0.12 || v.top[v.top.length - 1][0] < L - 0.12) err('top', tr`Die Oberkante reicht von x = ${n(v.top[0][0])} bis ${n(v.top[v.top.length - 1][0])}, das Auto aber von 0 bis ${n(L)}.`);
  const high = Math.max(...v.cabin.roof.map((q) => q[1])); if (Math.abs(high - H) > 0.08) err('cabin.roof', tr`Der höchste Punkt des Dachs liegt bei ${n(high)}, height ist ${n(H)}.`, tr('Beides muss zusammenpassen.'));
  v.top.forEach((q, i) => { if (q[1] <= v.clearance + 0.1 || q[1] >= H) err(`top[${i}]`, tr`Höhe ${n(q[1])} passt nicht: Sie muss über der Unterkante (${n(v.clearance)}) und unter dem Dach (${n(H)}) liegen.`); });
  const r = v.cabin.roof, ends: [string, P2][] = [['cabin.roof[0]', r[0]], [`cabin.roof[${r.length - 1}]`, r[r.length - 1]]]; for (const [p, q] of ends) { const t = along(v.top, q[0]); if (Math.abs(q[1] - t) > 0.12) warn(p, tr`Die Dachlinie endet auf ${n(q[1])}, die Karosserie ist dort ${n(t)} hoch.`, tr('Anfang und Ende der Dachlinie sollen auf der Karosserie sitzen.')); }
  if (r[0][0] < -0.01 || r[r.length - 1][0] > L + 0.01) err('cabin.roof', tr('Die Kabine ragt über das Auto hinaus.'));
  const [a, b] = v.cabin.windscreen, [c, d] = v.cabin.rearWindow; if (!(a < b && b <= c && c < d)) err('cabin', tr`Die Scheiben stehen nicht in der Reihenfolge vorn nach hinten: ${[a, b, c, d].map(n).join(', ')}.`, tr('windscreen = [x unten, x oben], rearWindow = [x oben, x unten].'));
  const w = v.wheels; if (w.front >= w.rear || w.front - w.radius < 0 || w.rear + w.radius > L) err('wheels', tr`Die Räder stehen bei ${n(w.front)} und ${n(w.rear)} und passen nicht unter ein Auto von ${n(L)}.`); else if (w.rear - w.front < 0.5 * L || w.rear - w.front > 0.75 * L) warn('wheels', tr`Der Radstand von ${n(w.rear - w.front)} ist für ${n(L)} Länge ungewöhnlich.`);
  if (w.radius * 2 > H * 0.62) warn('wheels.radius', tr('Die Räder sind im Verhältnis zur Höhe sehr groß.'), tr('Gemeint ist der halbe Durchmesser.'));
  if (v.plan.some((q) => q[1] > v.width / 2 + 0.03)) err('plan', tr`Die halbe Breite ist größer als ${n(v.width / 2)}.`, tr('plan enthält die HALBE Breite.'));
  if (v.details.length > 90) err('details', tr`${v.details.length} Details sind zu viele, erlaubt sind 90.`);
  v.details.forEach((q, i) => {
    const p = `details[${i}]${q.note ? ` (${q.note})` : ''}`, side = q.view === 'sides' || q.view === 'left' || q.view === 'right'; if (q.shape.length > 40) err(p, tr('Eine Form hat höchstens 40 Punkte.')); if (q.kind !== 'line' && q.shape.length < 3) err(`${p}.shape`, tr('Eine Fläche braucht mindestens drei Punkte.'));
    const [U0, U1, V0, V1] = q.view === 'top' ? [0, L, -v.width / 2, v.width / 2] : [side ? 0 : -v.width / 2, side ? L : v.width / 2, 0, H], bad = q.shape.find((s) => s[0] < U0 - 0.06 || s[0] > U1 + 0.06 || s[1] < V0 - 0.06 || s[1] > V1 + 0.06);
    if (bad) err(`${p}.shape`, tr`Der Punkt [${bad.join(', ')}] liegt außerhalb des Autos.`, side ? tr('Seitenansicht: [x ab vorderem Stoßfänger, Höhe].') : q.view === 'top' ? tr('Von oben: [x ab vorderem Stoßfänger, Abstand von der Mittelachse].') : tr('Front und Heck: [Abstand von der Mitte, Höhe].'));
    if (q.kind === 'area') { const s = q.shape.map((t) => t[0]), z = q.shape.map((t) => t[1]), thin = Math.min(Math.max(...s) - Math.min(...s), Math.max(...z) - Math.min(...z)); if (thin < 0.03) warn(`${p}.shape`, tr`Nur ${n(thin)} dünn. Das ist kleiner als ein Bildpunkt (5 cm) und kann verschwinden.`, tr('Nimm dafür "line" oder mach die Fläche mindestens 0,05 m stark.')); if (crossed(q.shape)) err(`${p}.shape`, tr('Die Form überschneidet sich selbst.'), tr('Die Punkte müssen der Reihe nach um die Fläche herum laufen.')); }
  });
  for (const [k, t] of [['front', tr('Scheinwerfer')], ['rear', tr('Rückleuchte')]] as const) if (!v.details.some((q) => q.light === k && q.view === k)) warn('details', tr`Kein Eintrag mit "light": "${k}" in der Ansicht "${k}". Bei Nacht fehlt dann: ${t}.`);
  if (!v.details.some((q) => q.color === 'glass' && /sides|left|right/.test(q.view))) warn('details', tr('Es gibt keine Seitenfenster.'), tr('Je Fenster ein Eintrag mit "view": "sides" und "color": "glass".'));
  return done();
}
function crossed(s: P2[]) { const o = (a: P2, b: P2, c: P2) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])), k = s.length; for (let i = 0; i < k; i++) for (let j = i + 2; j < k; j++) { if (!i && j === k - 1) continue; const [a, b, c, d] = [s[i], s[(i + 1) % k], s[j], s[(j + 1) % k]]; if (o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0) return true; } return false; }
export function checkCar(text: string): { messages: Message[]; car?: Vehicle; data?: Record<string, unknown>; early?: boolean } {
  const { data, message, note } = readText(text), messages: Message[] = note ? [note] : []; if (message) return { messages: [message], early: true }; const o = data as Record<string, unknown> | null;
  if (o && typeof o === 'object' && 'levels' in o) return { messages: [{ kind: 'error', path: tr('Datei'), text: tr('Das ist eine Hausdatei, keine Autodatei.'), hint: tr('Hausdateien lädst du unter 🏠 Hausdatei.') }] };
  const car = readCar(data, messages); return car ? { messages, car, data: o! } : { messages, early: true };
}

/* ---------- mitgelieferte Autos, frei erfunden ---------- */
type Raw = Record<string, unknown>;
const glassSide = (...l: P2[][]): Raw[] => l.map((shape) => ({ view: 'sides', color: 'glass', shape })), line = (...shape: P2[]): Raw => ({ view: 'sides', kind: 'line', color: 'trim', width: 0.04, shape }), box = (a: number, b: number, c: number, d: number): P2[] => ([[a, b], [c, b], [c, d], [a, d]] as P2[]).map((p) => p.map((v) => Math.round(v * 1000) / 1000) as P2);
const ends = (z: number, lamp: number, plate = 0.36): Raw[] => [
  { view: 'front', color: 'trim', shape: box(-0.42, z - 0.14, 0.42, z) }, { view: 'front', color: '#f6f3d8', light: 'front', shape: [[0.46, z - 0.13], [0.92, z - 0.08], [0.92, z + 0.03], [0.46, z]] }, { view: 'front', color: '#eef2fa', shape: box(-0.26, plate, 0.26, plate + 0.11) },
  { view: 'rear', color: '#d8243f', light: 'rear', shape: box(0.5, lamp, 0.92, lamp + 0.18) }, { view: 'rear', color: '#eef2fa', shape: box(-0.26, plate + 0.04, 0.26, plate + 0.15) }];
const base = (name: string, r: Raw): Raw => ({ format: CAR_FORMAT, version: 1, name, ...r });
export const CARS: Record<string, { de: string; raw: Raw }> = {
  compact: { de: tr('Kompaktwagen'), raw: base('Kompaktwagen', { length: 4.3, width: 1.85, height: 1.5, paint: '#1f9c94', top: [[0, 0.7], [0.15, 0.78], [0.7, 0.88], [1.35, 0.95], [3.8, 0.95], [4.3, 0.88]], cabin: { roof: [[1.17, 0.94], [1.95, 1.44], [2.4, 1.5], [3, 1.49], [3.42, 1.44], [3.8, 1.24], [4.12, 0.95]], windscreen: [1.22, 1.9], rearWindow: [3.48, 4.04] }, wheels: { front: 0.82, rear: 3.42, radius: 0.33 }, mirrors: { at: [1.49, 0.98] },
    details: [...glassSide([[1.62, 0.97], [2.45, 0.97], [2.45, 1.38], [2.06, 1.37]], [[2.54, 0.97], [3.2, 0.97], [3.2, 1.36], [2.54, 1.38]], [[3.28, 0.97], [3.6, 0.99], [3.42, 1.32], [3.28, 1.34]]), line([1.55, 0.4], [1.53, 0.92]), line([2.5, 0.36], [2.5, 0.92]), line([3.24, 0.74], [3.24, 0.92]), ...ends(0.65, 0.56)] }) },
  wagon: { de: tr('Kombi'), raw: base('Kombi', { length: 4.7, width: 1.84, height: 1.48, paint: '#3f6fc0', rails: '#c4ccda', top: [[0, 0.68], [0.15, 0.76], [0.8, 0.87], [1.45, 0.94], [4.2, 0.98], [4.7, 0.92]], cabin: { roof: [[1.25, 0.93], [2, 1.4], [2.5, 1.48], [3.4, 1.47], [4.1, 1.4], [4.36, 1.24], [4.6, 0.96]], windscreen: [1.3, 1.95], rearWindow: [4.14, 4.52] }, wheels: { front: 0.9, rear: 3.65, radius: 0.33, spokes: 7 }, mirrors: { at: [1.6, 0.98] },
    details: [...glassSide([[1.75, 0.97], [2.55, 0.97], [2.55, 1.37], [2.14, 1.34]], [[2.64, 0.97], [3.35, 0.97], [3.35, 1.37], [2.64, 1.37]], [[3.44, 0.98], [4.16, 1.01], [4, 1.3], [3.44, 1.37]]), line([1.64, 0.4], [1.62, 0.92]), line([2.6, 0.36], [2.6, 0.93]), line([3.4, 0.72], [3.4, 0.95]), ...ends(0.62, 0.66)] }) },
  suv: { de: tr('SUV'), raw: base('SUV', { length: 4.6, width: 1.9, height: 1.72, paint: '#c84a3c', rails: '#2a2e38', clearance: 0.28, top: [[0, 0.86], [0.15, 0.97], [0.8, 1.06], [1.3, 1.1], [4.2, 1.12], [4.6, 1.06]], cabin: { roof: [[1.15, 1.1], [1.8, 1.63], [2.2, 1.71], [3.2, 1.72], [3.95, 1.66], [4.25, 1.42], [4.45, 1.12]], windscreen: [1.2, 1.76], rearWindow: [3.98, 4.38] }, wheels: { front: 0.88, rear: 3.56, radius: 0.38, spokes: 6 }, mirrors: { at: [1.5, 1.17] },
    details: [...glassSide([[1.62, 1.14], [2.4, 1.14], [2.4, 1.58], [1.98, 1.57]], [[2.5, 1.14], [3.22, 1.14], [3.22, 1.58], [2.5, 1.58]], [[3.32, 1.14], [3.96, 1.17], [3.84, 1.5], [3.32, 1.57]]), line([1.6, 0.46], [1.56, 1.06]), line([2.45, 0.44], [2.45, 1.08]), line([3.27, 0.86], [3.27, 1.08]), ...ends(0.84, 0.8, 0.46)] }) },
  mini: { de: tr('Kleinwagen'), raw: base('Kleinwagen', { length: 3.6, width: 1.65, height: 1.5, paint: '#f0c040', roofColor: '#f4f0e6', top: [[0, 0.68], [0.12, 0.78], [0.5, 0.88], [0.95, 0.95], [3.2, 0.96], [3.6, 0.9]], cabin: { roof: [[0.82, 0.93], [1.4, 1.42], [1.8, 1.5], [2.5, 1.49], [2.95, 1.42], [3.2, 1.22], [3.42, 0.96]], windscreen: [0.87, 1.36], rearWindow: [2.98, 3.36] }, wheels: { front: 0.62, rear: 2.96, radius: 0.3, spokes: 8 }, mirrors: { at: [1.12, 0.99] },
    details: [...glassSide([[1.2, 0.98], [2.2, 0.98], [2.2, 1.37], [1.58, 1.36]], [[2.3, 0.98], [2.98, 0.99], [2.82, 1.31], [2.3, 1.36]]), line([1.16, 0.4], [1.14, 0.93]), line([2.25, 0.36], [2.25, 0.94]), { view: 'front', color: 'trim', shape: box(-0.36, 0.42, 0.36, 0.52) }, { view: 'front', color: '#f6f3d8', light: 'front', shape: [[0.42, 0.6], [0.5, 0.55], [0.6, 0.55], [0.68, 0.6], [0.68, 0.7], [0.6, 0.75], [0.5, 0.75], [0.42, 0.7]] }, { view: 'rear', color: '#d8243f', light: 'rear', shape: box(0.5, 0.58, 0.68, 0.84) }, { view: 'rear', color: '#eef2fa', shape: box(-0.26, 0.42, 0.26, 0.53) }] }) },
};
const cache = new Map<unknown, Vehicle>();
/** Auto zu einer Angabe aus der Hausdatei: Name eines mitgelieferten, eigene Autodatei oder nichts */
export function vehicle(look: unknown): Vehicle {
  const key = typeof look === 'string' && Object.hasOwn(CARS, look) ? look : look && typeof look === 'object' ? look : 'compact'; let v = cache.get(key);
  if (!v) { const raw = typeof key === 'string' ? CARS[key].raw : key, l: Message[] = [], r = readCar(raw, l); if (!r) throw new Error('Auto: ' + l.find((q) => q.kind === 'error')?.text); v = r; if (cache.size > 40) cache.clear(); cache.set(key, v); } return v;
}
