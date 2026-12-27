/** Alle Entitäten an einer Stelle. Gefüllt wird die Liste aus der Einrichtung (siehe config/). */
export const E = {
  // Wetter
  tout: '', hum: '', wind: '', wdir: '', rain: '', weather: '', rise: '', set: '', living: '',
  // Strom: entweder zwei Sensoren oder einer mit Vorzeichen
  pv: '', imp: '', exp: '', gridPower: '', chg: '', dis: '', batteryPower: '', soc: '',
  // Zähler für Statistik und Erfolge (Langzeitstatistik)
  total: '', totImp: '', totExp: '', chgTot: '', disTot: '', wpTot: '', heatTot: '',
  // PV-Prognose
  rest: '', in30: '', in60: '', meteo: '',
  // Wärmepumpe, Warmwasser, Heizung
  wp: '', dhw: '', sg1: '', sg2: '', power: '', water: '', heat: '',
  // Innenleben der Wärmepumpe
  mFlow: '', mReturn: '', mPhe: '', mEvaIn: '', mEvaOut: '', mLitres: '', copLive: '', copDay: '', copAvg: '', compressor: '', starts: '',
  mAir: '', mHz: '', mDischarge: '', mEev: '', mFanRpm: '', mPumpPct: '', mPump: '', mTarget: '', mDefrosts: '', mWay: '', mDefrost: '', mMode: '', mBackup: '', mBooster: '',
  // Heizkurve: Außentemperatur und Vorlauf je Punkt
  kCold: '', kWarm: '', kVlCold: '', kVlWarm: '',
  // Lüftung: Drehzahl je Profil, Messwerte, optionale Automatik
  fan: '', ventHome: '', ventAway: '', ventBoost: '', ventCo2: '', ventHum: '', ventOutdoor: '', ventSupply: '', ventExtract: '', ventExhaust: '',
  ventRpm: '', ventFilter: '', ventPause: '', ventTarget: '', ventModus: '',
  // Auto
  car: '', carSoc: '', carRest: '', carTracker: '', carPlug: '',
  // Geräte, Lampen, Anwesenheit, Müll
  dishState: '', dishDone: '', dishProgress: '', dishEnd: '', dishRinse: '', dryer: '', fridge: '', lampWardrobe: '', lampSocket: '', me: '', p2: '', p3: '', p4: '', p5: '', p6: '', cal: '',
};
export type EntityKey = keyof typeof E;

/** eigene Wetterstation für die Wetteransicht */
export const WEATHER = {
  feels: '', dew: '', hum: '', press: '', wind: '', gust: '', gustMax: '', dir: '',
  rate: '', rainDay: '', rainWeek: '', rainMonth: '', rainYear: '', sun: '', uv: '',
};

/** DWD: Warnungen, Wetterbericht und Radar */
export const DWD = { warning: '', advance: '', report: '', radar: '' };

/** PV-Prognose: heute, morgen, Tag 3 … 7 */
export const FORECAST = ['', '', '', '', '', '', ''];

const wsKey = (k: string) => 'ws' + k[0].toUpperCase() + k.slice(1);
const DWD_KEYS: Record<keyof typeof DWD, string> = { warning: 'dwdWarning', advance: 'dwdAdvance', report: 'dwdReport', radar: 'radar' };

/** die Zuordnung aus der Einrichtung übernehmen (flache Liste Feld → Entität) */
export function applyEntities(map: Record<string, string>) {
  for (const k of Object.keys(E) as EntityKey[]) E[k] = map[k] || '';
  for (const k of Object.keys(WEATHER) as (keyof typeof WEATHER)[]) WEATHER[k] = map[wsKey(k)] || '';
  for (const k of Object.keys(DWD) as (keyof typeof DWD)[]) DWD[k] = map[DWD_KEYS[k]] || '';
  FORECAST.forEach((_, i) => { FORECAST[i] = map['fc' + i] || ''; });
}

/** alle verknüpften Entitäten */
export const usedIds = () => [...new Set([...Object.values(E), ...Object.values(WEATHER), ...Object.values(DWD), ...FORECAST])].filter(Boolean);
