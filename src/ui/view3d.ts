/* Umschalter zur 3D-Version: erscheint nur, wenn pixelhaus3d.html im selben Ordner liegt */
import { $ } from '../format';

const FILE = 'pixelhaus3d.html';

export async function bindView3d() {
  try {
    const r = await fetch(FILE, { method: 'HEAD', cache: 'no-store' });
    if (!r.ok) return;
    // Home Assistant lässt Dateien aus /local/ 31 Tage im Browser-Cache; mit dem Datum in der Adresse kommt nach einem Update die neue
    const changed = Date.parse(r.headers.get('last-modified') ?? '');
    const link = $<HTMLAnchorElement>('#to-3d');
    link.href = FILE + (changed ? `?v=${changed / 1000}` : '');
    link.hidden = false;
    // im Wandtablet-Modus ist die Kopfzeile ausgeblendet
    const wall = link.cloneNode(true) as HTMLAnchorElement;
    wall.removeAttribute('id');
    wall.className = '';
    $('#wallbar').appendChild(wall);
  } catch { /* keine 3D-Version daneben */ }
}
