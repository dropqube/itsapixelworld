/* Das Auto fährt weg und kommt heim. Der Weg vom Stellplatz zum Grundstücksrand entsteht aus der Hausdatei:
   gesucht wird mit echtem Wendekreis, bevorzugt über die Einfahrt, nie durch Wände, Pfosten, Bäume, Beete oder Teiche. */
import { CELL, blockRect, cellOf, inPlot, itemRect, partRect, playRects, porch, posts, rectDist, solidParts, inPoly, isFlat, isMounted, type Model, type Rect } from './model';
import type { Item, P2 } from './spec';

/** x, y, Blickrichtung (Winkel, 0 = nach +x), Fahrtrichtung */
export interface Pose { x: number; y: number; a: number; gear: 1 | -1 }
export interface Route { car: Item; /** alle 50 cm eine Stellung, vom Stellplatz bis hinter den Rand */ poses: Pose[]; length: number }
const STEP = 0.5, TURNS = 48, DA = (Math.PI * 2) / TURNS, GRID = 0.3, OUT = 4.5, FAST = 3.4;

/** Das Auto der Familie: das mit einem Schild, sonst das erste */
export function mainCar(m: Model): Item | null { const h = m.house, l = [...h.outside.items, ...m.levels[m.ground].level.furniture].filter((i) => i.type === 'car'); return l.find((c) => h.values.some((v) => v.at === c.id)) ?? l[0] ?? null; }
const VIEW: Record<Item['facing'], number> = { right: 0, bottom: 1, left: 2, top: 3 };
/** Umriss des Autos in einer Stellung */
export const carRect = (c: Item, p: { x: number; y: number; a: number }): Rect => ({ cx: p.x, cy: p.y, ux: Math.sin(p.a), uy: -Math.cos(p.a), hw: c.size[0] / 2, hd: c.size[1] / 2 });

/** was einem Auto im Weg ist, ohne den Abstand, den Personen brauchen */
function obstacles(m: Model, car: Item): Uint8Array {
  const o = new Uint8Array(m.nx * m.ny), lv = m.levels[m.ground], h = m.house;
  for (const w of lv.walls) for (const p of solidParts(w, (q) => q.type === 'garage_door')) blockRect(m, o, partRect(w, p), 0.04);
  for (const it of [...lv.level.furniture, ...h.outside.items]) {
    if (it.id === car.id || isFlat(it) || isMounted(it)) continue;
    for (const r of it.type === 'carport' ? posts(it) : it.type === 'play_tower' ? playRects(it) : [itemRect(it)]) blockRect(m, o, r, 0.04);
  }
  for (const r of h.roofs) if (r.porch) porch(r).posts.forEach((q) => blockRect(m, o, q, 0.04));
  for (const s of m.stairs) if (s.from === m.ground || s.to === m.ground) s.treads.forEach((t) => blockRect(m, o, t, 0));
  for (const a of h.outside.areas) if (a.type === 'water' || a.type === 'bed' || a.type === 'sand') for (let k = 0; k < o.length; k++) if (!o[k] && inPoly(a.outline, m.x0 + ((k % m.nx) + 0.5) * CELL, m.y0 + (Math.floor(k / m.nx) + 0.5) * CELL)) o[k] = 1;
  return o;
}

