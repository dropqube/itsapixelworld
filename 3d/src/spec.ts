import { tr } from './i18n';
/* Das Format der Hausdatei an EINER Stelle.
   Daraus entstehen: die Prüfung (check.ts), das JSON-Schema, die Tabellen in der
   Formatbeschreibung und die Kurzreferenz im KI-Prompt. Wer ein Feld ergänzt, tut es hier. */

export const FORMAT = 'itsapixelworld-house';
export const VERSION = 1;

export interface Field {
  t: 'car' | 'str' | 'num' | 'int' | 'bool' | 'enum' | 'const' | 'id' | 'ref' | 'color' | 'point' | 'rect' | 'poly' | 'size' | 'obj' | 'list' | 'points' | 'value';
  doc: string;
  opt?: boolean;
  def?: unknown;
  min?: number;
  max?: number;
  unit?: string;
  values?: readonly string[];
  value?: unknown;
  of?: string; // Name eines Objekts aus SPEC
  minItems?: number;
  pattern?: RegExp;
  hint?: string;
}

/* ---------- Kataloge ---------- */
/** mount = steht auf einem Mast im Garten, hängt mit "z" an einer Wand oder sitzt mit "on" auf einem anderen Bauteil */
export type Place = 'floor' | 'wall' | 'flat' | 'mount';
/** Darauf lässt sich mit "on" etwas befestigen, dazu auf jedem Dach */
export const HOSTS = ['carport', 'shed', 'canopy', 'fence'] as const;
export const CORNERS = ['center', 'top_left', 'top_right', 'bottom_right', 'bottom_left'] as const;
/** Möbel und Geräte: Standardgröße [Breite, Tiefe] und Höhe in Metern. Vorderseite = Seite, zu der "facing" zeigt. */
export const ITEMS = {
  sofa: { de: tr('Sofa'), size: [2.2, 0.95], h: 0.85, place: 'floor' },
  armchair: { de: tr('Sessel'), size: [0.9, 0.9], h: 0.85, place: 'floor' },
  coffee_table: { de: tr('Couchtisch'), size: [1.0, 0.6], h: 0.42, place: 'floor' },
  tv: { de: tr('Fernseher auf Lowboard'), size: [1.8, 0.45], h: 1.25, place: 'floor' },
  shelf: { de: tr('Bücherregal'), size: [1.2, 0.35], h: 2.0, place: 'floor' },
  dining_table: { de: tr('Esstisch'), size: [1.8, 0.9], h: 0.75, place: 'floor' },
  chair: { de: tr('Stuhl'), size: [0.45, 0.45], h: 0.9, place: 'floor' },
  desk: { de: tr('Schreibtisch mit Bildschirm'), size: [1.4, 0.7], h: 1.15, place: 'floor' },
  dresser: { de: tr('Kommode'), size: [1.2, 0.45], h: 0.85, place: 'floor' },
  wardrobe: { de: tr('Kleiderschrank'), size: [2.0, 0.6], h: 2.1, place: 'floor' },
  coat_rack: { de: tr('Garderobe'), size: [1.0, 0.3], h: 1.8, place: 'floor' },
  bed: { de: tr('Bett (Kopfteil hinten)'), size: [1.6, 2.1], h: 0.95, place: 'floor' },
  nightstand: { de: tr('Nachttisch mit Lampe'), size: [0.45, 0.4], h: 0.95, place: 'floor' },
  kitchen: { de: tr('Küchenzeile Unterschränke'), size: [2.4, 0.6], h: 0.92, place: 'floor' },
  sink: { de: tr('Spüle in Küchenzeile'), size: [0.8, 0.6], h: 1.1, place: 'floor' },
  stove: { de: tr('Herd mit Backofen'), size: [0.6, 0.6], h: 0.92, place: 'floor' },
  dishwasher: { de: tr('Geschirrspüler'), size: [0.6, 0.6], h: 0.92, place: 'floor' },
  fridge: { de: tr('Kühlschrank'), size: [0.6, 0.65], h: 1.85, place: 'floor' },
  washbasin: { de: tr('Waschtisch'), size: [0.8, 0.5], h: 0.95, place: 'floor' },
  toilet: { de: 'WC', size: [0.4, 0.6], h: 0.8, place: 'floor' },
  bathtub: { de: tr('Badewanne'), size: [1.8, 0.8], h: 0.62, place: 'floor' },
  shower: { de: tr('Dusche'), size: [0.9, 0.9], h: 2.0, place: 'floor' },
  washing_machine: { de: tr('Waschmaschine'), size: [0.6, 0.6], h: 0.85, place: 'floor' },
  dryer: { de: tr('Trockner'), size: [0.6, 0.6], h: 0.85, place: 'floor' },
  battery: { de: tr('Batteriespeicher'), size: [0.8, 0.4], h: 1.4, place: 'floor' },
  inverter: { de: tr('Wechselrichter'), size: [0.6, 0.25], h: 0.7, place: 'wall', z: 1.1 },
  hot_water_tank: { de: tr('Warmwasserspeicher'), size: [0.7, 0.7], h: 1.8, place: 'floor' },
  ventilation: { de: tr('Lüftungsgerät'), size: [0.8, 0.45], h: 0.7, place: 'wall', z: 1.2 },
  fireplace: { de: tr('Offener Kamin, gemauert'), size: [1.4, 0.5], h: 1.25, place: 'floor' },
  wood_stove: { de: tr('Kaminofen mit Glastür'), size: [0.55, 0.5], h: 1.1, place: 'floor' },
  floor_lamp: { de: tr('Stehlampe'), size: [0.4, 0.4], h: 1.65, place: 'floor' },
  plant: { de: tr('Zimmerpflanze'), size: [0.4, 0.4], h: 1.1, place: 'floor' },
  rug: { de: tr('Teppich (begehbar)'), size: [2.0, 1.4], h: 0.02, place: 'flat' },
  picture: { de: tr('Bild an der Wand'), size: [0.9, 0.05], h: 0.6, place: 'wall', z: 1.35 },
  clock: { de: tr('Wanduhr'), size: [0.5, 0.05], h: 0.45, place: 'wall', z: 1.6 },
  cat: { de: tr('Schlafende Katze'), size: [0.5, 0.4], h: 0.3, place: 'flat' },
  heat_pump: { de: tr('Wärmepumpe (Außengerät)'), size: [1.1, 0.5], h: 1.2, place: 'floor' },
  car: { de: tr('Auto (Front = facing)'), size: [1.85, 4.3], h: 1.5, place: 'floor' },
  wallbox: { de: tr('Wallbox'), size: [0.35, 0.15], h: 0.5, place: 'wall', z: 0.9 },
  carport: { de: tr('Carport (nur Pfosten blockieren)'), size: [3.2, 5.4], h: 2.4, place: 'floor' },
  canopy: { de: tr('Vordach an der Wand, ohne Stützen'), size: [1.8, 1.0], h: 0.18, place: 'wall', z: 2.35 },
  shed: { de: tr('Gartenhaus'), size: [2.4, 2.0], h: 2.3, place: 'floor' },
  tree: { de: tr('Laubbaum'), size: [0.6, 0.6], h: 4.5, place: 'floor' },
  conifer: { de: tr('Nadelbaum'), size: [0.6, 0.6], h: 5, place: 'floor' },
  bush: { de: tr('Strauch'), size: [0.7, 0.7], h: 0.9, place: 'floor' },
  hedge: { de: tr('Hecke'), size: [3.0, 0.5], h: 1.1, place: 'floor' },
  fence: { de: tr('Zaun'), size: [3.0, 0.1], h: 0.9, place: 'floor' },
  flowers: { de: tr('Blumenbeet'), size: [1.2, 0.5], h: 0.4, place: 'flat' },
  bench: { de: tr('Gartenbank'), size: [1.5, 0.5], h: 0.85, place: 'floor' },
  garden_table: { de: tr('Gartentisch mit Schirm (height unter 1.5: ohne Schirm)'), size: [1.1, 1.1], h: 2.3, place: 'floor' },
  garden_chair: { de: tr('Gartenstuhl'), size: [0.55, 0.55], h: 0.9, place: 'floor' },
  garden_sofa: { de: tr('Loungesofa für draußen'), size: [1.9, 0.85], h: 0.75, place: 'floor' },
  lounger: { de: tr('Sonnenliege (Fußende = facing)'), size: [0.7, 1.9], h: 0.88, place: 'floor' },
  parasol: { de: tr('Sonnenschirm'), size: [0.4, 0.4], h: 2.4, place: 'floor' },
  grill: { de: tr('Kugelgrill'), size: [0.6, 0.6], h: 1.05, place: 'floor' },
  fire_bowl: { de: tr('Feuerschale'), size: [0.7, 0.7], h: 0.45, place: 'floor' },
  planter: { de: tr('Blumenkübel'), size: [0.45, 0.45], h: 0.95, place: 'floor' },
  play_tower: { de: tr('Spielturm mit Rutsche und zwei Schaukeln (Rutsche = facing, von vorn gesehen Rampe links, Schaukeln rechts)'), size: [5.2, 3.6], h: 3.2, place: 'floor' },
  mailbox: { de: tr('Briefkasten'), size: [0.35, 0.3], h: 1.2, place: 'floor' },
  bins: { de: tr('Mülltonnen (eine je 0,6 m Breite)'), size: [1.8, 0.7], h: 1.1, place: 'floor' },
  lantern: { de: tr('Laterne'), size: [0.3, 0.3], h: 2.4, place: 'floor' },
  weather_station: { de: tr('Wetterstation mit Windrad (im Garten auf Mast)'), size: [0.5, 0.5], h: 2.2, place: 'mount' },
  warning_light: { de: tr('Warnleuchte für Wetterwarnungen (im Garten auf Mast)'), size: [0.36, 0.36], h: 1.7, place: 'mount' },
  satellite_dish: { de: tr('Satellitenschüssel'), size: [0.8, 0.5], h: 1.2, place: 'mount' },
  birdhouse: { de: tr('Vogelhaus'), size: [0.45, 0.4], h: 1.7, place: 'mount' },
  camera: { de: tr('Außenkamera'), size: [0.16, 0.3], h: 0.2, place: 'wall', z: 2.3 },
  wall_lamp: { de: tr('Außenleuchte an der Wand'), size: [0.22, 0.2], h: 0.35, place: 'wall', z: 1.8 },
  robot_mower: { de: tr('Mähroboter mit Ladestation'), size: [0.6, 0.8], h: 0.35, place: 'floor' },
  leaf_pile: { de: tr('Laubhaufen, im Herbst Wohnung des Igels'), size: [1.2, 0.8], h: 0.5, place: 'flat' },
} as const satisfies Record<string, { de: string; size: readonly [number, number]; h: number; place: Place; z?: number }>;
export type ItemType = keyof typeof ITEMS;

