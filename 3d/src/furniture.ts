/* Möbel, Geräte und Gartenobjekte aus Quadern und Bildtafeln. Alles selbst gebaut.
   Koordinaten im Möbel: x von -w/2 bis w/2, y von -d/2 (Rückseite) bis d/2 (Vorderseite), z ab Boden. */
import { ITEMS, type Item } from './spec';
import { VEC } from './model';
import { Frame, PX, PZ, shade, type Mat, type Mesh } from './mesh';
import type { Atlas } from './art';
import type { BinKind } from './aus2d/bins';
import { car } from './car';
import { vehicle } from './vehicle';
import { art } from './sprites';
import { slab, tower } from './play';

export interface Env { atlas: Atlas; soc: number; seed: number; /** Wand dahinter ist gekürzt */ bare?: boolean; /** nur diese Tonnen zeichnen */ only?: number[]; /** Schnee liegt darauf */ snow?: boolean }
/** Tonnenfarben der 2D-Version */ const BIN: Record<BinKind, string> = { organic: '#3ecf6a', paper: '#3d8bff', packaging: '#f2c230', residual: '#8a93a8' };
const WOOD = '#a87048', DARK = '#7a4c34', WHITE = '#f0f4fc', METAL = '#98a4c0', EDGE = '#3a4058';

