import { innerPoint, roomAt } from './model';
import type { House, Item, P2 } from './spec';
/* Lampen: welche Leuchte im Haus gehört zu welcher Entität?
   Reihenfolge: eigene Angabe in der Hausdatei, dann die beiden Lampen der 2D-Einrichtung an der Stelle, die am besten passt. */
export const LAMPS = ['wall_lamp', 'lantern', 'floor_lamp', 'nightstand'] as const;
export const isLamp = (i: Item) => (LAMPS as readonly string[]).includes(i.type);
export const LAMP_ID = /^(light|switch|input_boolean|group)\.[a-z0-9_]+$/;
/** at: Mitte des Raums bzw. der Lampe, room: Deckenlicht */
export interface Lamp { id: string; name: string; level: number; at: P2; room: boolean; item?: Item; entity?: string; from2d?: boolean }

/** alle schaltbaren Lichter des Hauses. two: Entitäten der 2D-Einrichtung */
export function lampsOf(h: House, two: Record<string, string> = {}, nameOf: (t: Item) => string = (t) => t.type): Lamp[] {
  const ground = Math.max(0, h.levels.reduce((b, l, i) => (Math.abs(l.elevation) < Math.abs(h.levels[b].elevation) ? i : b), 0)), out: Lamp[] = [];
  h.levels.forEach((l, level) => {
    for (const r of l.rooms) if (r.light && !r.open) out.push({ id: r.id, name: r.name, level, at: innerPoint(r.outline), room: true, entity: r.entity });
    for (const i of l.furniture) if (isLamp(i)) { const r = l.rooms[roomAt(l, ...i.at)]; out.push({ id: i.id, name: `${nameOf(i)}${r ? ` (${r.name})` : ''}`, level, at: i.at, room: false, item: i, entity: i.entity }); }
  });
  for (const i of h.outside.items) if (isLamp(i)) out.push({ id: i.id, name: nameOf(i), level: ground, at: i.at, room: false, item: i, entity: i.entity });
  const give = (id: string | undefined, l: Lamp | undefined) => { if (id && LAMP_ID.test(id) && l && !out.some((q) => q.entity === id)) { l.entity = id; l.from2d = true; } };
  // „Lampe Garderobe“: Deckenlicht dort, wo die Garderobe steht, sonst im Flur
  const base = h.levels[ground], coat = base.furniture.find((i) => i.type === 'coat_rack'), hall = (coat && base.rooms[roomAt(base, ...coat.at)]) ?? base.rooms.find((r) => r.use === 'hall');
  give(two.lampWardrobe, out.find((l) => l.room && l.id === hall?.id && !l.entity));
  // „Lampe oder Steckdose an der Tür“: die Leuchte, die der Haustür am nächsten ist
  const door = h.levels.flatMap((l) => l.openings.filter((o) => o.type === 'entrance').map((o) => { const w = l.walls.find((q) => q.id === o.wall)!, k = (o.offset + o.width / 2) / (Math.hypot(w.to[0] - w.from[0], w.to[1] - w.from[1]) || 1); return [w.from[0] + (w.to[0] - w.from[0]) * k, w.from[1] + (w.to[1] - w.from[1]) * k] as P2; }))[0];
  if (door) give(two.lampSocket, out.filter((l) => !l.room && l.level === ground && !l.entity).sort((a, b) => Math.hypot(a.at[0] - door[0], a.at[1] - door[1]) - Math.hypot(b.at[0] - door[0], b.at[1] - door[1]))[0]);
  return out;
}
