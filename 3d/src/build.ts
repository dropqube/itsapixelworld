/* Aus dem Hausmodell werden Eckpunkte: Wände (je nach Blickrichtung gekürzt), Dach, Treppen, Garten */
import { Atlas, frost, white } from './art';
import { Frame, Mesh, OBJ, PX, PZ, shade, type Mat, type V3 } from './mesh';
import { furniture } from './furniture';
import { solarSpace } from './check';
import { PATIO, sky } from './patio';
import { VEC, covers as roofCovers, hipRun, holeTreads, inPoly, itemRect, porch, rectDist, roofZ, roomAt, segDist, wallAt, type Model, type WallLine } from './model';
import type { Item, Opening, P2, Roof, Side } from './spec';
import { rnd } from './aus2d/draw';
import { busyAt, meadow } from './meadow';

export type WallMode = 'auto' | 'low' | 'full';
export interface Look { x: number; y: number } // Richtung vom Haus zur Kamera
export const STUB = 0.28;
const CAP = '#f4e4c8', FRAME = '#fff4e0';

/** Wandabschnitt: gleiche Räume auf beiden Seiten, höchstens eine Öffnung */
export interface Seg { w: WallLine; s0: number; s1: number; o: Opening | null; a: number; b: number; out: -1 | 0 | 1; both: boolean }
export function segments(m: Model, li: number): Seg[] {
  const lm = m.levels[li], lv = lm.level, res: Seg[] = [];
  for (const w of lm.walls) {
    const off = w.wall.thickness / 2 + 0.06, side = (s: number, k: number) => { const r = roomAt(lv, ...wallAt(w, Math.max(0.12, Math.min(w.len - 0.12, s)), off * k)); return r >= 0 && lv.rooms[r].open ? -1 : r; };
    const cuts = [-w.e0, w.len + w.e1, ...w.ops.flatMap((o) => [o.offset, o.offset + o.width])];
    for (let s = 0.05, a = side(0, 1), b = side(0, -1); s < w.len; s += 0.05) { const c = side(s, 1), d = side(s, -1); if (c !== a || d !== b) { if (!w.ops.some((o) => s > o.offset - 0.01 && s < o.offset + o.width + 0.01)) cuts.push(s - 0.025); a = c; b = d; } }
    cuts.sort((p, q) => p - q);
    for (let i = 1; i < cuts.length; i++) {
      const s0 = cuts[i - 1], s1 = cuts[i]; if (s1 - s0 < 0.004) continue;
      const mid = (s0 + s1) / 2, a = side(mid, 1), b = side(mid, -1);
      res.push({ w, s0, s1, o: w.ops.find((o) => mid > o.offset && mid < o.offset + o.width) ?? null, a, b, out: a < 0 && b >= 0 ? 1 : b < 0 && a >= 0 ? -1 : 0, both: a < 0 && b < 0 });
    }
  }
  return res;
}

/** Wo endet eine ungekürzte Wand? Unter der Ebene darüber, sonst unter dem Dach. */
function fullTop(m: Model, li: number, g: Seg, s: number, inside: boolean) {
  const lv = m.levels[li].level, up = m.levels[li + 1]?.level, t = g.w.wall.thickness / 2, own = lv.elevation + lv.height;
  const c = Math.max(-g.w.e0, Math.min(g.w.len + g.w.e1, s)), far = Math.max(0.1, Math.min(g.w.len - 0.1, s));
  // beide Wandseiten ansehen: Die Oberkante richtet sich nach der tieferen, sonst sticht sie durchs Dach
  const faces = (g.out ? [-g.out, g.out] : [1, -1]).map((k) => wallAt(g.w, c, k * t * 0.98)), near = (g.out ? [-g.out] : [1, -1]).map((k) => wallAt(g.w, far, k * (t + 0.1)));
  const mid = wallAt(g.w, c), over = m.house.roofs.filter((r) => r.eaves > lv.elevation + 0.15 || roofCovers(r, lv)), covers = over.filter((r) => roofZ(r, ...mid) !== null);
  let z: number | null = null;
  for (const r of covers.length ? covers : over) {
    const hs = (covers.length ? faces : near).map((p) => roofZ(r, ...p)).filter((h): h is number => h !== null);
    if (hs.length) z = Math.max(z ?? -99, Math.min(...hs));
  }
  if (inside) return Math.max(lv.elevation + 0.1, Math.min(own, z ?? own));
  // Raum oder Wand der nächsten Ebene darüber: dort ist Schluss
  if (up && up.walls.some((w) => segDist(mid[0], mid[1], w.from, w.to) < w.thickness / 2 + 0.02)) return up.elevation;
  if (up && near.some((p) => roomAt(up, ...p) >= 0)) return up.elevation - 0.03; // knapp unter dem Fußboden, sonst scheint die Oberkante durch
  return z ?? own + 0.15;
}
/** gekürzt? null = volle Höhe */
function cutTop(g: Seg, look: Look, mode: WallMode, elev: number): number | null {
  if (mode === 'full') return null;
  if (mode === 'low' || !g.out) return elev + STUB;
  return (g.w.nx * look.x + g.w.ny * look.y) * g.out > 0.1 ? elev + STUB : null;
}

