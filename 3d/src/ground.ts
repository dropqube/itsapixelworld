/* Bodenbilder je Ebene (20 Punkte je Meter) und Lichtkarten (1 Wert je 10 cm) */
import { white, type Season } from './art';
import { VEC, playRects, porch, reaches, roofZ, CELL, corners, holeTreads, inPoly, itemRect, isFlat, isMounted, innerPoint, partRect, posts, rectDist, segDist, solidParts, wallAt, type Model, type Rect } from './model';
import { PX } from './mesh';
import { rnd } from './aus2d/draw';
import type { OUT_FLOORS } from './spec';
import { areaOf } from './model';

type C = [number, number, number];
/** Farbe als Zahlen. Jede kommt tausendfach vor, darum gemerkt. Das Ergebnis nicht verändern. */
const known = new Map<string, [number, number, number]>();
const hx = (h: string) => { let c = known.get(h); if (!c) { const n = parseInt(h.slice(1), 16); known.set(h, c = [n >> 16, (n >> 8) & 255, n & 255]); } return c; };
const mul = (c: C, f: number): C => [c[0] * f, c[1] * f, c[2] * f];
const mod = (a: number, b: number) => ((a % b) + b) % b;

/** Farbe eines Bodenpunkts */
function floorColor(kind: keyof typeof OUT_FLOORS, x: number, y: number, season: Season = 'summer'): C {
  switch (kind) {
    case 'oak': case 'walnut': case 'deck': {
      const base = hx({ oak: '#c98a58', walnut: '#94603f', deck: '#b08a68' }[kind]), row = Math.floor(y / 4), len = 34, sx = x + rnd(row, 3) * len * 3, plank = Math.floor(sx / len);
      if (mod(y, 4) === 3) return mul(base, 0.76);
      if (kind !== 'deck' && mod(Math.floor(sx), len) === 0) return mul(base, 0.8);
      return mul(base, 0.95 + rnd(plank, row) * 0.14 + (mod(y, 4) === 0 ? 0.07 : 0));
    }
    case 'tiles_light': case 'tiles_blue': case 'tiles_dark': {
      const base = hx({ tiles_light: '#d8ccba', tiles_blue: '#7fb0b4', tiles_dark: '#6c7090' }[kind]), s = 8, i = Math.floor(x / s), j = Math.floor(y / s);
      if (mod(x, s) === s - 1 || mod(y, s) === s - 1) return mul(base, 0.8);
      return mul(base, ((i + j) % 2 ? 0.95 : 1.05) + rnd(i, j) * 0.05);
    }
    case 'stone': { const row = Math.floor(y / 9), sx = x + (row % 2) * 7; if (mod(y, 9) === 8 || mod(Math.floor(sx), 14) === 13) return hx('#77748a'); return mul(hx('#a8a4b6'), 0.93 + rnd(Math.floor(sx / 14), row) * 0.14); }
    case 'concrete': return mul(hx('#7e7c8e'), 0.96 + (rnd(Math.floor(x / 3), Math.floor(y / 2)) > 0.86 ? 0.1 : 0) - (rnd(Math.floor(x / 2), Math.floor(y)) > 0.94 ? 0.12 : 0));
    case 'paving': { const row = Math.floor(y / 5), sx = x + (row % 2) * 5; if (mod(y, 5) === 4 || mod(Math.floor(sx), 10) === 9) return hx('#8c8478'); return mul(hx(['#c8bca8', '#bfae9c', '#cfc6b8', '#b8a898'][Math.floor(rnd(Math.floor(sx / 10), row) * 4)]), mod(y, 5) === 0 ? 1.06 : 1); }
    case 'cobble': { // unregelmäßige Steine: nächster Punkt eines verwackelten Rasters
      const s = 6, gi = Math.floor(x / s), gj = Math.floor(y / s); let a = 99, b = 99, id = 0; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const i = gi + p, j = gj + q, d = Math.hypot(x - (i + 0.25 + rnd(i, j) * 0.5) * s, y - (j + 0.25 + rnd(j, i + 9) * 0.5) * s); if (d < a) { b = a; a = d; id = i * 7 + j * 13; } else if (d < b) b = d; }
      return b - a < 0.9 ? hx('#5c6456') : mul(hx(['#a8a4b0', '#98a0b0', '#b4a8a0', '#8c8ca0'][mod(id, 4)]), a < 1.5 ? 1.12 : 1); }
    case 'gravel': { const i = Math.floor((x + mod(Math.floor(y / 2), 2)) / 2), j = Math.floor(y / 2), n = rnd(i, j), low = mod(Math.floor(y), 2) === 1; return mul(hx(['#d2c8b8', '#b8b0a8', '#c4b496', '#a4a0a4', '#e4dccc', '#9c8f84'][Math.floor(n * 6)]), low && rnd(j, i) > 0.45 ? 0.76 : 1); }
    case 'gravel_lawn': { // Gräser und Kräuter wachsen fleckig durch den Schotter
      const v = Math.sin(x * 0.11 + 1) + Math.sin(y * 0.13 + x * 0.05) + (rnd(Math.floor(x / 3), Math.floor(y / 2)) - 0.5) * 2.6, n = rnd(x + 3, y + 5); if (v < -0.35) return floorColor('gravel', x, y);
      if (season !== 'winter' && season !== 'autumn' && n > 0.982) return hx(['#ffffff', '#ffe04a', '#ff8fb0', '#b48cff'][Math.floor(rnd(y, x) * 4)]);
      return v < 0.1 && n > 0.55 ? hx('#c4b896') : mul(season === 'autumn' ? hx('#9aa050') : hx(v > 1.1 ? '#6cbc5c' : '#7fb45a'), 0.92 + n * 0.16); }
    case 'grass_grid': { const a = mod(x, 10), b = mod(y + mod(Math.floor(x / 10), 2) * 5, 10); return a > 2 && b > 2 && !((a === 3 || a === 9) && (b === 3 || b === 9)) ? mul(season === 'autumn' ? hx('#8f9a4c') : hx('#5fae58'), 0.86 + rnd(x, y) * 0.3) : mul(hx('#b4b0b0'), a === 0 || b === 0 ? 1.08 : 0.94); }
    case 'bark': { const j = Math.floor(y / 2), i = Math.floor((x + rnd(j, 5) * 9) / (3 + mod(j, 3))); return hx(['#7a4a30', '#94603c', '#5e3826', '#a8744a', '#6c4230'][Math.floor(rnd(i, j) * 5)]); }
    case 'carpet': return mul(hx('#8c7cb0'), 0.97 + ((x + y) % 3 === 0 ? 0.08 : 0));
  }
}
const SNOW: C = [236, 243, 255];
/** wie viel Schnee hier liegt: Wege und Einfahrt sind geräumt */
const snowy = (kind: string, x: number, y: number) => (kind === 'path' || kind === 'drive' ? 0.1 : kind === 'terrace' || kind === 'sand' ? 0.8 : 1) > 0.5 + Math.sin(x * 0.09) * 0.16 + Math.sin(y * 0.13 + x * 0.05) * 0.16 + (rnd(x, y) - 0.5) * 0.3;
const lawnColor = (x: number, y: number, season: Season): C => {
  if (white(season)) { const n = rnd(x, y), b = Math.sin(x * 0.05 + 1) + Math.sin(y * 0.07 + x * 0.02); return n > 0.985 ? hx('#ffffff') : n < 0.006 ? hx('#8a9a6a') : mul(SNOW, b > 0.9 ? 1 : b > -0.4 ? 0.97 : 0.93); }
  const c = grass(x, y); if (season === 'winter') return [c[0] * 1.12 + 10, c[1] * 0.82 + 6, c[2] * 0.86]; return season === 'autumn' ? [c[0] * 1.24 + 14, c[1] * 0.95, c[2] * 0.72] : season === 'spring' ? (rnd(x + 7, y) > 0.994 ? hx(rnd(y, x) > 0.5 ? '#ffffff' : '#ffe27a') : [c[0] * 1.04, c[1] * 1.05, c[2]]) : c;
};
const grass = (x: number, y: number): C => {
  const big = Math.sin(x * 0.041 + 1.7) + Math.sin(y * 0.053 + x * 0.017) + rnd(Math.floor(x / 5), Math.floor(y / 4)) * 1.1, n = rnd(x, y);
  const base = hx(big > 1.1 ? '#6cbc5c' : big > -0.2 ? '#5fae58' : '#529f56');
  return n > 0.965 ? hx('#8fd465') : n < 0.03 ? hx('#3f8a54') : base;
};
const outdoor = (kind: string, x: number, y: number): C => {
  switch (kind) {
    case 'terrace': return floorColor('stone', x, y);
    case 'path': { const row = Math.floor(y / 6), sx = x + (row % 2) * 4; if (mod(y, 6) === 5 || mod(Math.floor(sx), 9) === 8) return hx('#7f8a72'); return mul(hx('#b4aebe'), 0.92 + rnd(Math.floor(sx / 9), row) * 0.14); }
    case 'drive': { const row = Math.floor(y / 4), sx = x + (row % 2) * 4; if (mod(y, 4) === 3 || mod(Math.floor(sx), 8) === 7) return hx('#6a677c'); return mul(hx('#8e8a9c'), 0.94 + rnd(Math.floor(sx / 8), row) * 0.12); }
    case 'bed': return mul(hx('#6a463e'), 0.9 + rnd(x, y) * 0.25);
    case 'water': return mod(y + Math.floor(Math.sin(x * 0.2) * 2), 7) === 0 && rnd(Math.floor(x / 6), y) > 0.4 ? hx('#bfe8f8') : hx('#4aa0d8');
    default: return mul(hx('#e8cf98'), 0.95 + rnd(x, y) * 0.1);
  }
};

