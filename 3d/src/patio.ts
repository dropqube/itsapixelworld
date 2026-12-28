/* Gartenmöbel: leere Terrassen passend zur Größe einrichten und einzelne Stücke so hinstellen, dass nichts anstößt.
   Türen, Wege und der Platz davor bleiben frei. Was der Prototyp selbst aufstellt, steht nicht in der Hausdatei. */
import { tr } from './i18n';
import { ITEMS, OPENINGS, type House, type Item, type ItemType, type P2, type Side } from './spec';
import { CELL, VEC, buildModel, cellOf, cellPos, corners, inPoly, itemRect, isFlat, isMounted, playRects, porch, posts, rectDist, roofZ, roomAt, segDist, wallAt, type Model, type Rect } from './model';

export const PATIO: ItemType[] = ['garden_table', 'garden_chair', 'garden_sofa', 'bench', 'lounger', 'parasol', 'grill', 'fire_bowl', 'planter'];
export interface Extra { area: number; item: Item }
const TURN: Side[] = ['bottom', 'left', 'top', 'right'], r2 = (v: number) => Math.round(v * 100) / 100;
export const make = (id: string, type: ItemType, at: P2, facing: Side, size?: P2, height?: number): Item => ({ id, type, at: [r2(at[0]), r2(at[1])], facing, size: size ?? ([...ITEMS[type].size] as P2), height: height ?? ITEMS[type].h, z: 0 }) as Item;

/** Freier Himmel? Unter Dach, Carport, Veranda oder Balkon gehören weder Schirm noch Feuer. */
export function sky(h: House, x: number, y: number, ground = 0, m = 0.25) {
  if (h.roofs.some((r) => { const [a, b, w, d] = r.area, o = r.overhang; return (x > a - o && y > b - o && x < a + w + o && y < b + d + o) || roofZ(r, x, y) !== null || (r.porch && rectDist(porch(r).area, x, y) < m); })) return false;
  if (h.outside.items.some((i) => (i.type === 'carport' || i.type === 'canopy') && rectDist(itemRect(i), x, y) < m)) return false;
  return !h.levels.some((l, i) => i > ground && roomAt(l, x, y) >= 0);
}
const wallDist = (m: Model, x: number, y: number) => Math.min(99, ...m.levels[m.ground].walls.map((w) => segDist(x, y, w.wall.from, w.wall.to) - w.wall.thickness / 2));
/** Punkte im Rechteck, dicht genug für das Laufraster */
const dots = (r: Rect): P2[] => { const l: P2[] = [], a = Math.ceil((r.hw * 2) / 0.12), b = Math.ceil((r.hd * 2) / 0.12); for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) { const u = -r.hw + (r.hw * 2 * i) / a, v = -r.hd + (r.hd * 2 * j) / b; l.push([r.cx + r.ux * u - r.uy * v, r.cy + r.uy * u + r.ux * v]); } return l; };
const solidOf = (it: Item): Rect[] => (it.type === 'carport' ? posts(it) : it.type === 'play_tower' ? playRects(it, true) : [itemRect(it)]);