export interface Leaf { level: number; o: Opening; w: WallLine; swing: 1 | -1; top: number }
/** Wände einer Ebene. inside = Ebene wird von innen betrachtet. */
export function shell(mesh: Mesh, m: Model, li: number, inside: boolean, look: Look, mode: WallMode, leaves: Leaf[], limit = 99) {
  const lv = m.levels[li].level, segs = segments(m, li), fac = m.house.facade, e = lv.elevation;
  mesh.level = li; mesh.obj = OBJ.wall;
  const facade: Mat = [({ plain: 'plaster', clinker: 'clinker', brick: 'brick', wood: 'siding' } as const)[fac.style], fac.color];
  const paper = (r: number): Mat => (r < 0 ? facade : [lv.rooms[r].wallStyle, lv.rooms[r].wallColor]);
  // Decke mit verkleiden, aber nur wo darunter keine Wand steht: Die reicht schon bis hierher, zwei Flächen übereinander flimmern
  const low = m.levels[li - 1]?.level, gap = low ? Math.max(0, e - low.elevation - low.height) : 0;
  const bottom = (g: Seg) => (li === m.ground ? Math.min(0, e) - 0.05 : gap && [0.1, 0.5, 0.9].every((k) => { const p = wallAt(g.w, g.s0 + (g.s1 - g.s0) * k); return low!.walls.some((w) => segDist(p[0], p[1], w.from, w.to) < w.thickness / 2 + 0.02); }) ? e : e - gap);
  const roofs = m.house.roofs.filter((r) => r.porch).map((r) => porch(r).area);
  // Hauswand von außen: eigene Lichtregel. Unter der Veranda bleibt das Fensterlicht.
  const outer = (g: Seg, k: number) => { const p = wallAt(g.w, (g.s0 + g.s1) / 2, k * (g.w.wall.thickness / 2 + 0.4)); return li === m.ground && roofs.some((a) => rectDist(a, ...p) < 0.01) ? li : m.ground + 0.2; };
  const prism = (g: Seg, s0: number, s1: number, z0: number, za: number, zb: number, ends: [boolean, boolean]) => {
    za = Math.max(za, z0); zb = Math.max(zb, z0);
    if (Math.max(za, zb) <= z0 + 0.005 || s1 - s0 < 0.002) return;
    const w = g.w, t = w.wall.thickness / 2, P = (s: number, o: number, z: number): V3 => { const p = wallAt(w, s, o); return [p[0], p[1], z]; };
    const W = (s1 - s0) * PX, zt = Math.max(za, zb);
    // Texturen hängen an festen Weltkoordinaten, damit Fugen über Fenster hinweg fluchten
    const flat = Math.abs(za - zb) < 0.004, base = -zt * PZ;
    for (const k of [1, -1] as const) {
      const r = k > 0 ? g.a : g.b, L = k > 0 ? s1 : s0, R = k > 0 ? s0 : s1, n: V3 = [w.nx * k, w.ny * k, 0], zL = k > 0 ? zb : za, zR = k > 0 ? za : zb, u = k > 0 ? -s1 * PX : s0 * PX;
      mesh.level = r < 0 ? outer(g, k) : li;
      if (flat) mesh.quad(P(L, t * k, zt), P(R, t * k, zt), P(R, t * k, z0), P(L, t * k, z0), n, paper(r), k > 0 ? 1 : 3, [W, (zt - z0) * PZ], [u, base]);
      else { const id = OBJ.wall * 8 + (k > 0 ? 1 : 3), mt = paper(r) as [string, string]; slanted(mesh, [P(L, t * k, zL), P(R, t * k, zR), P(R, t * k, z0), P(L, t * k, z0)], n, mt, id, u, W); }
      mesh.level = li;
      // Sockelleiste innen
      if (r >= 0 && z0 <= e + 0.01) mesh.quad(P(L, (t + 0.012) * k, Math.min(zt, e + 0.09)), P(R, (t + 0.012) * k, Math.min(zt, e + 0.09)), P(R, (t + 0.012) * k, e), P(L, (t + 0.012) * k, e), n, shade(lv.rooms[r].wallColor, 1.3), k > 0 ? 1 : 3, [W, 2]);
    }
    mesh.quad(P(s0, -t, za), P(s1, -t, zb), P(s1, t, zb), P(s0, t, za), [0, 0, 1], CAP, 0, [W, 2 * t * PX]);
    // An Öffnungen etwas schmaler, sonst schiene die helle Stirnseite außen als Naht durch
    const c0 = g.s0 > -w.e0 + 0.01 ? t - 0.02 : t, c1 = g.s1 < w.len + w.e1 - 0.01 ? t - 0.02 : t;
    if (ends[0]) mesh.quad(P(s0 + 0.002, -c0, za), P(s0 + 0.002, c0, za), P(s0 + 0.002, c0, z0), P(s0 + 0.002, -c0, z0), [-w.ux, -w.uy, 0], CAP, 4, [2 * t * PX, (za - z0) * PZ]);
    if (ends[1]) mesh.quad(P(s1 - 0.002, c1, zb), P(s1 - 0.002, -c1, zb), P(s1 - 0.002, -c1, z0), P(s1 - 0.002, c1, z0), [w.ux, w.uy, 0], CAP, 2, [2 * t * PX, (zb - z0) * PZ]);
  };
  const topOf = segs.map((g) => { const c = inside ? cutTop(g, look, mode, e) : null, f = Math.min(limit, fullTop(m, li, g, (g.s0 + g.s1) / 2, inside)); return c === null ? f : Math.min(c, f); });
  segs.forEach((g, i) => {
    const w = g.w, o = g.o, cut = inside ? cutTop(g, look, mode, e) : null, z0 = inside && li !== m.ground ? e : bottom(g);
    const same = (j: number) => segs[j] && segs[j].w === w && !segs[j].o && !o && topOf[j] >= topOf[i] - 0.01;
    const ends: [boolean, boolean] = [!same(i - 1), !same(i + 1)];
    const top = (s: number) => { const f = Math.min(limit, fullTop(m, li, g, s, inside)); return cut === null ? f : Math.min(cut, f); };
    // unter Dachschrägen in schmale Streifen teilen
    const col = (a: number, b: number, zb: number, zt: (s: number) => number) => {
      const A = zt(a + 0.001), B = zt(b - 0.001), M = zt((a + b) / 2);
      if (Math.abs((A + B) / 2 - M) < 0.01) return prism(g, a, b, zb, A, B, ends);
      const n = Math.ceil((b - a) / 0.125); for (let k = 0; k < n; k++) { const p = a + ((b - a) * k) / n, q = a + ((b - a) * (k + 1)) / n; prism(g, p, q, zb, zt(p + 0.001), zt(q - 0.001), [k === 0 && ends[0], k === n - 1 && ends[1]]); }
    };
    const T = topOf[i];
    if (!o) return col(g.s0, g.s1, z0, top);
    const head = e + o.sill + o.height;
    if (o.sill > 0 || li === m.ground) col(g.s0, g.s1, z0, (s) => Math.min(top(s), e + o.sill - (o.sill ? 0 : 0.01)));
    if (T > head) col(g.s0, g.s1, head, top);
    if (T >= head - 0.02) frame(mesh, g, o, e, lv.rooms, inside, m.dark);
    if (o.type !== 'window' && o.type !== 'passage' && T >= head - 0.02) {
      const ra = g.a, swing = g.out ? (-g.out as 1 | -1) : ra >= 0 && lv.rooms[ra].use !== 'hall' ? 1 : -1;
      leaves.push({ level: li, o, w, swing, top: head });
    }
  });
}
function slanted(mesh: Mesh, p: [V3, V3, V3, V3], n: V3, mt: [string, string], id: number, u: number, W: number) {
  // obere Kante schräg: Textur aus der Höhe berechnen
  const tmp = new Mesh(); tmp.level = mesh.level; tmp.obj = Math.floor(id / 8);
  tmp.quad(p[0], p[1], p[2], p[3], n, mt, id % 8, [W, 1], [u, 0]);
  for (let i = 0; i < tmp.n; i++) { const o = i * 15, d = tmp.data; mesh.vert([d[o], d[o + 1], d[o + 2]], n, d[o + 6], -d[o + 2] * PZ, [d[o + 8], d[o + 9], d[o + 10]], 0, d[o + 12], d[o + 13]); }
}
/** Rahmen, Glas, Fensterbank und Vorhang */
function frame(mesh: Mesh, g: Seg, o: Opening, e: number, rooms: Model['house']['levels'][0]['rooms'], inside: boolean, dark?: Set<string>) {
  const w = g.w, t = w.wall.thickness / 2, c = wallAt(w, o.offset + o.width / 2), z = e + o.sill, W = o.width, H = o.height, b = 0.07;
  const f = new Frame(mesh, c[0], c[1], z, w.ux, w.uy); // x entlang der Wand, y zur Seite a
  const col = o.type === 'garage_door' ? '#c4cad8' : FRAME;
  const old = mesh.obj; mesh.obj = 30;
  for (const x of [-W / 2, W / 2 - b]) f.box(x, -t - 0.015, 0, b, 2 * t + 0.03, H, col);
  f.box(-W / 2, -t - 0.015, H - b, W, 2 * t + 0.03, b, col);
  const glass = o.type === 'window' || (o.type === 'glass_door' && W > 1.5);
  if (o.type === 'window') {
    f.box(-W / 2, -t - 0.015, 0, W, 2 * t + 0.03, b, col);
    const n = W > 0.95 ? Math.round(W / 0.75) : 1;
    for (let i = 1; i < n; i++) f.box(-W / 2 + (W * i) / n - b / 2, -0.05, 0, b, 0.1, H, col);
    if (H > 0.9) f.box(-W / 2, -0.045, H * 0.62, W, 0.09, 0.05, col);
    if (g.out) f.box(-W / 2 - 0.05, g.out > 0 ? t : -t - 0.1, -0.05, W + 0.1, 0.1, 0.05, '#c9b49a');
    if (g.out) f.box(-W / 2 - 0.03, g.out > 0 ? -t - 0.1 : t, -0.04, W + 0.06, 0.1, 0.04, '#f4e4c8');
  }
  if (glass) {
    mesh.obj = 29;
    const x0 = o.type === 'window' ? -W / 2 : 0, E = (k: number) => {
      if (g.out !== k && !g.both) return g.out === 0 ? 0 : 3; const q = wallAt(w, o.offset + o.width / 2, -(t + 0.1) * k), r = dark?.size ? rooms.find((v) => inPoly(v.outline, ...q)) : undefined; return r && dark!.has(r.id) ? 3 : 2;
    };
    f.box(x0, -0.02, 0, W / 2 - x0, 0.04, H, { front: { d: 'window', e: E(1) }, back: { d: 'window', e: E(-1) } });
  }
  if (o.curtain && inside && g.out) {
    mesh.newObj(); const y = g.out > 0 ? -t - 0.12 : t + 0.03;
    f.box(-W / 2 - 0.25, y + 0.02, H + 0.1, W + 0.5, 0.05, 0.05, '#c9a46a');
    for (const x of [-W / 2 - 0.2, W / 2 - 0.12]) { mesh.newObj(); f.box(x, y, -Math.min(0.15, o.sill), 0.32, 0.09, H + 0.1 + Math.min(0.15, o.sill), ['stripe', o.curtain]); }
  }
  void rooms; mesh.obj = old;
}

