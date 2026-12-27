/* Spielschleife: setzt die Ebenen zu einem Bild zusammen (max. 30 Bilder/s) */
import { D, H, mode, playing, setH, setPlaying, season, binList } from '../state';
import { NARROW, WIDE, WW, WH, PAD, setWorld } from './constants';
import { g, setG, hex, mix, css } from './draw';
import { main, gv, mainCanvas, glowCanvas, wc, wg, lm, mc, mg, sk, ac, acg } from './surfaces';
import { W, Ht, OY, cam, camT, T, mouse, light, dusk, still, setView } from './view';
import { WX } from './weather';
import { L, bake } from './landscape';
import { paintSky, sky } from './sky';
import { figures, cat, dozing, meadow, tags } from './actors';
import { bodies, ch, goTo } from './moves';
import { live } from './household';
import { driveCar, drawCar } from './car';
import { dogStep, drawDog } from './pet';
import { drawSwing } from './swing';
import { playground } from '../data/family';
import { cozyAir } from './cozy';
import { lightmap } from './light';
import { dynamic, emissive, precipitation, reflections } from './effects';
import { deco } from '../data/extras';
import { underground } from './underground';
import { garden } from './garden';
import { loot } from './game';
import { roof } from './roof';
import { revision } from '../config/store';

const layers = L as Record<string, HTMLCanvasElement>;

/** Verbindung zur Oberfläche */
export const hooks = { tick() {}, moved() {}, camera() {}, ended() {} };

let prev = 0, acc = 0, lastCam = 1e9, bakeKey = '', skyKey = '';
export const redrawSigns = () => { lastCam = 1e9; };
export const walkTo = (x: number) => goTo(x);