/** Schichten: 0 Garten, 1…n Ebenen, n+1 Erdreich für den Keller */
export function paintFloors(m: Model, season: Season = 'summer') {
  const h = m.house, W = Math.round(h.plot[2] * PX), H = Math.round(h.plot[3] * PX), n = m.levels.length + 2, out = new Uint8Array(W * H * 4 * n);
  const [x0, y0] = h.plot, gi = m.ground;
  const put = (l: number, k: number, c: C, f = 1) => { const o = (l * W * H + k) * 4; out[o] = Math.min(255, c[0] * f); out[o + 1] = Math.min(255, c[1] * f); out[o + 2] = Math.min(255, c[2] * f); out[o + 3] = 255; };
  const near = (r: Rect, grow: number, fn: (k: number, d: number) => void) => {
    const c = corners({ ...r, hw: r.hw + grow, hd: r.hd + grow }), a = Math.max(0, Math.floor((Math.min(...c.map((p) => p[0])) - x0) * PX)), b = Math.min(W - 1, Math.ceil((Math.max(...c.map((p) => p[0])) - x0) * PX));
    const e = Math.max(0, Math.floor((Math.min(...c.map((p) => p[1])) - y0) * PX)), f = Math.min(H - 1, Math.ceil((Math.max(...c.map((p) => p[1])) - y0) * PX));
    for (let j = e; j <= f; j++) for (let i = a; i <= b; i++) { const d = rectDist(r, x0 + (i + 0.5) / PX, y0 + (j + 0.5) / PX); if (d < grow) fn(j * W + i, d); }
  };
  const dim = (l: number, k: number, f: number) => { const o = (l * W * H + k) * 4; out[o] *= f; out[o + 1] *= f; out[o + 2] *= f; };
  m.levels.forEach((lm, li) => {
    const L = li + 1, lv = lm.level, boxes = lv.rooms.map((r) => [Math.min(...r.outline.map((p) => p[0])), Math.min(...r.outline.map((p) => p[1])), Math.max(...r.outline.map((p) => p[0])), Math.max(...r.outline.map((p) => p[1]))]);
    lv.rooms.forEach((r, q) => {
      const b = boxes[q];
      for (let j = Math.max(0, Math.floor((b[1] - y0) * PX)); j < Math.min(H, Math.ceil((b[3] - y0) * PX)); j++) for (let i = Math.max(0, Math.floor((b[0] - x0) * PX)); i < Math.min(W, Math.ceil((b[2] - x0) * PX)); i++)
        if (inPoly(r.outline, x0 + (i + 0.5) / PX, y0 + (j + 0.5) / PX)) put(L, j * W + i, floorColor(r.floor, i, j));
    });
    // Schwellen unter Wänden und in Türen. Oben etwas schmaler, sonst schiene die Kante außen als Punktlinie durch
    const slim = (r: Rect): Rect => (li === gi ? r : { ...r, hd: Math.max(0.02, r.hd - 0.07), hw: Math.max(0.02, r.hw - 0.07) });
    for (const w of lm.walls) for (const p of solidParts(w, () => false)) near(slim(partRect(w, p)), 0.001, (k) => { if (!out[(L * W * H + k) * 4 + 3]) put(L, k, hx('#a89a92')); });
    // weiche Schatten an Wänden und unter Möbeln, wie in den Zimmerecken des 2D-Hauses
    for (const w of lm.walls) for (const p of solidParts(w, (o) => o.sill === 0)) near(partRect(w, p), 0.2, (k, d) => dim(L, k, d < 0.08 ? 0.74 : 0.88));
    for (const it of [...lv.furniture]) if (!isFlat(it) && !isMounted(it)) near(itemRect(it), 0.12, (k) => dim(L, k, 0.72));
    // Dachraum neben den Zimmern: Dielen bis an die Schräge, damit man beim Hineinsehen nicht ins Geschoss darunter fällt
    const over = h.roofs.filter((r) => reaches(r, lv));
    if (over.length) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; if (!out[(L * W * H + k) * 4 + 3] && over.some((r) => { const x = x0 + (i + 0.5) / PX, y = y0 + (j + 0.5) / PX, a = r.area; return x > a[0] + 0.07 && y > a[1] + 0.07 && x < a[0] + a[2] - 0.07 && y < a[1] + a[3] - 0.07 && roofZ(r, x, y)! > lv.elevation - 0.05; })) put(L, k, floorColor('deck', i, j), 0.62); }
    for (const s of m.stairs) if (s.to === li) for (const t of holeTreads(s, h)) near(t, 0.002, (k) => { out[(L * W * H + k) * 4 + 3] = 0; });
  });
  // Garten mit Loch unter dem Haus
  const cellar = m.levels.filter((l) => l.level.elevation < -0.5).map((l) => l.index + 1);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, inside = out[((gi + 1) * W * H + k) * 4 + 3] > 0 || m.levels[gi].level.rooms.some((r) => inPoly(r.outline, x0 + (i + 0.5) / PX, y0 + (j + 0.5) / PX));
    if (!inside) put(0, k, lawnColor(i, j, season));
    if (!cellar.some((l) => out[(l * W * H + k) * 4 + 3])) put(n - 1, k, hx(rnd(Math.floor(i / 3), Math.floor(j / 2)) > 0.9 ? '#6d4a48' : rnd(i, j) > 0.96 ? '#2f1f31' : '#4d3038'));
  }
  for (const a of h.outside.areas) {
    const xs = a.outline.map((p) => p[0]), ys = a.outline.map((p) => p[1]);
    for (let j = Math.max(0, Math.floor((Math.min(...ys) - y0) * PX)); j < Math.min(H, (Math.max(...ys) - y0) * PX); j++) for (let i = Math.max(0, Math.floor((Math.min(...xs) - x0) * PX)); i < Math.min(W, (Math.max(...xs) - x0) * PX); i++) {
      const k = j * W + i, x = x0 + (i + 0.5) / PX, y = y0 + (j + 0.5) / PX;
      if (!out[k * 4 + 3] || !inPoly(a.outline, x, y)) continue;
      const d = Math.min(...a.outline.map((p, q) => segDist(x, y, p, a.outline[(q + 1) % a.outline.length])));
      if (white(season) && a.type === 'water' && !a.floor) { put(0, k, rnd(Math.floor((i + j) / 9), Math.floor((i - j) / 13)) > 0.9 ? hx('#f4faff') : hx('#b8dcf0'), d < 0.06 ? 0.8 : 1); continue; }
      if (white(season) && snowy(a.type, i, j)) { put(0, k, SNOW, d < 0.06 ? 0.88 : 0.97); continue; }
      if (a.type === 'water' && !a.floor && d < 0.17) { const q = Math.floor((i + j * 0.4) / 5), s = rnd(q, Math.floor((j - i * 0.3) / 4)); put(0, k, mul(hx(['#b8b4c0', '#9894a8', '#c8c0b8', '#8a8c9c'][Math.floor(s * 4)]), d < 0.04 || d > 0.14 ? 0.72 : 1)); continue; } // Ufersteine
      if (a.floor === 'gravel_lawn' && d < 0.3 && rnd(Math.floor(i / 2), Math.floor(j / 2)) * 0.3 > d) continue; // wächst in den Rasen hinein
      put(0, k, a.floor ? floorColor(a.floor, i, j, season) : outdoor(a.type, i, j), d < 0.06 ? (a.type === 'water' && !a.floor ? 0.6 : 0.78) : 1);
    }
  }
  // Laub unter den Bäumen
  if (season === 'autumn') for (const it of h.outside.items) if (it.type === 'tree') { const R = it.height * 0.42 * PX, ci = (it.at[0] - x0) * PX, cj = (it.at[1] - y0) * PX; for (let q = 0; q < R * R * 0.16; q++) { const a = rnd(q, 1) * 6.28, d = Math.sqrt(rnd(q, 2)) * R, i = Math.round(ci + Math.cos(a) * d), j = Math.round(cj + Math.sin(a) * d), k = j * W + i; if (i < 0 || j < 0 || i >= W - 1 || j >= H || !out[k * 4 + 3]) continue; const c = hx(['#e2863a', '#c4483a', '#f2b84a', '#a86a34'][q % 4]); put(0, k, c); if (out[k * 4 + 7]) put(0, k + 1, c, 0.86); } }
  for (const w of m.levels[gi].walls) for (const p of solidParts(w, () => false)) near(partRect(w, p), 0.3, (k, d) => dim(0, k, d < 0.12 ? 0.66 : 0.82));
  for (const r of h.roofs) if (r.porch) { const q = porch(r); near(q.area, 0.1, (k) => dim(0, k, 0.76)); q.posts.forEach((c) => near(c, 0.1, (k) => dim(0, k, 0.8))); }
  for (const it of h.outside.items) {
    if (it.type === 'carport') { near(itemRect(it), 0.1, (k) => dim(0, k, 0.72)); posts(it).forEach((r) => near(r, 0.1, (k) => dim(0, k, 0.8))); }
    else if (it.type === 'play_tower') playRects(it).forEach((r) => near(r, 0.1, (k) => dim(0, k, 0.8)));
    else if (!isMounted(it) && !isFlat(it)) { const r = itemRect(it), tree = it.type === 'tree' || it.type === 'conifer', s = tree ? it.height * 0.22 : 0; near(tree ? { ...r, hw: 0, hd: 0 } : r, tree ? s : 0.14, (k) => dim(0, k, tree ? 0.86 : 0.72)); }
  }
  return { W, H, n, data: out };
}

