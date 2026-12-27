// Regeln fürs Wetter im Bild, gleich wie in der 2D-Version: npx esbuild test/wetter.ts --bundle --format=esm --platform=node --outfile=dist/wetter.mjs && node dist/wetter.mjs
import { lies, weather } from '../src/weather';
let bad = 0; const ok = (c: boolean, n: string) => { console.log((c ? 'ok     ' : 'FEHLER ') + n); if (!c) bad++; }, H = 36e5;
ok(weather('sunny', 20, 0, 5).rain === 0, 'Sonne ohne Regen'); ok(weather('sunny', 20, 4, 5).rain === 0.75, 'Regensensor zählt auch bei „sonnig“'); ok(weather('rainy', 0.5, 0, 5).snow === 0.45 && weather('rainy', 0.5, 0, 5).rain === 0, 'Regen bei 0,5 °C wird Schnee'); ok(weather('rainy', null, 0, 5).rain === 0.45, 'ohne Temperatur bleibt es Regen');
ok(weather('lightning', 20, 0, 5).storm && !weather('pouring', 20, 0, 5).storm, 'Gewitter nur bei Blitz'); ok(weather('windy', 20, 0, 5).wind === 1 && weather('cloudy', 20, 0, 110).wind === 1, 'Wind endet bei 1'); ok(weather('__proto__', 20, 0, 5).cloud === 0.5, 'unbekannter Zustand ist neutral'); ok(weather('fog', 5, 0, 0).fog === 1, 'Nebel');
ok(!lies(0, -5, 1e12), 'nie Schnee gesehen'); ok(lies(1e12 - 100 * H, -5, 1e12) && !lies(1e12 - 15 * 24 * H, -5, 1e12), 'bei Frost bleibt er, höchstens 14 Tage'); ok(lies(1e12 - 5 * H, 6, 1e12) && !lies(1e12 - 7 * H, 6, 1e12), 'bei Plusgraden sechs Stunden');
process.exit(bad ? 1 : 0);