/** Türblatt; open = 0…1 */
export function leaf(mesh: Mesh, m: Model, l: Leaf, open: number) {
  const { o, w } = l, e = m.levels[l.level].level.elevation, W = o.width - 0.14, H = o.height - 0.07, a = wallAt(w, o.offset + 0.07);
  mesh.level = l.level; mesh.obj = 28;
  if (o.type === 'garage_door') { const f = new Frame(mesh, a[0], a[1], e, w.ux, w.uy); f.box(0, -0.03, H * open, W, 0.06, H * (1 - open) + 0.01, { all: '#8a90a8', front: { d: 'garage' }, back: { d: 'garage' } }); return; }
  if (o.type === 'glass_door' && o.width > 1.5) { const f = new Frame(mesh, a[0], a[1], e, w.ux, w.uy); f.box((W / 2) * open, 0.03 * l.swing, 0.02, W / 2, 0.04, H, { all: FRAME, front: { d: 'window', e: 2 }, back: { d: 'window', e: 2 } }); return; }
  const an = open * 1.45 * l.swing, c = Math.cos(an), s = Math.sin(an), f = new Frame(mesh, a[0], a[1], e, w.ux * c - w.uy * s, w.uy * c + w.ux * s);
  const d = o.type === 'entrance' ? 'entrance' : o.type === 'glass_door' ? 'window' : 'door', em = d === 'window' ? 2 : 0;
  f.box(0, -0.03, 0.02, W, 0.06, H, { all: FRAME, front: { d, e: em }, back: { d, e: em } });
}

