/* Die Zeichenflächen: Bild, Leuchten, Welt, Lichtkarte, Maske, Himmel */
import { setG } from './draw';

export const mk = (w: number, h: number) => {
  const e = document.createElement('canvas');
  e.width = w;
  e.height = h;
  return e;
};
export const mainCanvas = document.querySelector<HTMLCanvasElement>('#c')!;
export const glowCanvas = document.querySelector<HTMLCanvasElement>('#glow')!;
export const main = mainCanvas.getContext('2d')!;
export const gv = glowCanvas.getContext('2d')!;
export const wc = mk(1, 1), lm = mk(1, 1), mc = mk(1, 1), sk = mk(1, 1);
export const wg = wc.getContext('2d')!, lg = lm.getContext('2d')!, mg = mc.getContext('2d')!, sg_ = sk.getContext('2d')!;
/** eigene Ebene für Figur und Katze */
export const ac = mk(1, 1), acg = ac.getContext('2d')!;
setG(main);
