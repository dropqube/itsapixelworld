/* Die Figur: läuft per Klick (Wegsuche) oder Tastatur, geht Treppen */
import { free, findPath, nearestFree, type Leg, type Model } from './model';
import type { Atlas } from './art';
import type { Outfit } from './aus2d/characters';
import type { Mesh } from './mesh';
import type { House, P2 } from './spec';

const SPEED = 2.1, STAIR_SPEED = 1.5;
export class Figure {
  level: number; x: number; y: number; z: number;
  moving = false; dist = 0; dx = 0; dy = 1;
  legs: Leg[] = []; private point = 1; private s = 0;
  stair: { index: number; s: number; auto: 0 | 1 | -1 } | null = null;
  target: P2 | null = null; /** wohin die Reise geht */ goal: { level: number; at: P2 } | null = null;
  constructor(public m: Model, public look: Pick<House['figure'], 'kind' | 'hair'> = m.house.figure) {
    const f = m.house.figure; this.level = m.levels.findIndex((l) => l.level.id === f.level); [this.x, this.y] = f.at; this.z = this.floor();
  }
  floor() { const lv = this.m.levels[this.level]; const out = this.level === this.m.ground && lv.level.rooms.every((_, i) => i !== this.room()); return out ? 0 : lv.level.elevation; }
  room() { const m = this.m, i = Math.floor((this.x - m.x0) / 0.1), j = Math.floor((this.y - m.y0) / 0.1); return i < 0 || j < 0 || i >= m.nx || j >= m.ny ? -1 : m.levels[this.level].room[j * m.nx + i]; }
  /** die Punkte, die auf dem laufenden Wegstück noch kommen */
  rest(): P2[] { const l = this.legs[0]; return l?.type === 'walk' ? l.points.slice(this.point) : []; }
  restart() { this.point = 1; }
  goTo(level: number, at: P2): boolean {
    if (this.stair) { // auf der Treppe: erst in die passende Richtung zu Ende gehen
      const st = this.m.stairs[this.stair.index], up = level >= st.to; const end = up ? st.head : st.foot, lv = up ? st.to : st.from, start = nearestFree(this.m, lv, ...end, 0.45);
      if (!start) return false; const rest = findPath(this.m, lv, start, { level, at }); if (!rest) return false;
      this.legs = [{ type: 'stair', index: this.stair.index, up }, ...rest]; this.stair.auto = up ? 1 : -1; this.target = at; this.point = 1; this.goal = { level, at }; return true;
    }
    const p = findPath(this.m, this.level, [this.x, this.y], { level, at });
    if (!p) return false;
    this.legs = p; this.point = 1; this.target = at; this.goal = { level, at }; return true;
  }
  stop() { this.legs = []; this.target = null; if (this.stair) this.stair.auto = 0; }
  private enter(index: number, up: boolean, auto: boolean) { const st = this.m.stairs[index]; this.stair = { index, s: up ? 0 : st.len, auto: auto ? (up ? 1 : -1) : 0 }; }
  private leave(up: boolean) {
    const st = this.m.stairs[this.stair!.index], lv = up ? st.to : st.from, p = nearestFree(this.m, lv, ...(up ? st.head : st.foot), 0.45);
    this.level = lv; this.stair = null; if (p && !this.legs.length) [this.x, this.y] = p; this.z = this.m.levels[lv].level.elevation;
  }
  /** key = gewünschte Richtung in der Welt, null = keine Taste */
  update(dt: number, key: P2 | null) {
    const x = this.x, y = this.y; this.moving = false;
    if (key) { this.stop(); this.byKey(dt, key); } else if (this.legs.length || this.stair?.auto) this.byPath(dt);
    const mx = this.x - x, my = this.y - y, d = Math.hypot(mx, my);
    if (d > 1e-5) { this.moving = true; this.dist += d; const q = Math.min(1, dt * 14); this.dx += (mx / d - this.dx) * q; this.dy += (my / d - this.dy) * q; }
    if (!this.stair) { const f = this.floor(); this.z += (f - this.z) * Math.min(1, dt * 14); if (Math.abs(f - this.z) < 0.01) this.z = f; }
  }
  private onStair(ds: number) {
    const st = this.m.stairs[this.stair!.index]; this.stair!.s += ds;
    if (this.stair!.s <= 0 && ds < 0) { this.leave(false); return true; }
    if (this.stair!.s >= st.len && ds > 0) { this.leave(true); return true; }
    const p = st.at(this.stair!.s); this.x = p.x; this.y = p.y; this.z = p.z; return false;
  }
  private byKey(dt: number, k: P2) {
    if (this.stair) {
      const st = this.m.stairs[this.stair.index], along = (s: number) => { const p = st.at(Math.max(0, Math.min(st.len, s))); return k[0] * p.ux + k[1] * p.uy; }; let dot = along(this.stair.s);
      // kurz vor der Ecke eines Podests zählt schon die Richtung des nächsten Stücks, sonst bliebe sie dort hängen
      if (Math.abs(dot) <= 0.15) for (let d = 0.05; d <= 0.5; d += 0.05) { if (along(this.stair.s + d) > 0.5) { dot = 1; break; } if (along(this.stair.s - d) < -0.5) { dot = -1; break; } }
      if (Math.abs(dot) > 0.15) this.onStair(Math.sign(dot) * STAIR_SPEED * dt); return;
    }
    // auf eine Treppe zulaufen heißt: hinaufgehen. Bei seitlichem Antritt zählt die Richtung zur ersten Stufe.
    const toward = (at: P2, end: P2, ux: number, uy: number, side: boolean) => { const x = end[0] - at[0], y = end[1] - at[1], l = Math.hypot(x, y) || 1; return Math.max(k[0] * ux + k[1] * uy, side ? (k[0] * x + k[1] * y) / l : -1); };
    for (let i = 0; i < this.m.stairs.length; i++) {
      const s = this.m.stairs[i], a = s.at(0), b = s.at(s.len);
      if (s.from === this.level && Math.hypot(this.x - s.foot[0], this.y - s.foot[1]) < 0.5 && toward(s.foot, s.stair.path[0], a.ux, a.uy, s.side[0]) > 0.6) return this.enter(i, true, false);
      if (s.to === this.level && Math.hypot(this.x - s.head[0], this.y - s.head[1]) < 0.5 && toward(s.head, s.stair.path[s.stair.path.length - 1], -b.ux, -b.uy, s.side[1]) > 0.6) return this.enter(i, false, false);
    }
    const d = SPEED * dt, ok = (dx: number, dy: number) => free(this.m, this.level, this.x + dx, this.y + dy);
    for (const a of [0, 0.4, -0.4, 0.8, -0.8, 1.15, -1.15]) { // an Wänden entlanggleiten
      const c = Math.cos(a), s = Math.sin(a), dx = (k[0] * c - k[1] * s) * d * c, dy = (k[0] * s + k[1] * c) * d * c;
      if (ok(dx, dy)) { this.x += dx; this.y += dy; return; }
    }
  }
  private byPath(dt: number) {
    if (this.stair) { if (this.stair.auto && this.onStair(this.stair.auto * STAIR_SPEED * dt)) { this.legs.shift(); this.point = 1; const n = this.legs[0]; if (n?.type === 'walk') n.points[0] = [this.x, this.y]; } return; }
    let left = SPEED * dt;
    while (left > 0 && this.legs.length) {
      const leg = this.legs[0];
      if (leg.type === 'stair') { this.enter(leg.index, leg.up, true); return; }
      const p = leg.points[this.point];
      if (!p) { this.legs.shift(); this.point = 1; if (!this.legs.length) this.target = null; continue; }
      const dx = p[0] - this.x, dy = p[1] - this.y, d = Math.hypot(dx, dy);
      if (d <= left) { this.x = p[0]; this.y = p[1]; left -= d; this.point++; } else { this.x += (dx / d) * left; this.y += (dy / d) * left; left = 0; }
    }
  }
  /** Bild passend zur Laufrichtung auf dem Schirm */
  draw(mesh: Mesh, atlas: Atlas, c: number, s: number, time: number, outfit: Outfit = 'mild', shades = false) {
    const rx = this.dx * c + this.dy * s, ry = -this.dx * s + this.dy * c, away = ry < -0.25;
    const pose = this.moving ? 2 + (Math.floor(this.dist / 0.36) % 4) : time % 4.2 < 0.14 ? 1 : 0;
    mesh.level = this.level; mesh.sprite([this.x, this.y, this.z], atlas.figure(this.look, pose, away, outfit, shades), rx < 0, 0.16);
  }
}