/* ---------- ein Stück von Hand hinstellen ---------- */
/** Passt es genau hier? Liefert sonst, was stört. */
function clash(m: Model, it: Item, skip = ''): string | null {
  const h = m.house, [x, y, w, d] = h.plot, g = m.levels[m.ground], own = solidOf(it);
  if (own.some((r) => corners(r).some(([a, b]) => a < x + 0.05 || b < y + 0.05 || a > x + w - 0.05 || b > y + d - 0.05))) return tr('Das ragt über das Grundstück hinaus.');
  if (own.some((r) => dots(r).some(([a, b]) => { const k = cellOf(m, a, b); return k < 0 || g.solid[k] || (g.room[k] >= 0 && !g.level.rooms[g.room[k]].open) || h.outside.areas.some((q) => q.type === 'water' && inPoly(q.outline, a, b)); }))) return tr('Hier ist zu wenig Platz. Tippe etwas weiter weg von Haus und Teich.');
  const rest = [...h.outside.items.filter((o) => o.id !== skip && !isFlat(o) && !isMounted(o)).flatMap(solidOf), ...h.roofs.flatMap((r) => (r.porch ? porch(r).posts : []))];
  const R = (r: Rect) => Math.hypot(r.hw, r.hd), close = (r: Rect, o: Rect) => Math.hypot(r.cx - o.cx, r.cy - o.cy) < R(r) + R(o) + 0.05; /* nur Nachbarn genau prüfen */
  if (own.some((r) => rest.some((o) => close(r, o) && (dots(r).some((p) => rectDist(o, ...p) < 0.03) || dots(o).some((p) => rectDist(r, ...p) < 0.03))))) return tr('Da steht schon etwas. Tippe daneben.');
  return null;
}
/** Stelle in der Nähe suchen und sinnvoll drehen: Sitzmöbel zum Tisch oder mit dem Rücken zum Haus */
export function settle(m: Model, type: ItemType, q: P2, opt: { size?: P2; keep?: Side; id?: string; view?: P2 } = {}): { at: P2; facing: Side; height?: number } | string {
  const h = m.house, g = m.ground, open = sky(h, ...q, g);
  if (!open && (type === 'grill' || type === 'fire_bowl')) return tr('Unter einem Dach ist offenes Feuer keine gute Idee. Tippe auf eine Stelle im Freien.');
  if (!open && type === 'parasol') return tr('Hier ist schon ein Dach. Der Schirm braucht freien Himmel.');
  if (type === 'grill' || type === 'fire_bowl') { if (wallDist(m, ...q) < 0.8) return tr('Zu nah an der Hauswand. Rücke das Feuer etwas ab.'); }
  if (!open && type === 'play_tower') return tr('Der Spielturm ist zu hoch für ein Dach. Tippe auf eine Stelle im Freien.');
  let want = opt.keep;
  if (!want) {
    const mate = h.outside.items.filter((i) => i.id !== opt.id && (i.type === 'garden_table' || i.type === 'fire_bowl') && Math.hypot(i.at[0] - q[0], i.at[1] - q[1]) < 2.2).sort((a, b) => Math.hypot(a.at[0] - q[0], a.at[1] - q[1]) - Math.hypot(b.at[0] - q[0], b.at[1] - q[1]))[0];
    let d: P2 = opt.view ?? [0, 1]; if (mate && /chair|sofa|bench/.test(type)) d = [mate.at[0] - q[0], mate.at[1] - q[1]]; else { const c = home(h), w = wallDist(m, ...q); if (w < 1.6) d = away(m, q) ?? [q[0] - c[0], q[1] - c[1]]; }
    want = TURN.map((s) => [s, VEC[s][0] * d[0] + VEC[s][1] * d[1]] as const).sort((a, b) => b[1] - a[1])[0][0];
  }
  const near: P2[] = [[0, 0]]; for (let r = 0.1; r <= (type === 'play_tower' ? 1.2 : 0.6) + 1e-6; r += 0.1) for (let k = 0; k < 16; k++) near.push([Math.cos((k * Math.PI) / 8) * r, Math.sin((k * Math.PI) / 8) * r]);
  let why = tr('Hier ist zu wenig Platz.'); const turns = opt.keep ? [want] : [want, ...TURN.filter((s) => s !== want)];
  for (const f of turns) for (const [i, o] of near.entries()) { const it = make('neu', type, [q[0] + o[0], q[1] + o[1]], f, opt.size), c = clash(m, it, opt.id); if (!c) return { at: it.at, facing: f, ...(type === 'garden_table' && !open ? { height: 0.74 } : {}) }; if (!i && f === want) why = c; }
  return why;
}
const home = (h: House): P2 => { const p = h.levels.flatMap((l) => l.rooms.flatMap((r) => r.outline)), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; };
/** Richtung weg von der nächsten Hauswand */
function away(m: Model, q: P2): P2 | null {
  let b: P2 | null = null, bd = 1e9; for (const w of m.levels[m.ground].walls) { const s = Math.max(0, Math.min(w.len, (q[0] - w.wall.from[0]) * w.ux + (q[1] - w.wall.from[1]) * w.uy)), p = wallAt(w, s), d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd && d > 0.01) { bd = d; b = [(q[0] - p[0]) / d, (q[1] - p[1]) / d]; } } return b;
}

