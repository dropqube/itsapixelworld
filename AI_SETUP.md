# Setup with the help of an AI assistant

If your assistant (for example Claude) can read your Home Assistant through MCP, it can prepare the setup for you. It writes a file, you import it. You do not have to link the fields by hand.

## The MCP connection

The assistant needs **entity IDs**, so check what your connection returns. For the official *Model Context Protocol Server* integration (as of Home Assistant 2026.12):

1. **Configure** the integration.
2. Select the **Home Assistant** set of tools. It can access everything and requires an administrator account. **Device control** alone is not enough: it only sees exposed entities and does not return their IDs.
3. Switch on **Read-only**, so the assistant cannot change anything.
4. Connect the assistant to the main URL `/api/mcp`. The URLs of the single tool sets ignore these settings.
5. After the setup, set it back to what you had before.

Other MCP servers for Home Assistant work too if they return entity IDs. Be aware that the assistant, and therefore its provider, can then read your home data, including presence and location.

## Steps

1. Give the assistant access to this file (or paste everything from “Prompt” to the end).
2. Save the answer as `itsapixelworld-setup.json`.
3. In the dashboard: **Live** → **⚙ Setup** → **Import**, check the fields, **Save**. Under a linked field you see the current value of the entity; a wrong ID says that it does not exist.

> [!CAUTION]
> The assistant only needs to **read**. An MCP connection can often also switch things in your house: do not allow that for this task. There is NO support for this project, and an assistant can be wrong. Check every link before you use the controls, especially heating, ventilation and heating curve. Do not publish the file.

## Prompt

Read the entities of my Home Assistant and create a setup file for the dashboard “It's a Pixel World”.

Rules:
- Only read. Do not switch, change, create or delete anything.
- Use only entity IDs that exist. If your tools cannot list entity IDs (for example through a template), stop and tell me.
- Never guess an ID. If you are not sure, leave the field out and tell me why.
- Match the domain given in brackets and check state and unit of each entity.
- If you can read the energy dashboard settings, use them for grid, solar and battery.
- Grid: either `imp` and `exp` (two positive values) or `gridPower` (one signed value, positive = import; set `invertGrid` to true if positive means export).
- Battery: either `chg` and `dis` or `batteryPower` (positive = discharging; set `invertBattery` to true if positive means charging).
- `total`, `totImp`, `totExp`, `chgTot`, `disTot`, `wpTot`, `heatTot` must be ever-increasing energy meters with long-term statistics.
- `fc0` to `fc6` are the forecasted solar yield for today and the following days.
- Family: link up to six `person` entities as `me` and `p2` to `p6`. Ask me which figure (`classic`, `man`, `woman`, `boy`, `girl`) and hair colour (`brown`, `black`, `blond`, `red`, `grey`) each one gets; do not guess from names. Put them into `options.people` in the order `me`, `p2` … `p6`. Also ask for the pet: `cat`, `dog` or `both`.
- Ask me for my electricity price and feed-in tariff per kWh.
- Waste calendar: bins are coloured by keywords in the entry name, which does not work for every local name. If you can read the calendar entries (otherwise ask me for their names), put each name in `options.binKinds` with one of `organic`, `paper`, `packaging`, `residual`. Leave out a trailing text in brackets, for example “Recycling” instead of “Recycling (yellow)”.

Answer with the JSON file, followed by a short list of the fields you were unsure about.

```json
{
  "version": 1,
  "entities": { "pv": "sensor.example_solar_power", "soc": "sensor.example_battery_level" },
  "options": { "language": "auto", "carName": "", "priceImport": 0.30, "priceExport": 0.08, "invertGrid": false, "invertBattery": false, "binKinds": { "Green Bin": "organic" },
    "people": [{ "kind": "woman", "hair": "red" }, { "kind": "boy", "hair": "blond" }], "pet": "cat", "playground": "auto", "showNames": false }
}
```

## Fields

All fields are optional.

**Family and pets**
- `me` (person): Person 1 (first figure)
- `p2` (person): Person 2
- `p3` (person): Person 3
- `p4` (person): Person 4
- `p5` (person): Person 5
- `p6` (person): Person 6

**Power: solar, grid, house**
- `pv` (sensor): Solar power
- `imp` (sensor): Grid import (power)
- `exp` (sensor): Grid export (power)
- `gridPower` (sensor): Signed grid power

**Battery**
- `soc` (sensor): Charge level
- `chg` (sensor): Charging power
- `dis` (sensor): Discharging power
- `batteryPower` (sensor): Signed battery power

**PV forecast**
- `fc0` (sensor): Forecast today
- `fc1` (sensor): Forecast tomorrow
- `fc2` (sensor): Forecast day 3
- `fc3` (sensor): Forecast day 4
- `fc4` (sensor): Forecast day 5
- `fc5` (sensor): Forecast day 6
- `fc6` (sensor): Forecast day 7
- `rest` (sensor): Remaining today
- `in30` (sensor): in 30 minutes
- `in60` (sensor): in 1 hour
- `meteo` (sensor): Second forecast today

