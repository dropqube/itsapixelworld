/* Prüfung einer Hausdatei. Läuft im Browser und als Kommandozeilen-Werkzeug (scripts/pruefen.ts).
   Fehler verhindern das Laden, Hinweise nicht. Jede Meldung nennt Stelle, Befund und Abhilfe,
   damit man sie unverändert an die eigene KI zurückgeben kann. */
import { locale, tr } from './i18n';
import { AREAS, COLOR, FORMAT, HOSTS, ID, ITEMS, OPENINGS, SPEC, USES, VERSION, nameOf, type Field, type House, type Item, type Level, type P2, type Spec } from './spec';
import { CARS, CAR_FORMAT, readCar, vehicle } from './vehicle';
import { dress, type Extra } from './patio';
import { playRects, type Rect, hangs, hipRun, sideSpot, hostPoint, hostTop, inRoof, CELL, areaOf, buildModel, cellOf, cellPos, corners, edgeShared, free, groundIndex, inPlot, inPoly, isFlat, isMounted, itemRect, nearestFree, partRect, porch, rectDist, roofZ, roomAt, search, segDist, solidParts, wallAt, type Model } from './model';

export interface Message { kind: 'error' | 'warn'; path: string; text: string; hint?: string }
export interface Report { levels: { name: string; elevation: number; height: number; size: string; rooms: { name: string; net: number; plan?: number }[]; openings: string }[]; open: string[]; stairs: string[]; roofs: string[] }
export interface Result {
  /** true = nach dieser Stufe abgebrochen, weitere Prüfungen stehen noch aus */
  early?: boolean; messages: Message[]; house?: House; model?: Model; report?: Report; /** Gartenmöbel, die 3D selbst aufgestellt hat */ extra?: Extra[] }

const de = (v: number, d = 2) => v.toLocaleString(locale, { maximumFractionDigits: d });
const m = (v: number) => de(v) + ' m';
const pt = (p: number[]) => `[${p.map((v) => Math.round(v * 100) / 100).join(', ')}]`;
const show = (v: unknown) => { const s = JSON.stringify(v); return s === undefined ? 'nichts' : s.length > 60 ? s.slice(0, 57) + '…' : s; };
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** ähnlichstes Wort, für „Meintest du …?“ */
function similar(word: string, list: readonly string[]) {
  let best = '', bd = 99;
  for (const w of list) {
    const d = Array.from({ length: word.length + 1 }, (_, i) => i);
    for (let j = 1; j <= w.length; j++) for (let i = 1, p = d[0]++; i <= word.length; i++) { const t = d[i]; d[i] = Math.min(d[i] + 1, d[i - 1] + 1, p + (word[i - 1].toLowerCase() === w[j - 1].toLowerCase() ? 0 : 1)); p = t; }
    if (d[word.length] < bd) { bd = d[word.length]; best = w; }
  }
  return bd <= Math.max(2, word.length / 3) ? best : '';
}

/* ---------- 1. Lesen ---------- */
export function readText(text: string): { data?: unknown; message?: Message; note?: Message } {
  let s = text.replace(/^\uFEFF/, '').trim(), note: Message | undefined;
  if (!s) return { message: { kind: 'error', path: tr('Datei'), text: tr('Die Datei ist leer.') } };
  // Antworten von KIs enthalten oft Text und ```json-Zäune um das eigentliche JSON
  const fence = s.match(/```(?:json)?\s*\n([\s\S]*?)\n\s*```/);
  if (fence && !s.startsWith('{')) { s = fence[1].trim(); note = { kind: 'warn', path: tr('Datei'), text: tr('Rund um das JSON stand noch Text. Gelesen wurde nur der JSON-Block.') }; }
  try { return { data: JSON.parse(s), note }; } catch (e) {
    const msg = (e as Error).message;
    // Position selbst bestimmen: die Browser melden sie unterschiedlich
    const at = msg.match(/position (\d+)/), lc = msg.match(/line (\d+) column (\d+)/);
    let pos = at ? +at[1] : lc ? s.split('\n').slice(0, +lc[1] - 1).join('\n').length + +lc[2] : /end of/i.test(msg) ? s.length : -1;
    if (pos < 0) return { message: { kind: 'error', path: tr('Datei'), text: tr('Die Datei ist kein gültiges JSON. ') + msg, hint: tr('Häufig: fehlendes oder überzähliges Komma, fehlende Klammer, Kommentare, einfache Anführungszeichen.') } };
    pos = Math.min(pos, s.length);
    const before = s.slice(0, pos).split('\n'), line = before.length, row = s.split('\n')[line - 1] ?? '';
    const ended = pos >= s.length - 1;
    return { message: { kind: 'error', path: tr`Zeile ${line}, Spalte ${before[line - 1].length + 1}`,
      text: ended ? tr('Die Datei hört mitten im JSON auf. Sie ist vermutlich abgeschnitten.') : tr`Hier ist das JSON ungültig: „${row.trim().slice(0, 70)}“`,
      hint: ended ? tr('Lass dir die vollständige Datei noch einmal ausgeben, notfalls in Teilen.') : tr('Häufig: fehlendes oder überzähliges Komma (auch eine Zeile davor), fehlende Klammer, Kommentare, einfache Anführungszeichen.') } };
  }
}

