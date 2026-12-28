# Was deine KI für die Hausdatei braucht

Du brauchst nicht alles. Ein Grundriss als PDF oder eine einfache Skizze von Hand reicht für den Anfang. Was fehlt, fragt die KI nach. Je mehr du mitgibst, desto weniger Fragen.

## Unterlagen

| Unterlage | Was die KI daraus liest | Wichtig |
| --- | --- | --- |
| **Grundriss oder Skizze je Geschoss** | Räume, Wände, Türen, Fenster, Treppe | nötig |
| **Schnitt** | Raumhöhen, Decken, Dachneigung, Kniestock, Brüstungen | sehr hilfreich |
| **Lageplan** | Grundstück, Lage des Hauses, Garage, Zufahrt, Nordpfeil | sehr hilfreich für außen |
| **Ansichten** | Dachform, Fensterhöhen, Fassade | hilfreich |
| **LoD2-Daten** | Dachform, Trauf- und Firsthöhe, Ausrichtung | hilfreich, wenn Schnitt und Ansichten fehlen |
| **Fotos von außen** | Farben, Fassade, Türen, Garten | hilfreich |
| **Modulplan der PV-Anlage** | Dachseite, Spalten und Reihen | wenn vorhanden |
| **Wohnflächenberechnung** | Raumflächen zur Kontrolle | hilfreich |

**Dateiformat:** Am besten PDF oder Bild, je Geschoss eine Seite, gerade ausgerichtet und so scharf, dass jede Maßzahl lesbar ist. CAD-Dateien (DWG, DXF) können viele KI-Chats nicht direkt lesen. Exportiere sie als PDF, mit eingeblendeten Maßen und Raumnamen und ohne Schriftfeld mit Name und Anschrift.

**Fotos:** eins je Hausseite, möglichst gerade von vorn. Gesichter, Kennzeichen und Hausnummer unkenntlich machen. Fotos können den Aufnahmeort als unsichtbare Angabe enthalten. Ein Bildschirmfoto des Bildes enthält ihn üblicherweise nicht.

Grundriss, Schnitt, Ansichten und Lageplan gehören üblicherweise zu den Bauantragsunterlagen. Fehlen sie dir, frag bei der Bauaufsichtsbehörde nach der Bauakte.

## So können Unterlagen aussehen

Drei erfundene Beispiele. Deine dürfen anders aussehen, wichtig ist nur, dass die Zahlen lesbar sind.

**Grundriss mit Maßen.** Gut zu erkennen: Maßketten außen, Raumnamen mit Fläche, Türen mit Öffnungsbogen, Treppe mit Pfeil.

![Erfundener Grundriss mit Maßketten](beispiele/vorlage-grundriss.png)

**Lageplan.** Er zeigt Grundstück, Abstände, Nordpfeil und alles, was draußen steht. Dass er anders gedreht ist als der Grundriss, ist normal.

![Erfundener Lageplan mit Nordpfeil](beispiele/vorlage-lageplan.png)

**Skizze von Hand.** Kästen mit Namen, Länge und Breite des Hauses, F für Fenster, T für Tür, H für Haustür. Mehr braucht es nicht.

![Erfundene Handskizze mit wenigen Maßen](beispiele/vorlage-handskizze.png)

## Kein Plan da? Eine Skizze reicht

Papier und Stift genügen, danach ein Foto von oben. Schön muss es nicht sein.

1. Zeichne je Geschoss den Umriss und die Räume als Kästen und schreib die Raumnamen hinein.
2. Schreib die **Außenmaße des Hauses** dazu, Länge und Breite. Das ist das Wichtigste.
3. Miss, was leicht geht: Länge und Breite der größeren Räume, von Wand zu Wand. Ein „ca.“ ist erlaubt.
4. Markiere Türen mit T, Fenster mit F, die Haustür mit H. Zeichne bei der Treppe einen Pfeil nach oben.
5. Bei mehreren Geschossen: gleiche Seite nach oben, und zeig, wo die Treppe liegt.