/* ---------- Innenleben einer Ebene ---------- */
export function floor(mesh: Mesh, m: Model, layerIndex: number, z: number, li: number) {
  const [x, y, w, d] = m.house.plot, l = -2 - layerIndex, c: V3 = [0.75, 0.75, 0.75], n: V3 = [0, 0, 1];
  mesh.level = li;
  const V = (a: number, b: number) => mesh.vert([x + a * w, y + b * d, z], n, a, b, c, 0, l, 0);
  V(0, 0); V(1, 0); V(1, 1); V(0, 0); V(1, 1); V(0, 1);
}
export function items(mesh: Mesh, m: Model, list: Item[], li: number, z: number, atlas: Atlas, soc: number, hide: (it: Item) => boolean = () => false, bare: (it: Item) => boolean = () => false) {
  mesh.level = li;
  const cold = atlas.season === 'winter'; list.forEach((it, i) => { if (!hide(it)) furniture(mesh, it, z, { atlas, soc, seed: i, bare: bare(it), snow: cold && (PATIO.includes(it.type) || it.type === 'play_tower' && frost.lying || it.type === 'bins' && frost.lying) && sky(m.house, it.at[0], it.at[1], li) }); });
}
/** steht oder hängt dieses Ding an einer Wand, die gerade gekürzt ist? */
export function onCutWall(m: Model, li: number, it: Item, look: Look, mode: WallMode) {
  const v = VEC[it.facing], p: P2 = [it.at[0] - v[0] * (it.size[1] / 2 + 0.12), it.at[1] - v[1] * (it.size[1] / 2 + 0.12)], e = m.levels[li].level.elevation;
  const g = segments(m, li).find((s) => { const w = s.w.wall; if (segDist(...p, w.from, w.to) > w.thickness / 2 + 0.05) return false; const t = (p[0] - w.from[0]) * s.w.ux + (p[1] - w.from[1]) * s.w.uy; return t >= s.s0 && t <= s.s1 && Math.abs(s.w.nx * v[0] + s.w.ny * v[1]) > 0.7; });
  return !!g && cutTop(g, look, mode, e) !== null;
}
export function stairs(mesh: Mesh, m: Model, li: number) {
  for (const s of m.stairs) {
    if (s.from !== li) continue;
    const e = m.levels[li].level.elevation; mesh.level = li;
    if (s.stair.type === 'space_saving') { // wechselseitige Stufen zwischen zwei Wangen
      s.treads.forEach((t, i) => {
        mesh.obj = i % 2 ? OBJ.stair : OBJ.stair + 25; const f = new Frame(mesh, t.cx, t.cy, 0, t.ux, t.uy), z = Math.max(e, t.z - 0.32), y = i % 2 ? -t.hd + 0.04 : -0.05;
        for (const k of [-t.hd, t.hd - 0.04]) f.box(-t.hw, k, z, t.hw * 2, 0.04, t.z - z, { all: ['wood', '#a8744c'] });
        f.box(-t.hw * 1.5, y, t.z - 0.05, t.hw * 3, t.hd + 0.01, 0.05, { all: ['wood', '#c08a60'], top: ['grain', '#e0a878'], left: '#f4e4c8' });
      });
      continue;
    }
    s.treads.forEach((t, i) => {
      mesh.obj = i % 2 ? OBJ.stair : OBJ.stair + 25; const f = new Frame(mesh, t.cx, t.cy, 0, t.ux, t.uy), thick = t.z - e < 1.5 ? t.z - e : 0.34;
      f.box(-t.hw, -t.hd, t.z - thick, t.hw * 2, t.hd * 2, thick, { all: ['wood', '#c08a60'], top: ['grain', t.landing ? '#d49a68' : '#e0a878'], left: '#f4e4c8' });
    });
  }
}
/** Geländer: am Treppenloch und an offenen Raumkanten */
export function railings(mesh: Mesh, m: Model, li: number) {
  const z = m.levels[li].level.elevation; mesh.level = li;
  for (const { a, b, col, bars } of railLines(m, li)) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]); mesh.newObj();
    const f = new Frame(mesh, a[0], a[1], z, (b[0] - a[0]) / l, (b[1] - a[1]) / l), n = Math.max(1, Math.round(l / 0.3));
    f.box(0, -0.03, 0.86, l, 0.06, 0.07, col); if (bars) for (let i = 0; i <= (l < 0.25 ? 0 : n); i++) f.box((i * (l - 0.05)) / n, -0.025, 0, 0.05, 0.05, 0.88, shade(col, 0.85));
  }
}
export interface Rail { a: P2; b: P2; col: string; bars: boolean }
/** Verlauf der Geländer im Grundriss. Wege auf eine Treppe und von ihr herunter bleiben immer frei. */
export function railLines(m: Model, li: number): Rail[] {
  const lm = m.levels[li], lv = lm.level, out: Rail[] = [], ways: { p: P2; q: P2; free: number }[] = [];
  for (const s of m.stairs) {
    const p = s.stair.path;
    if (s.to === li) ways.push({ p: p[p.length - 1], q: s.head, free: s.side[1] ? 0.3 : 0.2 });
    if (s.from === li) ways.push({ p: p[0], q: s.foot, free: s.side[0] ? 0.3 : 0.2 });
  }
  const rail = (a: P2, b: P2, col: string, bars = true) => {
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.04) return;
    if (ways.some((w) => [0, 0.25, 0.5, 0.75, 1].some((k) => segDist(w.p[0] + (w.q[0] - w.p[0]) * k, w.p[1] + (w.q[1] - w.p[1]) * k, a, b) < w.free))) return;
    out.push({ a, b, col, bars });
  };
  const nearWall = (x: number, y: number) => lm.walls.some((w) => segDist(x, y, w.wall.from, w.wall.to) < w.wall.thickness / 2 + 0.16);
  for (const s of m.stairs) if (s.to === li) {
    const hole = holeTreads(s, m.house), last = s.treads[s.treads.length - 1];
    // Rand des Lochs ablaufen: Kanten, hinter denen begehbarer Boden liegt
    for (const t of hole) for (const [ex, ey] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      if (t === last && ex === 1) continue;
      const W = ex ? t.hd : t.hw, nx = t.ux * ex - t.uy * ey, ny = t.uy * ex + t.ux * ey, o = ex ? t.hw : t.hd, cx = t.cx + nx * o, cy = t.cy + ny * o, px = cx + nx * 0.15, py = cy + ny * 0.15;
      if (roomAt(lv, px, py) < 0 || hole.some((q) => rectDist(q, px, py) < 0.01 || rectDist(q, cx + nx * 0.03, cy + ny * 0.03) < 0.01) || nearWall(cx, cy)) continue;
      const tx = -ny, ty = nx, q = 0.03;
      rail([cx - tx * W + nx * q, cy - ty * W + ny * q], [cx + tx * W + nx * q, cy + ty * W + ny * q], '#c9a46a', W > 0.125 || hole.indexOf(t) % 2 === 0);
    }
  }
  for (const r of lv.rooms) if (r.open && li !== m.ground) r.outline.forEach((a, i) => {
    const b = r.outline[(i + 1) % r.outline.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 0.25);
    let start = -1;
    for (let k = 0; k <= n; k++) { const u = (k + 0.5) / n, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, bare = k < n && !lm.walls.some((w) => segDist(x, y, w.wall.from, w.wall.to) < w.wall.thickness / 2 + 0.05) && !lv.rooms.some((q) => q !== r && q.outline.some((c, j) => segDist(x, y, c, q.outline[(j + 1) % q.outline.length]) < 0.05));
      if (bare && start < 0) start = k; if (!bare && start >= 0) { const p = (v: number): P2 => [a[0] + ((b[0] - a[0]) * v) / n, a[1] + ((b[1] - a[1]) * v) / n]; rail(p(start), p(k), '#e4eaf6'); start = -1; } }
  });
  return out;
}