function frame(ts: number) {
  requestAnimationFrame(frame);
  if (ts - prev < 30) return;
  const dt = Math.min(0.05, (ts - prev) / 1000) || 0;
  prev = ts;
  if (!still) setView({ T: T + dt });
  if (playing) {
    setH(H + dt * 1.5);
    acc += dt;
    if (H >= D.to) { setH(D.to); setPlaying(false); hooks.ended(); hooks.tick(); }
    else if (acc > 0.12) { acc = 0; hooks.tick(); }
  }
  // mit Spielecke ist der Garten breiter
  const width = playground() ? WIDE : NARROW;
  if (width !== WW) { setWorld(width); resize(); }
  driveCar(dt); dogStep(dt);
  if (live(dt)) {
    hooks.moved();
    if (W < WW) setView({ camT: Math.max(0, Math.min(WW - W, ch.x - W / 2)) });
  }
  setView({ cam: Math.round(W >= WW ? (WW - W) / 2 : cam + (camT - cam) * Math.min(1, dt * 8 || 1)) });

  const h = ((H % 24) + 24) % 24;
  setView({ light: Math.max(0, Math.min(1, Math.sin((Math.PI * (h - D.rise)) / (D.set - D.rise)) * 2.2 + 0.12)) });
  setView({ dusk: Math.max(0, 1 - Math.min(Math.abs(h - D.rise), Math.abs(h - D.set)) / 1.4) * (1 - WX.cloud * 0.65) });
  const sKey = [Math.round(H * 12), WX.cond, WX.cloud, W, Ht, mode].join();
  if (sKey !== skyKey) { skyKey = sKey; paintSky(); }
  const bKey = [season(), WX.snow > 0, binList().join(), mode, deco(), WW, revision].join();
  if (bKey !== bakeKey) { bakeKey = bKey; bake(); }

  gv.setTransform(0.5, 0, 0, 0.5, 0, 0);
  gv.clearRect(0, 0, W, Ht);
  setG(main);
  const sun = sky();

  // Landschaft mit Luftperspektive
  setG(wg);
  g.clearRect(0, 0, W, Ht);
  const haze = mix(
    mix(mix(hex('#1c1c50'), hex('#a8dcf4'), light), hex('#f4889a'), dusk),
    mix(hex('#20273c'), hex('#a8b6c8'), light),
    Math.min(1, Math.max(0, WX.cloud - 0.45) * 1.7),
  );
  for (const [name, f, fog] of [['far', 0.1, 0.34], ['hills', 0.22, 0.24], ['village', 0.4, 0.16], ['trees', 0.65, 0.09]] as const) {
    g.drawImage(layers[name], Math.round(-PAD - cam * f - mouse * f * 14), OY);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = css(haze, Math.min(0.8, fog + WX.fog * 0.25));
    g.fillRect(0, 0, W, Ht);
    g.globalCompositeOperation = 'source-over';
  }
  g.drawImage(layers.ground, -PAD - cam, OY);
  g.fillStyle = '#2f1f31';
  g.fillRect(0, OY + WH, W, 9);
  g.drawImage(layers.house, -PAD - cam, OY);
  g.save();
  g.translate(-cam, OY);
  drawSwing(); drawCar(false); dynamic(undefined); underground(); meadow(season(), WX.snow > 0); garden(); drawCar(true);
  g.restore();
  g.drawImage(layers.front, Math.round(-PAD - cam * 1.12 - mouse * 16 + WW * 0.06), OY + 2);

  // Beleuchtung nur auf die Welt anwenden, nicht auf den Himmel
  lightmap();
  mg.globalCompositeOperation = 'source-over';
  mg.clearRect(0, 0, W, Ht);
  mg.drawImage(lm, 0, 0, W, Ht);
  mg.globalCompositeOperation = 'destination-in';
  mg.drawImage(wc, 0, 0);
  wg.globalCompositeOperation = 'multiply';
  wg.drawImage(mc, 0, 0);
  wg.globalCompositeOperation = 'source-over';

  // Figur und Katze auf eigener Ebene: gleiches Licht, aber vor Fernseher, LEDs und Kabeln
  setG(acg);
  g.clearRect(0, 0, W, Ht);
  g.save();
  g.translate(-cam, OY);
  cat(); drawDog(); figures();
  g.restore();
  mg.globalCompositeOperation = 'source-over';
  mg.clearRect(0, 0, W, Ht);
  mg.drawImage(lm, 0, 0, W, Ht);
  mg.globalCompositeOperation = 'destination-in';
  mg.drawImage(ac, 0, 0);
  acg.globalCompositeOperation = 'multiply';
  acg.drawImage(mc, 0, 0);
  acg.globalCompositeOperation = 'source-over';
  wg.drawImage(ac, 0, 0); // für die Spiegelungen in den Pfützen

  setG(main);
  g.drawImage(wc, 0, 0);
  reflections();
  emissive(still ? 0 : dt, sun);
  loot();
  roof();
  g.drawImage(ac, 0, 0);
  // auch das Leuchten hinter der Figur ausstanzen
  gv.globalCompositeOperation = 'destination-out';
  gv.drawImage(ac, 0, 0);
  gv.globalCompositeOperation = 'source-over';
  for (const b of bodies) if (b.present) cozyAir(b, dozing(b));
  tags();
  precipitation(dt);
  if (cam !== lastCam) { lastCam = cam; hooks.camera(); }
}

export function resize() {
  const v = document.querySelector<HTMLElement>('#view')!;
  // Das Haus muss in der Höhe immer ganz passen (auch verkleinert). In der Breite wird lieber geschwenkt.
  const fit = v.clientHeight / WH;
  const k = Math.max(Math.min(1, fit), Math.min(v.clientWidth / WW, fit));
  const w = Math.ceil(v.clientWidth / k), h = Math.ceil(v.clientHeight / k);
  setView({ K: k, W: w, Ht: h, OY: h - WH });
  for (const e of [mainCanvas, wc, mc, sk, ac]) { e.width = w; e.height = h; }
  for (const e of [glowCanvas, lm]) { e.width = Math.ceil(w / 2); e.height = Math.ceil(h / 2); }
  for (const e of [mainCanvas, glowCanvas]) { e.style.width = w * k + 'px'; e.style.height = h * k + 'px'; }
  setView({ camT: Math.max(0, Math.min(WW - w, ch.x - w / 2)) });
  lastCam = 1e9;
  skyKey = '';
  document.querySelector<HTMLElement>('#signs')!.style.fontSize = Math.max(11, Math.min(14, k * 9)) + 'px';
}

export const startEngine = () => requestAnimationFrame(frame);
