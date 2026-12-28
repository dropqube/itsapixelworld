/* Warnleuchte wie auf dem Dach der 2D-Version: Glaskuppel mit umlaufendem Licht in der Farbe der Warnung */
import { Frame, shade, type Mesh, type V3 } from './mesh';
import type { Item } from './spec';
import type { Atlas } from './art';
import { VEC } from './model';

/** flash sammelt Lichthöfe, die auch am Tag zu sehen sind */
export function dome(m: Mesh, it: Item, on: { color: string; level: number } | null, turn: number, flash: number[]) {
  const z = it.z + it.height - 0.28, f = new Frame(m, it.at[0], it.at[1], z); m.level = -1;
  // vier Glasfelder, die nacheinander hell werden: So sieht man das Licht umlaufen
  for (let i = 0; i < 4; i++) {
    const a = (i + 0.5) * (Math.PI / 2), k = on ? 0.55 + 0.75 * Math.max(0, Math.cos(turn - a), Math.cos(turn - a + Math.PI)) : 1, x = Math.cos(a) > 0 ? 0 : -0.14, y = Math.sin(a) > 0 ? 0 : -0.14, c = on ? shade(on.color, k) : '#5a6480';
    f.box(x, y, 0, 0.14, 0.14, 0.2, on ? { c, e: 1 } : { all: c, top: '#8b97b8' }); f.box(x * 0.7, y * 0.7, 0.2, 0.1, 0.1, 0.06, on ? { c: shade(on.color, Math.min(1.3, k * 1.15)), e: 1 } : '#8b97b8');
  }
  if (!on) return; const [r, g, b] = [1, 3, 5].map((i) => parseInt(on.color.slice(i, i + 2), 16) / 255), pulse = 0.65 + Math.abs(Math.cos(turn)) * 0.35;
  flash.push(it.at[0], it.at[1], z + 0.12, 34, r, g, b, 0.6 * pulse);
  for (const s of [0, Math.PI]) for (const [d, size, k] of [[0.45, 16, 0.55], [0.95, 22, 0.4], [1.6, 28, 0.25]]) flash.push(it.at[0] + Math.cos(turn + s) * d, it.at[1] + Math.sin(turn + s) * d, z + 0.12, size, r, g, b, k);
}
/** Tonne, die bald abgeholt wird: Platz in der Reihe, Tage bis dahin, Farbe */
export interface Due { i: number; days: number; color: string }
/** Stelle über der i-ten Tonne */
export function binTop(a: Atlas, it: Item, i: number, time: number): V3 {
  const n = a.counted ? a.bins.length : Math.max(1, Math.round(it.size[0] / 0.6)), s = Math.min(it.size[0] / n, 0.72), x = -(s * n) / 2 + (Math.min(i, n - 1) + 0.5) * s, v = VEC[it.facing];
  return [it.at[0] + v[1] * x, it.at[1] - v[0] * x, it.z + it.height + 0.12 + Math.abs(Math.sin(time * 3)) * 0.22];
}