**Meters for statistics and trophies**
- `total` (sensor): Total PV yield
- `totImp` (sensor): Total grid import
- `totExp` (sensor): Total grid export
- `chgTot` (sensor): Total battery charged
- `disTot` (sensor): Total battery discharged
- `wpTot` (sensor): Total heat pump power
- `heatTot` (sensor): Total heat pump heat

**Weather and sky**
- `weather` (weather): Weather forecast
- `tout` (sensor): Outdoor temperature
- `hum` (sensor): Outdoor humidity
- `wind` (sensor): Wind speed
- `wdir` (sensor): Wind direction
- `rain` (sensor): Rain rate
- `living` (sensor): Living room temperature
- `rise` (sensor): Next sunrise
- `set` (sensor): Next sunset

**Own weather station**
- `wsFeels` (sensor): Feels-like temperature
- `wsDew` (sensor): Dew point
- `wsHum` (sensor): Humidity
- `wsPress` (sensor): Air pressure
- `wsWind` (sensor): Wind
- `wsGust` (sensor): Gusts
- `wsGustMax` (sensor): Max gust today
- `wsDir` (sensor): Wind direction
- `wsRate` (sensor): Rain rate
- `wsRainDay` (sensor): Rain today
- `wsRainWeek` (sensor): Rain this week
- `wsRainMonth` (sensor): Rain this month
- `wsRainYear` (sensor): Rain this year
- `wsSun` (sensor): Solar radiation
- `wsUv` (sensor): UV index

**German Weather Service (Germany only)**
- `dwdWarning` (sensor): Current warning level
- `dwdAdvance` (sensor): Advance warning level
- `dwdReport` (sensor): Weather report
- `radar` (camera): Radar image (camera)

**Hot water and heating**
- `water` (water_heater): Hot water (water_heater)
- `dhw` (sensor): Hot water temperature
- `heat` (climate): Heating (climate)
- `wp` (sensor): Power consumption
- `power` (select): Operating select of the system
- `sg1` (switch): SG Ready 1
- `sg2` (switch): SG Ready 2

**Heat pump: plant room**
- `mFlow` (sensor): Flow temperature
- `mReturn` (sensor): Return temperature
- `mPhe` (sensor): Water after exchanger
- `mTarget` (sensor): Target flow temperature
- `mEvaIn` (sensor): Evaporator inlet
- `mEvaOut` (sensor): Evaporator outlet
- `mLitres` (sensor): Flow rate (l/min)
- `mAir` (sensor): Outdoor air at unit
- `mHz` (sensor): Compressor frequency
- `mDischarge` (sensor): Discharge temperature
- `mEev` (sensor): Expansion valve
- `mFanRpm` (sensor): Outdoor fan speed
- `mPumpPct` (sensor): Pump output
- `mPump` (binary_sensor or switch): Circulation pump
- `compressor` (binary_sensor or switch): Compressor running
- `starts` (counter or sensor): Compressor starts today
- `copLive` (sensor): COP now
- `copDay` (sensor): COP today
- `copAvg` (sensor): COP average
- `mDefrosts` (sensor): Defrost counter
- `mWay` (sensor): 3-way valve
- `mDefrost` (sensor): Defrost status
- `mMode` (sensor): Operating mode
- `mBackup` (sensor): Backup heater
- `mBooster` (binary_sensor or switch): Tank immersion heater

**Heat pump: heating curve**
- `kCold` (number): Outdoor temperature, cold point
- `kVlCold` (number): Flow temperature, cold point
- `kWarm` (number): Outdoor temperature, mild point
- `kVlWarm` (number): Flow temperature, mild point

**Ventilation system**
- `fan` (fan): Ventilation (fan)
- `ventHome` (number): Speed of profile Home
- `ventAway` (number): Speed of profile Away
- `ventBoost` (number): Speed of profile Boost
- `ventCo2` (sensor): CO₂
- `ventHum` (sensor): Humidity
- `ventOutdoor` (sensor): Outdoor air
- `ventSupply` (sensor): Supply air
- `ventExtract` (sensor): Extract air
- `ventExhaust` (sensor): Exhaust air
- `ventRpm` (sensor): Fan rpm
- `ventFilter` (sensor): Next filter change
- `ventPause` (input_boolean or switch): Switch “pause automation”
- `ventTarget` (sensor or number or input_number): Target level of automation
- `ventModus` (sensor or input_select): Mode of automation

**Car**
- `carSoc` (sensor): Charge level
- `car` (sensor): Charging power
- `carRest` (sensor): Remaining charging time (min)
- `carTracker` (device_tracker): Location (device_tracker)
- `carPlug` (binary_sensor or input_boolean): Charging cable plugged in (if there is no location)

**Appliances and lamps**
- `lampWardrobe` (light or switch): Wardrobe lamp
- `lampSocket` (light or switch): Lamp or socket by the door
- `dryer` (sensor): Dryer power
- `fridge` (sensor): Fridge power
- `dishState` (sensor): Dishwasher operation state
- `dishDone` (sensor): Dishwasher finished
- `dishProgress` (sensor): Dishwasher progress
- `dishEnd` (sensor): Dishwasher end time
- `dishRinse` (sensor): Rinse aid low

**Waste collection**
- `cal` (calendar): Waste calendar