/* ---------- 2. Aufbau: Felder, Typen, Bereiche ---------- */
export function structure(data: unknown, out: Message[], spec: Spec = SPEC, root = 'house') {
  const err = (path: string, text: string, hint?: string) => { out.push({ kind: 'error', path, text, hint }); };
  function one(v: unknown, f: Field, path: string): unknown {
    const bad = (want: string) => { err(path, tr`Erwartet wird ${want}, gefunden wurde ${show(v)}.`); return v; };
    const point = (p: unknown, w: string) => { if (!Array.isArray(p) || p.length !== 2 || !p.every(isNum)) { err(w, tr`Erwartet wird ein Punkt [x, y] in Metern, gefunden wurde ${show(p)}.`); } return p; };
    switch (f.t) {
      case 'num': case 'int':
        if (!isNum(v)) return bad(f.t === 'int' ? tr('eine ganze Zahl') : typeof v === 'string' && /^[\d.,]+$/.test(v) ? tr('eine Zahl ohne Anführungszeichen und mit Punkt statt Komma') : tr('eine Zahl'));
        if (f.t === 'int' && !Number.isInteger(v)) return bad(tr('eine ganze Zahl'));
        if ((f.min !== undefined && v < f.min) || (f.max !== undefined && v > f.max))
          err(path, tr`Der Wert ${de(v, 3)} liegt außerhalb des erlaubten Bereichs von ${f.min ?? '−∞'} bis ${f.max ?? '∞'}${f.unit ? ' ' + f.unit : ''}.`, f.unit === 'm' && f.max && v > f.max && v / 100 <= f.max ? tr`Alle Längen stehen in Metern. ${v} sieht nach Zentimetern aus, also ${v / 100}.` : undefined);
        return v;
      case 'str':
        if (typeof v !== 'string' || (!v.trim() && f.def !== '')) return bad(tr('ein nicht leerer Text'));
        if (f.pattern && !f.pattern.test(v)) err(path, tr`${show(v)} hat nicht die erwartete Form.`, f.hint ?? tr('Entitäten haben die Form "sensor.name". Lass das Feld weg, wenn du die Entität nicht kennst.'));
        return v;
      case 'car': if (typeof v === 'string') { if (!Object.hasOwn(CARS, v)) err(path, tr`${show(v)} gibt es hier nicht.`, tr`Erlaubt sind: ${Object.keys(CARS).join(', ')}.`); } else { const l: Message[] = []; readCar(v, l, path); out.push(...l.filter((q) => q.kind === 'error')); } return v;
      case 'bool': return typeof v === 'boolean' ? v : bad(tr('true oder false'));
      case 'const': if (v !== f.value) err(path, tr`Erwartet wird ${show(f.value)}, gefunden wurde ${show(v)}.`); return v;
      case 'enum': {
        if (typeof v === 'string' && f.values!.includes(v)) return v;
        const s = typeof v === 'string' ? similar(v, f.values!) : '';
        err(path, tr`${show(v)} gibt es hier nicht.${s ? ` ${tr`Meintest du "${s}"?`}` : ''}`, tr`Erlaubt sind: ${f.values!.join(', ')}.`);
        return v;
      }
      case 'id': return typeof v === 'string' && ID.test(v) ? v : bad(tr('eine Kennung aus Kleinbuchstaben, Ziffern, _ und -, beginnend mit einem Buchstaben'));
      case 'ref': return typeof v === 'string' && v ? v : bad(tr('die id eines anderen Eintrags'));
      case 'color': return typeof v === 'string' && COLOR.test(v) ? v : bad(tr('eine Farbe wie "#e8d3b6"'));
      case 'point': return point(v, path);
      case 'size': if (!Array.isArray(v) || v.length !== 2 || !v.every((x) => isNum(x) && x > 0)) return bad(tr('[Breite, Tiefe] in Metern, beide größer 0')); return v;
      case 'rect': if (!Array.isArray(v) || v.length !== 4 || !v.every(isNum) || v[2] <= 0 || v[3] <= 0) return bad(tr('[x, y, Breite, Tiefe] in Metern, Breite und Tiefe größer 0')); return v;
      case 'poly': case 'points': {
        const min = f.t === 'points' ? 0 : f.minItems ?? 3;
        if (!Array.isArray(v)) return bad(tr('eine Liste von Punkten [[x, y], …]'));
        if (v.length < min) err(path, tr`Es braucht mindestens ${min} Punkte, gefunden wurden ${v.length}.`);
        v.forEach((p, i) => point(p, `${path}[${i}]`));
        return v;
      }
      case 'value': return isNum(v) || typeof v === 'string' ? v : bad(tr('eine Zahl oder ein Text'));
      case 'obj': return object(v, f.of!, path);
      case 'list':
        if (!Array.isArray(v)) return bad(tr`eine Liste [ … ] von „${spec[f.of!].de}“`);
        if (f.minItems && v.length < f.minItems) err(path, tr`Hier muss mindestens ${f.minItems} Eintrag stehen.`);
        return v.map((x, i) => object(x, f.of!, `${path}[${i}]${x && typeof x === 'object' && typeof x.id === 'string' ? ` (${x.id})` : ''}`));
    }
  }
  function object(v: unknown, name: string, path: string): Record<string, unknown> {
    const { fields, de: title } = spec[name], res: Record<string, unknown> = {};
    if (!v || typeof v !== 'object' || Array.isArray(v)) { err(path || tr('Datei'), tr`Erwartet wird ein Objekt { … } „${title}“, gefunden wurde ${show(v)}.`); return res; }
    const src = v as Record<string, unknown>, at = (k: string) => (path ? path + '.' + k : k);
    const missing = Object.keys(fields).filter((k) => !fields[k].opt && !(k in src));
    for (const k of Object.keys(src)) if (!(k in fields)) {
      const s = similar(k, Object.keys(fields));
      out.push({ kind: missing.includes(s) ? 'error' : 'warn', path: at(k), text: tr`Das Feld "${k}" kennt das Format hier nicht${missing.includes(s) ? '' : tr(', es wird ignoriert')}.${s ? ` ${tr`Meintest du "${s}"?`}` : ''}` });
    }
    for (const [k, f] of Object.entries(fields)) {
      if (k in src && !(src[k] === null && f.opt)) res[k] = one(src[k], f, at(k));
      else if (!f.opt) err(at(k), tr`Das Pflichtfeld "${k}" fehlt.`, f.doc);
      else if (f.def !== undefined) res[k] = f.t === 'obj' ? object(f.def, f.of!, at(k)) : structuredClone(f.def);
    }
    return res;
  }
  return object(data, root, '') as unknown as House;
}

/* ---------- 3. Voreinstellungen, die von anderen Feldern abhängen ---------- */
const at = (list: string, i: number, id: string) => `${list}[${i}] (${id})`;
function complete(h: House) {
  const items = (list: Item[]) => list.forEach((it) => { const c = ITEMS[it.type]; if (it.type === 'car' && it.look) { const v = vehicle(it.look); it.size ??= [v.width, v.length]; it.height ??= v.height; } it.size ??= [...c.size] as P2; it.height ??= c.place === 'mount' && (it.on || it.z) ? { weather_station: 1.1, warning_light: 0.45, satellite_dish: 0.95, birdhouse: 0.55 }[it.type as string] ?? c.h : c.h; it.z ??= 'z' in c ? c.z : 0; });
  for (const l of h.levels) {
    for (const r of l.rooms) { const u = USES[r.use]; r.floor ??= u.floor; r.wallStyle ??= u.wallStyle; r.wallColor ??= u.wallColor;
      const a = r.outline[0], b = r.outline[r.outline.length - 1]; if (r.outline.length > 3 && a[0] === b[0] && a[1] === b[1]) r.outline.pop(); }
    for (const o of l.openings) { const d = OPENINGS[o.type]; o.width ??= d.width; o.sill ??= d.sill; o.height ??= Math.min(d.height, Math.max(0.3, l.height - o.sill)); }
    items(l.furniture);
  }
  items(h.outside.items);
  const [x0, y0, x1, y1] = bounds(h);
  if (!h.plot) { const a = Math.floor(x0 - 4), b = Math.floor(y0 - 4); h.plot = [a, b, Math.ceil(x1 + 4) - a, Math.ceil(y1 + 4) - b]; }
  for (const r of h.roofs) if (r.eaves === undefined) {
    // auf die oberste Ebene, die unter dieser Dachfläche einen Raum hat
    const [ax, ay, w, d] = r.area;
    let z = 2.6;
    for (const l of h.levels) if (l.rooms.some((q) => { const c = q.outline.reduce((s, p) => [s[0] + p[0] / q.outline.length, s[1] + p[1] / q.outline.length], [0, 0]); return !q.open && c[0] > ax && c[1] > ay && c[0] < ax + w && c[1] < ay + d; })) z = l.elevation + l.height;
    r.eaves = z;
  }
  // erst jetzt, die Dachhöhe braucht Traufe und Neigung
  for (const it of h.outside.items) if (it.on) { if (hangs(h, it)) { const s = sideSpot(h, it, it.at); if (s) { it.at = s.at.map((v) => Math.round(v * 1000) / 1000) as P2; it.z = s.z; } continue; } const free = it.at === undefined; it.at ??= hostPoint(h, it.on, it.corner)!; if (it.at) it.z = hostTop(h, it.on, ...it.at) ?? 0; if (free && it.at) it.at = it.at.map((v) => Math.round(v * 100) / 100) as P2; }
}
export function bounds(h: House): [number, number, number, number] {
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
  for (const l of h.levels) { for (const r of l.rooms) for (const [x, y] of r.outline) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
    for (const w of l.walls) for (const [x, y] of [w.from, w.to]) { const t = w.thickness / 2; a = Math.min(a, x - t); b = Math.min(b, y - t); c = Math.max(c, x + t); d = Math.max(d, y + t); } }
  return [a, b, c, d];
}