/* ---------- Licht ---------- */
/** R = alle Lampen (abends), G = Tageslicht, A = unter freiem Himmel (dort gilt der Sonnenschatten), B = nur Außenlampen und Hauseingang, für die Hauswand von außen. Wände werfen Schatten, durch Türen und Fenster fällt Licht. */
export function paintLight(m: Model, off: { level: number; room: number }[] = [], dead: Set<string> = new Set()) {
  const { nx, ny, x0, y0 } = m, n = m.levels.length, data = new Uint8Array(nx * ny * 4 * n);
  m.levels.forEach((lm, li) => {
    const open = (k: number) => { const r = lm.room[k]; return r < 0 || lv.rooms[r].open; }, lamp = new Float32Array(nx * ny), front = new Float32Array(nx * ny), day = new Float32Array(nx * ny), lv = lm.level;
    for (let k = 0; k < nx * ny; k++) { const r = lm.room[k]; day[k] = r < 0 || lv.rooms[r].open ? 1 : 0.62; }
    const cast = (t: Float32Array, x: number, y: number, rad: number, power: number) => {
      const q = Math.ceil(rad / CELL), ci = Math.floor((x - x0) / CELL), cj = Math.floor((y - y0) / CELL);
      for (let j = Math.max(0, cj - q); j <= Math.min(ny - 1, cj + q); j++) for (let i = Math.max(0, ci - q); i <= Math.min(nx - 1, ci + q); i++) {
        const dx = i - ci, dy = j - cj, d = Math.hypot(dx, dy) * CELL;
        if (d >= rad || lm.solid[j * nx + i]) continue;
        let ok = true;
        for (let s = 1, e = Math.max(Math.abs(dx), Math.abs(dy)); s < e; s++) if (lm.solid[Math.round(cj + (dy * s) / e) * nx + Math.round(ci + (dx * s) / e)]) { ok = false; break; }
        if (ok) t[j * nx + i] += power * Math.pow(1 - d / rad, 1.2);
      }
    };
    const out = (x: number, y: number) => off.some((o) => o.level === li && inPoly(lv.rooms[o.room].outline, x, y));
    for (const r of lv.rooms) if (r.light && !r.open && !dead.has(r.id) && !off.some((o) => o.level === li && lv.rooms[o.room] === r)) { const p = innerPoint(r.outline), s = Math.sqrt(areaOf(r.outline)); cast(lamp, p[0], p[1], Math.max(2.6, Math.min(6.5, s * 1.35)), 0.72); }
    for (const it of [...lv.furniture, ...(li === m.ground ? h().outside.items : [])]) {
      if (out(...it.at) || dead.has(it.id)) continue;
      if (it.type === 'wall_lamp') { const v = VEC[it.facing], x = it.at[0] + v[0] * 0.2, y = it.at[1] + v[1] * 0.2; cast(lamp, x, y, 3.6, 0.9); cast(front, x, y, 3.6, 0.9); }
      if (it.type === 'floor_lamp') cast(lamp, ...it.at, 3.2, 0.7);
      if (it.type === 'nightstand') cast(lamp, ...it.at, 2, 0.6);
      if (it.type === 'lantern') { cast(lamp, ...it.at, 5, 0.95); cast(front, ...it.at, 5, 0.95); }
    }
    for (const w of lm.walls) for (const o of w.ops) {
      const s = o.offset + o.width / 2, t = w.wall.thickness / 2 + 0.15;
      for (const side of [1, -1]) {
        const p = wallAt(w, s, t * side), q = wallAt(w, s, -t * side), rp = lv.rooms.findIndex((r) => inPoly(r.outline, ...p) && !r.open), rq = lv.rooms.findIndex((r) => inPoly(r.outline, ...q) && !r.open);
        if (rp >= 0 && rq < 0 && (o.type === 'window' || o.type === 'glass_door')) cast(day, ...p, 4.2, 0.34 * Math.min(1.6, o.width));
        if (rp < 0 && rq >= 0 && o.type === 'entrance') { cast(lamp, ...p, 3.4, 0.85); cast(front, ...p, 3.4, 0.85); }
      }
    }
    for (let k = 0; k < nx * ny; k++) { const o = (li * nx * ny + k) * 4; data[o + 2] = Math.min(1, front[k]) * 255; data[o + 3] = open(k) ? 255 : 0; data[o] = Math.min(1, lamp[k]) * 255; data[o + 1] = Math.min(1, day[k]) * 255; }
  });
  function h() { return m.house; }
  return { nx, ny, n, data };
}
