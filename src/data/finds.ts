/* Sammelalbum: Fundstücke und Glühwürmchen, gespeichert im Browser */
import { L } from '../i18n';
export interface Treasure {
  id: string; icon: string; name: string;
  /** wann es auftauchen kann */
  when?: 'spring' | 'summer' | 'autumn' | 'winter' | 'rain' | 'night';
  where: string; colors: [string, string];
}

const treasure = (id: keyof typeof L.finds.names, icon: string, when: Treasure['when'], colors: [string, string]): Treasure =>
  ({ id, icon, when, colors, name: L.finds.names[id], where: L.finds.where[when ?? 'any'] });

export const TREASURES: Treasure[] = [
  treasure('clover', '🍀', 'spring', ['#4fbf5a', '#c8ff9a']),
  treasure('shell', '🐚', 'summer', ['#f4a8a0', '#fff0e0']),
  treasure('chestnut', '🌰', 'autumn', ['#8a4a2a', '#e0a060']),
  treasure('crystal', '❄️', 'winter', ['#8ad0ff', '#ffffff']),
  treasure('feather', '🪶', 'rain', ['#e07aff', '#8affd0']),
  treasure('stardust', '🌠', 'night', ['#ffe27a', '#ffffff']),
  treasure('key', '🗝️', undefined, ['#d8a83a', '#fff0a0']),
  treasure('marble', '🔮', undefined, ['#4a7ae0', '#c8e0ff']),
  treasure('coin', '🪙', undefined, ['#c89a40', '#ffe8a0']),
  treasure('button', '🔘', undefined, ['#e8486a', '#ffc0d0']),
];

export const PER_DAY = { treasures: 3, fireflies: 10 };

export interface Album { found: Record<string, number>; fireflies: number; day: string; today: { treasures: number; fireflies: number } }
const KEY = 'ipwFinds';
const today = () => new Date().toDateString();

export function album(): Album {
  const a: Album = { found: {}, fireflies: 0, day: today(), today: { treasures: 0, fireflies: 0 }, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  return a.day === today() ? a : { ...a, day: today(), today: { treasures: 0, fireflies: 0 } };
}

export function collect(id: string): Album {
  const a = album();
  if (id === 'firefly') { a.fireflies++; a.today.fireflies++; }
  else { a.found[id] = (a.found[id] || 0) + 1; a.today.treasures++; }
  localStorage.setItem(KEY, JSON.stringify(a));
  return a;
}