Den Rest schlägt die KI vor und du bestätigst ihn. Das Haus sieht dann stimmig aus, ist aber kein genaues Aufmaß.

## Angaben, die in keinem Plan stehen

Kopiere die Liste, fülle aus, was du weißt, und schick sie mit. Lücken sind in Ordnung.

```
HAUS
Geschosse (Keller, EG, OG, Dachgeschoss):
Raumhöhe je Geschoss / Deckendicke:
Fassade (Putz, Klinker, Mauerwerk, Holz) und Farbe:
Dach: Form, Neigung, Farbe, Kniestock, Dachüberstand:
Schornstein (wo):
Kamin oder Kaminofen (Raum, Wand, echt oder nur als Deko):
Vordach oder Veranda (Lage, Breite, Tiefe, Höhe außen, an der Wand oder auf Stützen, läuft das Hausdach weiter?):

GRUNDSTÜCK
Größe (Breite × Tiefe) und Abstand des Hauses zu den Grenzen:
Wo ist Norden, wo die Straße:
Terrasse, Wege, Einfahrt (Lage, Größe):
Garage, Carport, Gartenhaus (Lage, Größe, freistehend oder angebaut):
Bäume (Laub oder Nadel, Lage, ungefähre Höhe, bei Obstbäumen die Sorte):
Hecken, Zäune, Sträucher, Beete, Teich, Sandkasten:
Mülltonnen, Briefkasten, Laternen:
Terrasse eingerichtet als (Essplatz, Loungeecke, Sonnenliegen, nichts):
Freiwillig: Grill, Feuerschale, Blumenkübel, Spielturm mit Rutsche und Schaukel (Lage):
Freiwillig: Wetterstation, Warnleuchte für Wetterwarnungen (nur im Bild), Kamera, Außenleuchte, Satellitenschüssel, Vogelhaus, Mähroboter (im Garten, am Carport, an der Wand, auf dem Dach?):

TECHNIK (nur was es wirklich gibt, mit Platz)
PV: Dachseite, Module nebeneinander × Reihen:
Batterie, Wechselrichter:
Wärmepumpe (Außengerät), Warmwasserspeicher, Lüftung:
Auto, Wallbox:

EINRICHTUNG
Möbel, die im Plan fehlen:
Wandfarben oder Böden, die dir wichtig sind (gern als HEX):

ANZEIGE
Figur (Mann, Frau, Junge, Mädchen, Haarfarbe) und Startplatz:
Weitere Personen, höchstens fünf (nur Aussehen, keine Namen):
Welche Werte als Schild:
```

## LoD2: amtliche 3D-Gebäudemodelle

LoD2 ist das 3D-Gebäudemodell der Vermessungsverwaltungen. Es enthält für jedes Gebäude den Grundriss und eine vereinfachte Dachform.

**Gut dafür:** Dachform, Firstrichtung, Trauf- und Firsthöhe, Ausrichtung nach Norden, Anbauten und Garagen als eigene Baukörper.

**Nicht enthalten:** Räume, Fenster, Türen, Farben. Vordächer, Veranden und Gauben können fehlen, weil die Dachform vereinfacht ist. Zeig sie der KI mit Ansicht, Schnitt oder Foto. Den Grundriss ersetzt es also nicht.

**Genauigkeit:** Die Länder nennen für die Höhen etwa 1 m, bei schwierigen Dächern auch mehr. Maße aus deinen Plänen gehen deshalb immer vor.

### Wo du die Daten bekommst

