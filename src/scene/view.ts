/* Kamera, Skalierung und Tageslicht */
export let W = 1200, Ht = 540, K = 1.3, OY = 50, cam = 0, camT = 0, T = 0, mouse = 0, light = 1, dusk = 0;

export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

type View = { W: number; Ht: number; K: number; OY: number; cam: number; camT: number; T: number; mouse: number; light: number; dusk: number };
export function setView(v: Partial<View>) {
  ({ W = W, Ht = Ht, K = K, OY = OY, cam = cam, camT = camT, T = T, mouse = mouse, light = light, dusk = dusk } = v);
}