/* ---------- 4. Zusammenhänge und Geometrie ---------- */
const crosses = (a: P2, b: P2, c: P2, d: P2) => {
  const o = (p: P2, q: P2, r: P2) => Math.sign(Math.round(((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])) * 1e6));
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
};
function before(h: House, out: Message[]) {
  const err = (path: string, text: string, hint?: string) => out.push({ kind: 'error', path, text, hint });
  const warn = (path: string, text: string, hint?: string) => out.push({ kind: 'warn', path, text, hint });
  // eindeutige Kennungen
  const seen = new Map<string, string>();
  const id = (v: string, path: string) => { if (seen.has(v)) err(path, tr`Die id "${v}" gibt es schon bei ${seen.get(v)}.`, tr('Jede id darf in der ganzen Datei nur einmal vorkommen, auch über Ebenen hinweg.')); else seen.set(v, path); };
  h.levels.forEach((l, i) => { const p = `levels[${i}]`; id(l.id, p);
    (['rooms', 'walls', 'openings', 'furniture'] as const).forEach((k) => l[k].forEach((e, j) => id(e.id, `${p}.${k}[${j}]`))); });
  (['stairs', 'roofs', 'values'] as const).forEach((k) => h[k].forEach((e, j) => id(e.id, `${k}[${j}]`)));
  h.outside.items.forEach((e, j) => id(e.id, `outside.items[${j}]`));

  // Ortsbezug hat in der Datei nichts verloren. Die Meldung wiederholt den Fund nicht, weil sie an die KI gehen kann
  const place = [/\b\d{1,4}[a-z]?\s+(?:[A-Z][a-z]+\s+){1,3}(?:Street|St|Road|Rd|Lane|Avenue|Ave|Drive|Close|Court|Crescent)\b/, /(?:stra(?:ß|ss)e|str\.|(?<!geh|garten|rad)weg|(?<!stell|park|sitz|ess|spiel|arbeits|lager)platz|gasse|allee|ring|ufer|damm)\s*\d+/i, /\b\d{5}\s+[A-ZÄÖÜ][a-zäöüß]{2}/, /\bDE[A-Z]{2}(?:_|AL|LOD)\w{4,}/, /\b\d{3}_\d{4}\b|\.gml\b/i, /\b\d{6,7}[.,]\d/];
  const walk = (v: unknown, p: string) => { if (typeof v === 'string') { if (place.some((r) => r.test(v))) warn(p, tr('Dieser Text sieht nach Adresse, Koordinate oder amtlicher Kennung aus.'), tr('Die Hausdatei braucht keinen Ortsbezug. Ersetze ihn durch einen neutralen Namen, zum Beispiel "Mein Haus".')); } else if (Array.isArray(v)) v.forEach((e, i) => walk(e, `${p}[${i}]`)); else if (v && typeof v === 'object') for (const [k, e] of Object.entries(v)) walk(e, p ? `${p}.${k}` : k); };
  walk(h, '');

  // Maße in Zentimetern oder Millimetern?
  const [x0, y0, x1, y1] = bounds(h), w = x1 - x0, d = y1 - y0;
  if (w > 80 || d > 80) { err('levels', tr`Das Haus wäre ${m(w)} × ${m(d)} groß.`, tr('Alle Längen und Koordinaten stehen in Metern. Vermutlich wurden Zentimeter oder Pixel des Plans eingetragen.')); return; }
  if (w < 3 || d < 3) warn('levels', tr`Das Haus ist nur ${m(w)} × ${m(d)} groß. Stimmt der Maßstab?`);
  const [px, py, pw, pd] = h.plot;
  if (pw > 100 || pd > 100) { err('plot', tr`Der Grundstücksausschnitt ist mit ${m(pw)} × ${m(pd)} zu groß.`, tr('Höchstens 100 × 100 m. Es genügt der Bereich rund ums Haus.')); return; }
  if (x0 < px || y0 < py || x1 > px + pw || y1 > py + pd) err('plot', tr`Das Haus reicht von ${pt([x0, y0])} bis ${pt([x1, y1])} und ragt über den Grundstücksausschnitt hinaus.`, tr('Vergrößere "plot" oder lass das Feld weg.'));

  h.levels.forEach((l, i) => {
    const p = `levels[${i}]`, prev = h.levels[i - 1];
    if (prev && l.elevation < prev.elevation + prev.height) err(`${p}.elevation`, tr`Die Ebene „${l.name}“ beginnt bei ${m(l.elevation)}, die Ebene „${prev.name}“ darunter reicht aber bis ${m(prev.elevation + prev.height)}.`, tr('Ebenen stehen von unten nach oben. elevation der oberen Ebene = elevation + height der unteren + Deckendicke.'));
    else if (prev && l.elevation - prev.elevation - prev.height > 0.8) warn(`${p}.elevation`, tr`Zwischen „${prev.name}“ und „${l.name}“ liegen ${m(l.elevation - prev.elevation - prev.height)} Decke. Das ist ungewöhnlich viel.`);
    l.rooms.forEach((r, j) => {
      const q = at(`${p}.rooms`, j, r.id), n = r.outline.length;
      for (let a = 0; a < n; a++) for (let b = a + 2; b < n; b++) if (!(a === 0 && b === n - 1) && crosses(r.outline[a], r.outline[a + 1], r.outline[b], r.outline[(b + 1) % n])) { err(`${q}.outline`, tr`Der Umriss von „${r.name}“ überkreuzt sich zwischen Kante ${a + 1} und Kante ${b + 1}.`, tr('Gib die Ecken der Reihe nach an, einmal um den Raum herum.')); a = b = n; }
      if (areaOf(r.outline) < 0.3) err(`${q}.outline`, tr`Der Umriss von „${r.name}“ hat keine nennenswerte Fläche.`);
      if (r.use === 'balcony' && !r.open) warn(`${q}.open`, tr`„${r.name}“ ist ein Balkon, aber nicht als offen gekennzeichnet.`, tr('Setze "open": true.'));
    });
    // Überlappung im 10-cm-Raster
    const over = new Map<string, number>();
    const [a, b, c, e] = bounds({ ...h, levels: [l] });
    for (let y = b + CELL / 2; y < e; y += CELL) for (let x = a + CELL / 2; x < c; x += CELL) { let first = -1; l.rooms.forEach((r, k) => { if (inPoly(r.outline, x, y)) { if (first < 0) first = k; else { const key = first + '|' + k; over.set(key, (over.get(key) ?? 0) + CELL * CELL); } } }); }
    for (const [key, v] of over) if (v > 0.15) { const [u, k] = key.split('|').map(Number); err(`${p}.rooms`, tr`Die Räume „${l.rooms[u].name}“ (${l.rooms[u].id}) und „${l.rooms[k].name}“ (${l.rooms[k].id}) überlappen sich um ${de(v, 1)} m².`, tr('Benachbarte Räume teilen sich genau die Wandachse als gemeinsame Kante.')); }
    l.walls.forEach((q, j) => { if (Math.hypot(q.to[0] - q.from[0], q.to[1] - q.from[1]) < 0.1) err(at(`${p}.walls`, j, q.id), tr('Die Wand ist kürzer als 10 cm: "from" und "to" sind fast gleich.')); });
    const byWall = new Map<string, { o: Level['openings'][number]; q: string }[]>();
    l.openings.forEach((o, j) => {
      const q = at(`${p}.openings`, j, o.id), wall = l.walls.find((v) => v.id === o.wall);
      if (!wall) { const other = h.levels.find((v) => v !== l && v.walls.some((z) => z.id === o.wall)), s = similar(o.wall, l.walls.map((v) => v.id));
        err(`${q}.wall`, tr`Auf der Ebene „${l.name}“ gibt es keine Wand "${o.wall}".${other ? ` ${tr`Sie steht auf der Ebene „${other.name}“.`}` : s ? ` ${tr`Meintest du "${s}"?`}` : ''}`); return; }
      const len = Math.hypot(wall.to[0] - wall.from[0], wall.to[1] - wall.from[1]);
      if (o.offset + o.width > len + 0.01) err(q, tr`Die Öffnung reicht bis ${m(o.offset + o.width)}, die Wand "${o.wall}" ist aber nur ${m(len)} lang.`, tr('offset wird vom Punkt "from" der Wand gemessen, bis zum näheren Rand der Öffnung.'));
      if (o.sill + o.height > l.height + 0.01) err(q, tr`Oberkante bei ${m(o.sill + o.height)} (sill + height), die Raumhöhe beträgt aber nur ${m(l.height)}.`);
      if (o.type !== 'window' && o.sill > 0) err(`${q}.sill`, tr('Nur Fenster haben eine Brüstung. Durch Türen läuft die Figur.'), tr('Setze sill auf 0 oder type auf "window".'));
      if (OPENINGS[o.type].walk && o.width < 0.6) err(`${q}.width`, tr`Mit ${m(o.width)} ist der Durchgang zu schmal für die Figur.`, tr('Mindestens 0,6 m.'));
      byWall.set(o.wall, [...(byWall.get(o.wall) ?? []), { o, q }]);
    });
    for (const list of byWall.values()) { list.sort((v, z) => v.o.offset - z.o.offset);
      for (let k = 1; k < list.length; k++) { const v = list[k - 1], z = list[k]; if (v.o.offset + v.o.width > z.o.offset + 0.005) err(z.q, tr`Diese Öffnung überschneidet sich mit "${v.o.id}" in derselben Wand.`, tr`"${v.o.id}" reicht von ${m(v.o.offset)} bis ${m(v.o.offset + v.o.width)}, "${z.o.id}" beginnt bei ${m(z.o.offset)}.`); } }
  });
  const ids = h.levels.map((l) => l.id);
  h.stairs.forEach((s, i) => {
    const q = at('stairs', i, s.id), a = ids.indexOf(s.from), b = ids.indexOf(s.to);
    if (a < 0) err(`${q}.from`, tr`Es gibt keine Ebene "${s.from}".`, tr`Vorhanden: ${ids.join(', ')}.`);
    if (b < 0) err(`${q}.to`, tr`Es gibt keine Ebene "${s.to}".`, tr`Vorhanden: ${ids.join(', ')}.`);
    if (a >= 0 && b >= 0 && a >= b) err(q, tr('"from" muss die untere und "to" die obere Ebene sein.'), tr('Die Lauflinie beginnt unten.'));
  });
  const seat = (it: Item, q: string, out2: boolean) => {
    const name = `${nameOf(it.type)} "${it.id}"`;
    if (it.on && !out2) { err(`${q}.on`, tr`${name} steht in einem Raum. "on" gibt es nur draußen.`, tr('Lass "on" weg und gib "at" an.')); return; }
    if (it.on) {
      const hosts = [...h.roofs.map((r) => r.id), ...h.outside.items.filter((o) => (HOSTS as readonly string[]).includes(o.type)).map((o) => o.id)];
      if (!hosts.includes(it.on)) { const s = similar(it.on, hosts), other = h.outside.items.some((o) => o.id === it.on); err(`${q}.on`, other ? tr`Auf "${it.on}" lässt sich nichts befestigen.` : tr`Es gibt kein Bauteil "${it.on}".${s ? ` ${tr`Meintest du "${s}"?`}` : ''}`, tr`Möglich sind Dächer, Carport, Gartenhaus, Vordach und Zaun${hosts.length ? tr`, hier: ${hosts.join(', ')}` : tr('. In dieser Datei gibt es keins davon')}.`); }
      else if (ITEMS[it.type].place !== 'mount' && ITEMS[it.type].place !== 'wall') err(`${q}.on`, tr`${name} lässt sich nicht befestigen.`, tr`"on" gibt es für ${Object.entries(ITEMS).filter(([, v]) => v.place === 'mount').map(([k]) => k).join(', ')} und Dinge an der Wand.`);
      else if (hangs(h, it) ? !sideSpot(h, it, it.at) : hostTop(h, it.on, ...it.at) === null) err(`${q}.at`, tr`${name} liegt bei ${pt(it.at)} neben "${it.on}".`, tr('Lass "at" weg und nimm "corner", dann sitzt es sicher auf dem Bauteil.'));
    } else if (!it.at) err(`${q}.at`, tr`Das Pflichtfeld "at" fehlt bei ${name}.`, out2 ? tr('Gib den Mittelpunkt [x, y] an oder mit "on", worauf es befestigt ist.') : tr('Gib den Mittelpunkt [x, y] an.'));
  };
  h.levels.forEach((l, i) => l.furniture.forEach((it, j) => seat(it, at(`levels[${i}].furniture`, j, it.id), false)));
  h.outside.items.forEach((it, j) => seat(it, at('outside.items', j, it.id), true));
  if (h.levels.length > 1 && !h.stairs.length) warn('stairs', tr('Das Haus hat mehrere Ebenen, aber keine Treppe. Die Figur kann die Ebene nicht wechseln.'));
  if (!ids.includes(h.figure.level)) err('figure.level', tr`Es gibt keine Ebene "${h.figure.level}".`, tr`Vorhanden: ${ids.join(', ')}.`);
  h.values.forEach((v, i) => {
    if (v.at === 'roof') { if (!h.roofs.length) err(`${at('values', i, v.id)}.at`, tr('Das Schild hängt am Dach, es gibt aber kein Dach.')); return; }
    const all = [...h.levels.flatMap((l) => [...l.rooms, ...l.furniture]), ...h.outside.items].map((e) => e.id);
    if (!all.includes(v.at)) { const s = similar(v.at, all); err(`${at('values', i, v.id)}.at`, tr`Es gibt keinen Raum und kein Objekt "${v.at}".${s ? ` ${tr`Meintest du "${s}"?`}` : ''}`); }
  });
}