/* ---------- Terrassen einrichten ---------- */
/** n Name, t Typ, x/y im Grüppchen (Haus im Rücken), f Vierteldrehungen, s Größe, h Höhe, sky nur im Freien */
interface Piece { n: string; t: ItemType; x: number; y: number; f?: number; s?: P2; h?: number; sky?: boolean }
type Style = 'dining' | 'lounge' | 'sun';
const chair = (n: string, x: number, y: number, f: number): Piece => ({ n: 'stuhl' + n, t: 'garden_chair', x, y, f }), low = (x: number, y: number, s: P2): Piece => ({ n: 'beistelltisch', t: 'garden_table', x, y, s, h: 0.42 });
const GROUPS: Record<Style, Piece[][]> = {
  dining: [
    [{ n: 'tisch', t: 'garden_table', x: 0, y: 0, s: [1.5, 0.9] }, chair('1', -0.37, -0.78, 0), chair('2', 0.37, -0.78, 0), chair('3', -0.37, 0.78, 2), chair('4', 0.37, 0.78, 2)],
    [{ n: 'tisch', t: 'garden_table', x: 0, y: 0, s: [0.9, 0.9] }, chair('1', 0, -0.78, 0), chair('2', 0, 0.78, 2)],
    [{ n: 'bank', t: 'bench', x: 0, y: -0.3, f: 0 }, { n: 'tisch', t: 'garden_table', x: 0, y: 0.42, s: [0.9, 0.6], h: 0.74 }],
    [{ n: 'bank', t: 'bench', x: 0, y: 0, f: 0 }],
  ],
  lounge: [
    [{ n: 'sofa', t: 'garden_sofa', x: 0, y: -0.8, f: 0 }, low(0, 0.12, [0.8, 0.5]), chair('1', -1.1, 0.2, 3), chair('2', 1.1, 0.2, 1)],
    [{ n: 'sofa', t: 'garden_sofa', x: 0, y: -0.45, f: 0 }, low(0, 0.45, [0.8, 0.5])],
    [{ n: 'sofa', t: 'garden_sofa', x: 0, y: 0, f: 0 }],
  ],
  sun: [
    [{ n: 'liege1', t: 'lounger', x: -0.72, y: 0, f: 0 }, { n: 'liege2', t: 'lounger', x: 0.72, y: 0, f: 0 }, { n: 'schirm', t: 'parasol', x: 0, y: -0.7, sky: true }],
    [{ n: 'liege1', t: 'lounger', x: 0, y: 0, f: 0 }, low(0.68, -0.4, [0.4, 0.4])],
    [{ n: 'liege1', t: 'lounger', x: 0, y: 0, f: 0 }],
  ],
};
const EXTRA: Record<Style, { n: string; t: ItemType }[]> = {
  dining: [{ n: 'grill', t: 'grill' }, { n: 'kuebel1', t: 'planter' }, { n: 'kuebel2', t: 'planter' }], lounge: [{ n: 'feuerschale', t: 'fire_bowl' }, { n: 'kuebel1', t: 'planter' }, { n: 'kuebel2', t: 'planter' }], sun: [{ n: 'kuebel1', t: 'planter' }],
};
/** alle freien Zellen, die von k aus zu Fuß erreichbar sind */
function flood(m: Model, bad: Uint8Array, k0: number) { const seen = new Uint8Array(bad.length), q = [k0]; let n = 0; seen[k0] = 1; while (q.length) { const k = q.pop()!, i = k % m.nx; n++; for (const [o, ok] of [[1, i < m.nx - 1], [-1, i > 0], [m.nx, true], [-m.nx, true]] as const) { const j = k + o; if (ok && j >= 0 && j < bad.length && !bad[j] && !seen[j]) { seen[j] = 1; q.push(j); } } } return { seen, n }; }