export const FLOORS = {
  oak: tr('helles Holz'), walnut: tr('dunkles Holz'), tiles_light: tr('helle Fliesen'), tiles_blue: tr('blaugrüne Fliesen'), tiles_dark: tr('dunkle Fliesen'),
  stone: tr('Steinplatten'), concrete: tr('Beton/Estrich'), carpet: tr('Teppichboden'), deck: tr('Holzdeck'),
} as const;
/** Einrichtung einer Terrasse */
export const FURNISH = { dining: tr('Essplatz'), lounge: tr('Loungeecke'), sun: tr('Sonnenliegen'), none: tr('nichts aufstellen') } as const;
export const FRUITS = { apple: tr('Äpfel'), pear: tr('Birnen'), plum: tr('Pflaumen'), cherry: tr('Kirschen'), none: tr('kein Obst') } as const;
/** nur für Außenflächen, zusätzlich zu den Böden */
export const GROUND = { paving: tr('Betonpflaster'), cobble: tr('Natursteinpflaster'), gravel: tr('Schotter'), gravel_lawn: tr('Schotterrasen mit Kräutern und Blüten'), grass_grid: tr('Rasengittersteine'), bark: tr('Rindenmulch') } as const;
export const OUT_FLOORS = { ...FLOORS, ...GROUND } as const;
export const WALL_STYLES = { plain: tr('glatt'), stripe: tr('Streifen'), dots: tr('Punkte'), tile: tr('Fliesen'), wood: tr('Holz'), brick: tr('Mauerwerk') } as const;

