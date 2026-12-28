/* Mehrere Personen im Haus: wer gerade gesteuert wird, wer wem ausweicht, wer welches Ding besetzt.
   Niemand läuft durch einen anderen hindurch: Wer im Weg steht, geht zur Seite. Wer beschäftigt ist, wird umrundet.
   Nur wenn es gar keinen Platz gibt (enger Flur, Sackgasse), quetscht man sich nach ein paar Sekunden vorbei. */
import { Acts, type Shared } from './acts';
import { Figure } from './figure';
import { gateOf, type Gate } from './comings';
import type { Life } from './life';
import { CELL, cellOf, cellPos, clearLine, findPath, nearestFree, type Model } from './model';
import type { House, P2 } from './spec';

/** so nah dürfen sich zwei Personen kommen */
export const NEAR = 0.36;
const AHEAD = 0.36, PATIENCE = 4;
export class Person {
  idle = 0; /** wie lange schon jemand im Weg steht */ stuck = 0; /** so lange noch vorbeiquetschen */ squeeze = 0;
  aside: { from: Person | null; goal: Figure['goal']; t: number; /** erst dann weitergehen */ until?: () => boolean } | null = null; off: { level: number; room: number } | null = null;
  /** nicht da: aus dem Haus */ gone = false; /** unterwegs von oder zur Grundstücksgrenze */ trip: 'in' | 'out' | null = null; /** wartet am Tor, bis dort Platz ist */ coming = false; /** 0 = noch nicht zu sehen */ fade = 1;
  constructor(public fig: Figure, public acts: Acts) {}
  /** lässt sich gerade steuern */ get here() { return !this.gone && this.trip !== 'out'; }
  /** gibt einen Rückweg auf, etwa weil der Nutzer etwas anderes will */
  forget() { this.aside = null; this.acts.waiting = false; }
}
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

