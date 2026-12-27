/* Die Felder der Einrichtung, nach Bereichen. Namen und Hinweise stehen in den Sprachdateien. */
export interface Group { id: string; fields: [key: string, domains: string][] }

const sensors = (...keys: string[]): [string, string][] => keys.map((k) => [k, 'sensor']);

export const GROUPS: Group[] = [
  { id: 'family', fields: ['me', 'p2', 'p3', 'p4', 'p5', 'p6'].map((k) => [k, 'person']) },
  { id: 'energy', fields: sensors('pv', 'imp', 'exp', 'gridPower') },
  { id: 'battery', fields: sensors('soc', 'chg', 'dis', 'batteryPower') },
  { id: 'forecast', fields: sensors('fc0', 'fc1', 'fc2', 'fc3', 'fc4', 'fc5', 'fc6', 'rest', 'in30', 'in60', 'meteo') },
  { id: 'meters', fields: sensors('total', 'totImp', 'totExp', 'chgTot', 'disTot', 'wpTot', 'heatTot') },
  { id: 'weather', fields: [['weather', 'weather'], ...sensors('tout', 'hum', 'wind', 'wdir', 'rain', 'living', 'rise', 'set')] },
  { id: 'station', fields: sensors('wsFeels', 'wsDew', 'wsHum', 'wsPress', 'wsWind', 'wsGust', 'wsGustMax', 'wsDir', 'wsRate', 'wsRainDay', 'wsRainWeek', 'wsRainMonth', 'wsRainYear', 'wsSun', 'wsUv') },
  { id: 'dwd', fields: [...sensors('dwdWarning', 'dwdAdvance', 'dwdReport'), ['radar', 'camera']] },
  { id: 'water', fields: [['water', 'water_heater'], ['dhw', 'sensor'], ['heat', 'climate'], ['wp', 'sensor'], ['power', 'select'], ['sg1', 'switch'], ['sg2', 'switch']] },
  { id: 'heatpump', fields: [
    ...sensors('mFlow', 'mReturn', 'mPhe', 'mTarget', 'mEvaIn', 'mEvaOut', 'mLitres', 'mAir', 'mHz', 'mDischarge', 'mEev', 'mFanRpm', 'mPumpPct'),
    ['mPump', 'binary_sensor switch'], ['compressor', 'binary_sensor switch'], ['starts', 'counter sensor'], ...sensors('copLive', 'copDay', 'copAvg', 'mDefrosts', 'mWay', 'mDefrost', 'mMode', 'mBackup'), ['mBooster', 'binary_sensor switch'],
  ] },
  { id: 'curve', fields: [['kCold', 'number'], ['kVlCold', 'number'], ['kWarm', 'number'], ['kVlWarm', 'number']] },
  { id: 'vent', fields: [
    ['fan', 'fan'], ['ventHome', 'number'], ['ventAway', 'number'], ['ventBoost', 'number'],
    ...sensors('ventCo2', 'ventHum', 'ventOutdoor', 'ventSupply', 'ventExtract', 'ventExhaust', 'ventRpm', 'ventFilter'),
    ['ventPause', 'input_boolean switch'], ['ventTarget', 'sensor number input_number'], ['ventModus', 'sensor input_select'],
  ] },
  { id: 'car', fields: [...sensors('carSoc', 'car', 'carRest'), ['carTracker', 'device_tracker'], ['carPlug', 'binary_sensor input_boolean']] },
  { id: 'home', fields: [
    ['lampWardrobe', 'light switch'], ['lampSocket', 'light switch'], ...sensors('dryer', 'fridge', 'dishState', 'dishDone', 'dishProgress', 'dishEnd', 'dishRinse'),
  ] },
  { id: 'bins', fields: [['cal', 'calendar']] },
];
