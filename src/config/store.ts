/* Die Einrichtung: gemerkt im Browser und im Home-Assistant-Benutzer (frontend/user_data) */
import { BIN_KINDS, setBinKinds, type BinKind } from '../bins';
import { applyEntities } from '../entities';

export const STORAGE_KEY = 'ipwConfig';
export const USER_DATA_KEY = 'itsapixelworld';

export const KINDS = ['classic', 'man', 'woman', 'boy', 'girl'] as const;
export type Kind = (typeof KINDS)[number];
export const HAIRS = ['brown', 'black', 'blond', 'red', 'grey'] as const;
export type Hair = (typeof HAIRS)[number];
export const PETS = ['cat', 'dog', 'both'] as const;
export const PLAYGROUND = ['auto', 'on', 'off'] as const;
export interface Look { kind: Kind; hair: Hair }

export interface Options {
  /** 'auto' oder Kürzel einer Sprachdatei */
  language: string;
  carName: string;
  priceImport: number;
  priceExport: number;
  invertGrid: boolean;
  invertBattery: boolean;
  /** selbst gewählte Tonnenart je Kalendereintrag */
  binKinds: Record<string, BinKind>;
  /** Figur und Haarfarbe je Person, Reihenfolge wie me, p2 … p6 */
  people: Look[];
  pet: (typeof PETS)[number];
  playground: (typeof PLAYGROUND)[number];
  showNames: boolean;
}
export interface Config { version: 1; entities: Record<string, string>; options: Options }

const defaults = (): Options => ({ language: 'auto', carName: '', priceImport: 0.3, priceExport: 0.08, invertGrid: false, invertBattery: false, binKinds: {},
  people: (['classic', 'woman', 'boy', 'girl', 'man', 'woman'] as Kind[]).map((kind) => ({ kind, hair: 'brown' })), pet: 'cat', playground: 'auto', showNames: false });
export const emptyConfig = (): Config => ({ version: 1, entities: {}, options: defaults() });

const ENTITY_ID = /^[a-z0-9_]+\.[a-z0-9_]+$/;

/** nur übernehmen, was wirklich nach Einrichtung aussieht (Importdateien sind fremde Daten) */
export function sanitize(raw: unknown): Config | null {
  const r = raw as Partial<Config> | null;
  if (!r || typeof r !== 'object' || r.version !== 1 || !r.entities || typeof r.entities !== 'object') return null;
  const config = emptyConfig();
  for (const [key, id] of Object.entries(r.entities))
    if (/^\w+$/.test(key) && typeof id === 'string' && ENTITY_ID.test(id)) config.entities[key] = id;
  const o = (r.options || {}) as Partial<Options>, target = config.options;
  if (typeof o.language === 'string' && /^(auto|[a-z]{2,3}(-[A-Za-z0-9]{2,8})?)$/.test(o.language)) target.language = o.language;
  if (typeof o.carName === 'string') target.carName = o.carName.slice(0, 40);
  for (const k of ['priceImport', 'priceExport'] as const) if (typeof o[k] === 'number' && o[k]! >= 0 && o[k]! < 1000) target[k] = o[k]!;
  for (const k of ['invertGrid', 'invertBattery', 'showNames'] as const) if (typeof o[k] === 'boolean') target[k] = o[k]!;
  for (const [name, kind] of Object.entries(o.binKinds && typeof o.binKinds === 'object' ? o.binKinds : {}).slice(0, 40))
    if (name.length <= 100 && name !== '__proto__' && BIN_KINDS.includes(kind as BinKind)) target.binKinds[name] = kind as BinKind;
  if (Array.isArray(o.people)) o.people.slice(0, target.people.length).forEach((p, i) => {
    if (KINDS.includes(p?.kind)) target.people[i].kind = p.kind;
    if (HAIRS.includes(p?.hair)) target.people[i].hair = p.hair;
  });
  if (PETS.includes(o.pet!)) target.pet = o.pet!;
  if (PLAYGROUND.includes(o.playground!)) target.playground = o.playground!;
  return config;
}

function cached(): Config {
  try {
    return sanitize(JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')) ?? emptyConfig();
  } catch {
    return emptyConfig();
  }
}

export let config: Config = typeof localStorage === 'undefined' ? emptyConfig() : cached();
/** zählt hoch, damit die Szene weiß, wann sie neu gezeichnet werden muss */
export let revision = 0;
applyEntities(config.entities);
setBinKinds(config.options.binKinds);

export function setConfig(next: Config) {
  config = next;
  revision++;
  applyEntities(next.entities);
  setBinKinds(next.options.binKinds);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
}

export const isConfigured = () => Object.keys(config.entities).length > 0;

/** Angaben, die Home Assistant zum Standort liefert – werden nicht gespeichert */
export const site = { latitude: 50, currency: 'EUR' };