export class Crew {
  people: Person[] = []; active = 0; squeezed = 0;
  /** fährt gerade ein Auto zwischen hier und dort? */ car: ((x: number, y: number, ax: number, ay: number) => boolean) | null = null; private door: Gate | null | undefined;
  /** beim Kommen und Gehen etwas sagen */ greet: (p: Person, what: 'in' | 'out') => void = () => {};
  constructor(public m: Model, public life: Life, looks: Pick<House['figure'], 'kind' | 'hair'>[] = [m.house.figure, ...m.house.family]) {
    const shared: Shared = { all: [], machines: new Map(), plugged: null, cable: null, victim: null };
    for (const look of looks) {
      const f = new Figure(m, look); if (this.people.length) { const p = this.flood(f.level, [f.x, f.y], (q) => this.people.every((o) => o.fig.level !== f.level || Math.hypot(o.fig.x - q[0], o.fig.y - q[1]) > 0.75), null); if (p) { [f.x, f.y] = p[p.length - 1]; f.z = f.floor(); } }
      const p = new Person(f, new Acts(m, f, life, shared)); p.acts.onCommand = () => p.forget(); this.people.push(p);
    }
  }
  get lead() { return this.people[this.active]; }
  /** steht jemand auf dem Boden im Weg? Wer sitzt, liegt, duscht oder auf der Treppe ist, zählt nicht. */
  body(p: Person) { return !p.gone && !p.fig.stair && !p.acts.away; }
  get gate() { return this.door === undefined ? (this.door = gateOf(this.m)) : this.door; }
  /** p verlässt das Haus: zur Tür, über den Weg und am Rand des Grundstücks ist sie weg */
  leave(p: Person, now = false) {
    p.coming = false; if (p.gone || (p.trip === 'out' && !now)) return; p.acts.stop(); p.acts.next = null; p.forget(); const g = this.gate, f = p.fig;
    if (now || !g || !f.goTo(this.m.ground, g.door)) { f.stop(); f.stair = null; p.gone = true; p.trip = null; return; }
    f.legs.push({ type: 'walk', level: this.m.ground, points: [...g.way].reverse() }); f.goal = { level: this.m.ground, at: g.edge }; p.trip = 'out'; this.greet(p, 'out');
  }
  arrive(p: Person, now = false) {
    if (!p.gone) { if (p.trip === 'out') { p.trip = 'in'; p.forget(); this.enter(p); } return; }
    if (!now && this.gate) { p.coming = true; return; }
    const f = p.fig, h = this.m.house.figure, lv = this.m.levels.findIndex((l) => l.level.id === h.level), q = this.flood(lv, h.at, (a) => this.clearOf(p, lv, a, 0.75), null, 9); f.stop(); f.stair = null; f.level = lv; [f.x, f.y] = q ? q[q.length - 1] : h.at; f.z = f.floor(); p.gone = p.coming = false; p.trip = null; p.fade = 1;
  }
  private clearOf(p: Person, level: number, a: P2, r: number) { return this.people.every((o) => o === p || o.gone || o.fig.level !== level || Math.hypot(o.fig.x - a[0], o.fig.y - a[1]) > r); }
  /** von draußen in den Flur, dort ist Platz neben allen anderen */
  private enter(p: Person) { const g = this.gate!, lv = this.m.ground, spot = g.hall ?? g.door, q = this.flood(lv, spot, (a) => this.clearOf(p, lv, a, 0.75), null); if (!p.fig.goTo(lv, q ? q[q.length - 1] : spot)) p.trip = null; }
  private travel(p: Person) {
    const f = p.fig, g = this.gate; if (p.coming && g && this.clearOf(p, this.m.ground, g.edge, 0.7)) {
      p.acts.stop(); p.forget(); p.gone = p.coming = false; f.stop(); f.stair = null; f.level = this.m.ground; [f.x, f.y] = g.door; this.enter(p); [f.x, f.y] = g.edge; f.z = 0; f.legs.unshift({ type: 'walk', level: this.m.ground, points: [...g.way] }); f.restart(); p.trip = 'in'; p.fade = 0; this.greet(p, 'in'); return; }
    if (!p.trip || !g) { p.fade = 1; return; } p.fade = f.level === this.m.ground && !f.stair ? Math.min(1, 0.12 + Math.hypot(f.x - g.edge[0], f.y - g.edge[1]) / 1.1) : 1;
    if (f.legs.length || f.stair || p.aside) return; if (p.trip === 'in') { p.trip = null; return; }
    if (Math.hypot(f.x - g.edge[0], f.y - g.edge[1]) < 0.45 || !f.goTo(this.m.ground, g.edge)) { f.stop(); p.gone = true; p.trip = null; }
  }
  /** dem Auto Platz machen */
  dodge(p: Person, safe: (q: P2) => boolean, until: () => boolean) {
    const f = p.fig; if (f.stair || p.aside?.until) return; const goal = p.aside?.goal ?? (f.legs.length ? f.goal : null); p.acts.stop(); p.forget(); const path = this.flood(f.level, [f.x, f.y], (q) => safe(q) && this.clearOf(p, f.level, q, 0.5), null, 6); if (!path || path.length < 2) return;
    p.aside = { from: null, goal, t: 0, until }; f.legs = [{ type: 'walk', level: f.level, points: path }]; f.restart(); p.acts.waiting = true;
  }
  /** von from aus die nächste freie Stelle suchen, die good erfüllt; Rückgabe ist der Weg dorthin */
  private flood(level: number, from: P2, good: (p: P2) => boolean, not: ((p: P2) => boolean) | null, max = 5): P2[] | null {
    const { m } = this, bl = m.levels[level].blocked, start = nearestFree(m, level, ...from, 0.5); if (!start) return null;
    const s = cellOf(m, ...start), prev = new Map<number, number>([[s, -1]]), q = [s], n = Math.ceil((max * max * 4) / CELL / CELL);
    for (let i = 0; i < q.length && i < n; i++) {
      const k = q[i], p = cellPos(m, k); if (good(p)) { const cells: P2[] = []; for (let c = k; c >= 0; c = prev.get(c)!) cells.push(cellPos(m, c)); cells.push(from); cells.reverse(); const out: P2[] = [cells[0]]; let a = 0; while (a < cells.length - 1) { let b = a + 1; while (b + 1 < cells.length && clearLine(m, level, cells[a], cells[b + 1]) && !(not && [0.25, 0.5, 0.75].some((t) => not([cells[a][0] + (cells[b + 1][0] - cells[a][0]) * t, cells[a][1] + (cells[b + 1][1] - cells[a][1]) * t])))) b++; out.push(cells[b]); a = b; } return out; }
      const x = k % m.nx, y = Math.floor(k / m.nx);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, b = y + dy, c = b * m.nx + a; if (a < 0 || b < 0 || a >= m.nx || b >= m.ny || bl[c] || prev.has(c) || (not && not(cellPos(m, c)))) continue; prev.set(c, k); q.push(c); }
    }
    return null;
  }
  /** die nächsten Meter des Wegs von p auf der Ebene level, dicht abgetastet */
  private route(p: Person, level: number, far = 4.5): P2[] {
    const f = p.fig, out: P2[] = []; let at: P2 = [f.x, f.y], left = far; if (f.level === level && !f.stair) out.push(at);
    f.legs.forEach((l, i) => {
      if (l.type === 'stair') { const s = this.m.stairs[l.index], lv = l.up ? s.to : s.from; if (lv === level) out.push(l.up ? s.head : s.foot); return; }
      if (l.level !== level) return; const pts = i ? l.points : f.rest(); if (i) at = pts[0];
      for (const q of pts) { const d = Math.hypot(q[0] - at[0], q[1] - at[1]), n = Math.ceil(d / 0.15); for (let k = 1; k <= n && left > 0; k++) { out.push([at[0] + ((q[0] - at[0]) * k) / n, at[1] + ((q[1] - at[1]) * k) / n]); left -= d / n; } at = q; }
    });
    return out;
  }
  /** p macht für o Platz und merkt sich, wohin er wollte */
  private yield(p: Person, o: Person, way: P2[]): boolean {
    const f = p.fig; if (p.aside || f.stair || p.acts.cur) return false; const others = this.people.filter((q) => q !== p && this.body(q) && q.fig.level === f.level), d0 = others.map((q) => dist(q.fig, f)), ends = this.m.stairs.flatMap((s) => [...(s.from === f.level ? [s.foot] : []), ...(s.to === f.level ? [s.head] : [])]);
    const free = (q: P2) => way.every((w) => Math.hypot(w[0] - q[0], w[1] - q[1]) > 0.5) && others.every((r) => Math.hypot(r.fig.x - q[0], r.fig.y - q[1]) > 0.5) && ends.every((w) => Math.hypot(w[0] - q[0], w[1] - q[1]) > 0.5);
    const path = this.flood(f.level, [f.x, f.y], free, (q) => others.some((r, i) => Math.hypot(r.fig.x - q[0], r.fig.y - q[1]) < Math.min(NEAR + 0.04, d0[i] - 0.02))); if (!path || path.length < 2) return false;
    p.aside = { from: o, goal: f.legs.length ? f.goal : null, t: 0 }; f.legs = [{ type: 'walk', level: f.level, points: path }]; f.restart(); p.acts.waiting = true; return true;
  }
  /** Weg um alle herum, die gerade beschäftigt sind */
  private around(p: Person): boolean {
    const f = p.fig, g = f.goal; if (!g || f.stair) return false; const shut: [Uint8Array, number][] = [];
    for (const o of this.people) if (o !== p && this.body(o) && o.acts.cur) { const bl = this.m.levels[o.fig.level].blocked, r = o.fig.level === f.level ? Math.min(0.44, dist(o.fig, f) - 0.08) : 0.44, n = Math.ceil(r / CELL); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const x = o.fig.x + i * CELL, y = o.fig.y + j * CELL, k = cellOf(this.m, x, y); if (k < 0 || bl[k]) continue; const c = cellPos(this.m, k); if (Math.hypot(c[0] - o.fig.x, c[1] - o.fig.y) < r) { bl[k] = 1; shut.push([bl as Uint8Array, k]); } } }
    const path = findPath(this.m, f.level, [f.x, f.y], g); for (const [b, k] of shut) b[k] = 0; if (!path) return false; f.legs = path; f.restart(); return true;
  }
  /** Darf p in diesem Augenblick weitergehen? */
  private clear(p: Person, key: P2 | null): boolean {
    const f = p.fig, on = f.legs[0]; let level = f.level, ax: number, ay: number;
    if (f.stair) { // kurz vor dem Ende: ist der Austritt frei?
      const s = this.m.stairs[f.stair.index], up = f.stair.auto > 0; if (!f.stair.auto || (up ? s.len - f.stair.s : f.stair.s) > 0.5) return true; level = up ? s.to : s.from; [ax, ay] = up ? s.head : s.foot;
      const o = this.people.find((q) => q !== p && this.body(q) && q.fig.level === level && Math.hypot(q.fig.x - ax, q.fig.y - ay) < NEAR + 0.08); if (!o) return true; if (!o.aside) this.yield(o, p, [[ax, ay], ...this.route(p, level)]); return false;
    }
    if (key) { ax = f.x + key[0] * AHEAD; ay = f.y + key[1] * AHEAD; } else {
      if (!on || on.type !== 'walk') return true;
      const nx = f.legs[1], way = this.route(p, f.level, AHEAD), q = way[way.length - 1]; ax = q[0]; ay = q[1];
      if (nx?.type === 'stair') { // kommt jemand auf der Treppe entgegen oder steht noch auf den ersten Stufen?
        const s = this.m.stairs[nx.index], end = nx.up ? s.foot : s.head; if (Math.hypot(end[0] - f.x, end[1] - f.y) < 1) for (const o of this.people) if (o !== p && !o.gone && o.fig.stair?.index === nx.index) { const t = o.fig.stair, gone = nx.up ? t.s : s.len - t.s; if (t.auto === (nx.up ? 1 : -1)) { if (gone < 0.7 && Math.hypot(end[0] - f.x, end[1] - f.y) < 0.15) return false; } else { if (t.auto) this.yield(p, o, [end, ...this.route(o, f.level)]); return !!p.aside; } } }
    }
    let ok = true;
    for (const o of this.people) {
      if (o === p || !this.body(o) || o.fig.level !== level) continue; const d = dist(o.fig, f), dn = Math.min(Math.hypot(o.fig.x - ax, o.fig.y - ay), Math.hypot(o.fig.x - (ax + f.x) / 2, o.fig.y - (ay + f.y) / 2)); if (dn >= NEAR + 0.05 || dn >= d - 0.005) continue;
      ok = false; const way = key ? [0, 0.3, 0.6, 0.9, 1.2, 1.5].map((t): P2 => [f.x + key[0] * t, f.y + key[1] * t]) : this.route(p, level);
      if (o.acts.cur) { if (!key && p.stuck < 0.05 && this.around(p)) return this.clear2(p); continue; }
      if (o.aside) continue; const walks = o.fig.legs.length > 0, same = walks && o.fig.dx * f.dx + o.fig.dy * f.dy > 0.5; if (walks && same) continue;
      const first = this.rank(p) < this.rank(o) || !walks || !!key; if (first ? !this.yield(o, p, way) : !this.yield(p, o, this.route(o, level))) { if (first) { if (!key) this.yield(p, o, [[o.fig.x, o.fig.y], ...this.route(o, level)]); } else this.yield(o, p, way); }
      if (p.aside) return this.clear2(p);
    }
    return ok;
  }
  /** nach einem neuen Weg: ist wenigstens der erste Schritt frei? */
  private clear2(p: Person) { const f = p.fig, way = this.route(p, f.level, AHEAD), q = way[way.length - 1]; return !q || this.people.every((o) => o === p || !this.body(o) || o.fig.level !== f.level || Math.hypot(o.fig.x - q[0], o.fig.y - q[1]) >= Math.min(NEAR, dist(o.fig, f) - 0.005)); }
  private rank(p: Person) { const i = this.people.indexOf(p); return i === this.active ? -1 : i; }

  update(dt: number, key: P2 | null, time: number) {
    if (!this.lead.here) key = null; if (key) this.lead.acts.stop();
    const many = this.people.length > 1;
    for (const p of this.people) {
      this.travel(p); if (p.gone) continue;
      const f = p.fig, k = p === this.lead ? key : null, moves = !!k || !!f.legs.length || !!f.stair?.auto;
      if (moves && this.car && !f.stair && f.level === this.m.ground) { const w = k ? null : this.route(p, f.level, AHEAD), q = k ? [f.x + k[0] * AHEAD, f.y + k[1] * AHEAD] : w![w!.length - 1]; if (q && this.car(f.x, f.y, q[0], q[1])) { f.moving = false; p.acts.update(dt, time); if (p.aside) this.back(p, dt); continue; } }
      if (many) {
        // zwei stehen ineinander, etwa beim Aufstehen vom Sofa: einer geht zur Seite
        if (!moves && !p.acts.cur && this.body(p)) { const o = this.people.find((q) => q !== p && this.body(q) && q.fig.level === f.level && dist(q.fig, f) < NEAR && (q.acts.cur || this.rank(q) < this.rank(p))); if (o && !p.aside) this.yield(p, o, this.route(o, f.level)); }
        p.squeeze = Math.max(0, p.squeeze - dt);
        if (moves && !p.squeeze && !this.clear(p, k)) { p.stuck += dt; f.moving = false; if (p.stuck > (k ? 0.8 : PATIENCE)) { p.stuck = 0; p.squeeze = 1.4; this.squeezed++; } p.acts.update(dt, time); continue; }
        p.stuck = Math.max(0, p.stuck - dt * 0.5);
      }
      f.update(dt, k); if (p.aside) this.back(p, dt); p.acts.update(dt, time);
    }
  }
  /** wer ausgewichen ist, geht weiter, sobald der andere vorbei ist */
  private back(p: Person, dt: number) {
    const a = p.aside!, f = p.fig; if (f.legs.length) return; if (a.until && !a.until()) return; if (!a.goal) { p.forget(); return; } a.t += dt;
    if (!a.from) { const g = a.goal; p.forget(); if (!f.goTo(g.level, g.at)) p.acts.next = null; return; } const o = a.from.fig;
    const gone = o.level !== f.level || (!o.stair && !o.legs.length && !o.moving && a.t > 0.6) || (dist(o, f) > 0.8 && o.dx * (o.x - f.x) + o.dy * (o.y - f.y) > 0) || a.t > 6; if (!gone) return;
    p.forget(); if (!f.goTo(a.goal.level, a.goal.at)) p.acts.next = null;
  }
}
