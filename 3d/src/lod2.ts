import { tr } from './i18n';
/* Bezugsquellen für amtliche 3D-Gebäudemodelle (LoD2). Erscheint im Programm und in UNTERLAGEN.md. Gefunden per Websuche im Dezember 2026, die Seiten selbst wurden nicht einzeln geöffnet. */
export const LOD2: [string, string][] = [
  ['Baden-Württemberg', 'https://www.lgl-bw.de/Produkte/3D-Produkte/3D-Gebaeudemodelle/LoD2/index.html'],
  ['Bayern', 'https://geodaten.bayern.de/opengeodata/OpenDataDetail.html?pn=lod2'],
  ['Berlin', 'https://gdi.berlin.de/geonetwork/srv/api/records/3c7c49af-00a4-3bcd-bc00-20e7f0f1b7bf'],
  ['Brandenburg', 'https://data.geobasis-bb.de/geobasis/daten/3d_gebaeude/lod2_gml/'],
  ['Bremen', 'https://www.geo.bremen.de/produkte/3d-produkte/3d-gebaeudemodelle-11892'],
  ['Hamburg', 'https://suche.transparenz.hamburg.de/dataset/3d-gebaeudemodell-lod2-de-hamburg2'],
  ['Hessen', 'https://opendata.hessen.de/dataset/3d-gebaudemodell-he-lod2'],
  ['Mecklenburg-Vorpommern', 'https://laiv.geodaten-mv.de/afgvk/Geotopographie/Download?produkt=LOD2'],
  ['Niedersachsen', 'https://www.lgln.niedersachsen.de/startseite/geodaten_karten/3d_geobasisdaten/3d_gebaudemodelle/3d-gebaudemodelle-lod1-und-lod2-142891.html'],
  ['Nordrhein-Westfalen', 'https://www.opengeodata.nrw.de/produkte/geobasis/3dg/lod2_gml/lod2_gml/'],
  ['Rheinland-Pfalz', 'https://lvermgeo.rlp.de/produktinformationen/geotopografie/3d-geodaten/3d-gebaeudemodell'],
  [tr('Saarland (Katalogeintrag)'), 'https://www.metaver.de/trefferanzeige?docuuid=65f8568a-f59f-484e-a0f1-98bad2cce647'],
  ['Sachsen', 'https://www.geodaten.sachsen.de/downloadbereich-digitale-3d-stadtmodelle-4875.html'],
  ['Sachsen-Anhalt', 'https://www.lvermgeo.sachsen-anhalt.de/de/gdp-download-lod2.html'],
  ['Schleswig-Holstein', 'https://geodaten.schleswig-holstein.de/gaialight-sh/_apps/dladownload/dl-lod2.html'],
  [tr('Thüringen (Katalogeintrag)'), 'https://geomis.geoportal-th.de/geonetwork/geonetwork/api/records/97d152b8-9e00-49f3-9ae4-8bbb30873562'],
  [tr('Österreich: nur Wien gefunden'), 'https://www.wien.gv.at/stadtplanung/generalisiertes-dachmodell'],
  [tr('Schweiz: swissBUILDINGS3D'), 'https://www.swisstopo.admin.ch/de/landschaftmodell-swissbuildings3d-3-0-beta'],
];
