/* Der Hund: läuft der gesteuerten Figur hinterher, wartet im Garten und schläft bei Regen und nachts drinnen */
import { GY, HX } from './constants';
import { r } from './draw';
import { map } from './characters';
import { T, light, still } from './view';
import { WX } from './weather';
import { bodies, ch, catInside } from './moves';
import { hasCat, hasDog } from '../data/family';

const PAL: Record<string, string> = { o: '#2a1a16', k: '#c98a4a', K: '#8a5630', w: '#f6ead6', n: '#241830', e: '#241830', r: '#e8486a' };
const BODY = [
  '...............oooo', '..............okkkko', '.............oKKkkekoo', '.............oKKkkkkwno', '.............oKKkkkwwwo', '..ooooooooooooKokkwwoo',
  '.okkkkkkkkkkkkorrrro', '.okkkkkkkkkkkkkkwwo', '.okkkkkkkkkkkkkwwwo', '.oKkkkkkkkkkkkkwwo', '.oKKkwwwwwwwkkkkoo',
];
const LONG = ['..okkoooooookkko', '.okko.......okko', '.okko........okko', 'okko.........okko', 'owwo..........owwo', 'oooo..........oooo'];
const SHORT = ['..okkoooooookkko', '...okko...okko', '...okko...okko', '....okko.okko', '....owwo.owwo', '....oooo.oooo'];
const SIT = [
  '.......oooo', '......okkkko', '.....oKKkkekoo', '.....oKKkkkkwno', '.....oKKkkkwwwo', '......oKokkwwoo', '.....okorrrro', '....okkkkkwwo', '...okkkkkkwwo',
  '..okkkkkkkwwo', '..okkkkkkkkwo', '.oKkkkkkkkkko', '.oKKkkkkokkko', '.oKKkkkkokkko', '.oKKkkkookkko', '.oowwwwoowwwo', '..ooooooooooo',
];
const SLEEP = ['....oooooooooo..ooo', '..ookkkkkkkkkkookkko', '.okkkkkkkkkkkkoKKkkkoo', 'okkkkkkkkkkkkkoKKooowno', 'oKkkkkkkkkkkkwoKKkkwwwo', 'oKKkkkwwwwwwwwwookwwwo', '.oowwoooooowwooooooo'];
const W = 23;

const dog = { x: 1130, t: 1130, dir: -1, hop: -9 };
const HOME = HX + 46;
const asleep = () => Math.abs(dog.x - HOME) < 2 && dog.t === HOME;
const bad = () => WX.rain > 0 || WX.snow > 0 || light < 0.12;

export const bark = () => { dog.hop = T; };
let follow = 0;
export function dogStep(dt: number) {
  if (!hasDog()) return;
  if (bad()) dog.t = HOME;
  else if (ch.present && ch.lift === 0 && !ch.climb) {
    // Abstand halten, erst nach kurzem Zögern hinterher
    const gap = ch.x - dog.x;
    if (Math.abs(gap) > 78) follow += dt; else if (Math.abs(gap) < 40) follow = 0;
    if (follow > 0.5) dog.t = ch.x - Math.sign(gap) * 34;
  } else if (!bodies.some((b) => b.present)) dog.t = 1130;
  if (still) { dog.x = dog.t; return; }
  const d = dog.t - dog.x;
  if (Math.abs(d) < 1) { dog.x = dog.t; if (ch.present && !asleep()) dog.dir = ch.x >= dog.x ? 1 : -1; return; }
  dog.dir = Math.sign(d);
  dog.x += Math.sign(d) * Math.min(Math.abs(d), 165 * dt);
}

export function drawDog() {
  if (!hasDog()) return;
  const x = Math.round(dog.x), flip = dog.dir < 0 ? W : 0, left = x - 11, moving = Math.abs(dog.t - dog.x) >= 1;
  if (!moving && asleep()) {
    const breathe = Math.sin(T * 1.5) > 0.2 ? 1 : 0;
    r(x - 15, GY - 2, 31, 2, '#b8486a'); r(x - 13, GY - 3, 27, 1, '#e07a98');
    map(SLEEP, left, GY - 9 - breathe, PAL);
    return;
  }
  const u = (T - dog.hop) / 0.4, up = u >= 0 && u < 1 ? Math.round(Math.sin(u * Math.PI) * 7) : 0;
  const wag = Math.round(Math.sin(T * (moving ? 14 : 9)) * 2), tx = (dx: number) => (flip ? left + W - dx - 2 : left + dx);
  if (moving) {
    const phase = Math.floor(dog.x / 11) & 1, y = GY - 17 - phase;
    for (let i = 0; i < 6; i++) r(tx(1 - i * 0.6 + (i > 3 ? wag * 0.5 : 0)), y + 5 - i, 2, 2, i > 3 ? PAL.w : PAL.k);
    map(BODY, left, y, PAL, 0, flip); map(phase ? LONG : SHORT, left, y + 11, PAL, 0, flip);
  } else {
    for (let i = 0; i < 7; i++) r(tx(2 - i), GY - 3 - up - (i > 3 ? i - 3 + Math.abs(wag) : 0), 2, 2, i > 4 ? PAL.w : PAL.k);
    map(SIT, left + 3, GY - 17 - up, PAL, 0, flip ? flip - 6 : 0);
    // Zunge an warmen Tagen
    if ((WX.temp ?? 0) > 18) r(tx(16) - (flip ? 0 : 1), GY - 12 - up, 2, 3, '#f08098');
  }
}
/** Klickfläche und Platz der Sprechblase */
export const dogBox = () => [dog.x - 13, GY - 20, 28, 20];
/** wer spricht, wenn keiner daheim ist? */
export const speaker = (): [number, number] =>
  hasCat() ? (catInside() ? [HX + 134, 342] : [1148, GY - 50]) : [dog.x, GY - (asleep() ? 12 : 20)];