/** Wie viele Rasterfelder teilt sich das geparkte Auto mit Wänden, Pfosten und Gegenständen? */
export function overlap(m: Model, car: Item): number {
  const o = obstacles(m, car), mine = new Uint8Array(m.nx * m.ny); blockRect(m, mine, carRect(car, { x: car.at[0], y: car.at[1], a: VIEW[car.facing] * Math.PI / 2 }), 0, 1); let n = 0; for (let k = 0; k < o.length; k++) if (o[k] === 1 && mine[k] === 1) n++; return n;
}
/** kürzester fahrbarer Weg hinaus. null = das Auto ist zugebaut */
export function findRoute(m: Model, car: Item): Route | null {
  const solid = obstacles(m, car), h = m.house, [px, py, pw, pd] = h.plot, hw = car.size[0] / 2, hd = car.size[1] / 2, a0 = (VIEW[car.facing] * TURNS) / 4;
  // Rand und Mitte des Autos abtasten; was schon am Stellplatz überlappt (Kübel unter der Stoßstange), zählt nicht
  const probe: P2[] = []; for (let i = 0; i <= 10; i++) for (let j = 0; j <= 20; j++) if (i % 10 === 0 || j % 20 === 0 || (i % 5 === 0 && j % 5 === 0)) probe.push([(-1 + i / 5) * (hw + 0.03), (-1 + j / 10) * (hd + 0.03)]);
  const cos = Array.from({ length: TURNS }, (_, i) => Math.cos(i * DA)), sin = Array.from({ length: TURNS }, (_, i) => Math.sin(i * DA));
  const touches = (x: number, y: number, t: number, f: (k: number) => boolean) => probe.some(([u, v]) => { const k = cellOf(m, x + u * sin[t] + v * cos[t], y - u * cos[t] + v * sin[t]); return k >= 0 && f(k); });
  touches(car.at[0], car.at[1], a0, (k) => { solid[k] = 0; return false; }); const base = carRect(car, { x: car.at[0], y: car.at[1], a: a0 * DA }); blockRect(m, solid, base, 0.03, 0);
  const kind = new Float32Array(m.nx * m.ny).fill(2.6);
  for (const a of h.outside.areas) { const c = a.type === 'drive' ? 1 : a.type === 'path' || a.type === 'terrace' ? 1.7 : 0; if (c) for (let k = 0; k < kind.length; k++) if (kind[k] > c && inPoly(a.outline, m.x0 + ((k % m.nx) + 0.5) * CELL, m.y0 + (Math.floor(k / m.nx) + 0.5) * CELL)) kind[k] = c; }
  const cost = (x: number, y: number, t: number) => { let s = 0; for (const v of [-0.8, 0, 0.8]) for (const u of [-0.7, 0.7]) { const k = cellOf(m, x + u * hw * sin[t] + v * hd * cos[t], y - u * hw * cos[t] + v * hd * sin[t]); s += k < 0 ? 1 : kind[k]; } return s / 6; };
  const left = (x: number, y: number) => Math.max(0, Math.min(x - px, y - py, px + pw - x, py + pd - y));
  // A* über Ort, Richtung und Gang
  const GX = Math.ceil(pw / GRID) + 2, GY = Math.ceil(pd / GRID) + 2, id = (x: number, y: number, t: number, g: number) => (((Math.floor((y - py) / GRID) + 1) * GX + Math.floor((x - px) / GRID) + 1) * TURNS + t) * 2 + (g > 0 ? 1 : 0);
  const size = GX * GY * TURNS * 2, dist = new Float32Array(size).fill(Infinity);
  interface Node { x: number; y: number; t: number; g: number; c: number; f: number; from: Node | null }
  const heap: Node[] = [], push = (n: Node) => { let i = heap.length; heap.push(n); while (i) { const p = (i - 1) >> 1; if (heap[p].f <= n.f) break; heap[i] = heap[p]; i = p; } heap[i] = n; };
  const pop = () => { const top = heap[0], l = heap.pop()!, n = heap.length; if (n) { let i = 0; for (;;) { let j = i * 2 + 1; if (j >= n) break; if (j + 1 < n && heap[j + 1].f < heap[j].f) j++; if (heap[j].f >= l.f) break; heap[i] = heap[j]; i = j; } heap[i] = l; } return top; };
  for (const g of [1, -1]) push({ x: car.at[0], y: car.at[1], t: a0, g, c: 0, f: left(...car.at), from: null });
  let end: Node | null = null;
  for (let n = 0; heap.length && n < 160000; n++) {
    const q = pop(); if (!inPlot(h, q.x, q.y)) { end = q; break; }
    if (q.from && q.c > dist[id(q.x, q.y, q.t, q.g)] + 1e-4) continue;
    for (const g of [1, -1]) for (const s of [0, 1, -1]) {
      const t = (q.t + s * g + TURNS) % TURNS, mid = (q.t + (s * g) / 2) * DA, x = q.x + Math.cos(mid) * STEP * g, y = q.y + Math.sin(mid) * STEP * g;
      if (touches(x, y, t, (k) => solid[k] === 1)) continue;
      if (!inPlot(h, x, y)) { // quer hinaus, nicht am Rand entlang
        const nx = x < px ? -1 : x > px + pw ? 1 : 0, ny = y < py ? -1 : y > py + pd ? 1 : 0; if ((cos[t] * nx + sin[t] * ny) * g < 0.8) continue; }
      const c = q.c + STEP * cost(x, y, t) + (s ? 0.12 : 0) + (g !== q.g && q.from ? 3 : 0), k = id(x, y, t, g); if (k < 0 || k >= size || c >= dist[k] - 1e-6) continue;
      dist[k] = c; push({ x, y, t, g, c, f: c + left(x, y), from: q });
    }
  }
  if (!end) return null; const poses: Pose[] = []; let turn = 0, last = end.t;
  for (let q: Node | null = end; q; q = q.from) { let d = q.t - last; if (d > TURNS / 2) d -= TURNS; if (d < -TURNS / 2) d += TURNS; turn += d; last = q.t; poses.push({ x: q.x, y: q.y, a: (end.t + turn) * DA, gear: q.g as 1 | -1 }); }
  poses.reverse(); poses[0].gear = poses[1]?.gear ?? 1; const e = poses[poses.length - 1]; for (let s = STEP; s <= OUT; s += STEP) poses.push({ ...e, x: e.x + Math.cos(e.a) * s * e.gear, y: e.y + Math.sin(e.a) * s * e.gear });
  return { car, poses, length: (poses.length - 1) * STEP };
}
/** Fläche, über die das Auto rollt: Dort sitzen keine Tiere, wachsen keine Blumen und gräbt kein Maulwurf */
export function laneOf(m: Model, r: Route | null): Uint8Array { const l = new Uint8Array(m.nx * m.ny); if (r) for (const p of r.poses) blockRect(m, l, carRect(r.car, p), 0.3); return l; }

