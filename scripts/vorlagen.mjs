// Exportiert alle austauschbaren Objekte als PNG nach vorlagen/  (npm run vorlagen)
import { createServer } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';

const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
const { setG } = await server.ssrLoadModule('/src/scene/draw.ts');
const { OBJECTS } = await server.ssrLoadModule('/src/scene/objects.ts');
const { BINX } = await server.ssrLoadModule('/src/scene/constants.ts');

/** Position, an der ein Objekt für die Vorlage gezeichnet wird */
const AT = { 'tonne-bio': BINX(0), 'tonne-rest': BINX(0), 'tonne-single': BINX(0), 'tonne-papier': BINX(0), 'tonne-gelb': BINX(0), laterne: 30 };

function color(c) {
  if (c.startsWith('#')) return [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)).concat(c.length > 7 ? parseInt(c.slice(7, 9), 16) / 255 : 1);
  return c.slice(c.indexOf('(') + 1, -1).split(',').map(Number);
}

/** Minimal-Zeichenfläche: die Zeichenfunktionen brauchen nur fillStyle und fillRect */
function surface(x0, y0, w, h) {
  const px = new Uint8Array(w * h * 4);
  return {
    px,
    fillStyle: '#000000',
    fillRect(x, y, rw, rh) {
      const [r, g, b, a = 1] = color(this.fillStyle);
      for (let j = Math.floor(y - y0); j < Math.floor(y - y0 + rh); j++)
        for (let i = Math.floor(x - x0); i < Math.floor(x - x0 + rw); i++) {
          if (i < 0 || j < 0 || i >= w || j >= h) continue;
          const o = (j * w + i) * 4, under = px[o + 3] / 255, out = a + under * (1 - a);
          if (!out) continue;
          [r, g, b].forEach((v, k) => { px[o + k] = Math.round((v * a + px[o + k] * under * (1 - a)) / out); });
          px[o + 3] = Math.round(out * 255);
        }
    },
  };
}

function png(px, w, h) {
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]), head = Buffer.alloc(4), tail = Buffer.alloc(4);
    head.writeUInt32BE(data.length);
    tail.writeUInt32BE(crc32(body));
    return Buffer.concat([head, body, tail]);
  };
  const info = Buffer.alloc(13);
  info.writeUInt32BE(w, 0);
  info.writeUInt32BE(h, 4);
  info.set([8, 6], 8);
  const rows = Buffer.alloc(h * (w * 4 + 1));
  for (let y = 0; y < h; y++) rows.set(px.subarray(y * w * 4, (y + 1) * w * 4), y * (w * 4 + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', info), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}

mkdirSync('vorlagen', { recursive: true });
for (const [name, object] of Object.entries(OBJECTS)) {
  const at = AT[name] ?? 0;
  const [x, y, w, h] = object.box(at);
  const s = surface(x, y, w, h);
  setG(s);
  object.draw(at);
  writeFileSync(`vorlagen/${name}.png`, png(s.px, w, h));
  console.log(`${name.padEnd(16)} ${w} × ${h}`);
}
await server.close();
