/* Wertet amtliche 3D-Gebäudemodelle (LoD2, CityGML) auf dem eigenen Gerät aus. Die Adresse dient nur zum Finden,
   describe() gibt weder Adresse noch Kennung, Koordinaten oder Dateinamen weiter. */
import { tr } from './i18n';
import type { P2 } from './spec';
export interface Body { ground: P2[]; z0: number; eaves: number; ridge: number; type: string; slope: number; /** Richtung quer zum First, 0 bis 180° ab Ost */ fall: number | null }
export interface Building { address: string; key: string; bodies: Body[]; c: P2; len: number; wid: number }

const block = (n: string) => new RegExp(`<(?:[\\w-]+:)?${n}(?=[\\s>])[^>]*>([\\s\\S]*?)</(?:[\\w-]+:)?${n}\\s*>`, 'g');
const all = (s: string, n: string) => [...s.matchAll(block(n))].map((m) => m[1]);
const plain = (s: string) => s.replace(/<[^>]*>/g, ' ').replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&#x([\da-f]+);/gi, (_, d) => String.fromCodePoint(parseInt(d, 16))).replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
/** Außenringe als Punktlisten */
function rings(s: string): number[][][] {
  return all(s, 'exterior').map((e) => { const t = all(e, 'posList')[0] ?? all(e, 'pos').join(' '), v = plain(t).split(' ').map(Number), r: number[][] = []; for (let i = 0; i + 2 < v.length; i += 3) r.push([v[i], v[i + 1], v[i + 2]]); return r; }).filter((r) => r.length > 3 && r.every((p) => p.every(Number.isFinite)));
}
function normal(r: number[][]) { let x = 0, y = 0, z = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], o = r[0]; const ax = a[0] - o[0], ay = a[1] - o[1], az = a[2] - o[2], bx = b[0] - o[0], by = b[1] - o[1], bz = b[2] - o[2]; x += ay * bz - az * by; y += az * bx - ax * bz; z += ax * by - ay * bx; } return [x / 2, y / 2, z / 2]; }
const area = (p: P2[]) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + (a[0] - p[0][0]) * (b[1] - p[0][1]) - (b[0] - p[0][0]) * (a[1] - p[0][1]); }, 0)) / 2;
/** Schlusspunkt und Punkte auf gerader Strecke weglassen */
function clean(r: number[][]): P2[] {
  let p = r.map(([x, y]) => [x, y] as P2).filter((q, i, l) => { const n = l[(i + 1) % l.length]; return Math.hypot(q[0] - n[0], q[1] - n[1]) > 0.03; });
  for (let again = true; again && p.length > 3;) { again = false; for (let i = 0; i < p.length; i++) { const a = p[(i + p.length - 1) % p.length], b = p[i], c = p[(i + 1) % p.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / l < 0.03) { p = p.filter((_, k) => k !== i); again = true; break; } } }
  return p;
}
function body(s: string): Body | null {
  const g = all(s, 'GroundSurface').flatMap(rings), roof = all(s, 'RoofSurface').flatMap(rings); if (!g.length) return null;
  const big = g.reduce((a, b) => (area(b.map((q) => [q[0], q[1]])) > area(a.map((q) => [q[0], q[1]])) ? b : a)), ground = clean(big), z0 = Math.min(...g.flat().map((q) => q[2])); if (ground.length < 3) return null;
  const zs = roof.flat().map((q) => q[2]), mh = +plain(all(s, 'measuredHeight')[0] ?? '') || 0, top = zs.length ? Math.max(...zs) : z0 + mh;
  let sum = 0, slope = 0, best = 0, fall: number | null = null;
  for (const r of roof) { const [x, y, z] = normal(r), h = Math.hypot(x, y), a = Math.hypot(h, z); if (!a) continue; const t = (Math.atan2(h, Math.abs(z)) * 180) / Math.PI; sum += a; slope += a * t; if (t > 3 && a > best) { best = a; fall = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 180; } }
  return { ground, z0, eaves: zs.length ? Math.min(...zs) : top, ridge: top, type: plain(all(s, 'roofType')[0] ?? ''), slope: sum ? slope / sum : 0, fall };
}
/** längste Kante gibt die Ausrichtung vor */
function axis(p: P2[]) { let l = 0, a = 0; p.forEach((q, i) => { const n = p[(i + 1) % p.length], d = Math.hypot(n[0] - q[0], n[1] - q[1]); if (d > l) { l = d; a = Math.atan2(n[1] - q[1], n[0] - q[0]); } }); while (a > Math.PI / 2) a -= Math.PI; while (a <= -Math.PI / 2) a += Math.PI; return a; }
const turn = (a: number) => (q: P2): P2 => [q[0] * Math.cos(a) + q[1] * Math.sin(a), q[0] * Math.sin(a) - q[1] * Math.cos(a)]; // y zeigt danach nach unten
const box = (p: P2[]) => { const x = p.map((q) => q[0]), y = p.map((q) => q[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
const norm = (s: string) => s.toLowerCase().replace(/ß/g, 'ss').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/stra(ss)?e\b|str\./g, 'str').replace(/(\d)\s+([a-z])\b/g, '$1$2').replace(/[^a-z0-9]+/g, ' ').trim();

export function parseBuilding(s: string): Building | null {
  const parts = all(s, 'BuildingPart'), own = s.replace(block('BuildingPart'), ' ').replace(block('consistsOfBuildingPart'), ' '), bodies = [body(own), ...parts.map(body)].filter((b): b is Body => !!b); if (!bodies.length) return null;
  const names = [...new Set(all(s, 'Address').map((a) => { const st = all(a, 'ThoroughfareName').map(plain).join(' '), nr = all(a, 'ThoroughfareNumber').map(plain).join(' '), pl = all(a, 'LocalityName').map(plain).join(' '); return (st ? `${st} ${nr}, ${pl}` : plain(a)).replace(/\s+/g, ' ').replace(/[ ,]+$/, '').trim(); }).filter(Boolean))], address = names.join(' / ');
  const pts = bodies.flatMap((b) => b.ground), [x0, y0, x1, y1] = box(pts), main = bodies.reduce((a, b) => (area(b.ground) > area(a.ground) ? b : a)), r = box(pts.map(turn(axis(main.ground)))), l = r[2] - r[0], w = r[3] - r[1];
  return { address, key: norm(names.join(' ; ')), bodies, c: [(x0 + x1) / 2, (y0 + y1) / 2], len: Math.max(l, w), wid: Math.min(l, w) };
}
/** Datei stückweise lesen: Kacheln sind oft viele Megabyte groß */
export async function readGml(file: File, progress: (part: number, found: number) => void): Promise<Building[]> {
  const out: Building[] = [], dec = new TextDecoder(), end = /<\/(?:[\w-]+:)?Building\s*>/g, STEP = 1 << 21; let buf = '';
  for (let at = 0; at < file.size; at += STEP) {
    buf += dec.decode(await file.slice(at, at + STEP).arrayBuffer(), { stream: true }); let from = 0; end.lastIndex = 0;
    if (!at && buf.startsWith('PK')) throw new Error(tr('Das ist eine ZIP-Datei. Bitte zuerst entpacken und die .gml-Datei darin auswählen.'));
    for (let m; (m = end.exec(buf));) { const t = buf.slice(from, m.index), st = t.search(/<(?:[\w-]+:)?Building[\s>]/); from = end.lastIndex; if (st >= 0) { const b = parseBuilding(t.slice(st)); if (b) out.push(b); } }
    buf = buf.slice(from); progress(Math.min(1, (at + STEP) / file.size), out.length); await new Promise((r) => setTimeout(r));
  }
  if (!out.length) throw new Error(tr('In der Datei stehen keine Gebäude mit Umriss. Gebraucht wird LoD2 im Format CityGML (.gml oder .xml).'));
  return out;
}
/** Adresse („Musterweg 5“) oder Außenmaße („9,0 x 7,6“) */
export function find(list: Building[], q: string): Building[] {
  const d = q.match(/^\s*(\d+(?:[.,]\d+)?)\s*[x×*]\s*(\d+(?:[.,]\d+)?)\s*m?\s*$/i);
  if (d) { const v = [d[1], d[2]].map((n) => +n.replace(',', '.')).sort((a, b) => b - a), e = (b: Building) => Math.max(Math.abs(b.len - v[0]), Math.abs(b.wid - v[1])); return list.filter((b) => e(b) < 0.6).sort((a, b) => e(a) - e(b)); }
  const w = norm(q).split(' ').filter(Boolean); if (!w.length) return [];
  return list.filter((b) => b.key.split(' ; ').some((k) => { const t = k.split(' '); return w.every((x) => (/^\d/.test(x) ? t.includes(x) : k.includes(x))); }));
}
export const near = (list: Building[], b: Building, r = 35) => list.filter((o) => o !== b && Math.hypot(o.c[0] - b.c[0], o.c[1] - b.c[1]) < r);
export const ROOFS: Record<string, string> = { 1000: tr('Flachdach'), 2100: tr('Pultdach'), 2200: tr('versetztes Pultdach'), 3100: tr('Satteldach'), 3200: tr('Walmdach'), 3300: tr('Krüppelwalmdach') };

/** Text für die KI: nur Form und Maße, auf das Haus selbst bezogen */
export function describe(b: Building, extra: Building[]): string {
  const main = b.bodies.reduce((x, y) => (area(y.ground) > area(x.ground) ? y : x)), a = axis(main.ground), T = turn(a), [x0, y0] = box(b.bodies.flatMap((q) => q.ground).map(T)), n = (v: number) => (Math.round(v * 100) / 100).toFixed(2), north = ((Math.round((a * 180) / Math.PI) % 360) + 360) % 360;
  const show = (q: Body, name: string) => {
    const p = q.ground.map(T).map(([x, y]) => [x - x0, y - y0] as P2), r = box(p); let ridge = '';
    if (q.fall !== null && q.slope > 3) { const f = (((q.fall - (a * 180) / Math.PI) % 180) + 180) % 180, along = f > 45 && f < 135; ridge = tr`, Neigung etwa ${Math.round(q.slope)}°, ${q.type.startsWith('2') ? tr`Gefälle ${along ? tr('senkrecht (y)') : tr('waagerecht (x)')}` : tr`First ${along ? tr('waagerecht (x)') : tr('senkrecht (y)')}`}`; }
    return tr`${name}: ${n(r[2] - r[0])} × ${n(r[3] - r[1])} m außen, Dachform ${q.type || tr('ohne Angabe')}${ROOFS[q.type] ? ` (${ROOFS[q.type]})` : ''}${ridge}, Traufe ${n(q.eaves - main.z0)} m, höchster Punkt ${n(q.ridge - main.z0)} m
  Umriss: ${JSON.stringify(p.map((v) => v.map((k) => Math.round(k * 100) / 100 + 0)))}`;
  };
  const big = [...b.bodies].sort((x, y) => area(y.ground) - area(x.ground));
  return [tr('LoD2-AUSZUG (ohne Adresse, Kennung und Koordinaten)'), tr('Meter. x nach rechts, y nach unten, [0, 0] = linke obere Ecke der Außenmaße. Höhen über dem Gelände am Haus, auf etwa 1 m genau.'), tr`Die längste Hauswand liegt waagerecht. Norden zeigt in dieser Lage auf ${north}° (0 = oben, 90 = rechts).`, tr('Der Auszug kann gegenüber dem Grundriss um 90°, 180° oder 270° gedreht sein.'), '', ...big.map((q, i) => show(q, i ? tr`Weiterer Baukörper ${i}` : tr('Haus'))), ...extra.flatMap((o, i) => o.bodies.map((q) => show(q, tr`Nebengebäude ${i + 1}`)))].join('\n');
}
/** kleine Karte zur Kontrolle, Norden oben */
export function map(b: Building, around: Building[], extra: Building[]): string {
  const R = Math.max(22, b.len * 1.1), w = (q: P2) => `${(q[0] - b.c[0]).toFixed(2)},${(b.c[1] - q[1]).toFixed(2)}`, poly = (o: Building, cls: string, i = -1) => o.bodies.map((k) => `<polygon class="${cls}" ${i >= 0 ? `data-i="${i}"` : ''} points="${k.ground.map(w).join(' ')}"/>`).join('');
  return `<svg class="map" viewBox="${-R * 1.5} ${-R} ${R * 3} ${R * 2}" role="img" aria-label="Lage der Gebäude, Norden oben">${around.map((o, i) => poly(o, extra.includes(o) ? 'extra' : 'other', i)).join('')}${poly(b, 'mine')}<text x="${R * 1.4}" y="${-R * 0.82}" font-size="${R * 0.13}" text-anchor="end">N ↑</text></svg>`;
}