export function furnish(m: Model): Extra[] {
  const h = m.house, g = m.levels[m.ground], out: Extra[] = [], list = h.outside.areas.map((a, i) => ({ a, i })).filter(({ a }) => a.type === 'terrace' && a.furnish !== 'none'); if (!list.length) return out;
  const ids = new Set([...h.levels.flatMap((l) => [l.id, ...l.rooms.map((r) => r.id), ...l.walls.map((w) => w.id), ...l.openings.map((o) => o.id), ...l.furniture.map((f) => f.id)]), ...h.outside.items.map((i) => i.id), ...h.stairs.map((s) => s.id), ...h.roofs.map((r) => r.id), ...h.values.map((v) => v.id)]);
  const used = g.blocked.slice(), start = (() => { let best = -1, bn = 0; const done = new Uint8Array(used.length); for (let k = 0; k < used.length; k++) if (!used[k] && !done[k]) { const f = flood(m, used, k); for (let i = 0; i < done.length; i++) if (f.seen[i]) done[i] = 1; if (f.n > bn) { bn = f.n; best = k; } } return best; })(); if (start < 0) return out;
  let reach = flood(m, used, start);
  const doors = g.walls.flatMap((w) => w.ops.filter((o) => OPENINGS[o.type].walk).map((o) => [wallAt(w, o.offset), wallAt(w, o.offset + o.width)] as const)), c = home(h);
  const a0 = (h.north * Math.PI) / 180, south: P2 = [-Math.sin(a0), Math.cos(a0)];
  list.forEach(({ a, i }, nth) => {
    const mine = h.outside.items.some((it) => PATIO.includes(it.type) && inPoly(a.outline, ...it.at)); if (mine && !a.furnish) return;
    const xs = a.outline.map((p) => p[0]), ys = a.outline.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), ok = new Uint8Array(used.length); let sx = 0, sy = 0, n = 0;
    const paths = h.outside.areas.filter((q) => q !== a && (q.type === 'path' || q.type === 'drive'));
    for (let k = 0; k < ok.length; k++) { const p = cellPos(m, k); if (p[0] < x0 || p[0] > x1 || p[1] < y0 || p[1] > y1 || used[k] || !inPoly(a.outline, ...p) || a.outline.some((q, j) => segDist(...p, q, a.outline[(j + 1) % a.outline.length]) < 0.06) || doors.some(([q, r]) => segDist(...p, q, r) < 0.95) || paths.some((q) => inPoly(q.outline, ...p))) continue; ok[k] = 1; sx += p[0]; sy += p[1]; n++; }
    if (n < 40) return; const mid: P2 = [sx / n, sy / n], back: P2 = away(m, mid) ?? [mid[0] - c[0], mid[1] - c[1]];
    const placed: Item[] = [], fits = (it: Item) => dots(itemRect(it)).every((p) => { const k = cellOf(m, ...p); return k >= 0 && ok[k]; });
    /** Bleibt mit diesen Stücken alles erreichbar, was es vorher war? Kleine Zwickel dürfen wegfallen. */
    const passable = (its: Item[]) => { const t = used.slice(); for (const it of its) for (const k of cells(m, itemRect(it), 0.15)) t[k] = 1; if (t[start]) return false; const f = flood(m, t, start); let lost = 0; for (let k = 0; k < t.length; k++) if (reach.seen[k] && !t[k] && !f.seen[k]) lost++; if (lost > 14) return false; if (its.some((it) => !seatFree(m, f.seen, it))) return false; for (let k = 0; k < t.length; k++) used[k] = t[k]; reach = f; return true; };
    const take = (its: Item[]) => { if (!passable(its)) return false; for (const it of its) for (const k of cells(m, itemRect(it), 0.05)) ok[k] = 0; placed.push(...its); return true; };
    const build = (g0: Piece[], at: P2, turn: number): Item[] | null => { const f = VEC[TURN[turn]], its: Item[] = []; for (const q of g0) { const p: P2 = [at[0] + f[1] * q.x + f[0] * q.y, at[1] - f[0] * q.x + f[1] * q.y], open = sky(h, ...p, m.ground); if (q.sky && !open) continue; const it = make(`terrasse${nth + 1}-${q.n}`, q.t, p, TURN[(turn + (q.f ?? 0)) % 4], q.s, q.h ?? (q.t === 'garden_table' && !open ? 0.74 : undefined)); if (!fits(it)) return null; its.push(it); } return its; };
    const group = (g0: Piece[], style: Style) => {
      const l: { its: Item[]; s: number }[] = [];
      for (let y = y0 + 0.2; y < y1; y += 0.2) for (let x = x0 + 0.2; x < x1; x += 0.2) for (let t = 0; t < 4; t++) { const its = build(g0, [x, y], t); if (!its) continue; const f = VEC[TURN[t]], d = Math.hypot(x - mid[0], y - mid[1]); l.push({ its, s: style === 'dining' && g0.length > 2 ? -d : f[0] * back[0] + f[1] * back[1] + (style === 'sun' ? 1.2 * (f[0] * south[0] + f[1] * south[1]) : 0) - ((x - mid[0]) * f[0] + (y - mid[1]) * f[1]) * 0.8 - d * 0.25 }); }
      l.sort((p, q) => q.s - p.s); for (let k = 0; k < Math.min(l.length, 200); k += k < 10 ? 1 : 12) if (take(l[k].its)) return true; return false;
    };
    const every: Style[] = ['dining', 'lounge', 'sun'], styles = a.furnish ? [a.furnish as Style] : [...every.slice(nth % 3), ...every.slice(0, nth % 3)]; let style: Style | null = null;
    for (let v = 0; v < 4 && !style; v++) for (const s of styles) if (GROUPS[s][v] && group(GROUPS[s][v], s)) { style = s; break; }
    if (!style) return;
    for (const e of EXTRA[style]) {
      const fire = e.t !== 'planter', l: { it: Item; s: number }[] = [];
      for (let y = y0 + 0.15; y < y1; y += 0.15) for (let x = x0 + 0.15; x < x1; x += 0.15) { const it = make(`terrasse${nth + 1}-${e.n}`, e.t, [x, y], TURN[TURN.map((s, k) => [k, VEC[s][0] * (mid[0] - x) + VEC[s][1] * (mid[1] - y)]).sort((p, q) => q[1] - p[1])[0][0]]); if (!fits(it)) continue; if (fire && (!sky(h, x, y, m.ground, 0.8) || wallDist(m, x, y) < 1.2 || placed.some((o) => rectDist(itemRect(o), x, y) < (e.t === 'grill' ? 0.75 : 0.7) || (o.height > 1.6 && rectDist(itemRect(o), x, y) < 1.3)))) continue; l.push({ it, s: Math.hypot(x - mid[0], y - mid[1]) - (fire ? wallDist(m, x, y) * -0.1 : 0) - (e.t === 'fire_bowl' ? 2 * Math.hypot(x - mid[0], y - mid[1]) : 0) + Math.min(2, ...placed.filter((o) => o.type === 'planter').map((o) => Math.hypot(o.at[0] - x, o.at[1] - y))) }); }
      l.sort((p, q) => q.s - p.s); for (let k = 0; k < Math.min(l.length, 40); k += 8) if (take([l[k].it])) break;
    }
    for (const it of placed) { const base = it.id; for (let k = 2; ids.has(it.id); k++) it.id = `${base}-${k}`; ids.add(it.id); out.push({ area: i, item: it }); }
  });
  return out;
}
function cells(m: Model, r: Rect, grow: number) { const c = corners({ ...r, hw: r.hw + grow, hd: r.hd + grow }), l: number[] = [], xs = c.map((p) => p[0]), ys = c.map((p) => p[1]); for (let y = Math.min(...ys); y <= Math.max(...ys) + CELL; y += CELL) for (let x = Math.min(...xs); x <= Math.max(...xs) + CELL; x += CELL) { const k = cellOf(m, x, y); if (k >= 0 && rectDist(r, ...cellPos(m, k)) < grow + 1e-6) l.push(k); } return l; }
/** kommt jemand nah genug heran, um es zu benutzen? */
function seatFree(m: Model, seen: Uint8Array, it: Item) { const n = 10, ci = cellOf(m, ...it.at); if (ci < 0) return false; for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const k = ci + j * m.nx + i; if (k >= 0 && k < seen.length && seen[k] && rectDist(itemRect(it), ...cellPos(m, k)) < 0.5) return true; } return false; }
/** Modell samt selbst aufgestellten Möbeln */
export function dress(m: Model): { model: Model; extra: Extra[] } { const extra = furnish(m); if (!extra.length) return { model: m, extra }; m.house.outside.items.push(...extra.map((e) => e.item)); return { model: buildModel(m.house), extra }; }