export function furniture(m: Mesh, it: Item, floor: number, env: Env) {
  const [w, d] = it.size, h = it.height, v = VEC[it.facing], f = new Frame(m, it.at[0], it.at[1], floor + it.z, v[1], -v[0]);
  const L = -w / 2, B = -d / 2, c = it.color;
  const box = (x: number, y: number, z: number, bw: number, bd: number, bh: number, s: Parameters<Frame['box']>[6]) => f.box(x, y, z, bw, bd, bh, s);
  const legs = (z: number, col: string, t = 0.07, i = 0.04) => { for (const x of [L + i, -L - i - t]) for (const y of [B + i, -B - i - t]) box(x, y, 0, t, t, z, col); };
  /** Lampenschirm: leuchtet nur, wenn die Lampe an ist */
  const off = env.atlas.dead.has(it.id), glow = (col: string): string | { c: string; e: number } => (off ? shade(col, 0.55) : { c: col, e: 1 });
  /** Gerät mit Aufkleber vorn */
  const cabinet = (front: string, body: string, top: Mat = body) => box(L, B, 0, w, d, h, { all: body, top, front: { d: front } });
  m.newObj();
  switch (it.type) {
    case 'sofa': case 'armchair': {
      const a = c ?? '#3a8c9a', arm = 0.2, seat = 0.42;
      box(L, B, 0.06, w, 0.28, h - 0.06, ['fabric', a]);
      for (const x of [L, -L - arm]) box(x, B + 0.05, 0.06, arm, d - 0.05, 0.56, { all: ['fabric', shade(a, 0.82)], top: ['fabric', shade(a, 1.25)] });
      m.newObj();
      const n = it.type === 'sofa' ? Math.max(1, Math.round((w - 0.4) / 0.65)) : 1, sw = (w - arm * 2) / n;
      for (let i = 0; i < n; i++) { if (i % 2) m.newObj(); box(L + arm + i * sw, B + 0.28, 0.06, sw, d - 0.28, seat - 0.06, { all: ['fabric', shade(a, 1.1)], top: ['fabric', shade(a, 1.35)] }); }
      if (it.type === 'sofa') { m.newObj(); box(L + arm + 0.04, B + 0.26, seat, 0.36, 0.14, 0.3, '#f2b84a'); m.newObj(); box(-L - arm - 0.42, B + 0.26, seat, 0.36, 0.14, 0.3, '#e2607a'); box(-L - arm, B + 0.3, 0.62, arm, 0.45, 0.03, '#f4ead8'); }
      break;
    }
    case 'coffee_table': case 'dining_table': {
      const a = c ?? '#b97c4e', t = 0.07;
      legs(h - t, shade(a, 0.62)); box(L, B, h - t, w, d, t, ['grain', a]);
      m.newObj();
      if (it.type === 'coffee_table') { box(L + w * 0.18, -0.08, h, 0.1, 0.1, 0.1, '#f4f1ea'); box(0.02, -0.05, h, 0.28, 0.2, 0.03, '#4a8ae0'); }
      else { box(-0.16, -0.12, h, 0.32, 0.24, 0.08, '#f4ead8'); m.newObj(); box(-0.1, -0.08, h + 0.06, 0.1, 0.1, 0.09, '#ea4a6c'); box(0.03, -0.03, h + 0.06, 0.1, 0.1, 0.08, '#f2b84a'); }
      break;
    }
    case 'garden_table': {
      const bare = env.atlas.season === 'winter', drinks = (z: number) => { if (env.snow) { m.newObj(); box(L + 0.04, B + 0.04, z, w - 0.08, d - 0.08, 0.05, '#f4f8ff'); } else if (!bare) { m.newObj(); box(w * 0.16, -0.05, z, 0.11, 0.11, 0.2, { all: '#ffd84a', top: '#fff2a0' }); m.newObj(); box(-w * 0.26, 0.02, z, 0.07, 0.07, 0.11, '#ffb0c4'); } };
      if (h < 1.5) { const a = c ?? '#c9966a', t = 0.06; legs(h - t, shade(a, 0.62)); box(L, B, h - t, w, d, t, ['siding', a]); drinks(h); break; }
      const a = c ?? '#f0f4fc'; box(L, B, 0.68, w, d, 0.06, a); for (const x of [L + 0.05, -L - 0.11]) for (const y of [B + 0.05, -B - 0.11]) box(x, y, 0, 0.06, 0.06, 0.68, shade(a, 0.7)); drinks(0.74); if (bare) break; m.newObj(); box(-0.03, -0.03, 0, 0.06, 0.06, h, '#c9a46a');
      m.newObj(); const u = Math.max(w, d) * 0.95; box(-u, -u, h - 0.25, u * 2, u * 2, 0.08, { all: '#c8384c', top: { d: 'umbrella' } }); box(-u * 0.5, -u * 0.5, h - 0.17, u, u, 0.12, { all: '#e8485a', top: { d: 'umbrella' } });
      break;
    }
    case 'chair': { const a = c ?? '#c4895a'; legs(0.42, shade(a, 0.7), 0.06, 0.02); box(L, B, 0.42, w, d, 0.06, a); box(L, B, 0.48, w, 0.06, h - 0.48, ['wood', a]); break; }
    case 'garden_chair': {
      const a = c ?? '#c9966a', s = 0.42; legs(s, shade(a, 0.62), 0.05, 0.02); box(L, B, s - 0.05, w, d, 0.05, ['siding', a]); box(L, B, s, w, 0.06, h - s, ['siding', a]); m.newObj(); for (const x of [L, -L - 0.05]) box(x, B + 0.06, s + 0.18, 0.05, d - 0.1, 0.04, shade(a, 1.1));
      m.newObj(); if (env.snow) box(L + 0.06, B + 0.08, s, w - 0.12, d - 0.12, 0.05, '#f4f8ff'); else if (env.atlas.season !== 'winter') box(L + 0.06, B + 0.07, s, w - 0.12, d - 0.1, 0.06, { all: ['fabric', '#2f9c98'], top: ['fabric', '#4cc4b8'] }); break;
    }
    case 'garden_sofa': {
      const a = c ?? '#8a7460', arm = 0.16, s = 0.3, n = Math.max(1, Math.round((w - 0.3) / 0.75)), sw = (w - arm * 2) / n; box(L, B, 0.05, w, 0.16, h - 0.05, ['siding', a]); for (const x of [L, -L - arm]) box(x, B + 0.05, 0.05, arm, d - 0.05, 0.5, { all: ['siding', shade(a, 0.9)], top: ['siding', shade(a, 1.2)] }); box(L + arm, B + 0.16, 0.05, w - arm * 2, d - 0.18, s - 0.05, ['siding', shade(a, 0.95)]);
      for (let i = 0; i < n; i++) { m.newObj(); if (env.snow) box(L + arm + i * sw + 0.02, B + 0.18, s, sw - 0.04, d - 0.24, 0.07, '#f4f8ff'); else if (env.atlas.season !== 'winter') { box(L + arm + i * sw + 0.01, B + 0.16, s, sw - 0.02, d - 0.2, 0.13, { all: ['fabric', '#d8c8ac'], top: ['fabric', '#fff2dc'] }); m.newObj(); box(L + arm + i * sw + sw * 0.2, B + 0.17, s + 0.13, sw * 0.6, 0.13, 0.28, ['#ff7a9c', '#ffc94a', '#4cc4b8'][(i + env.seed) % 3]); } } break;
    }
    case 'lounger': {
      const a = c ?? '#c9966a', K = B + 0.5; for (const x of [L + 0.03, -L - 0.09]) for (const y of [B + 0.3, -B - 0.3]) box(x, y, 0, 0.06, 0.06, 0.3, shade(a, 0.62)); m.newObj(); slab(f, L, -L, [[B + 0.04, h, h - 0.06], [K, 0.34, 0.27], [-B, 0.34, 0.27]], ['siding', a], shade(a, 0.7));
      const pad = (x: number, X: number, z: number, y1: number, s: Mat, e: Mat) => { m.newObj(); slab(f, x, X, [[B + 0.08, h + z, h + z - 0.06], [K, 0.34 + z, 0.34], [y1, 0.34 + z, 0.34]], s, e); };
      if (env.snow) pad(L + 0.03, -L - 0.03, 0.06, -B - 0.04, '#f4f8ff', '#d4e0f4'); else if (env.atlas.season !== 'winter') { const [p, q] = env.seed % 2 ? ['#ffb83a', '#fff4d8'] : ['#38a8d8', '#f4fbff'], t = (w - 0.08) / 5; for (let i = 0; i < 5; i++) { const x = L + 0.04 + i * t; slab(f, x, x + t, [[B + 0.08, h + 0.06, h], [K, 0.4, 0.34], [-B - 0.05, 0.4, 0.34]], i % 2 ? q : p, shade(p, 0.75)); } } break;
    }
    case 'parasol': {
      box(L, B, 0, w, d, 0.09, '#8a90a4'); box(-0.025, -0.025, 0.09, 0.05, 0.05, h - 0.09, '#c9a46a'); m.newObj(); if (env.atlas.season === 'winter') { box(-0.09, -0.09, 0.85, 0.18, 0.18, h - 0.95, '#c8384c'); if (env.snow) box(-0.08, -0.08, h - 0.1, 0.16, 0.16, 0.05, '#f4f8ff'); break; }
      const u = 1.15; box(-u, -u, h - 0.36, u * 2, u * 2, 0.08, { all: '#2a7ab0', top: { d: 'parasol' } }); box(-u * 0.55, -u * 0.55, h - 0.28, u * 1.1, u * 1.1, 0.13, { all: '#3a90c8', top: { d: 'parasol' } }); box(-0.05, -0.05, h - 0.15, 0.1, 0.1, 0.12, '#fff4d8'); break;
    }
    case 'grill': m.sprite(f.p(0, 0, 0), art(env.atlas, 'grill', env.snow ? 2 : 0)); break;
    case 'fire_bowl': m.sprite(f.p(0, 0, 0), art(env.atlas, 'firebowl', env.snow ? 2 : 0)); break;
    case 'planter': m.sprite(f.p(0, 0, 0), art(env.atlas, 'planter', ['spring', 'summer', 'autumn', 'winter'].indexOf(env.atlas.season) * 3 + (env.seed % 3))); break;
    case 'play_tower': tower(m, it, floor, !!env.snow); break;
    case 'bench': { const a = c ?? '#b97c4e'; legs(0.4, EDGE); box(L, B, 0.4, w, d, 0.06, ['siding', a]); box(L, B, 0.5, w, 0.06, h - 0.5, ['siding', a]); break; }
    case 'tv': {
      const t = 0.45; box(L, B, 0, w, d, t, { all: ['grain', '#9a6a48'], front: { d: 'tvstand' } });
      m.newObj(); const s = Math.min(w * 0.78, (h - t) * 1.75); box(-0.2, -0.08, t, 0.4, 0.16, 0.05, '#1c2238'); box(-s / 2, -0.04, t + 0.05, s, 0.07, h - t - 0.05, { all: '#1c2238', front: { d: 'tv', e: 1 } });
      break;
    }
    case 'desk': {
      const a = c ?? '#c8946a'; box(L, B, 0, 0.4, d, 0.7, { all: ['grain', a], front: { d: 'drawers' } }); box(-L - 0.06, B, 0, 0.06, d, 0.7, shade(a, 0.7)); box(L, B, 0.7, w, d, 0.05, ['grain', a]);
      m.newObj(); box(-0.06, B + 0.14, 0.75, 0.12, 0.1, 0.1, '#1c2238'); box(-0.32, B + 0.14, 0.82, 0.64, 0.05, h - 0.82, { all: '#1c2238', front: { d: 'monitor', e: 1 } }); box(-0.22, 0.06, 0.75, 0.42, 0.15, 0.03, WHITE); box(0.42, 0, 0.75, 0.09, 0.09, 0.1, '#ea4a6c');
      break;
    }
    case 'shelf': {
      const n = Math.max(1, Math.round(w / 1.2)), sw = w / n;
      for (let i = 0; i < n; i++) box(L + i * sw, B, 0, sw, d, h, { all: ['grain', c ?? '#8a5a40'], front: { d: 'books' } });
      const cups = env.atlas.cups.slice(0, Math.floor((w - 0.1) / 0.17)); if (!cups.length) { m.newObj(); box(L + 0.12, B + 0.06, h, 0.2, 0.2, 0.2, '#4a8ae0'); box(L + 0.55, B + 0.08, h, 0.32, 0.2, 0.12, '#c9a46a'); break; }
      cups.forEach((g, i) => { const col = ['#c98350', '#c98350', '#c8d2e4', '#ffc83a'][g], x = L + 0.06 + i * 0.17; m.newObj(); box(x + 0.02, B + 0.1, h, 0.1, 0.1, 0.04, '#3a2a26'); box(x + 0.05, B + 0.13, h + 0.04, 0.04, 0.04, 0.07, shade(col, 0.8)); box(x, B + 0.08, h + 0.11, 0.14, 0.14, 0.13, { all: col, top: shade(col, 0.6) }); }); break;
    }
    case 'dresser': { const n = Math.max(1, Math.round(w / 1.1)), sw = w / n; for (let i = 0; i < n; i++) box(L + i * sw, B, 0, sw, d, h, { all: ['grain', c ?? WOOD], front: { d: 'drawers' } }); m.newObj(); box(L + 0.12, -0.08, h, 0.16, 0.16, 0.22, '#6ab0e8'); box(-L - 0.42, -0.06, h, 0.26, 0.05, 0.2, '#f4ead8'); break; }
    case 'wardrobe': { const n = Math.max(1, Math.round(w / 1.9)), sw = w / n; for (let i = 0; i < n; i++) box(L + i * sw, B, 0, sw, d, h, { all: ['grain', c ?? '#d8b48a'], front: { d: 'wardrobe' } }); break; }
    case 'coat_rack': { box(L, B, h - 0.25, w, 0.05, 0.2, ['grain', '#8a5a40']); box(L, B, 0, w, d, 0.4, ['grain', WOOD]); [['#e2863a', 0.1, 0.8], ['#e8486a', 0.42, 0.65], ['#2fc4c8', 0.68, 0.5]].forEach(([k, x, l]) => { m.newObj(); if (+x + 0.24 < w) box(L + +x, B + 0.05, h - 0.2 - +l, 0.24, 0.12, +l, k as string); }); break; }
    case 'bed': {
      const a = c ?? '#8a5a40'; box(L, B, 0, w, 0.1, h, ['grain', a]); box(L, -B - 0.08, 0, w, 0.08, 0.55, ['grain', a]); box(L + 0.03, B + 0.1, 0.12, w - 0.06, d - 0.18, 0.16, shade(a, 0.8));
      m.newObj(); box(L + 0.03, B + 0.1, 0.28, w - 0.06, d - 0.18, 0.2, '#f6f0e4'); m.newObj();
      const n = w > 1.3 ? 2 : 1, pw = (w - 0.2) / n; for (let i = 0; i < n; i++) box(L + 0.1 + i * pw + 0.04, B + 0.14, 0.48, pw - 0.08, 0.36, 0.12, '#ffffff');
      m.newObj(); box(L, B + 0.62, 0.3, w, d - 0.72, 0.23, { all: '#d96a8c', top: { d: 'quilt' } }); box(L, B + 0.55, 0.3, w, 0.16, 0.25, '#f6f0e4'); break;
    }
    case 'nightstand': { const t = 0.5; box(L, B, 0, w, d, t, { all: ['grain', c ?? WOOD], front: { d: 'drawers' } }); m.newObj(); box(-0.03, -0.03, t, 0.06, 0.06, 0.2, '#c9a46a'); box(-0.14, -0.14, t + 0.18, 0.28, 0.28, 0.22, glow('#ffdf9a')); break; }
    case 'floor_lamp': { box(L, B, 0, w, d, 0.04, '#4a3a40'); box(-0.03, -0.03, 0, 0.06, 0.06, h - 0.3, '#6a5a60'); m.newObj(); box(L, B, h - 0.32, w, d, 0.32, glow('#ffdf9a')); break; }
    case 'kitchen': { const n = Math.max(1, Math.round(w / 1.2)), sw = w / n; for (let i = 0; i < n; i++) box(L + i * sw, B, 0, sw, d, h - 0.05, { all: c ?? '#f0ead8', front: { d: 'cupboard' } }); box(L, B, h - 0.05, w, d + 0.02, 0.05, ['grain', '#b97c4e']);
      m.newObj(); box(L + 0.1, B + 0.1, h, 0.16, 0.16, 0.24, '#e2484e'); if (w > 1.5) { box(L + 0.45, B + 0.12, h, 0.3, 0.06, 0.28, '#c4895a'); m.newObj(); box(0.3, B + 0.12, h, 0.24, 0.24, 0.14, '#8ac05a'); } break; }
    case 'sink': { box(L, B, 0, w, d, 0.87, { all: '#f0ead8', front: { d: 'cupboard' } }); box(L, B, 0.87, w, d + 0.02, 0.05, '#c4cede'); m.newObj(); box(L + 0.12, B + 0.14, 0.9, w - 0.24, d - 0.26, 0.025, '#8fb4d0'); box(-0.02, B + 0.05, 0.92, 0.04, 0.04, 0.22, METAL); box(-0.02, B + 0.05, 1.12, 0.04, 0.18, 0.03, METAL); break; }
    case 'fireplace': { // Mauerwerk mit Feuerraum, Kaminsims und Holzvorrat
      const b = c ?? '#c86a5a', o = Math.min(0.42, w * 0.3), br: [string, string] = ['brick', b]; box(L, B, 0, w, d * 0.35, h - 0.1, br); for (const x of [L, o]) box(x, B + d * 0.35, 0, -L - o, d * 0.65, h - 0.1, br); box(-o, B + d * 0.35, 0.86, o * 2, d * 0.65, h - 0.96, br); m.newObj(); box(-o, B + d * 0.35 + 0.005, 0.1, o * 2, 0.01, 0.76, '#2a1e24'); box(L - 0.04, B, 0, w + 0.08, d + 0.14, 0.09, ['plain', '#8a86a0']);
      m.newObj(); for (const [x, z, col] of [[-0.24, 0.1, '#8a5a38'], [-0.1, 0.1, '#6a4228'], [-0.17, 0.19, '#a8744c']] as const) box(x, B + d * 0.55, z, 0.36, 0.1, 0.09, ['grain', col]); m.newObj(); box(L - 0.06, B, h - 0.1, w + 0.12, d + 0.06, 0.1, ['grain', '#a8703f']); m.newObj(); box(L + 0.1, B + 0.12, h, 0.12, 0.12, 0.2, '#4a8ae0'); box(-0.11, B + 0.1, h, 0.22, 0.06, 0.26, { all: '#c9a46a', front: '#f4ead8' }); box(-L - 0.24, B + 0.12, h, 0.08, 0.08, 0.16, '#f4f1ea'); break;
    }
    case 'wood_stove': { const s = c ?? '#3a3a4a', t = 0.07; for (const x of [L + 0.03, -L - 0.1]) for (const y of [B + 0.03, -B - 0.1]) box(x, y, 0, t, t, 0.12, '#1e1e28'); box(L, B, 0.12, w, d, h - 0.16, s); box(L - 0.02, B - 0.02, h - 0.04, w + 0.04, d + 0.04, 0.05, shade(s, 1.35)); m.newObj(); box(L + 0.06, -B, 0.34, w - 0.12, 0.012, 0.42, '#151019'); box(L + 0.04, -B, 0.8, w - 0.08, 0.014, 0.03, '#c9a46a'); m.newObj(); box(L + 0.08, B + 0.12, 0.14, w - 0.16, d - 0.1, 0.12, ['grain', '#a8744c']); if (env.bare) break; m.newObj(); box(-0.07, B + 0.05, h, 0.14, 0.14, 0.9, '#2a2a36'); box(-0.07, B - 0.05, h + 0.78, 0.14, 0.2, 0.14, '#2a2a36'); break; }
    case 'stove': box(L, B, 0, w, d, h, { all: '#dfe5f2', front: { d: 'oven', e: 0 }, top: { d: 'hob' } }); m.newObj(); box(0.03, B + 0.08, h, 0.2, 0.2, 0.14, '#e2484e'); break;
    case 'dishwasher': cabinet('dishwasher', '#e4eaf6', ['grain', '#b97c4e']); break;
    case 'fridge': cabinet('fridge', '#e8eef8'); break;
    case 'washing_machine': cabinet('washer', WHITE); m.newObj(); box(-0.2, -0.15, h, 0.4, 0.3, 0.16, ['fabric', '#c8906a']); break;
    case 'dryer': cabinet('dryer', WHITE); break;
    case 'washbasin': { box(L, B, 0, w, d, 0.72, { all: '#c8906a', front: { d: 'drawers' } }); m.newObj(); box(L, B, 0.72, w, d, 0.14, WHITE); box(L + 0.12, B + 0.12, 0.845, w - 0.24, d - 0.2, 0.02, '#b8dcf0'); box(-0.02, B + 0.04, 0.86, 0.04, 0.14, 0.12, METAL); if (env.bare) break; m.newObj(); box(L + w / 2 - 0.32, B, 1.2, 0.64, 0.03, 0.66, { all: '#c9a46a', front: { d: 'mirror' } }); break; }
    case 'toilet': box(L, B, 0.35, w, 0.18, h - 0.35, WHITE); box(L + 0.03, B + 0.16, 0, w - 0.06, d - 0.16, 0.38, WHITE); m.newObj(); box(L + 0.02, B + 0.16, 0.38, w - 0.04, d - 0.16, 0.05, '#c8d4e8'); break;
    case 'bathtub': box(L, B, 0.06, w, d, h - 0.06, { all: WHITE, top: '#ffffff' }); m.newObj(); box(L + 0.08, B + 0.08, h, w - 0.16, d - 0.16, 0.02, { all: '#ffffff', top: { d: 'foam' } }); m.newObj(); box(0.15, -0.06, h, 0.16, 0.12, 0.1, '#ffd23f'); box(0.25, -0.05, h + 0.08, 0.1, 0.1, 0.1, '#ffd23f'); box(L + 0.02, -0.03, h, 0.05, 0.05, 0.2, '#f2c14e'); break;
    case 'shower': { box(L, B, 0, w, d, 0.08, { all: WHITE, top: ['tile', '#d4ecf4'] }); m.newObj(); box(L + 0.03, B + 0.03, 0.08, 0.04, 0.04, h - 0.08, METAL); box(L + 0.03, B + 0.03, h - 0.04, 0.35, 0.04, 0.04, METAL); box(L + 0.25, B - 0.02 + 0.03, h - 0.08, 0.2, 0.2, 0.04, METAL);
      for (const [x, y, bw, bd] of [[L, -B - 0.03, w, 0.03], [-L - 0.03, B, 0.03, d]]) { m.newObj(); box(x, y, 0.08, bw, bd, 0.05, METAL); box(x, y, h - 0.25, bw, bd, 0.04, METAL); } box(-L - 0.03, -B - 0.03, 0.08, 0.03, 0.03, h - 0.3, METAL); box(L, -B - 0.03, 0.08, 0.03, 0.03, h - 0.3, METAL); box(-L - 0.03, B, 0.08, 0.03, 0.03, h - 0.3, METAL); break; }
    case 'battery': { cabinet('battery', '#2c3454', '#4c587e'); m.newObj(); const on = Math.round((env.soc / 100) * 8), bh = (h * 0.62) / 8;
      for (let i = 0; i < 8; i++) if (i < on) box(L + w * 0.18, -B, h * 0.17 + i * bh, w * 0.64, 0.02, bh * 0.62, { c: env.soc < 20 ? '#ff6a5a' : '#2be3a7', e: 1 }); break; }
    case 'inverter': cabinet('inverter', '#dfe5f2'); break;
    case 'wallbox': cabinet('wallbox', '#e4eaf6'); break;
    case 'ventilation': cabinet('vent', '#e4eaf6'); break;
    case 'hot_water_tank': cabinet('tank', '#d4dbea', '#eef2fa'); m.newObj(); box(-L - 0.2, B + 0.1, h, 0.07, 0.07, 0.25, '#d9824a'); box(L + 0.14, B + 0.1, h, 0.07, 0.07, 0.25, '#4a92d4'); break;
    case 'heat_pump': box(L + 0.08, B + 0.05, 0, w - 0.16, d - 0.1, 0.12, EDGE); box(L, B, 0.12, w, d, h - 0.12, { all: '#e4eaf8', front: { d: 'fan0' }, right: ['siding', '#c3cbe0'] }); break;
    case 'plant': m.sprite(f.p(0, 0, 0), env.atlas.plant(h)); break;
    case 'cat': if (!env.atlas.catAway) m.sprite(f.p(0, 0, 0), env.atlas.cat(), false, 0.5); break;
    case 'tree': m.sprite(f.p(0, 0, 0), env.atlas.tree(h, env.seed)); break;
    case 'conifer': m.sprite(f.p(0, 0, 0), env.atlas.conifer(h)); break;
    case 'bush': m.sprite(f.p(0, 0, 0), env.atlas.bush(h, env.seed)); break;
    case 'lantern': m.sprite(f.p(0, 0, 0), env.atlas.lantern(h, !off), false, 0, off ? 0 : 1); break;
    case 'flowers': { if (env.atlas.season === 'winter') break; const n = Math.max(3, Math.round(w * d * 14)); for (let i = 0; i < n; i++) { const r = (k: number) => (Math.abs(Math.sin((i + 1) * 12.99 * k) * 4375.5) % 1); m.sprite(f.p(L + r(1) * w, B + r(2) * d, 0), env.atlas.flower(Math.floor(r(3) * 12), true)); } break; }
    case 'hedge': box(L, B, 0, w, d, h, { all: ['leaves', c ?? '#4f9a5c'], top: ['leaves', '#6ab864'] }); break;
    case 'fence': { const n = Math.max(2, Math.round(w / 0.28)); for (const z of [0.22, h - 0.28]) box(L, -0.02, z, w, 0.04, 0.08, c ?? '#c9b08a'); for (let i = 0; i <= n; i++) box(L + (i * (w - 0.1)) / n, -0.04, 0, 0.1, 0.08, h, c ?? '#e4d4b4'); break; }
    case 'mailbox': box(-0.04, -0.04, 0, 0.08, 0.08, h - 0.4, '#8a6a52'); m.newObj(); box(L, B, h - 0.4, w, d, 0.4, { all: '#e8b84a', front: { d: 'mailbox' } }); break;
    case 'bins': {
      // Art, Farbe und Aufkleber wie die Tonnen der 2D-Version
      const all = env.atlas.bins, n = env.atlas.counted ? all.length : Math.max(1, Math.round(w / 0.6)), s = Math.min(w / n, 0.72), x0 = -(s * n) / 2;
      for (let i = 0; i < n; i++) {
        if (env.only && !env.only.includes(i)) continue; const k = all[i % all.length], col = c ?? BIN[k], x = x0 + i * s + 0.03, b = s - 0.06; m.newObj(); box(x + 0.03, B + 0.08, 0.08, b - 0.06, d - 0.16, h - 0.2, { all: col, left: shade(col, 0.8), back: shade(col, 0.7) });
        for (const q of [x + 0.02, x + b - 0.12]) box(q, B + 0.02, 0, 0.1, 0.18, 0.18, '#22263a'); box(x + 0.04, B, h - 0.1, b - 0.08, 0.05, 0.05, '#3a425c');
        m.newObj(); box(x, B + 0.04, h - 0.12, b, d - 0.06, 0.1, { all: shade(col, 0.72), top: shade(col, 1.15) }); if (env.snow) box(x + 0.02, B + 0.06, h - 0.02, b - 0.04, d - 0.1, 0.05, '#f4f8ff');
        const y = d / 2 - 0.08, t = Math.min(0.3, b - 0.14), l = x + (b - t) / 2; box(l, y, h * 0.45, t, 0.015, 0.28, '#f4f7ff'); const M = (a: number, z: number, bw: number, bh: number, q: string) => box(l + a * t, y + 0.015, h * 0.45 + z, bw * t, 0.008, bh, q);
        if (k === 'paper') for (let q = 0; q < 3; q++) M(0.15, 0.05 + q * 0.08, 0.7, 0.035, '#2f68c8'); else if (k === 'organic') { M(0.2, 0.06, 0.6, 0.14, '#2fa556'); M(0.45, 0.03, 0.12, 0.2, '#1c6b38'); } else if (k === 'packaging') { M(0.15, 0.05, 0.7, 0.05, '#a07808'); M(0.28, 0.1, 0.44, 0.05, '#a07808'); M(0.4, 0.15, 0.2, 0.06, '#a07808'); } else { M(0.2, 0.05, 0.6, 0.18, '#5b6378'); M(0.38, 0.1, 0.24, 0.08, '#f4f7ff'); }
      }
      break;
    }
    // Die Kuppel leuchtet und dreht sich nur bei einer Warnung, das zeichnet warn.ts
    case 'warning_light': {
      const onWall = !it.on && it.z > 0; if (onWall) box(-0.05, B - 0.05, 0.02, 0.1, d / 2 + 0.05, 0.08, METAL); else if (!it.on) { box(-0.14, -0.14, 0, 0.28, 0.28, 0.05, EDGE); box(-0.04, -0.04, 0, 0.08, 0.08, h - 0.36, METAL); } else box(-0.04, -0.04, -0.05, 0.08, 0.08, 0.14, METAL);
      m.newObj(); box(-0.18, -0.18, h - 0.38, 0.36, 0.36, 0.1, { all: '#2c3454', top: '#8b97b8' }); break;
    }
    case 'shed': { const t = h * 0.72, col = c ?? '#b97c4e'; box(L, B, 0, w, d, t, { all: ['wood', col] }); m.newObj(); box(-0.45, -B, 0, 0.9, 0.03, t * 0.92, { all: '#8a5a40', front: { d: 'door' } }); m.newObj(); box(L - 0.15, B - 0.15, t, w + 0.3, d + 0.3, 0.12, ['rooftile', '#5a4a78']); box(L + 0.25, B + 0.1, t + 0.12, w - 0.5, d - 0.2, 0.18, ['rooftile', '#6f5c92']); break; }
    case 'canopy': { const col = c ?? '#5a627c'; box(L, B, 0, w, d, h, { all: shade(col, 0.85), top: ['siding', shade(col, 1.12)] }); m.newObj(); for (const x of [L + 0.12, -L - 0.18]) box(x, B, -0.3, 0.06, d * 0.6, 0.3, shade(col, 0.7)); break; }
    case 'carport': { const col = c ?? '#b97c4e'; for (const x of [L + 0.04, -L - 0.2]) for (const y of [B + 0.04, -B - 0.2]) box(x, y, 0, 0.16, 0.16, h - 0.2, ['wood', col]); m.newObj(); box(L, B, h - 0.2, w, d, 0.2, { all: ['wood', shade(col, 0.85)], top: ['siding', shade(col, 1.12)] }); break; }
    case 'car': { const v = vehicle(it.look); car(f, m, w, d, h, v, c ?? v.paint, !!it.lit); } break;
    case 'rug': f.m.obj = 0; box(L, B, 0, w, d, 0.015, { all: '#8a2c42', top: c ? ['fabric', c] : { d: 'rug' } }); break;
    case 'picture': cabinet('picture' + (env.seed % 3), '#8a5a40'); break;
    case 'clock': cabinet('clock', '#8a5a40'); break;
    // Drehkreuz und Windfahne der Wetterstation bewegen sich, die zeichnet life.ts
    case 'weather_station': {
      const col = c ?? '#e8eef8', onWall = !it.on && it.z > 0, t = h - 0.62;
      if (onWall) { box(-0.04, B - 0.05, 0.05, 0.08, d / 2 + 0.05, 0.08, METAL); box(-0.05, B - 0.06, -0.1, 0.1, 0.05, 0.4, METAL); } else if (!it.on) box(-0.12, -0.12, 0, 0.24, 0.24, 0.05, EDGE);
      box(-0.04, -0.04, 0, 0.08, 0.08, h - 0.12, METAL); m.newObj();
      for (let i = 0; i < 3; i++) box(-0.17, -0.17, t + i * 0.1, 0.34, 0.34, 0.07, { all: shade(col, i % 2 ? 0.9 : 1), top: shade(col, 1.06) }); // Lamellenhäuschen
      m.newObj(); box(0.04, -0.03, t + 0.33, 0.24, 0.06, 0.05, METAL); box(0.2, -0.09, t + 0.36, 0.18, 0.18, 0.2, { all: '#3a4058', top: '#8fc4ee' }); // Regenmesser
      break;
    }
    case 'satellite_dish': {
      const col = c ?? '#e4eaf6', t = h - w * 0.55;
      if (it.on || !it.z) box(-0.04, -0.04, 0, 0.08, 0.08, t, METAL); else box(-0.04, B - 0.05, t - 0.05, 0.08, d / 2 + 0.05, 0.08, METAL);
      m.newObj(); for (const [q, k] of [[0.5, 0.62], [0.72, 0.86], [0.5, 1.06]] as const) { const z = t - w * 0.5 + w * k * 0.5; box((-w * q) / 1.5, 0, z, (w * q) / 0.75, 0.07, w * 0.26, { all: shade(col, 0.82), front: col, top: shade(col, 1.08) }); }
      m.newObj(); box(-0.02, 0.05, t - 0.02, 0.04, 0.3, 0.04, METAL); box(-0.05, 0.32, t - 0.04, 0.1, 0.08, 0.1, EDGE); break;
    }
    case 'birdhouse': {
      const col = c ?? '#b97c4e', t = Math.max(0, h - 0.5); if (it.on || !it.z) box(-0.04, -0.04, 0, 0.08, 0.08, Math.max(0.05, t), DARK);
      m.newObj(); box(L + 0.05, B + 0.05, t, w - 0.1, d - 0.1, 0.3, { all: ['wood', col], front: { d: 'nesthole' } }); m.newObj(); box(L, B, t + 0.3, w, d, 0.08, ['rooftile', '#c4505a']); box(L + 0.1, B + 0.04, t + 0.38, w - 0.2, d - 0.08, 0.1, ['rooftile', '#d8626a']); box(-0.02, -B - 0.05, t + 0.05, 0.04, 0.12, 0.03, DARK); break;
    }
    case 'camera': { const col = c ?? WHITE; box(-0.03, B, 0.06, 0.06, 0.12, 0.06, METAL); m.newObj(); box(L, B + 0.08, 0, w, d - 0.08, h * 0.8, { all: col, front: '#1c2238' }); box(L - 0.02, B + 0.06, h * 0.8, w + 0.04, d, 0.04, shade(col, 0.85)); box(-0.02, -B, h * 0.5, 0.04, 0.02, 0.05, { c: '#ff5a5a', e: 1 }); break; }
    case 'wall_lamp': { const col = c ?? EDGE; box(-0.06, B, h * 0.35, 0.12, 0.08, 0.12, col); m.newObj(); box(L + 0.03, B + 0.05, 0.03, w - 0.06, d - 0.06, h - 0.09, glow('#ffe9a8')); box(L, B + 0.03, h - 0.06, w, d, 0.06, col); box(L + 0.02, B + 0.04, 0, w - 0.04, d - 0.04, 0.04, col); break; }
    case 'robot_mower': box(L, B, 0, w, d, 0.04, EDGE); box(L + 0.05, B, 0.04, w - 0.1, 0.12, h - 0.04, { all: '#454b60', top: '#5a6480' }); box(-0.05, B + 0.12, h - 0.12, 0.1, 0.02, 0.05, { c: '#2be3a7', e: 1 }); break; // das Gerät selbst fährt, siehe life.ts
    case 'leaf_pile': break; // gibt es nur im Herbst und Winter, siehe life.ts
    default: { const x: never = it.type; throw new Error('Kein Modell für ' + x); }
  }
}
export const itemTop = (it: Item) => it.z + it.height;
export const known = Object.keys(ITEMS);
export { PX, PZ };
/** drehender Ventilator vorn an der Wärmepumpe */
export function rotor(m: Mesh, it: Item, floor: number, time: number) {
  const [w, d] = it.size, v = VEC[it.facing], f = new Frame(m, it.at[0], it.at[1], floor + it.z, v[1], -v[0]), y = d / 2 + 0.004; m.newObj();
  m.quad(f.p(-w / 2, y, it.height), f.p(w / 2, y, it.height), f.p(w / 2, y, 0.12), f.p(-w / 2, y, 0.12), f.dir(0, 1), { d: 'fan' + (Math.floor(time * 12) % 4) }, 1, [w * PX, (it.height - 0.12) * PZ]);
}
/** Zeiger auf der Wanduhr, zeigen die echte Uhrzeit */
export function hands(m: Mesh, it: Item, floor: number, min: number) {
  const [w, d] = it.size, v = VEC[it.facing], f = new Frame(m, it.at[0], it.at[1], floor + it.z, v[1], -v[0]), y = d / 2 + 0.012, h = it.height, n = f.dir(0, 1), cx = 0, cz = h / 2; m.newObj();
  const hand = (a: number, l: number, b: number, col: string) => { const x = Math.sin(a), z = Math.cos(a); m.quad(f.p(cx - z * b, y, cz + x * b), f.p(cx - z * b + x * l, y, cz + x * b + z * l), f.p(cx + z * b + x * l, y, cz - x * b + z * l), f.p(cx + z * b, y, cz - x * b), n, col, 1, [l * 20, 2]); };
  const R = Math.min(w, h) / 2; hand((min / 720) * Math.PI * 2, R * 0.5, 0.022, '#3a2420'); hand(((min % 60) / 60) * Math.PI * 2, R * 0.76, 0.015, '#3a2420');
}