- **Baden-Württemberg:** <https://www.lgl-bw.de/Produkte/3D-Produkte/3D-Gebaeudemodelle/LoD2/index.html>
- **Bayern:** <https://geodaten.bayern.de/opengeodata/OpenDataDetail.html?pn=lod2>
- **Berlin:** <https://gdi.berlin.de/geonetwork/srv/api/records/3c7c49af-00a4-3bcd-bc00-20e7f0f1b7bf>
- **Brandenburg:** <https://data.geobasis-bb.de/geobasis/daten/3d_gebaeude/lod2_gml/>
- **Bremen:** <https://www.geo.bremen.de/produkte/3d-produkte/3d-gebaeudemodelle-11892>
- **Hamburg:** <https://suche.transparenz.hamburg.de/dataset/3d-gebaeudemodell-lod2-de-hamburg2>
- **Hessen:** <https://opendata.hessen.de/dataset/3d-gebaudemodell-he-lod2>
- **Mecklenburg-Vorpommern:** <https://laiv.geodaten-mv.de/afgvk/Geotopographie/Download?produkt=LOD2>
- **Niedersachsen:** <https://www.lgln.niedersachsen.de/startseite/geodaten_karten/3d_geobasisdaten/3d_gebaudemodelle/3d-gebaudemodelle-lod1-und-lod2-142891.html>
- **Nordrhein-Westfalen:** <https://www.opengeodata.nrw.de/produkte/geobasis/3dg/lod2_gml/lod2_gml/>
- **Rheinland-Pfalz:** <https://lvermgeo.rlp.de/produktinformationen/geotopografie/3d-geodaten/3d-gebaeudemodell>
- **Saarland (Katalogeintrag):** <https://www.metaver.de/trefferanzeige?docuuid=65f8568a-f59f-484e-a0f1-98bad2cce647>
- **Sachsen:** <https://www.geodaten.sachsen.de/downloadbereich-digitale-3d-stadtmodelle-4875.html>
- **Sachsen-Anhalt:** <https://www.lvermgeo.sachsen-anhalt.de/de/gdp-download-lod2.html>
- **Schleswig-Holstein:** <https://geodaten.schleswig-holstein.de/gaialight-sh/_apps/dladownload/dl-lod2.html>
- **Thüringen (Katalogeintrag):** <https://geomis.geoportal-th.de/geonetwork/geonetwork/api/records/97d152b8-9e00-49f3-9ae4-8bbb30873562>
- **Österreich: nur Wien gefunden:** <https://www.wien.gv.at/stadtplanung/generalisiertes-dachmodell>
- **Schweiz: swissBUILDINGS3D:** <https://www.swisstopo.admin.ch/de/landschaftmodell-swissbuildings3d-3-0-beta>

Stand Dezember 2026, per Websuche zusammengestellt. Die Seiten können umziehen, dann hilft die Suche nach „LoD2 Download“ und deinem Bundesland. Beachte die Lizenz auf der jeweiligen Seite. Für die anderen österreichischen Länder wurde keine Quelle gefunden.

### So kommt nur dein Haus zur KI, ohne Adresse

Die Daten kommen meist als Kachel mit allen Gebäuden der Umgebung (CityGML, Endung `.gml`). Darin stehen Koordinaten und, soweit vorhanden, die Adresse jedes Gebäudes. **Gib diese Datei nicht der KI.** Der Prototyp wertet sie auf deinem Gerät aus:

1. **Hausdatei → Dachform und Höhen aus LoD2-Daten → LoD2-Datei auswerten**, dann die `.gml`-Datei auswählen (ZIP vorher entpacken).
2. Straße und Hausnummer eingeben. Hat dein Gebäude keine Adresse in den Daten, such mit Länge x Breite, zum Beispiel `9,0 x 7,6`.
3. Auf der kleinen Karte prüfen, ob das richtige Haus blau ist. Garage oder Anbau antippen, wenn sie dazugehören.
4. **Auszug für die KI kopieren** und zu deinen Unterlagen in den Chat einfügen.

Der Auszug enthält nur Umriss, Dachform, Höhen über Gelände und die Nordrichtung. Er beginnt bei [0, 0] und nennt weder Adresse noch Koordinaten, Gebäudekennung oder Dateinamen. Datei und Suchbegriff werden nicht gespeichert und nicht gesendet.

> **Datenschutz:** Auch in die Hausdatei gehört kein Ortsbezug. Findet das Programm darin etwas, das nach Adresse, Koordinate oder Gebäudekennung aussieht, weist es dich darauf hin. Schwärze auf Plänen Namen, Anschrift und Flurstück. Alles, was du der KI gibst, sieht deren Anbieter.