/** Raumnutzung → Voreinstellung für Boden und Wand, Farben aus dem 2D-Haus */
export const USES = {
  living: { de: tr('Wohnen'), floor: 'oak', wallStyle: 'wood', wallColor: '#e8a870' },
  kitchen: { de: tr('Küche, Essen'), floor: 'tiles_light', wallStyle: 'stripe', wallColor: '#f0d080' },
  hall: { de: tr('Flur, Diele, Treppenhaus'), floor: 'walnut', wallStyle: 'stripe', wallColor: '#e8d3b6' },
  bedroom: { de: tr('Schlafen'), floor: 'oak', wallStyle: 'dots', wallColor: '#8f84d0' },
  kids: { de: tr('Kinderzimmer'), floor: 'oak', wallStyle: 'dots', wallColor: '#6ab0e0' },
  bath: { de: tr('Bad, WC'), floor: 'tiles_blue', wallStyle: 'tile', wallColor: '#5cc4b4' },
  office: { de: tr('Arbeiten, Gast, Hobby'), floor: 'oak', wallStyle: 'stripe', wallColor: '#8ab878' },
  utility: { de: tr('Hauswirtschaft, Technik'), floor: 'tiles_dark', wallStyle: 'plain', wallColor: '#aab6d0' },
  storage: { de: tr('Abstellraum, Speisekammer'), floor: 'concrete', wallStyle: 'plain', wallColor: '#b8ac9c' },
  cellar: { de: tr('Keller'), floor: 'concrete', wallStyle: 'brick', wallColor: '#7c80a4' },
  garage: { de: tr('Garage'), floor: 'concrete', wallStyle: 'brick', wallColor: '#a09cac' },
  balcony: { de: tr('Balkon, Loggia, Dachterrasse (nur mit "open": true)'), floor: 'deck', wallStyle: 'plain', wallColor: '#e8d3b6' },
} as const satisfies Record<string, { de: string; floor: keyof typeof FLOORS; wallStyle: keyof typeof WALL_STYLES; wallColor: string }>;

export const OPENINGS = {
  door: { de: tr('Tür'), width: 0.9, height: 2.05, sill: 0, walk: true },
  entrance: { de: tr('Haustür'), width: 1.0, height: 2.1, sill: 0, walk: true },
  passage: { de: tr('Durchgang ohne Türblatt'), width: 1.2, height: 2.2, sill: 0, walk: true },
  glass_door: { de: tr('Terrassen-/Balkontür'), width: 1.0, height: 2.15, sill: 0, walk: true },
  garage_door: { de: tr('Garagentor'), width: 2.5, height: 2.1, sill: 0, walk: true },
  window: { de: tr('Fenster'), width: 1.2, height: 1.3, sill: 0.9, walk: false },
} as const;
export type OpeningType = keyof typeof OPENINGS;