/* ---------- Dach ---------- */
export function roof(mesh: Mesh, m: Model, r: Roof, atlas: Atlas, cut = 99) { // cut = über dieser Höhe abschneiden
  const [ax, ay, w, d] = r.area, o = r.overhang, t = Math.tan((r.pitch * Math.PI) / 180), th = 0.16, z0 = r.eaves, bx = ax + w, by = ay + d;
  mesh.level = -1; mesh.obj = OBJ.roof; void atlas; // -1 = im Freien, ohne Lichtkarte
  const tile: Mat = ['rooftile', r.color], edge = shade(r.color, 0.62);
  /** ebene Dachfläche mit fortlaufender Ziegeltextur; Traufe zuerst */
  const mix = (a: V3, b: V3): V3 => { const f = (cut - a[2]) / (b[2] - a[2]); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, cut]; };
  const slope = (p: V3[], face: number, mat: [string, string] = tile as [string, string]) => {
    const [a, b] = p, l = Math.hypot(b[0] - a[0], b[1] - a[1]), u: V3 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, 0], c = p[2];
    let n: V3 = [u[1] * (c[2] - a[2]), -u[0] * (c[2] - a[2]), u[0] * (c[1] - a[1]) - u[1] * (c[0] - a[0])]; const nl = Math.hypot(...n) * (n[2] < 0 ? -1 : 1); n = [n[0] / nl, n[1] / nl, n[2] / nl];
    const uv = (q: V3): [number, number] => { const du = (q[0] - a[0]) * u[0] + (q[1] - a[1]) * u[1], rx = q[0] - a[0] - du * u[0], ry = q[1] - a[1] - du * u[1]; return [du * PX, -Math.hypot(rx, ry, q[2] - a[2]) * 22]; };
    const col = shadeV(mat[1]), whole = p; p = []; whole.forEach((q, i) => { const w = whole[(i + 1) % whole.length]; if (q[2] <= cut) p.push(q); if ((q[2] <= cut) !== (w[2] <= cut)) p.push(mix(q, w)); });
    for (let i = 1; i < p.length - 1; i++) for (const q of [p[0], p[i], p[i + 1]]) mesh.vert(q, n, ...uv(q), col, 0, layerOf(mat[0]), mesh.obj * 8 + face);
    // Unterseite: bei steilen Dächern sieht man am Giebel unter den hinteren Überstand
    const under = shadeV(edge); for (let i = 1; i < p.length - 1; i++) for (const q of [p[0], p[i], p[i + 1]]) mesh.vert([q[0], q[1], q[2] - th - 0.06], [-n[0], -n[1], -n[2]], 0, 0, under, 0, layerOf('plain'), mesh.obj * 8 + 7);
  };
  const band = (a: V3, b: V3, face: number) => { // Stirnbrett unter einer Kante
    if (a[2] > cut && b[2] > cut) return; if (a[2] > cut) a = mix(a, b); else if (b[2] > cut) b = mix(b, a);
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n: V3 = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l, 0], dn = (q: V3): V3 => [q[0], q[1], q[2] - th - 0.06];
    // von beiden Seiten sichtbar
    mesh.quad(a, b, dn(b), dn(a), n, edge, face, [l * PX, 4]); mesh.quad(b, a, dn(a), dn(b), [-n[0], -n[1], 0], edge, face, [l * PX, 4]);
  };
  const Z = (x: number, y: number) => th + z0 + t * (r.type === 'shed' ? { top: by - y, bottom: y - ay, left: bx - x, right: x - ax }[r.high] : r.ridge === 'x' ? Math.min(y - ay, by - y) : Math.min(x - ax, bx - x));
  // Läuft das Dach an einer Seite weiter, entfällt dort der Überstand
  const ext = r.porch && porch(r), lip = (s: Side) => (ext?.full && r.type !== 'hip' && r.porch!.side === s ? 0 : o), X0 = ax - lip('left'), X1 = bx + lip('right'), Y0 = ay - lip('top'), Y1 = by + lip('bottom'), P = (x: number, y: number, z = Z(x, y)): V3 => [x, y, z];
  if (r.type === 'flat') {
    const f = new Frame(mesh, 0, 0, 0), O = Math.min(o, 0.25);
    f.box(ax - O, ay - O, z0, w + 2 * O, d + 2 * O, 0.22, { all: '#d8d0c4', top: ['gravel', '#8e8a9c'] });
    for (const [x, y, bw, bd] of [[ax - O, ay - O, w + 2 * O, 0.14], [ax - O, by + O - 0.14, w + 2 * O, 0.14], [ax - O, ay - O, 0.14, d + 2 * O], [bx + O - 0.14, ay - O, 0.14, d + 2 * O]]) f.box(x, y, z0 + 0.22, bw, bd, 0.1, '#f0e8dc');
  } else if (r.type === 'shed') {
    const pts = { top: [P(X0, Y1), P(X1, Y1), P(X1, Y0), P(X0, Y0)], bottom: [P(X1, Y0), P(X0, Y0), P(X0, Y1), P(X1, Y1)], left: [P(X1, Y1), P(X1, Y0), P(X0, Y0), P(X0, Y1)], right: [P(X0, Y0), P(X0, Y1), P(X1, Y1), P(X1, Y0)] }[r.high];
    slope(pts, 0); for (let i = 0; i < 4; i++) band(pts[(i + 1) % 4], pts[i], 1 + i);
  } else if (r.type === 'gable') {
    const mx = ax + w / 2, my = ay + d / 2, [A, B] = r.ridge === 'x' ? [[P(X0, Y1), P(X1, Y1), P(X1, my), P(X0, my)], [P(X1, Y0), P(X0, Y0), P(X0, my), P(X1, my)]] : [[P(X1, Y1), P(X1, Y0), P(mx, Y0), P(mx, Y1)], [P(X0, Y0), P(X0, Y1), P(mx, Y1), P(mx, Y0)]];
    slope(A, 1); slope(B, 3);
    for (const s of [A, B]) { band(s[1], s[0], 0); band(s[2], s[1], 2); band(s[0], s[3], 4); }
    mesh.obj = 27; const f = new Frame(mesh, 0, 0, 0), zr = A[2][2]; if (r.ridge === 'x') f.box(X0, my - 0.1, zr - 0.05, X1 - X0, 0.2, 0.12, shade(r.color, 1.2)); else f.box(mx - 0.1, Y0, zr - 0.05, 0.2, Y1 - Y0, 0.12, shade(r.color, 1.2));
  } else if (r.type === 'half_hip') {
    // Satteldach, dessen Giebelspitzen oben abgewalmt sind. L = längs zum First, Q = quer dazu
    const lies = r.ridge === 'x', run = hipRun(r), half = (lies ? d : w) / 2, mid = lies ? ay + d / 2 : ax + w / 2, [l0, l1, e0, e1, q0, q1] = lies ? [ax, bx, X0, X1, Y0, Y1] : [ay, by, Y0, Y1, X0, X1];
    const V = (l: number, q: number): V3 => { const z = th + z0 + t * (half - Math.abs(q - mid)); return lies ? [l, q, z] : [q, l, z]; };
    const a = Math.min(run + o, mid - q0, q1 - mid), R0 = V(l0 + run, mid), R1 = V(l1 - run, mid); // a = halbe Breite des Walms an seiner Traufe
    const A = [V(e0, q1), V(e1, q1), V(e1, mid + a), R1, R0, V(e0, mid + a)], C = [V(e1, q0), V(e0, q0), V(e0, mid - a), R0, R1, V(e1, mid - a)];
    const H0 = [V(e0, mid - a), V(e0, mid + a), R0], H1 = [V(e1, mid + a), V(e1, mid - a), R1];
    slope(A, lies ? 1 : 2); slope(C, lies ? 3 : 4); slope(H0, lies ? 4 : 3); slope(H1, lies ? 2 : 1);
    for (const s of [A, C]) { band(s[1], s[0], 0); band(s[2], s[1], 2); band(s[0], s[5], 4); }
    for (const s of [H0, H1]) band(s[1], s[0], 0);
    const long = l1 - l0 - 2 * run; mesh.obj = 27; if (long > 0.05 && R0[2] <= cut) { const f = new Frame(mesh, 0, 0, 0); if (lies) f.box(R0[0], mid - 0.1, R0[2] - 0.05, long, 0.2, 0.12, shade(r.color, 1.2)); else f.box(mid - 0.1, R0[1], R0[2] - 0.05, 0.2, long, 0.12, shade(r.color, 1.2)); }
  } else {
    const q = Math.min(w, d) / 2, mx = ax + w / 2, my = ay + d / 2, zr = th + z0 + t * q, ze = th + z0 - t * o, wide = w >= d;
    const R1: V3 = wide ? [ax + q, my, zr] : [mx, ay + q, zr], R2: V3 = wide ? [bx - q, my, zr] : [mx, by - q, zr], c = [[X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1]].map(([x, y]) => [x, y, ze] as V3);
    if (wide) { slope([c[3], c[2], R2, R1], 1); slope([c[1], c[0], R1, R2], 3); slope([c[2], c[1], R2], 2); slope([c[0], c[3], R1], 4); }
    else { slope([c[3], c[2], R2], 1); slope([c[1], c[0], R1], 3); slope([c[2], c[1], R1, R2], 2); slope([c[0], c[3], R2, R1], 4); }
    for (let i = 0; i < 4; i++) band(c[i], c[(i + 1) % 4], 0);
  }
  if (ext) {
    const p = r.porch!, end = r.type === 'gable' || r.type === 'half_hip' || r.type === 'shed' ? o : 0, A = ext.a - (ext.a < 0.05 ? end : 0), len = p.side === 'top' || p.side === 'bottom' ? w : d, B = ext.b + (ext.b > len - 0.05 ? end : 0);
    const flip = p.side === 'top' || p.side === 'right', [s, e] = flip ? [B, A] : [A, B], top = r.type === 'flat' ? z0 : z0 + th, V = (q: P2, z: number): V3 => [q[0], q[1], z], c = [V(ext.at(s, p.depth), p.height + th), V(ext.at(e, p.depth), p.height + th), V(ext.at(e, 0), top), V(ext.at(s, 0), top)];
    mesh.newObj(); slope(c, 0); band(c[1], c[0], 1); band(c[2], c[1], 2); band(c[0], c[3], 4);
    const f = new Frame(mesh, 0, 0, 0), wood: Mat = ['wood', '#a8744c'];
    for (const q of ext.posts) { mesh.newObj(); f.box(q.cx - q.hw, q.cy - q.hd, 0, q.hw * 2, q.hd * 2, p.height, wood); }
    const [g, h] = [ext.at(ext.a, p.depth - 0.28), ext.at(ext.b, p.depth - 0.12)]; mesh.newObj(); f.box(Math.min(g[0], h[0]), Math.min(g[1], h[1]), p.height - 0.16, Math.abs(h[0] - g[0]), Math.abs(h[1] - g[1]), 0.16, wood);
  }
  // PV-Module
  if (r.solar && solarSpace(r)) {
    const { side, columns, rows } = r.solar, v = VEC[side], flat = r.type === 'flat', al = flat ? 0 : (r.pitch * Math.PI) / 180, mw = 1.1, mh = 1.75;
    const half = side === 'top' || side === 'bottom' ? d / 2 : w / 2, run = flat || r.type === 'shed' ? half * 2 : half, mid = run / 2 / Math.cos(al), cu = Math.cos(al), su = Math.sin(al);
    const ex = ax + w / 2 + v[0] * half, ey = ay + d / 2 + v[1] * half, uu: P2 = [v[1], -v[0]], ez = flat ? z0 + 0.3 : z0 + th, nn: V3 = [v[0] * su, v[1] * su, cu], lift = 0.09;
    const Q = (a: number, b: number): V3 => [ex + uu[0] * a - v[0] * b * cu + nn[0] * lift, ey + uu[1] * a - v[1] * b * cu + nn[1] * lift, ez + b * su + nn[2] * lift];
    for (let i = 0; i < columns; i++) for (let j = 0; j < rows; j++) { mesh.newObj(); const a = (i - columns / 2) * mw + 0.03, b = mid + (j - rows / 2) * mh + 0.03, A = mw - 0.06, H = mh - 0.06;
      mesh.quad(Q(a, b + H), Q(a + A, b + H), Q(a + A, b), Q(a, b), nn, { d: 'solar' }, 1, [22, 40]); }
  }
}
/** Ebene der PV-Module: Punkt a quer, b die Schräge hinauf, dazu die halbe Größe des Felds */
export function solarField(r: Roof): { at: (a: number, b: number, up?: number) => V3; n: V3; A: number; b0: number; b1: number } | null {
  if (!r.solar || !solarSpace(r)) return null; const { side, columns, rows } = r.solar, v = VEC[side], flat = r.type === 'flat', al = flat ? 0 : (r.pitch * Math.PI) / 180, [ax, ay, w, d] = r.area, half = side === 'top' || side === 'bottom' ? d / 2 : w / 2, run = flat || r.type === 'shed' ? half * 2 : half, mid = run / 2 / Math.cos(al), cu = Math.cos(al), su = Math.sin(al);
  const ex = ax + w / 2 + v[0] * half, ey = ay + d / 2 + v[1] * half, uu: P2 = [v[1], -v[0]], ez = r.eaves + (flat ? 0.3 : 0.16), n: V3 = [v[0] * su, v[1] * su, cu];
  return { n, A: (columns * 1.1) / 2, b0: mid - (rows * 1.75) / 2, b1: mid + (rows * 1.75) / 2, at: (a, b, up = 0.09) => [ex + uu[0] * a - v[0] * b * cu + n[0] * up, ey + uu[1] * a - v[1] * b * cu + n[1] * up, ez + b * su + n[2] * up] };
}
export function chimneys(mesh: Mesh, m: Model) {
  for (const [x, y] of m.house.chimneys) {
    let top = 0; for (const r of m.house.roofs) top = Math.max(top, roofZ(r, x, y) ?? 0); if (!top) continue;
    mesh.level = -1; mesh.newObj(); const f = new Frame(mesh, x, y, 0); f.box(-0.3, -0.3, top - 0.6, 0.6, 0.6, 1.6, ['brick', '#c86a5a']); mesh.newObj(); f.box(-0.36, -0.36, top + 1.0, 0.72, 0.72, 0.12, '#d8d0c4'); f.box(-0.18, -0.18, top + 1.12, 0.36, 0.36, 0.05, '#2a2030');
  }
}

