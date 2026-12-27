/* Was gibt es in diesem Haus? Ohne Verbindung wird alles gezeigt, mit Verbindung nur das Verknüpfte. */
import { DWD, E, FORECAST, WEATHER } from '../entities';
import { isConnected } from '../data/live';
import { mode } from '../state';
import { L } from '../i18n';
import { config } from './store';

const RULES = {
  pv: () => !!E.pv,
  grid: () => !!(E.imp || E.exp || E.gridPower),
  batt: () => !!E.soc,
  // Der Hausverbrauch ergibt sich erst mit Netzzähler, mit PV auch für die Einspeisung
  house: () => !!(E.gridPower || (E.imp && (E.exp || !E.pv))),
  // Zählerstände: ohne sie gibt es keine Mengen, nur Momentanwerte
  yield: () => !!E.total,
  imported: () => !!E.totImp,
  exported: () => !!E.totExp,
  consumption: () => !!(E.totImp && ((!E.pv && !E.total) || (E.total && E.totExp))),
  balance: () => !!(E.total && E.totImp && E.totExp),
  outdoor: () => !!E.tout,
  wp: () => !!E.wp,
  tank: () => !!(E.water || E.dhw),
  heat: () => !!E.heat,
  vent: () => !!E.fan,
  car: () => !!(E.carSoc || E.car),
  bins: () => !!E.cal,
  temp: () => !!(E.tout || E.weather),
  living: () => !!E.living,
  forecast: () => !!FORECAST[0],
  weather: () => !!E.weather,
  station: () => Object.values(WEATHER).some(Boolean),
  warnings: () => !!(DWD.warning || DWD.advance),
  machine: () => Object.entries(E).some(([k, v]) => !!v && (k.startsWith('m') && k !== 'me' && k !== 'meteo' || k.startsWith('cop') || k === 'compressor')),
  curve: () => !!(E.kCold && E.kWarm && E.kVlCold && E.kVlWarm),
  heatStats: () => !!(E.wpTot && E.heatTot),
  sg: () => !!(E.sg1 || E.sg2),
  system: () => !!E.power,
  dish: () => !!(E.dishState || E.dishDone),
  dryer: () => !!E.dryer,
  fridge: () => !!E.fridge,
  wardrobe: () => !!E.lampWardrobe,
  socket: () => !!E.lampSocket,
  me: () => !!E.me,
};
export type Feature = keyof typeof RULES;

/** zeigt die Oberfläche gerade echte Werte? */
export const realData = () => mode === 'live' || (mode === 'past' && isConnected());
export const has = (f: Feature) => !realData() || RULES[f]();

export const carName = () => config.options.carName || L.common.car;
