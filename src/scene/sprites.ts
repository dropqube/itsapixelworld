/* Eigene Grafiken: jede Datei src/sprites/<name>.png ersetzt das gleichnamige Objekt. */
import { g } from './draw';
import { OBJECTS } from './objects';

const files = import.meta.glob('../sprites/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const images = new Map<string, HTMLImageElement>();

export async function loadSprites() {
  await Promise.all(
    Object.entries(files).map(async ([path, url]) => {
      const name = path.split('/').pop()!.replace('.png', '');
      if (!(name in OBJECTS)) return console.warn(`Unbekanntes Sprite "${name}.png" – siehe vorlagen/`);
      const img = new Image();
      // onload statt decode(): decode() kann in Hintergrund-Tabs lange auf sich warten lassen
      await new Promise<void>((done) => {
        img.onload = () => { images.set(name, img); done(); };
        img.onerror = () => { console.warn('Sprite nicht lesbar: ' + path); done(); };
        img.src = url;
      });
    }),
  );
}

/** eigenes Bild zu einem Namen, falls vorhanden (für Bildstreifen wie die Figur) */
export const sprite = (name: string) => images.get(name);

export function obj(name: string, at = 0) {
  const o = OBJECTS[name], img = images.get(name);
  if (!img) return o.draw(at);
  const [x, y, w, h] = o.box(at);
  g.drawImage(img, Math.round(x + w / 2 - img.width / 2), Math.round(y + h - img.height));
}
