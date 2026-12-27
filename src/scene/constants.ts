/** Maße der Spielwelt in Szenen-Pixeln */
export const WH = 490, GY = 392, PAD = 520, LW = 1200 + PAD * 2;
/** Breite der Welt: mit Spielecke etwas mehr Garten */
export let WW = 1200;
export const WIDE = 1316, NARROW = 1200;
export const setWorld = (w: number) => { WW = w; };
export const HX = 372, HW = 440, MID = HX + HW / 2;
export const roofY = (x: number) =>
  x < MID ? 200 - (x - (HX - 24)) * (104 / (HW / 2 + 24)) : 96 + (x - MID) * (104 / (HW / 2 + 24));
export const BINX = (i: number) => 116 + i * 37;