function after(h: House, mod: Model, out: Message[]): Report {
  const err = (path: string, text: string, hint?: string) => out.push({ kind: 'error', path, text, hint });
  const warn = (path: string, text: string, hint?: string) => out.push({ kind: 'warn', path, text, hint });
  const gi = groundIndex(h), report: Report = { levels: [], open: [], stairs: [], roofs: [] };

  h.levels.forEach((l, i) => {
    const p = `levels[${i}]`, lm = mod.levels[i], net = l.rooms.map(() => 0);
    const parts = lm.walls.flatMap((w) => solidParts(w, () => false).map((s) => ({ id: w.wall.id, r: partRect(w, s) })));
    const [a, b, c, d] = bounds({ ...h, levels: [l] });
    // Nettoflächen ohne Wanddicke: gleichmäßig gestreute Punkte (R2-Folge) statt eines Rasters, damit keine ganzen Zeilen am Rand kippen
    l.rooms.forEach((r, j) => {
      const xs = r.outline.map((q) => q[0]), ys = r.outline.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), N = 60000, box = (x1 - x0) * (y1 - y0);
      const near = parts.filter((w) => { const R = Math.hypot(w.r.hw, w.r.hd); return w.r.cx + R > x0 && w.r.cx - R < x1 && w.r.cy + R > y0 && w.r.cy - R < y1; });
      let hit = 0; for (let k = 1; k <= N; k++) { const x = x0 + (x1 - x0) * ((k * 0.7548776662466927) % 1), y = y0 + (y1 - y0) * ((k * 0.5698402909980532) % 1); if (inPoly(r.outline, x, y) && !near.some((w) => rectDist(w.r, x, y) < 0)) hit++; }
      net[j] = (box * hit) / N;
    });
    l.rooms.forEach((r, j) => {
      const at_ = at(`${p}.rooms`, j, r.id);
      if (r.area && Math.abs(net[j] - r.area) > Math.max(0.5, r.area * 0.08))
        warn(at_, tr`„${r.name}“ hat laut Umriss ${de(net[j], 1)} m², laut Plan aber ${de(r.area, 1)} m².`, tr('Vermutlich ist ein Maß falsch gelesen, die Kanten liegen nicht auf den Wandachsen oder "area" zählt anders (Balkone und Dachschrägen werden in Plänen oft nur zum Teil angerechnet).'));
      if (r.open) return;
      r.outline.forEach((e, k) => {
        const f = r.outline[(k + 1) % r.outline.length], len = Math.hypot(f[0] - e[0], f[1] - e[1]), n = Math.max(2, Math.ceil(len / 0.2));
        let bare = 0; const beside = new Map<number, number>();
        for (let s = 0; s < n; s++) { const u = (s + 0.5) / n, x = e[0] + (f[0] - e[0]) * u, y = e[1] + (f[1] - e[1]) * u;
          const walled = l.walls.some((w) => segDist(x, y, w.from, w.to) < w.thickness / 2 + 0.06), nx = -(f[1] - e[1]) / len * 0.15, ny = (f[0] - e[0]) / len * 0.15;
          if (!walled) for (const o of [roomAt(l, x + nx, y + ny), roomAt(l, x - nx, y - ny)]) if (o > j) beside.set(o, (beside.get(o) ?? 0) + len / n);
          if (!walled && !edgeShared(l, r.id, [x - (f[0] - e[0]) / len * 0.05, y - (f[1] - e[1]) / len * 0.05], [x + (f[0] - e[0]) / len * 0.05, y + (f[1] - e[1]) / len * 0.05])) bare += len / n; }
        for (const [o, v] of beside) if (v > 0.3) report.open.push(tr`${l.name}: „${r.name}“ und „${l.rooms[o].name}“ gehen auf ${m(v)} ohne Wand ineinander über.`);
        if (bare > 0.3) warn(`${at_}.outline`, tr`An der Kante von ${pt(e)} nach ${pt(f)} von „${r.name}“ fehlen etwa ${m(bare)} Wand. Dort ist das Haus offen.`, tr('Ergänze die Wand oder korrigiere den Umriss. Raumkanten und Wandachsen müssen übereinander liegen.'));
      });
    });
    // Türen ins Nichts
    l.openings.forEach((o, j) => {
      const w = lm.walls.find((v) => v.wall.id === o.wall)!, s = o.offset + o.width / 2, off = w.wall.thickness / 2 + 0.25;
      const A = wallAt(w, s, off), B = wallAt(w, s, -off), ra = roomAt(l, ...A), rb = roomAt(l, ...B);
      if (ra < 0 && rb < 0) warn(at(`${p}.openings`, j, o.id), tr('Auf beiden Seiten dieser Öffnung liegt kein Raum.'));
      else if (OPENINGS[o.type].walk && i !== gi && (ra < 0 || rb < 0)) warn(at(`${p}.openings`, j, o.id), tr`Diese Tür auf der Ebene „${l.name}“ führt ins Freie.`, tr('Fehlt ein Balkon ("open": true)? Ein bodentiefes Fenster ist type "window" mit sill 0.'));
    });
    const items = l.furniture.map((it, j) => ({ it, q: at(`${p}.furniture`, j, it.id), r: itemRect(it) }));
    for (const { it, q: iq, r } of items) {
      const name = `${nameOf(it.type)} "${it.id}"`;
      if (roomAt(l, ...it.at) < 0) { err(iq, tr`${name} steht bei ${pt(it.at)} in keinem Raum.`, tr('at ist der MITTELPUNKT des Möbels.')); continue; }
      if (isFlat(it)) continue;
      const inner = { ...r, hw: r.hw - 0.08, hd: r.hd - 0.08 };
      const hit = parts.find((w) => { for (let u = -1; u <= 1; u += 0.1) for (let v = -1; v <= 1; v += 0.2) if (inner.hw > 0 && inner.hd > 0 && rectDist(w.r, inner.cx + inner.ux * inner.hw * u - inner.uy * inner.hd * v, inner.cy + inner.uy * inner.hw * u + inner.ux * inner.hd * v) < 0) return true; return false; });
      if (hit) warn(iq, tr`${name} steckt in der Wand "${hit.id}".`, tr`Es belegt ${pt([Math.min(...corners(r).map((c) => c[0])), Math.min(...corners(r).map((c) => c[1]))])} bis ${pt([Math.max(...corners(r).map((c) => c[0])), Math.max(...corners(r).map((c) => c[1]))])}. Denk an die halbe Wanddicke und die Ausrichtung (facing).`);
    }
    for (let a1 = 0; a1 < items.length; a1++) for (let b1 = a1 + 1; b1 < items.length; b1++) {
      const A = items[a1], B = items[b1];
      if (isFlat(A.it) || isFlat(B.it) || isMounted(A.it) || isMounted(B.it)) continue;
      const box = (r: ReturnType<typeof itemRect>) => { const c = corners(r); return [Math.min(...c.map((v) => v[0])), Math.min(...c.map((v) => v[1])), Math.max(...c.map((v) => v[0])), Math.max(...c.map((v) => v[1]))]; };
      const s = box(A.r), t = box(B.r), ox = Math.min(s[2], t[2]) - Math.max(s[0], t[0]), oy = Math.min(s[3], t[3]) - Math.max(s[1], t[1]);
      const chair = (v: Item) => v.type === 'chair';
      if (ox > (chair(A.it) || chair(B.it) ? 0.3 : 0.08) && oy > (chair(A.it) || chair(B.it) ? 0.3 : 0.08)) warn(B.q, tr`${nameOf(B.it.type)} "${B.it.id}" und ${nameOf(A.it.type)} "${A.it.id}" stehen ineinander (${m(ox)} × ${m(oy)}).`);
    }
    // überdacht?
    if (h.roofs.length) l.rooms.forEach((r, j) => {
      if (r.open) return;
      const up = h.levels[i + 1];
      const c = r.outline.reduce((s, v) => [s[0] + v[0] / r.outline.length, s[1] + v[1] / r.outline.length], [0, 0]);
      if (!inPoly(r.outline, c[0], c[1])) return;
      if (!(up && roomAt(up, c[0], c[1]) >= 0) && !h.roofs.some((f) => (roofZ(f, c[0], c[1]) ?? -99) > l.elevation + 0.2)) warn(at(`${p}.rooms`, j, r.id), tr`Über „${r.name}“ liegt weder eine Ebene noch ein Dach.`, tr('Ergänze unter "roofs" eine Dachfläche, zum Beispiel type "flat".'));
    });
    const count = (t: string) => l.openings.filter((o) => (t === 'window' ? o.type === 'window' : o.type !== 'window')).length;
    report.levels.push({ name: l.name, elevation: l.elevation, height: l.height, size: `${m(c - a)} × ${m(d - b)}`, rooms: l.rooms.map((r, j) => ({ name: r.name, net: net[j], plan: r.area })), openings: tr`${count('door')} Türen/Durchgänge, ${count('window')} Fenster` });
  });

  h.outside.items.forEach((it, i) => { if (it.type !== 'play_tower') return; const [foot, end] = playRects(it, true).slice(3), no = [[foot, tr('der Kletterrampe')], [end, tr('der Rutsche')]].filter(([r]) => !nearestFree(mod, gi, (r as Rect).cx, (r as Rect).cy, 0.45)).map((q) => q[1]); if (no.length) warn(`outside.items[${i}]`, tr`Beim Spielturm "${it.id}" ist vor ${no.join(tr(' und vor '))} kein Platz.`, tr('Lass dort 80 cm frei: verschiebe ihn oder drehe ihn mit "facing". Die Rutsche zeigt in Richtung facing. Schaut man von vorn auf sie, liegt die Rampe links.')); });
  h.outside.areas.forEach((a, i) => { if (a.furnish && a.type !== 'terrace') warn(`outside.areas[${i}].furnish`, tr`Gartenmöbel stellt 3D nur auf Terrassen auf, das hier ist: ${AREAS[a.type]}.`, tr('Lass "furnish" weg oder stelle einzelne Möbel unter "outside.items" auf.')); });
  h.outside.items.forEach((it, i) => {
    const q = at('outside.items', i, it.id), g = h.levels[gi];
    if (!it.on && it.z > 0.3 && ITEMS[it.type].place !== 'floor' && !g.walls.some((w) => segDist(...it.at, w.from, w.to) < w.thickness / 2 + it.size[1] / 2 + 0.3)) warn(q, tr`${nameOf(it.type)} "${it.id}" hängt ${m(it.z)} hoch, aber an keiner Wand.`, ITEMS[it.type].place === 'mount' ? tr('Rücke es an die Wand (at), nenne mit "on" das Bauteil, oder lass "z" weg, dann steht es auf einem Mast.') : tr('Rücke es an die Wand (at) oder nenne mit "on" das Bauteil, an dem es hängt.'));
    if (it.fruit && it.type !== 'tree') warn(q, tr`${nameOf(it.type)} "${it.id}" kann kein Obst tragen.`, tr('"fruit" gilt nur für type "tree".'));
    if (!inPlot(h, ...it.at)) warn(q, tr`${nameOf(it.type)} "${it.id}" liegt außerhalb des Grundstücksausschnitts.`, tr`plot ist ${pt(h.plot)}.`);
    else if (!isMounted(it) && roomAt(g, ...it.at) >= 0 && !g.rooms[roomAt(g, ...it.at)].open) warn(q, tr`${nameOf(it.type)} "${it.id}" steht im Raum „${g.rooms[roomAt(g, ...it.at)].name}“, nicht im Freien.`, tr('Verschiebe es nach draußen oder trage es unter "furniture" ein.'));
  });

  mod.levels.forEach((lm, i) => lm.walls.forEach((w) => w.ops.forEach((o) => { if (inRoof(h, i, w, o)) warn(at(`levels[${i}].openings`, lm.level.openings.indexOf(o), o.id), tr`Die Öffnung reicht bis ${m(lm.level.elevation + o.sill + o.height)} über Gelände und damit in die Dachschräge. Sie wird nicht gezeichnet.`, tr('Prüfe sill, height und die Lage der Öffnung, sonst eaves, pitch und Dachform. Dachfenster und Gauben kennt das Format nicht.')); })));

  mod.stairs.forEach((s, i) => {
    const q = at('stairs', i, s.stair.id), lo = h.levels[s.from], hi = h.levels[s.to];
    if (s.shortLeg < -0.02) err(`${q}.path`, tr('Ein Abschnitt der Lauflinie ist kürzer als das Podest an seinem Knick.'), tr`Zwischen zwei Knicken müssen mindestens ${m(s.stair.width)} liegen (Laufbreite), am Anfang und Ende mindestens ${m(s.stair.width / 2)}.`);
    const slope = (Math.atan2(s.rise, s.going * (s.steps - 1)) * 180) / Math.PI;
    if (slope > 65) err(`${q}.path`, tr`Die Treppe ist mit ${de(slope, 0)}° zu steil: ${m(s.rise)} Höhe auf ${m(s.going * (s.steps - 1))} Lauflänge.`, tr('Die Lauflinie ist zu kurz. Führe sie in der Mitte der Treppe über alle Stufen und Knicke.'));
    else if (slope > 42 && s.stair.type !== 'space_saving') warn(`${q}.path`, tr`Die Treppe ist mit ${de(slope, 0)}° sehr steil: ${m(s.rise)} Höhe auf ${m(s.going * (s.steps - 1))} Lauflänge.`, tr('Ist es eine Raumspartreppe, ergänze "type": "space_saving", dann ist das in Ordnung. Sonst prüfe Lauflänge und Geschosshöhe im Plan.'));
    const p0 = s.stair.path[0], p1 = s.stair.path[s.stair.path.length - 1];
    if (roomAt(lo, ...p0) < 0) err(`${q}.path`, tr`Der Antritt ${pt(p0)} liegt auf „${lo.name}“ in keinem Raum.`);
    else if (!s.access[0]) err(`${q}.path`, tr`Vor der untersten Stufe (${pt(s.foot)}) ist auf „${lo.name}“ kein Platz zum Betreten.`, tr('Etwa 60 cm vor dem Antritt oder seitlich neben der ersten Stufe müssen frei sein. Zeigt die Lauflinie in die richtige Richtung (unten beginnen)?'));
    if (roomAt(hi, ...p1) < 0) err(`${q}.path`, tr`Der Austritt ${pt(p1)} liegt auf „${hi.name}“ in keinem Raum.`, tr('Beide Ebenen müssen denselben Nullpunkt haben, sonst passen Treppe und Außenwände nicht übereinander.'));
    else if (!s.access[1]) err(`${q}.path`, tr`Hinter der obersten Stufe (${pt(s.head)}) ist auf „${hi.name}“ kein Platz zum Verlassen.`, tr('Etwa 60 cm hinter dem Austritt oder seitlich neben der letzten Stufe müssen frei sein.'));
    if (s.access[1] && s.side[1]) warn(`${q}.path`, tr`Hinter der obersten Stufe ist auf „${hi.name}“ eine Wand, die Figur steigt dort zur Seite aus.`, tr('Stimmt das mit dem Plan überein? Sonst ist die Lauflinie zu lang oder zeigt in die falsche Richtung.'));
    report.stairs.push(tr`${lo.name} → ${hi.name}: ${m(s.rise)} Höhe, etwa ${s.steps} Steigungen, ${de(slope, 0)}°${s.stair.type === 'space_saving' ? tr(', Raumspartreppe') : ''}${s.side[0] ? tr(', Antritt von der Seite') : ''}${s.side[1] ? tr(', Austritt zur Seite') : ''}`);
  });
  h.roofs.forEach((r, i) => {
    const q = at('roofs', i, r.id), [x, y, w, d] = r.area;
    let top = r.eaves; for (let k = 0; k <= 20; k++) for (let j = 0; j <= 20; j++) top = Math.max(top, roofZ(r, x + (w * k) / 20, y + (d * j) / 20) ?? 0);
    if (r.porch) {
      const e = r.porch, len = e.side === 'top' || e.side === 'bottom' ? w : d, ok = r.type === 'flat' || r.type === 'hip' ? null : r.type === 'shed' ? [{ top: 'bottom', bottom: 'top', left: 'right', right: 'left' }[r.high]] : r.ridge === 'x' ? ['top', 'bottom'] : ['left', 'right'];
      if (ok && !ok.includes(e.side)) err(`${q}.porch.side`, tr`Auf der Seite "${e.side}" hat dieses Dach keine Traufe, dort kann es nicht weiterlaufen.`, tr`Möglich: ${ok.map((s) => `"${s}"`).join(tr(' oder '))}. Sonst stimmt vielleicht "ridge" oder "high" nicht.`);
      if (e.height > r.eaves + 0.02) err(`${q}.porch.height`, tr`Die Außenkante liegt mit ${m(e.height)} höher als die Traufe mit ${m(r.eaves)}.`, tr('Die Verlängerung fällt nach außen ab oder ist waagerecht.'));
      if (e.from + (e.width ?? 0.5) > len + 0.05) err(`${q}.porch`, tr`Die Verlängerung ragt über die ${m(len)} lange Dachseite hinaus.`, tr('"from" + "width" darf höchstens so lang sein wie die Seite von "area".'));
      const t = porch(r); if (![t.at(t.a, e.depth), t.at(t.b, e.depth)].every((c) => inPlot(h, ...c))) warn(`${q}.porch`, tr('Die Verlängerung ragt aus dem Grundstücksausschnitt.'), tr`plot ist ${pt(h.plot)}.`);
      for (const op of h.levels[gi].openings) if (OPENINGS[op.type].walk) {
        const wl = h.levels[gi].walls.find((s) => s.id === op.wall); if (!wl) continue; const L = Math.hypot(wl.to[0] - wl.from[0], wl.to[1] - wl.from[1]) || 1, ux = (wl.to[0] - wl.from[0]) / L, uy = (wl.to[1] - wl.from[1]) / L;
        if (t.posts.some((c) => { const dx = c.cx - wl.from[0], dy = c.cy - wl.from[1], s = dx * ux + dy * uy; return Math.abs(dy * ux - dx * uy) < e.depth + 0.4 && s > op.offset - 0.1 && s < op.offset + op.width + 0.1; })) warn(`${q}.porch.posts`, tr`Eine Stütze steht genau vor der Tür "${op.id}".`, tr('Stützen stehen gleichmäßig verteilt. Wähle eine andere Anzahl.'));
      }
      report.roofs.push(tr`Dachverlängerung ${m(t.b - t.a)} × ${m(e.depth)}, außen ${m(e.height)} hoch, Neigung ${de(t.pitch, 0)}°, ${e.posts} Stützen`);
    }
    report.roofs.push(tr`${{ gable: tr('Satteldach'), hip: tr('Walmdach'), half_hip: tr('Krüppelwalmdach'), shed: tr('Pultdach'), flat: tr('Flachdach') }[r.type]} ${m(w)} × ${m(d)}, Traufe ${m(r.eaves)}${r.type === 'flat' ? '' : tr`, höchster Punkt ${m(top)}`}`);
    if (r.type === 'half_hip') {
      const T = Math.tan((r.pitch * Math.PI) / 180), half = (r.ridge === 'x' ? d : w) / 2, len = r.ridge === 'x' ? w : d, max = Math.min(half, len / 2) * T, own = hipRun(r) * T;
      if (r.hip !== undefined && r.hip > max + 0.02) warn(`${q}.hip`, tr`Der Krüppelwalm soll ${m(r.hip)} hoch sein, auf dieses Dach passen höchstens ${m(max)}.`, tr('Reicht der Walm bis zur Traufe, ist es ein Walmdach (type "hip"). "hip" ist die senkrechte Höhe vom First bis zur Traufe des kleinen Walms.'));
      report.roofs.push(tr`Krüppelwalm ${m(own)} hoch, seine Traufe liegt ${m(r.eaves + half * T - own)} über dem Gelände`);
    } else if (r.hip !== undefined) warn(`${q}.hip`, tr('"hip" gilt nur für type "half_hip" und wird hier nicht beachtet.'));
    if (r.solar) { const f = solarSpace(r); if (!f) err(`${q}.solar.side`, tr`Auf der Seite "${r.solar.side}" hat dieses Dach keine geneigte Fläche.`, tr('Bei ridge "x" sind es "top" und "bottom", bei ridge "y" "left" und "right".'));
      else if (r.solar.columns * 1.1 > f[0] + 0.6 || r.solar.rows * 1.75 > f[1] + 0.6) warn(`${q}.solar`, tr`${r.solar.columns} × ${r.solar.rows} Module (je etwa 1,10 × 1,75 m) passen nicht auf die Dachfläche von ${m(f[0])} × ${m(f[1])}.`); }
  });

  if (h.family.length > 5) err('family', tr`Es sind ${h.family.length} weitere Personen eingetragen, höchstens 5 sind möglich.`);
  // Erreichbarkeit
  const f = h.figure, li = h.levels.findIndex((l) => l.id === f.level);
  const inRoomOrPlot = roomAt(h.levels[li], ...f.at) >= 0 || (li === gi && inPlot(h, ...f.at));
  if (!inRoomOrPlot) err('figure.at', tr`Der Startpunkt ${pt(f.at)} liegt auf „${h.levels[li].name}“ in keinem Raum.`);
  else {
    if (!free(mod, li, ...f.at)) {
      const n = nearestFree(mod, li, ...f.at, 1);
      if (!n) { err('figure.at', tr`Am Startpunkt ${pt(f.at)} steht die Figur in einer Wand oder einem Möbel.`); return report; }
      warn('figure.at', tr`Am Startpunkt ${pt(f.at)} ist zu wenig Platz. Die Figur startet bei ${pt(n)}.`); f.at = n;
    }
    const r = search(mod, li, f.at), size = r.size;
    h.levels.forEach((l, i) => {
      const some = l.rooms.map(() => false), free_ = l.rooms.map(() => 0);
      for (let k = 0; k < size; k++) { const q = mod.levels[i].room[k]; if (q >= 0 && !mod.levels[i].blocked[k]) { free_[q]++; if (Number.isFinite(r.dist[k + i * size])) some[q] = true; } }
      l.rooms.forEach((q, j) => { if (!some[j]) warn(at(`levels[${i}].rooms`, j, q.id), tr`Die Figur kommt nicht in den Raum „${q.name}“.`, free_[j] ? tr('Es fehlt eine Tür oder Treppe, oder ein Möbel versperrt den Weg.') : tr('Der Raum ist zu klein oder zugestellt.')); });
    });
    // Leerraum mitten im Haus
    const reach = r.dist, gl = h.levels[gi], [a, b, c, d] = bounds({ ...h, levels: [gl] });
    let hollow = 0, spot: P2 | null = null;
    const outsideOk = (() => { for (let i = 0; i < mod.nx; i++) if (Number.isFinite(reach[i + gi * size])) return true; return false; })();
    if (outsideOk) for (let k = 0; k < size; k++) if (mod.levels[gi].room[k] < 0 && !mod.levels[gi].blocked[k] && !Number.isFinite(reach[k + gi * size])) { const p = cellPos(mod, k); if (p[0] > a && p[0] < c && p[1] > b && p[1] < d) { hollow++; spot ??= p; } }
    if (hollow * CELL * CELL > 0.5) warn(`levels[${gi}].rooms`, tr`Bei ${pt(spot!)} liegen etwa ${de(hollow * CELL * CELL, 1)} m² umbaute Fläche, zu der kein Raum eingetragen ist.`);
    if (!outsideOk) warn(`levels[${gi}].openings`, tr('Die Figur kommt nicht nach draußen.'), tr('Fehlt die Haustür (type "entrance")?'));
  }
  return report;
}
/** nutzbare Dachfläche [Breite, schräge Tiefe] für Module, null = Seite nicht geneigt */
export function solarSpace(r: House['roofs'][number]): [number, number] | null {
  const [, , w, d] = r.area, c = Math.cos((r.pitch * Math.PI) / 180), s = r.solar!.side, vert = s === 'top' || s === 'bottom';
  if (r.type === 'flat') return [w, d];
  if (r.type === 'shed') { const low = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }[r.high]; return s === low ? (vert ? [w, d / c] : [d, w / c]) : null; }
  if (r.type === 'gable') return (r.ridge === 'x') === vert ? (vert ? [w, d / 2 / c] : [d, w / 2 / c]) : null;
  if (r.type === 'half_hip') { // oben schmaler: gemessen an der Oberkante der Module
    if ((r.ridge === 'x') !== vert) return null; const [len, half] = vert ? [w, d / 2] : [d, w / 2]; return [len - 2 * Math.max(0, half / 2 + (r.solar!.rows * 1.75 * c) / 2 - (half - hipRun(r))), half / c];
  }
  const run = Math.min(w, d) / 2; // Walm: Trapez oder Dreieck, mittlere Breite
  return vert ? [w - run, run / c] : [d - run, run / c];
}