/** Fassaden mit passenden Farbvorschlägen für die Auswahl in 3D */
export const FACADES = {
  plain: { de: tr('Verputzt'), colors: ['#f4ead8', '#f2d48c', '#e8b890', '#d8dce4', '#b8ccb0', '#a8c0d8'] },
  clinker: { de: tr('Klinker'), colors: ['#b05a44', '#8a4038', '#c8785a', '#6a5a60', '#d8b080', '#94705c'] },
  brick: { de: tr('Mauerwerk'), colors: ['#e8d3b6', '#d8c8b8', '#c8b0a0', '#c0c4d0', '#e0b898', '#b8a894'] },
  wood: { de: tr('Holz'), colors: ['#c08a5a', '#8a5a40', '#a84840', '#d8d4cc', '#5a7a88', '#6a8a68'] },
} as const;
export const STAIR_TYPES = { normal: tr('normale Treppe'), space_saving: tr('Raumspartreppe') } as const;
export const AREAS = { terrace: tr('Terrasse'), path: tr('Weg'), drive: tr('Einfahrt'), bed: tr('Beet'), water: tr('Teich'), sand: tr('Sandkasten') } as const;
export const KINDS = {
  pv: tr('PV-Leistung'), batt: tr('Batterie'), wp: tr('Wärmepumpe'), room: tr('Raumtemperatur'), dhw: tr('Warmwasser'), home: tr('Hausverbrauch'),
  grid: tr('Netz'), car: tr('E-Auto'), vent: tr('Lüftung'), temp: tr('Außentemperatur'), wind: tr('Windgeschwindigkeit'), wind_dir: tr('Windrichtung in Grad, aus der der Wind kommt (0 = Norden, 90 = Osten)'), rain: tr('Regenmenge'), other: tr('sonstiger Wert'),
} as const;
const SIDES = ['top', 'right', 'bottom', 'left'] as const;
export type Side = (typeof SIDES)[number];

