/* Vorschläge für die Einrichtung: aus dem Energie-Dashboard, der Entitäten-Liste und üblichen Integrationen.
   Trägt nur ein, was noch leer ist – nichts wird ungefragt überschrieben. */
import type { Config } from './store';

export interface State { entity_id: string; state: string; attributes: Record<string, unknown> }
export interface RegistryEntry { entity_id: string; platform?: string; device_id?: string | null; translation_key?: string | null }
export interface Device { id: string; name?: string | null; name_by_user?: string | null }
interface PowerConfig { stat_rate?: string; stat_rate_inverted?: string; stat_rate_from?: string; stat_rate_to?: string }
export interface EnergySource {
  type: string; stat_energy_from?: string | null; stat_energy_to?: string | null; stat_rate?: string; power_config?: PowerConfig;
  flow_from?: { stat_energy_from: string }[]; flow_to?: { stat_energy_to: string }[]; power?: { stat_rate?: string; power_config?: PowerConfig }[];
}
export interface Sources {
  states: State[]; registry: RegistryEntry[]; devices: Device[]; energy: EnergySource[]; userId?: string;
}

export function suggest(current: Config, src: Sources): { config: Config; added: number } {
  const next: Config = { ...current, entities: { ...current.entities }, options: { ...current.options } };
  const byId = new Map(src.states.map((s) => [s.entity_id, s]));
  const registry = new Map(src.registry.map((r) => [r.entity_id, r]));
  let added = 0;
  const set = (key: string, id: string | null | undefined) => {
    if (!id || next.entities[key] || !byId.has(id)) return false;
    next.entities[key] = id;
    added++;
    return true;
  };
  const ids = src.states.map((s) => s.entity_id);
  const platform = (id: string) => registry.get(id)?.platform ?? '';
  const transKey = (id: string) => registry.get(id)?.translation_key ?? '';
  const deviceClass = (id: string) => byId.get(id)?.attributes.device_class as string | undefined;
  const find = (test: RegExp, filter: (id: string) => boolean = () => true, domain = 'sensor') =>
    ids.find((id) => id.startsWith(domain + '.') && test.test(id) && filter(id));
  const from = (name: string) => (id: string) => platform(id) === name;

  /* ---------- Energie-Dashboard ---------- */
  const power = (pc: PowerConfig | undefined, rate: string | undefined, signed: string, invert: 'invertGrid' | 'invertBattery', plus: string, minus: string) => {
    if (next.entities[signed] || next.entities[plus] || next.entities[minus]) return;
    if (pc?.stat_rate_from || pc?.stat_rate_to) { set(plus, pc.stat_rate_from); set(minus, pc.stat_rate_to); }
    else if (pc?.stat_rate_inverted) { if (set(signed, pc.stat_rate_inverted)) next.options[invert] = true; }
    else set(signed, pc?.stat_rate ?? rate);
  };
  for (const s of src.energy) {
    const out = s.stat_energy_from ?? s.flow_from?.[0]?.stat_energy_from, into = s.stat_energy_to ?? s.flow_to?.[0]?.stat_energy_to;
    if (s.type === 'grid') {
      set('totImp', out); set('totExp', into);
      // positiv = Bezug
      power(s.power_config ?? s.power?.[0]?.power_config, s.stat_rate ?? s.power?.[0]?.stat_rate, 'gridPower', 'invertGrid', 'imp', 'exp');
    } else if (s.type === 'solar') {
      set('total', out); set('pv', s.stat_rate);
    } else if (s.type === 'battery') {
      set('disTot', out); set('chgTot', into);
      // positiv = Entladen
      power(s.power_config, s.stat_rate, 'batteryPower', 'invertBattery', 'dis', 'chg');
    }
  }
  set('soc', find(/batter|akku/, (id) => deviceClass(id) === 'battery' && /soc|state_of_charge|ladestand/.test(id)));

  /* ---------- Home Assistant selbst ---------- */
  set('weather', ids.find((id) => id.startsWith('weather.')));
  set('rise', 'sensor.sun_next_rising');
  set('set', 'sensor.sun_next_setting');
  const persons = () => ids.filter((id) => id.startsWith('person.') && !Object.values(next.entities).includes(id));
  if (src.userId) set('me', ids.find((id) => id.startsWith('person.') && byId.get(id)!.attributes.user_id === src.userId));
  set('me', persons()[0]);
  // übrige Personen der Reihe nach, die Figuren wählt man danach selbst
  for (const key of ['p2', 'p3', 'p4', 'p5', 'p6']) if (!next.entities[key]) { const id = persons()[0]; if (id) set(key, id); }
  set('cal', find(/abfall|muell|müll|waste|trash|garbage|recycl|entsorg|bin_collection/, () => true, 'calendar') ?? ids.find((id) => id.startsWith('calendar.') && platform(id) === 'waste_collection_schedule'));
  const one = (domain: string) => { const list = ids.filter((id) => id.startsWith(domain + '.')); return list.length === 1 ? list[0] : undefined; };
  set('water', one('water_heater'));
  set('heat', one('climate'));
  set('living', find(/living|wohnzimmer/, (id) => deviceClass(id) === 'temperature'));

  /* ---------- PV-Prognose ---------- */
  const solcast = [/_(today|heute)$/, /_(tomorrow|morgen)$/, /_(day|tag)_3$/, /_(day|tag)_4$/, /_(day|tag)_5$/, /_(day|tag)_6$/, /_(day|tag)_7$/];
  solcast.forEach((re, i) => set('fc' + i, find(/forecast|prognose/, (id) => /solcast/.test(id) && re.test(id))));
  set('rest', find(/solcast.*(remaining|verbleibende)/));
  set('in30', find(/solcast.*(30_min)/));
  set('in60', find(/solcast.*(1_hour|1_stunde|60_min)/));
  set('fc0', find(/energy_production_today(_\d)?$/));
  set('fc1', find(/energy_production_tomorrow(_\d)?$/));
  set('rest', find(/energy_production_today_remaining/));

  /* ---------- Wetterstation ---------- */
  const stations = ['ecowitt', 'ecowitt_iot', 'ambient_station', 'weatherflow', 'weatherflow_cloud'];
  const station = (re: RegExp, not?: RegExp) => find(re, (id) => (stations.includes(platform(id)) || /ecowitt/.test(id)) && !(not && not.test(id)));
  set('wsFeels', station(/feels_like/));
  set('wsDew', station(/dew_?point/, /indoor/));
  set('wsHum', station(/outdoor_humidity/));
  set('wsPress', station(/pressure_relative|relative_pressure/));
  set('wsWind', station(/wind_speed/));
  set('wsGust', station(/wind_gust/, /max/));
  set('wsGustMax', station(/max_daily_gust/));
  set('wsDir', station(/wind_direction/));
  set('wsRate', station(/rain_rate/));
  set('wsRainDay', station(/daily_rain/));
  set('wsRainWeek', station(/weekly_rain/));
  set('wsRainMonth', station(/monthly_rain/));
  set('wsRainYear', station(/yearly_rain/));
  set('wsSun', station(/solar_radiation/));
  set('wsUv', station(/uv_index/));
  set('tout', station(/outdoor_temperature/));
  set('hum', next.entities.wsHum);
  set('wind', next.entities.wsWind);
  set('wdir', next.entities.wsDir);
  set('rain', next.entities.wsRate);

  /* ---------- Deutscher Wetterdienst ---------- */
  set('dwdWarning', find(/aktuelle_warnstufe|current_warning_level/) ?? find(/./, (id) => transKey(id) === 'current_warning_level' && platform(id) === 'dwd_weather_warnings'));
  set('dwdAdvance', find(/vorwarnstufe|advance_warning_level/) ?? find(/./, (id) => transKey(id) === 'advance_warning_level' && platform(id) === 'dwd_weather_warnings'));
  set('dwdReport', find(/wetterbericht|weather_report/, from('dwd_weather')));
  set('radar', find(/dwd.*(precipitation|niederschlag|radar)|weather_maps/, () => true, 'camera'));

  /* ---------- Lüftung (Vallox-Integration) ---------- */
  const vallox = (key: string, domain = 'sensor') => find(/./, (id) => platform(id) === 'vallox' && transKey(id) === key, domain);
  set('fan', ids.find((id) => id.startsWith('fan.') && (platform(id) === 'vallox' || /vallox/.test(id))));
  set('ventHome', vallox('fan_speed_home', 'number'));
  set('ventAway', vallox('fan_speed_away', 'number'));
  set('ventBoost', vallox('fan_speed_boost', 'number'));
  set('ventOutdoor', vallox('outdoor_air'));
  set('ventSupply', vallox('supply_air'));
  set('ventExtract', vallox('extract_air'));
  set('ventExhaust', vallox('exhaust_air'));
  set('ventRpm', vallox('extract_fan_speed'));
  set('ventFilter', vallox('remaining_time_for_filter'));
  set('ventCo2', find(/./, (id) => platform(id) === 'vallox' && deviceClass(id) === 'carbon_dioxide'));
  set('ventHum', find(/./, (id) => platform(id) === 'vallox' && deviceClass(id) === 'humidity'));

  /* ---------- Samsung-Wärmepumpe über EHS-Sentinel ---------- */
  const ehs: [string, string, string?][] = [
    ['wp', 'outdoorcontrolwattmeterallunit'], ['wpTot', 'outdoorcontrolwattmeterallunitaccum'], ['heatTot', 'intotalgeneratedpower'], ['dhw', 'indoordhwcurrenttemp'],
    ['mFlow', 'intempwateroutletzone1f'], ['mReturn', 'indoorwaterintemp'], ['mPhe', 'indoorwaterouttemp'], ['mEvaIn', 'evaintemp'], ['mEvaOut', 'evaouttemp'], ['mLitres', 'inflowsensorcalc'],
    ['mAir', 'outdoorouttemp'], ['mHz', 'outdoorcomp1runhz'], ['mDischarge', 'outdoordischargetemp1'], ['mEev', 'outdoormaineev1'], ['mFanRpm', 'outdoorfanrpm1'], ['mPumpPct', 'inwaterpumppwmvalue'],
    ['mTarget', 'ehssentinelcurrenttargetflowtemp'], ['mDefrosts', 'ehssentineldefrostcounter'], ['mWay', 'dhwvalve'], ['mDefrost', 'outdoordefroststep'], ['mMode', 'indoorrealopmode'], ['mBackup', 'inbackupheater'],
    ['compressor', 'outdoorcomp1status', 'binary_sensor'], ['mPump', 'instatewaterpump', 'binary_sensor'], ['mBooster', 'inboosterheater', 'binary_sensor'], ['power', 'power', 'select'],
    ['kCold', 'infsv2011', 'number'], ['kWarm', 'infsv2012', 'number'], ['kVlCold', 'infsv2021', 'number'], ['kVlWarm', 'infsv2022', 'number'],
  ];
  for (const [key, suffix, domain = 'sensor'] of ehs) set(key, find(new RegExp(`samsung_ehssentinel_${suffix}$`), () => true, domain));

  /* ---------- Auto: Gerät mit Standort und Ladestand (keine Telefone) ---------- */
  for (const tracker of ids.filter((id) => id.startsWith('device_tracker.') && platform(id) !== 'mobile_app')) {
    const device = registry.get(tracker)?.device_id;
    if (!device) continue;
    const mine = src.registry.filter((r) => r.device_id === device).map((r) => r.entity_id);
    const pick = (re: RegExp) => mine.find((id) => id.startsWith('sensor.') && re.test(id) && byId.has(id));
    const soc = pick(/state_of_charge$|_soc$|battery_level$|ladestand$/);
    if (!soc || !pick(/charg|range|reichweite|odometer|lade/)) continue;
    set('carTracker', tracker);
    set('carSoc', soc);
    set('car', pick(/charging_power|charge_power|ladeleistung/));
    set('carRest', pick(/remaining_charg|charging_time|restladezeit/));
    const d = src.devices.find((x) => x.id === device);
    if (!next.options.carName && next.entities.carTracker === tracker) next.options.carName = (d?.name_by_user || d?.name || '').slice(0, 40);
    break;
  }

  /* ---------- Haushalt ---------- */
  const connect = (re: RegExp) => find(re, (id) => /dishwasher|geschirr/.test(id));
  set('dishState', connect(/operation_state|betriebszustand/));
  set('dishDone', connect(/program_finished|programm_beendet/));
  set('dishProgress', connect(/program_progress|programm_fortschritt/));
  set('dishEnd', connect(/finish_time|endzeit/));
  set('dishRinse', connect(/rinse_aid|klarspuler/));
  set('dryer', find(/dryer|trockner/, (id) => deviceClass(id) === 'power'));
  set('fridge', find(/fridge|refrigerator|kuhlschrank/, (id) => deviceClass(id) === 'power'));

  return { config: next, added };
}