export function check(text: string): Result {
  const { data, message, note } = readText(text), messages: Message[] = note ? [note] : [];
  if (message) return { messages: [message], early: true };
  const bad = () => messages.some((q) => q.kind === 'error');
  const head = data as Record<string, unknown>;
  if (head?.format === CAR_FORMAT) return { messages: [{ kind: 'error', path: tr('Datei'), text: tr('Das ist eine Autodatei, keine Hausdatei.'), hint: tr('Autodateien lädst du unter 🚗 Auto.') }] };
  if (head && typeof head === 'object' && !Array.isArray(head) && !('format' in head) && !('levels' in head))
    return { messages: [...messages, { kind: 'error', path: tr('Datei'), text: tr('Das ist keine Hausdatei.'), hint: tr`Sie beginnt mit "format": "${FORMAT}", "version": ${VERSION} und enthält "levels".` }] };
  const house = structure(data, messages);
  if (bad()) return { messages, early: true };
  complete(house);
  before(house, messages);
  if (bad()) return { messages, early: true };
  const plain = buildModel(house), report = after(house, plain, messages); if (bad()) return { messages, report };
  const { model, extra } = dress(plain); return { messages, house, model, report, extra };
}

export const EARLY = tr('Die übrigen Prüfungen laufen erst, wenn diese Fehler behoben sind. Danach können also weitere Meldungen kommen.');
/** Text zum Zurückgeben an die KI */
export function forAI(messages: Message[], early = false, what = tr('Hausdatei')) {
  const e = messages.filter((q) => q.kind === 'error'), w = messages.filter((q) => q.kind === 'warn');
  const list = (l: Message[]) => l.map((q, i) => `${i + 1}. ${q.path}: ${q.text}${q.hint ? ` ${q.hint}` : ''}`).join('\n');
  if (!e.length && !w.length) return tr`Die Prüfung der ${what} hat keine Fehler und keine Hinweise ergeben.`;
  return [
    tr`Die Prüfung der ${what} hat ${e.length} Fehler und ${w.length} Hinweise ergeben.`,
    e.length ? `
${tr`FEHLER (die Datei lässt sich damit nicht laden):
${list(e)}`}` : '',
    w.length ? `
${tr`HINWEISE (bitte am Plan prüfen, manche können richtig sein):
${list(w)}`}` : '',
    early ? '\n' + EARLY : '',
    tr('\nBitte korrigiere die Datei. Ändere nur, was dafür nötig ist. Rate keine Maße: Wenn der Plan die Antwort nicht hergibt, frage mich. Gib danach die vollständige Datei als einen JSON-Block aus und nenne kurz, was du geändert hast.'),
  ].filter(Boolean).join('\n');
}
export { cellOf };