/* ---------- Objekte ---------- */
const id: Field = { t: 'id', doc: tr('Eindeutige Kennung in der ganzen Datei: Kleinbuchstaben, Ziffern, _ und -. Fehlermeldungen nennen sie.') };
export type Spec = Record<string, { de: string; fields: Record<string, Field> }>;
export const SPEC: Spec = {
  house: {
    de: tr('Hausdatei (oberste Ebene)'),
    fields: {
      format: { t: 'const', value: FORMAT, doc: tr('Kennung des Formats.') },
      version: { t: 'const', value: VERSION, doc: tr('Version des Formats.') },
      name: { t: 'str', doc: tr('Anzeigename. Kein echter Name und keine Adresse nötig.') },
      north: { t: 'num', opt: true, def: 0, min: 0, max: 360, unit: '°', doc: tr('Wohin Norden auf dem Plan zeigt, im Uhrzeigersinn: 0 = oben, 90 = rechts, 180 = unten, 270 = links.') },
      plot: { t: 'rect', opt: true, doc: tr('Grundstücksausschnitt [x, y, Breite, Tiefe]. Fehlt er, werden rund ums Haus 4 m Garten angelegt.') },
      facade: { t: 'obj', of: 'facade', opt: true, def: {}, doc: tr('Aussehen der Außenwände.') },
      levels: { t: 'list', of: 'level', minItems: 1, doc: tr('Ebenen von unten nach oben.') },
      stairs: { t: 'list', of: 'stair', opt: true, def: [], doc: tr('Treppen zwischen den Ebenen.') },
      roofs: { t: 'list', of: 'roof', opt: true, def: [], doc: tr('Dachflächen. Mehrere sind möglich (Anbau, Garage, Winkelhaus).') },
      chimneys: { t: 'points', opt: true, def: [], doc: tr('Schornsteine als Liste von Punkten [x, y].') },
      outside: { t: 'obj', of: 'outside', opt: true, def: {}, doc: tr('Garten, Wege und Geräte im Freien.') },
      values: { t: 'list', of: 'value', opt: true, def: [], doc: tr('Schilder mit Werten.') },
      figure: { t: 'obj', of: 'figure', doc: tr('Startplatz und Aussehen der Figur.') },
      family: { t: 'list', of: 'companion', opt: true, def: [], doc: tr('Weitere Personen, höchstens 5. Sie starten neben der Figur.') },
    },
  },
  facade: {
    de: tr('Fassade'),
    fields: {
      style: { t: 'enum', values: Object.keys(FACADES), opt: true, def: 'brick', doc: tr('Verputzt, Klinker, helles Mauerwerk oder Holzschalung.') },
      color: { t: 'color', opt: true, def: '#e8d3b6', doc: tr('Farbe der Außenwand.') },
    },
  },
  level: {
    de: tr('Ebene'),
    fields: {
      id, name: { t: 'str', doc: tr('Anzeigename, zum Beispiel „Erdgeschoss“.') },
      elevation: { t: 'num', min: -8, max: 30, unit: 'm', doc: tr('Höhe des Fußbodens über dem Gelände. Erdgeschoss meist 0, Keller negativ. Geschosshöhe = Raumhöhe + Decke.') },
      height: { t: 'num', min: 1.8, max: 6, unit: 'm', doc: tr('Lichte Raumhöhe.') },
      rooms: { t: 'list', of: 'room', minItems: 1, doc: tr('Räume. Sie dürfen sich nicht überlappen.') },
      walls: { t: 'list', of: 'wall', doc: tr('Wände, außen und innen.') },
      openings: { t: 'list', of: 'opening', opt: true, def: [], doc: tr('Türen, Fenster und Durchgänge.') },
      furniture: { t: 'list', of: 'item', opt: true, def: [], doc: tr('Möbel und Geräte.') },
    },
  },
  room: {
    de: tr('Raum'),
    fields: {
      id, name: { t: 'str', doc: tr('Anzeigename.') },
      use: { t: 'enum', values: Object.keys(USES), doc: tr('Nutzung. Sie legt Boden und Wand fest, wenn nichts anderes angegeben ist.') },
      outline: { t: 'poly', doc: tr('Umriss als Liste von Ecken [x, y]. Die Kanten liegen auf den ACHSEN der Wände, nicht auf deren Innenseite. Nicht schließen: Der erste Punkt wird am Ende nicht wiederholt.') },
      area: { t: 'num', opt: true, min: 0.3, max: 500, unit: 'm²', doc: tr('Fläche laut Plan. Dringend empfohlen: Die Prüfung vergleicht sie mit dem Umriss und findet so falsch gelesene Maße.') },
      open: { t: 'bool', opt: true, def: false, doc: tr('true = im Freien (Balkon, Loggia). Kanten ohne Wand bekommen ein Geländer.') },
      floor: { t: 'enum', values: Object.keys(FLOORS), opt: true, doc: tr('Bodenbelag.') },
      wallStyle: { t: 'enum', values: Object.keys(WALL_STYLES), opt: true, doc: tr('Wandmuster.') },
      wallColor: { t: 'color', opt: true, doc: tr('Wandfarbe.') },
      light: { t: 'bool', opt: true, def: true, doc: tr('Deckenlicht am Abend.') },
      entity: { t: 'str', opt: true, pattern: /^(light|switch|input_boolean|group)\.[a-z0-9_]+$/, doc: tr('Entität aus Home Assistant für das Deckenlicht. Nur eintragen, wenn der Nutzer sie nennt, nie raten. Er kann sie auch unter „Werte“ wählen.') },
    },
  },
  wall: {
    de: tr('Wand'),
    fields: {
      id, from: { t: 'point', doc: tr('Anfang der Wandachse [x, y].') },
      to: { t: 'point', doc: tr('Ende der Wandachse [x, y]. Schräge Wände sind erlaubt.') },
      thickness: { t: 'num', min: 0.05, max: 0.8, unit: 'm', doc: tr('Wanddicke.') },
    },
  },
  opening: {
    de: tr('Öffnung'),
    fields: {
      id, type: { t: 'enum', values: Object.keys(OPENINGS), doc: tr('Art der Öffnung.') },
      wall: { t: 'ref', doc: tr('id der Wand auf derselben Ebene.') },
      offset: { t: 'num', min: 0, max: 60, unit: 'm', doc: tr('Abstand vom Punkt "from" der Wand bis zum näheren Rand der Öffnung, entlang der Wand gemessen.') },
      width: { t: 'num', opt: true, min: 0.3, max: 12, unit: 'm', doc: tr('Breite der Öffnung.') },
      height: { t: 'num', opt: true, min: 0.3, max: 5, unit: 'm', doc: tr('Höhe der Öffnung.') },
      sill: { t: 'num', opt: true, min: 0, max: 3, unit: 'm', doc: tr('Brüstungshöhe. Nur bei Fenstern größer 0.') },
      curtain: { t: 'color', opt: true, doc: tr('Vorhangfarbe (nur Fenster und glass_door).') },
    },
  },
  item: {
    de: tr('Möbel, Gerät oder Gartenobjekt'),
    fields: {
      id, type: { t: 'enum', values: Object.keys(ITEMS), doc: tr('Art, siehe Katalog.') },
      at: { t: 'point', opt: true, doc: tr('MITTELPUNKT [x, y]. Pflicht, außer das Ding ist mit "on" befestigt.') },
      on: { t: 'ref', opt: true, doc: tr('Nur draußen: worauf das Ding befestigt ist, als id eines Dachs, Carports, Gartenhauses, Vordachs oder Zauns. Die Höhe ergibt sich daraus von selbst. Wandgeräte (Wallbox, Kamera, Leuchte) hängen an der Seite des Gartenhauses oder an einem Carportpfosten: "facing" ist die Seite, "z" die Höhe (nicht nötig).') },
      corner: { t: 'enum', values: CORNERS, opt: true, def: 'center', doc: tr('Nur mit "on" und ohne "at": Mitte oder Ecke des Bauteils, wie sie auf dem Plan liegt.') },
      facing: { t: 'enum', values: SIDES, opt: true, def: 'bottom', doc: tr('Wohin die Vorderseite auf dem Plan zeigt: oben, rechts, unten oder links. Ein Schrank an der oberen Wand hat "bottom".') },
      size: { t: 'size', opt: true, doc: tr('[Breite, Tiefe] von vorn gesehen, vor dem Drehen. Fehlt sie, gilt die Größe aus dem Katalog.') },
      height: { t: 'num', opt: true, min: 0.02, max: 25, unit: 'm', doc: tr('Höhe. Fehlt sie, gilt die Höhe aus dem Katalog. Sinnvoll vor allem bei Bäumen, Hecken und Schränken.') },
      z: { t: 'num', opt: true, min: 0, max: 4, unit: 'm', doc: tr('Unterkante über dem Boden, nur für Dinge an der Wand. Wetterstation, Satellitenschüssel und Vogelhaus hängen mit "z" an der Wand, ohne "z" stehen sie auf einem Mast.') },
      color: { t: 'color', opt: true, doc: tr('Hauptfarbe.') },
      look: { t: 'car', opt: true, doc: tr('Nur bei car: Aussehen des Autos. Das trägt der Dialog 🚗 Auto ein, für ein neues Haus weglassen.') },
      fruit: { t: 'enum', values: Object.keys(FRUITS), opt: true, doc: tr('Nur bei tree: Obst, das beim Schütteln herunterfällt. Fehlt die Angabe, sucht sich 3D eine Sorte aus. none = kein Obstbaum.') },
      entity: { t: 'str', opt: true, pattern: /^(light|switch|input_boolean|group)\.[a-z0-9_]+$/, doc: tr('Nur bei Lampen (wall_lamp, lantern, floor_lamp, nightstand): Entität aus Home Assistant, die ein Klick schaltet. Nur eintragen, wenn der Nutzer sie nennt, nie raten.') },
    },
  },
  stair: {
    de: tr('Treppe'),
    fields: {
      id, from: { t: 'ref', doc: tr('id der unteren Ebene.') },
      to: { t: 'ref', doc: tr('id der oberen Ebene.') },
      path: { t: 'poly', minItems: 2, doc: tr('Lauflinie in der Mitte der Treppe von der Vorderkante der untersten bis zur Hinterkante der obersten Stufe. Zwei Punkte = gerade Treppe. Jeder Knick wird ein Podest. Halbgewendelt: vier Punkte.') },
      width: { t: 'num', min: 0.5, max: 3, unit: 'm', doc: tr('Laufbreite.') },
      type: { t: 'enum', values: Object.keys(STAIR_TYPES), opt: true, def: 'normal', doc: tr('space_saving = Raumspartreppe mit wechselseitigen Stufen. Sie darf steil sein, ohne dass die Prüfung nachfragt.') },
    },
  },
  roof: {
    de: tr('Dach'),
    fields: {
      id, type: { t: 'enum', values: ['gable', 'hip', 'half_hip', 'shed', 'flat'], doc: tr('Satteldach, Walmdach, Krüppelwalmdach, Pultdach, Flachdach. half_hip = Satteldach, dessen Giebel oben abgewalmt sind.') },
      area: { t: 'rect', doc: tr('Überdachte Fläche ohne Überstand [x, y, Breite, Tiefe], bis zur AUSSENSEITE der Wände.') },
      ridge: { t: 'enum', values: ['x', 'y'], opt: true, def: 'x', doc: tr('Firstrichtung: x = waagerecht auf dem Plan, y = senkrecht (Satteldach, Krüppelwalmdach; beim Walmdach immer längs).') },
      hip: { t: 'num', opt: true, min: 0.3, max: 15, unit: 'm', doc: tr('Nur bei half_hip: Höhe der kleinen Walme, senkrecht vom First bis zu ihrer Traufe über dem Giebel. Fehlt sie, ist es ein Drittel der Dachhöhe.') },
      high: { t: 'enum', values: SIDES, opt: true, def: 'top', doc: tr('Hohe Seite (nur Pultdach).') },
      pitch: { t: 'num', opt: true, def: 35, min: 1, max: 70, unit: '°', doc: tr('Dachneigung.') },
      eaves: { t: 'num', opt: true, min: 0, max: 40, unit: 'm', doc: tr('Höhe der Traufe über dem Gelände. Fehlt sie, liegt das Dach auf der obersten Ebene darunter. Für ein ausgebautes Dachgeschoss: Fußbodenhöhe + Kniestock.') },
      overhang: { t: 'num', opt: true, def: 0.5, min: 0, max: 2, unit: 'm', doc: tr('Dachüberstand.') },
      color: { t: 'color', opt: true, def: '#b8404e', doc: tr('Farbe der Eindeckung.') },
      solar: { t: 'obj', of: 'solar', opt: true, doc: tr('PV-Module auf dieser Dachfläche.') },
      porch: { t: 'obj', of: 'porch', opt: true, doc: tr('Dach, das an einer Traufseite mit Knick nach außen weiterläuft und auf Stützen steht (Veranda, Schleppdach).') },
    },
  },
  porch: {
    de: tr('Dachverlängerung auf Stützen'),
    fields: {
      side: { t: 'enum', values: SIDES, doc: tr('Traufseite, an der das Dach weiterläuft, wie sie auf dem Plan liegt.') },
      depth: { t: 'num', min: 0.5, max: 8, unit: 'm', doc: tr('Tiefe von der Hauswand bis zur Außenkante der Verlängerung.') },
      height: { t: 'num', min: 1.8, max: 20, unit: 'm', doc: tr('Höhe des Dachs an der Außenkante über dem Gelände. Daraus und aus "eaves" ergibt sich die Neigung.') },
      from: { t: 'num', opt: true, def: 0, min: 0, max: 60, unit: 'm', doc: tr('Beginn entlang der Dachseite, gemessen vom linken oder oberen Ende von "area".') },
      width: { t: 'num', opt: true, min: 0.5, max: 60, unit: 'm', doc: tr('Länge entlang der Dachseite. Fehlt sie, bis zum Ende der Seite.') },
      posts: { t: 'int', opt: true, def: 3, min: 0, max: 12, doc: tr('Anzahl der Stützen, gleichmäßig von Ende zu Ende an der Außenkante verteilt.') },
    },
  },
  solar: {
    de: 'PV-Module',
    fields: {
      side: { t: 'enum', values: SIDES, doc: tr('Dachseite, wie sie auf dem Plan liegt.') },
      columns: { t: 'int', min: 1, max: 40, doc: tr('Module nebeneinander, je etwa 1,10 m breit und 1,75 m hoch.') },
      rows: { t: 'int', min: 1, max: 10, doc: tr('Modulreihen übereinander.') },
    },
  },
  outside: {
    de: tr('Außenbereich'),
    fields: {
      areas: { t: 'list', of: 'area', opt: true, def: [], doc: tr('Beläge im Garten.') },
      items: { t: 'list', of: 'item', opt: true, def: [], doc: tr('Objekte im Freien, gleicher Aufbau wie Möbel.') },
    },
  },
  area: {
    de: tr('Belag im Freien'),
    fields: { type: { t: 'enum', values: Object.keys(AREAS), doc: tr('Art des Belags.') }, outline: { t: 'poly', doc: tr('Umriss als Liste von Ecken [x, y].') },
      floor: { t: 'enum', values: Object.keys(OUT_FLOORS), opt: true, doc: tr('Belag, zum Beispiel gravel für Schotter, gravel_lawn für blühenden Schotterrasen oder deck für Holzplanken. Fehlt er, bestimmt type das Aussehen.') },
      furnish: { t: 'enum', values: Object.keys(FURNISH), opt: true, doc: tr('Nur für type terrace: Einrichtung, die 3D selbst passend aufstellt. dining = Essplatz, lounge = Loungeecke, sun = Sonnenliegen, none = nichts. Fehlt das Feld und stehen dort keine Gartenmöbel in items, wählt er selbst etwas aus.') } },
  },
  value: {
    de: tr('Wert (Schild)'),
    fields: {
      id, kind: { t: 'enum', values: Object.keys(KINDS), doc: tr('Art des Werts, bestimmt die Farbe des Schilds.') },
      label: { t: 'str', doc: tr('Beschriftung.') },
      at: { t: 'ref', doc: tr('Woran das Schild hängt: id eines Raums, Möbels, Geräts oder Gartenobjekts, oder "roof" für das Dach.') },
      example: { t: 'value', doc: tr('Erfundener Beispielwert, Zahl oder Text. Er ist zu sehen, solange keine Verbindung zu Home Assistant besteht.') },
      exampleNight: { t: 'value', opt: true, doc: tr('Beispielwert für die Nachtansicht.') },
      unit: { t: 'str', opt: true, def: '', doc: tr('Einheit. Ab 1000 W wird kW angezeigt.') },
      entity: { t: 'str', opt: true, pattern: /^[a-z_]+\.[a-z0-9_]+$/, doc: tr('Entität aus Home Assistant für dieses Schild, etwa für die Temperatur eines Raums. Meist nicht nötig: Was in der 2D-Version eingerichtet ist, übernimmt 3D von selbst, den Rest wählt der Nutzer unter „Werte“. Nur eintragen, wenn der Nutzer sie nennt, nie raten.') },
    },
  },
  companion: {
    de: tr('Weitere Person'),
    fields: {
      kind: { t: 'enum', values: ['classic', 'man', 'woman', 'boy', 'girl'], opt: true, def: 'man', doc: tr('Aussehen wie bei `figure`.') },
      hair: { t: 'enum', values: ['brown', 'black', 'blond', 'red', 'grey'], opt: true, def: 'brown', doc: tr('Haarfarbe.') },
    },
  },
  figure: {
    de: tr('Figur'),
    fields: {
      level: { t: 'ref', doc: tr('id der Ebene, auf der sie startet.') },
      at: { t: 'point', doc: tr('Startpunkt [x, y], frei von Möbeln und Wänden.') },
      kind: { t: 'enum', values: ['classic', 'man', 'woman', 'boy', 'girl'], opt: true, def: 'woman', doc: tr('Aussehen: Mann, Frau, Junge, Mädchen. "classic" ist die ursprüngliche Figur des 2D-Dashboards.') },
      hair: { t: 'enum', values: ['brown', 'black', 'blond', 'red', 'grey'], opt: true, def: 'brown', doc: tr('Haarfarbe.') },
    },
  },
};

