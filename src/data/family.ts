/* Wer wohnt hier? Personen, Haustier und Spielecke aus der Einrichtung; ohne Verbindung eine erfundene Familie. */
import { E, type EntityKey } from '../entities';
import { config, type Kind, type Hair } from '../config/store';
import { mode } from '../state';

export const PEOPLE = ['me', 'p2', 'p3', 'p4', 'p5', 'p6'] as const satisfies readonly EntityKey[];
export interface Member { id: number; kind: Kind; hair: Hair }

export const isChild = (k: Kind) => k === 'boy' || k === 'girl';
const SAMPLE: [Kind, Hair][] = [['classic', 'brown'], ['woman', 'red'], ['boy', 'blond'], ['girl', 'brown']];
export const SAMPLE_NAMES = ['Alex', 'Robin', 'Ben', 'Mia'];

/** die erste Figur gibt es immer, weitere nur mit verknüpfter Person */
export function members(): Member[] {
  const people = config.options.people;
  const linked = PEOPLE.map((key, id) => ({ key, id, ...people[id] })).filter((p) => p.id === 0 || E[p.key]);
  if (mode === 'live' || linked.length > 1) return mode === 'past' ? linked.slice(0, 1) : linked;
  if (mode === 'past') return linked;
  return SAMPLE.map(([kind, hair], id) => (id ? { id, kind, hair } : { id, ...people[0] }));
}

export const testPet = { value: 'auto' };
const petChoice = () => (mode !== 'live' && testPet.value !== 'auto' ? testPet.value : config.options.pet);
export const hasCat = () => petChoice() !== 'dog';
export const hasDog = () => petChoice() !== 'cat';

export function playground(): boolean {
  const p = config.options.playground;
  return p === 'auto' ? members().some((m) => isChild(m.kind)) : p === 'on';
}
