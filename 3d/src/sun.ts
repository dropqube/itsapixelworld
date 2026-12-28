/* Sonnenstand und Schattenwerfer. Der Schatten selbst entsteht in gl.ts: Das Haus wird einmal aus Richtung der Sonne gemessen, was dahinter liegt, ist schattig. */
import { frost } from './art';
import { Mesh, type V3 } from './mesh';
import type { Item } from './spec';

export interface Place { lat: number; lon: number }
const R = Math.PI / 180;
/** Höhe über dem Horizont und Himmelsrichtung (0 = Norden, 90 = Osten) in Grad. Übliche Näherung nach dem Astronomical Almanac, auf etwa 0,1 Grad genau, ohne Lichtbrechung am Horizont. */
export function sunAt(t: Date, { lat, lon }: Place): { el: number; az: number } {
  const n = t.getTime() / 864e5 + 2440587.5 - 2451545, g = (357.528 + 0.9856003 * n) * R, q = 280.46 + 0.9856474 * n, l = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * R, e = (23.439 - 4e-7 * n) * R;
  const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), dec = Math.asin(Math.sin(e) * Math.sin(l)), h = (280.46061837 + 360.98564736629 * n + lon) * R - ra, f = lat * R;
  return { el: Math.asin(Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(h)) / R, az: ((Math.atan2(-Math.sin(h), Math.tan(dec) * Math.cos(f) - Math.sin(f) * Math.cos(h)) / R) + 360) % 360 };
}
/** ohne Home Assistant: Mitteleuropa, Länge nach der Zeitzone des Geräts */
export const somewhere = (): Place => ({ lat: 50, lon: -15 * Math.max(new Date(2026, 0, 1).getTimezoneOffset(), new Date(2026, 6, 1).getTimezoneOffset()) / 60 });

/** Rundkörper für Kronen und Sträucher: Im Bild sind sie flache Aufkleber, die sich mitdrehen, der Schatten braucht eine Form. holes = Anteil Lücken im Laub */
function blob(m: Mesh, x: number, y: number, z: number, r: number, rz: number, holes: number, cone = false) {
  const N = 12, K = cone ? 1 : 6, at = (i: number, k: number): V3 => { const a = (i / N) * 2 * Math.PI, u = k / K, w = cone ? 1 - u : Math.sin(u * Math.PI); return [x + Math.cos(a) * r * w, y + Math.sin(a) * r * w, z + (cone ? u * 2 - 1 : -Math.cos(u * Math.PI)) * rz]; };
  const v = (p: V3) => m.vert(p, [0, 0, 1], 0, 0, [1, 1, 1], holes, 0, 0);
  for (let k = 0; k < K; k++) for (let i = 0; i < N; i++) { const a = at(i, k), b = at(i + 1, k), c = at(i + 1, k + 1), d = at(i, k + 1); [a, b, c, a, c, d].forEach(v); }
}
const trunk = (m: Mesh, x: number, y: number, h: number, r: number) => { for (let i = 0; i < 6; i++) { const p = (k: number, z: number): V3 => [x + Math.cos((k * Math.PI) / 3) * r, y + Math.sin((k * Math.PI) / 3) * r, z]; for (const q of [p(i, 0), p(i + 1, 0), p(i + 1, h), p(i, 0), p(i + 1, h), p(i, h)]) m.vert(q, [0, 0, 1], 0, 0, [1, 1, 1], 0, 0, 0); } };
/** Maße wie die Bilder in art.ts */
export function treeShade(m: Mesh, it: Item, winter: boolean) {
  const [x, y] = it.at, h = it.height;
  if (it.type === 'tree') { trunk(m, x, y, h * 0.6, 0.1 + h * 0.012); blob(m, x, y, h * 0.64, h * 0.33, h * 0.31, winter ? 0.8 : 0.3); }
  else if (it.type === 'conifer') { trunk(m, x, y, h * 0.2, 0.12); blob(m, x, y, h * 0.55, h * 0.3, h * 0.45, 0.12, true); }
  else if (it.type === 'bush') blob(m, x, y, h * 0.45, h * 0.58, h * 0.45, winter && !frost.lying ? 0.7 : 0.2);
  else if (/^(lantern|planter|grill|fire_bowl)$/.test(it.type)) trunk(m, x, y, h, it.type === 'lantern' ? 0.05 : 0.18);
}