/* ---------- Typen nach der Prüfung (Voreinstellungen ausgefüllt) ---------- */
export type P2 = [number, number];
export interface Room { id: string; name: string; use: keyof typeof USES; outline: P2[]; area?: number; open: boolean; floor: keyof typeof FLOORS; wallStyle: keyof typeof WALL_STYLES; wallColor: string; light: boolean; entity?: string }
export interface Wall { id: string; from: P2; to: P2; thickness: number }
export interface Opening { id: string; type: OpeningType; wall: string; offset: number; width: number; height: number; sill: number; curtain?: string }
export interface Item { /** nur bei car: Name eines mitgelieferten Autos oder eine Autodatei */ look?: unknown; /** nur im Programm: Licht an */ lit?: boolean; /** nur im Programm: benutzbarer Teil eines größeren Dings, mit dem Ding selbst */ part?: 'swing' | 'slide'; whole?: Item; entity?: string; id: string; type: ItemType; at: P2; facing: Side; size: P2; height: number; z: number; color?: string; fruit?: keyof typeof FRUITS; on?: string; corner: typeof CORNERS[number] }
export interface Level { id: string; name: string; elevation: number; height: number; rooms: Room[]; walls: Wall[]; openings: Opening[]; furniture: Item[] }
export interface Stair { id: string; from: string; to: string; path: P2[]; width: number; type: keyof typeof STAIR_TYPES }
export interface Roof { id: string; type: 'gable' | 'hip' | 'half_hip' | 'shed' | 'flat'; hip?: number; area: [number, number, number, number]; ridge: 'x' | 'y'; high: Side; pitch: number; eaves: number; overhang: number; color: string; solar?: { side: Side; columns: number; rows: number }; porch?: { side: Side; depth: number; height: number; from: number; width?: number; posts: number } }
export interface Value { id: string; kind: keyof typeof KINDS; label: string; at: string; example: number | string; exampleNight?: number | string; unit: string; entity?: string }
export interface House {
  format: string; version: number; name: string; north: number; plot: [number, number, number, number];
  facade: { style: keyof typeof FACADES; color: string };
  levels: Level[]; stairs: Stair[]; roofs: Roof[]; chimneys: P2[];
  outside: { areas: { type: keyof typeof AREAS; outline: P2[]; floor?: keyof typeof OUT_FLOORS; furnish?: keyof typeof FURNISH }[]; items: Item[] };
  values: Value[]; figure: { level: string; at: P2; kind: 'classic' | 'man' | 'woman' | 'boy' | 'girl'; hair: 'brown' | 'black' | 'blond' | 'red' | 'grey' };
  family: Pick<House['figure'], 'kind' | 'hair'>[];
}

