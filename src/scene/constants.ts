/** Maße der Spielwelt in Szenen-Pixeln */
export const WW = 1200, WH = 490, GY = 392, PAD = 520, LW = WW + PAD * 2;
export const HX = 372, HW = 440, MID = HX + HW / 2;
export const roofY = (x: number) =>
  x < MID ? 200 - (x - (HX - 24)) * (104 / (HW / 2 + 24)) : 96 + (x - MID) * (104 / (HW / 2 + 24));
export const BINX = (i: number) => 116 + i * 37;