/** Wo das Auto gerade ist. s = Meter vom Stellplatz entfernt, auf dem Weg gemessen */
export class Drive {
  s = 0; private v = 0; /** wohin es soll */ home = true; private wait = 0; /** Hupen, wenn jemand trödelt */ honk: () => void = () => {};
  constructor(public m: Model, public car: Item, public route: Route | null) {}
  get parked() { return this.s <= 0; } get gone() { return this.s >= this.end; } get moving() { return this.home ? !this.parked : !this.gone; }
  private get end() { return this.route?.length ?? 1; }
  at(s: number): Pose { const p = this.route!.poses, i = Math.max(0, Math.min(p.length - 2, Math.floor(s / STEP))), u = Math.max(0, Math.min(1, s / STEP - i)), a = p[i], b = p[i + 1]; return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, a: a.a + (b.a - a.a) * u, gear: b.gear }; }
  pose(): Pose | null { return this.route && !this.gone && !this.parked ? this.at(this.s) : null; }
  /** Ausblenden am Grundstücksrand */
  get fade() { return this.route ? Math.min(1, (this.end - this.s) / (OUT * 0.8)) : 1 - this.s; }
  /** rollt es rückwärts? */ get back() { const p = this.pose(); return !!p && (p.gear > 0) === this.home; }
  jump(home: boolean) { this.home = home; this.s = home ? 0 : this.end; this.v = 0; }
  /** alle Stellungen auf den nächsten Metern */
  ahead(far: number): Pose[] { if (!this.route || !this.moving) return []; const out: Pose[] = [], d = this.home ? -1 : 1; for (let t = 0; t <= far; t += 0.4) { const s = this.s + d * t; if (s < 0 || s > this.end) break; out.push(this.at(s)); } return out; }
  /** Ist dieser Punkt auf den nächsten Metern im Weg? */
  hits(x: number, y: number, far: number, room: number) { return this.ahead(far).some((p) => rectDist(carRect(this.car, p), x, y) < room); }
  update(dt: number, blocked: boolean) {
    if (!this.moving) { this.v = 0; this.wait = 0; return; } const d = this.home ? -1 : 1;
    if (!this.route) { this.s = Math.max(0, Math.min(1, this.s + d * dt * 1.2)); return; } // zugebaut: es löst sich auf
    if (blocked) { this.v = Math.max(0, this.v - dt * 9); this.wait += dt; if (this.wait > 2.5) { this.wait = -4; this.honk(); } } else {
      this.wait = Math.max(0, this.wait); let stop = this.home ? this.s : 1e9; const g = this.at(this.s).gear; for (let t = 0.5; t < 6; t += 0.5) { const s = this.s + d * t; if (s < 0 || s > this.end) break; if (this.at(s).gear !== g) { stop = Math.min(stop, t); break; } }
      this.v = Math.min(this.v + dt * 1.9, FAST, Math.sqrt(2 * 1.5 * stop) + 0.22); }
    this.s = Math.max(0, Math.min(this.end, this.s + d * this.v * dt));
  }
}