/* ---------- Ausgaben aus dem Format: JSON-Schema und Tabellen ---------- */
export function typeText(f: Field, spec: Spec = SPEC): string {
  const range = f.min !== undefined || f.max !== undefined ? ` ${tr`${f.min ?? ''} bis ${f.max ?? ''}${f.unit ? ' ' + f.unit : ''}`}` : '';
  switch (f.t) {
    case 'car': return tr('Name oder Autodatei');
    case 'num': return tr('Zahl') + range;
    case 'int': return tr('ganze Zahl') + range;
    case 'str': return tr('Text');
    case 'bool': return tr('true/false');
    case 'enum': return f.values!.map((v) => `\`${v}\``).join(', ');
    case 'const': return `\`${JSON.stringify(f.value)}\``;
    case 'id': return tr('Kennung');
    case 'ref': return tr('Verweis auf eine id');
    case 'color': return tr('Farbe `"#rrggbb"`');
    case 'point': return '`[x, y]`';
    case 'rect': return tr('`[x, y, Breite, Tiefe]`');
    case 'size': return tr('`[Breite, Tiefe]`');
    case 'poly': case 'points': return tr('Liste von `[x, y]`');
    case 'obj': return tr`Objekt „${spec[f.of!].de}“`;
    case 'list': return tr`Liste von „${spec[f.of!].de}“`;
    case 'value': return tr('Zahl oder Text');
  }
}