/* ---------- Grundstück als Scholle mit Erdreich, wie der Schnitt im 2D-Bild ---------- */
export function terrain(mesh: Mesh, m: Model, atlas: Atlas, dig: number | null) {
  const edge = white(atlas.season) ? 'snowedge' : 'grassedge', [x, y, w, d] = m.house.plot, low = Math.min(-1.4, ...m.levels.map((l) => l.level.elevation - 0.5)), z = dig ?? 0;
  mesh.obj = 0;
  floor(mesh, m, dig === null ? 0 : m.levels.length + 1, z, m.ground);
  const f = new Frame(mesh, 0, 0, 0), g = dig === null ? 0.49 : 0;
  mesh.obj = 26;
  if (g) f.box(x, y, -g, w, d, g, { top: null, all: { d: edge } });
  f.box(x, y, low, w, d, z - g - low, { top: null, all: ['plain', '#4d3038'] });
  // Aufkleber dürfen sich nicht dehnen: Erdreich als Kachel
  retile(mesh, edge, 12); earthSides(mesh, x, y, w, d, low, z - g);
  if (dig !== null) return;
  const gl = m.levels[m.ground].level, n = Math.round(w * d * 0.55), h = m.house, S = atlas.season, warm = S === 'spring' || S === 'summer';
  const busy = busyAt(m), lawn = (px: number, py: number) => !busy(px, py) && !h.outside.areas.some((a) => inPoly(a.outline, px, py));
  for (let i = 0; i < n; i++) {
    const px = x + 0.2 + rnd(i, 51) * (w - 0.4), py = y + 0.2 + rnd(i, 52) * (d - 0.4); if (!lawn(px, py) || (white(S) && i % 6)) continue; // aus dem Schnee schauen nur wenige Halme
    mesh.sprite([px, py, 0], atlas.tuft(i % 9 === 0 && warm ? 3 + (i % 4) : i % 3));
  }
  if (S === 'winter') { pond(mesh, m, atlas); return; }
  // Blumeninseln im Rasen, im Herbst Pilze
  for (const b of meadow(m, S)) mesh.sprite([b.x, b.y, 0], atlas.flower(b.k, b.tall));
  // Beete und Schotterrasen bepflanzen
  h.outside.areas.forEach((a, ai) => {
    const wild = a.floor === 'gravel_lawn'; if (!wild && (a.type !== 'bed' || a.floor)) return; const xs = a.outline.map((p) => p[0]), ys = a.outline.map((p) => p[1]), ax = Math.min(...xs), ay = Math.min(...ys), aw = Math.max(...xs) - ax, ad = Math.max(...ys) - ay;
    for (let i = 0; i < Math.min(260, aw * ad * (wild ? 3.6 : 8)); i++) { const px = ax + rnd(i, ai + 71) * aw, py = ay + rnd(i, ai + 72) * ad; if (!inPoly(a.outline, px, py) || busy(px, py, wild ? 0.1 : 0)) continue; mesh.sprite([px, py, 0], wild ? (i % 5 < 2 ? atlas.tuft(i % 3) : atlas.flower(Math.floor(rnd(i, 73) * 20), false)) : atlas.flower(Math.floor(rnd(Math.floor(px * 2), Math.floor(py * 3) + 74) * 12), true)); }
  });
  pond(mesh, m, atlas);
}
/** Schilf am Ufer und Seerosen */
function pond(mesh: Mesh, m: Model, atlas: Atlas) {
  for (const a of m.house.outside.areas) if (a.type === 'water' && !a.floor) {
    const o = a.outline, c = o.reduce((s, p) => [s[0] + p[0] / o.length, s[1] + p[1] / o.length], [0, 0]); let i = 0;
    o.forEach((p, k) => { const q = o[(k + 1) % o.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let t = 0.1; t < l; t += 0.22) { i++; const u = t / l, x = p[0] + (q[0] - p[0]) * u, y = p[1] + (q[1] - p[1]) * u, inn = 0.1 / (Math.hypot(c[0] - x, c[1] - y) || 1); if (Math.sin(i * 0.7 + k) > 0.45) mesh.sprite([x + (c[0] - x) * inn, y + (c[1] - y) * inn, 0], atlas.reed(i)); } });
  }
}
function retile(mesh: Mesh, name: string, h: number) {
  const l = layerOf(name), d = mesh.data;
  for (let i = 0; i < mesh.n; i++) { const o = i * 15; if (d[o + 12] !== l) continue; const along = Math.abs(d[o + 3]) > 0.5 ? d[o + 1] : d[o]; d[o + 6] = along * PX; d[o + 7] = d[o + 2] > -0.1 ? 0.01 : h - 0.01; }
}
function earthSides(mesh: Mesh, x: number, y: number, w: number, d: number, z0: number, z1: number) {
  const l = layerOf('earth'), c: V3 = [0.75, 0.75, 0.75], id = 26 * 8 + 1;
  const side = (a: P2, b: P2, n: V3) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) * PX, V = (p: P2, z: number, u: number) => mesh.vert([p[0] + n[0] * 0.004, p[1] + n[1] * 0.004, z], n, u, -z * PZ, c, 0, l, id); V(a, z1, 0); V(b, z1, L); V(b, z0, L); V(a, z1, 0); V(b, z0, L); V(a, z0, 0); };
  side([x, y + d], [x + w, y + d], [0, 1, 0]); side([x + w, y + d], [x + w, y], [1, 0, 0]); side([x + w, y], [x, y], [0, -1, 0]); side([x, y], [x, y + d], [-1, 0, 0]);
}
import { layer as layerOf } from './art';
import { rgb as shadeV } from './mesh';