export function jsonSchema() {
  const num = { type: 'number' }, pt = { type: 'array', items: num, minItems: 2, maxItems: 2 };
  const one = (f: Field): Record<string, unknown> => {
    const d = { description: f.doc };
    switch (f.t) {
      case 'car': return { type: ['string', 'object'], ...d };
      case 'num': return { type: 'number', ...(f.min !== undefined && { minimum: f.min }), ...(f.max !== undefined && { maximum: f.max }), ...d };
      case 'int': return { type: 'integer', minimum: f.min, maximum: f.max, ...d };
      case 'str': return { type: 'string', minLength: 1, ...(f.pattern && { pattern: f.pattern.source }), ...d, ...(f.opt && f.def === '' && { minLength: 0 }) };
      case 'bool': return { type: 'boolean', ...d };
      case 'enum': return { enum: f.values, ...d };
      case 'const': return { const: f.value, ...d };
      case 'id': return { type: 'string', pattern: ID.source, ...d };
      case 'ref': return { type: 'string', minLength: 1, ...d };
      case 'color': return { type: 'string', pattern: COLOR.source, ...d };
      case 'point': return { ...pt, ...d };
      case 'size': return { type: 'array', items: { type: 'number', exclusiveMinimum: 0 }, minItems: 2, maxItems: 2, ...d };
      case 'rect': return { type: 'array', prefixItems: [num, num, { type: 'number', exclusiveMinimum: 0 }, { type: 'number', exclusiveMinimum: 0 }], items: false, minItems: 4, ...d };
      case 'poly': return { type: 'array', items: pt, minItems: f.minItems ?? 3, ...d };
      case 'points': return { type: 'array', items: pt, ...d };
      case 'obj': return { $ref: '#/$defs/' + f.of, ...d };
      case 'list': return { type: 'array', items: { $ref: '#/$defs/' + f.of }, ...(f.minItems && { minItems: f.minItems }), ...d };
      case 'value': return { type: ['number', 'string'], ...d };
    }
  };
  const obj = (name: string) => ({
    type: 'object', title: SPEC[name].de, additionalProperties: false,
    required: Object.entries(SPEC[name].fields).filter(([, f]) => !f.opt).map(([k]) => k),
    properties: Object.fromEntries(Object.entries(SPEC[name].fields).map(([k, f]) => [k, one(f)])),
  });
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema', ...obj('house'), title: tr('It’s a Pixel World – Hausdatei'),
    $defs: Object.fromEntries(Object.keys(SPEC).filter((n) => n !== 'house').map((n) => [n, obj(n)])),
  };
}
export const ID = /^[a-z][a-z0-9_-]*$/;
export const COLOR = /^#[0-9a-fA-F]{6}$/;

/** kurzer Name für Knöpfe und Hinweise */
export const nameOf = (t: ItemType) => (t === 'leaf_pile' ? tr('Laubhaufen (Igel)') : t === 'play_tower' ? tr('Spielturm') : ITEMS[t].de.replace(/ \(.*/, ''));
