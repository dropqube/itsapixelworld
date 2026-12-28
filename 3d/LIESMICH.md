# It's a Pixel World 3D: Quellcode

Die Anleitung für Nutzer steht in [README-3D.de.md](../README-3D.de.md), hier geht es ums Weiterbauen. Alle mitgelieferten Häuser und Beispielwerte sind erfunden.

**Starten:** `pixelhaus3d.html` im Browser öffnen. Kein Server, kein Internet, keine Installation. Nötig ist WebGL2.

## Inhalt

| Ordner | Zweck |
| --- | --- |
| `src/` | Programm |
| `docs/` | Vorlagen für Formatbeschreibung, KI-Prompt und Unterlagen, `npm run build` füllt sie |
| `beispiele/` | Beispielhaus, Testhäuser und erfundene Beispielpläne |
| `test/` | Tests |
| `dist/` | entsteht beim Bauen: `pixelhaus3d.html`, Dokumente, `haus.schema.json` und `pruefen.mjs` |

## Mit Home Assistant und der 2D-Version

Liegt `pixelhaus3d.html` im selben Ordner wie die 2D-Version auf Home Assistant (`/config/www/…`), gibt es in 2D den Knopf **3D** und in 3D den Knopf **2D**. Beide erscheinen nur, wenn die andere Datei wirklich daneben liegt.

- **Anmeldung:** 3D benutzt die Anmeldung der 2D-Version im selben Browser. Eine Anmeldung mit eingetipptem Token merkt sich 2D nicht, sie reicht nicht.
- **Entitäten:** 3D liest die Einrichtung der 2D-Version. Gibt es zu einem Schild kein Feld in 2D oder mehrere Schilder derselben Art, wird nichts geraten. Unter **Werte** wählst du dann selbst eine Entität, etwa für die Temperatur weiterer Räume. Sie steht danach als `entity` in der Hausdatei.
- **Schalten:** Verknüpfte Lampen schaltet ein Klick (`homeassistant.toggle`, nur Entitäten, die als Lampe eingetragen sind). Heizung, Warmwasser, Lüftung und Heizkurve steuert das eingeblendete Fenster der 2D-Version mit dessen Sperre. Ohne Verbindung und auf Zeitreise wird nichts gesendet, das Eigenleben der Figuren schaltet nie. Außerdem schreibt 3D auf Wunsch die Hausdatei in Home Assistant (**Hausdatei**).
- **Zeitreise:** Werte eines vergangenen Tages aus der 2D-Version (`index.html?view=day&date=…`).
- **Fenster aus 2D:** Unter **Mehr** oder mit einem Klick auf das passende Schild öffnen sich Statistik, Erfolge, Maschinenraum, Wetterfenster, Tagesrückblick und Hausmeister. Das sind die Fenster der 2D-Version selbst, eingeblendet mit `index.html?view=…`. Sie brauchen die 2D-Version aus diesem Paket.
- **Erfolge und Album:** Neue Erfolge meldet auch 3D, Pokale stehen im Bücherregal. Fundstücke und Glühwürmchen zählen im selben Browser für 2D und 3D gemeinsam.
- **Tafel:** Ausgewählte Werte stehen dauerhaft rechts, am Handy unter dem Bild.
- **Warnleuchte:** Unter **Garten** aufstellen. Sie leuchtet, wenn der in 2D verknüpfte Warnsensor des Deutschen Wetterdienstes eine Warnung meldet.
- **Mülltonnen:** Arten, Farben und Reihenfolge wie in 2D, aus dem Abfallkalender und der Zuordnung in der Einrichtung. Vor der Abholung (Vorgabe drei Tage, einstellbar unter **Leben**) leuchtet die Tonne mit Pfeil und Hinweis.
- **Wetter:** folgt der Wetter-Entität aus 2D, mit denselben Regeln. Ob Schnee liegt, steht im Verlauf von Home Assistant (letzte zehn Tage, nur gelesen): Nach insgesamt sechs Stunden über 1 °C ist er geschmolzen. Ohne Verlauf zählt der Schneefall, den dieser Browser gesehen hat. **Leben → Winterzauber** lässt Schnee liegen oder fallen, unabhängig vom Wetter.
- **Sonne:** Schatten nach dem Sonnenstand am Standort aus Home Assistant, ohne Verbindung für einen Ort in Mitteleuropa. Der Standort bleibt im Arbeitsspeicher.
- **Energiefluss:** drei Darstellungen unter **Leben**: Leitungen am Haus (Vorgabe), Lichtpunkte, nur an den Geräten.
- **Auto tauschen:** unter **Auto** vier Modelle, Lackfarbe, Licht und eigene Autodatei (`AUTO-PROMPT.md`). Gespeichert wird es im Feld `look` des Autos in der Hausdatei.
- **Kamin:** unter **Garten → Im Haus** oder als `fireplace` und `wood_stove` in der Hausdatei.
- **Neue Fassung:** Beim Start vergleicht die Seite ihre Kennung mit `version-3d.json` und lädt sich bei Bedarf einmal neu.
- **Familie:** Wer in 2D als Person eingerichtet ist, wohnt auch in 3D und geht oder kommt über den Weg am Grundstücksrand, sobald Home Assistant es meldet. **Leben → Eigene Figuren** zeigt stattdessen die Personen aus der Hausdatei.
- **Auto:** Steht daheim laut Standort-Tracker, sonst laut Ladekabel, sonst immer. Regel wie in 2D.
- **Sprache:** wie in 2D, umstellbar unter 🌐. 15 Sprachen wie in 2D; Prüfbericht, Formatbeschreibung und Prompt nur Deutsch und Englisch.
- **Anzeige:** Live sind nur verknüpfte Schilder zu sehen, „–“ heißt, dass gerade kein Wert kommt. Tag und Nacht folgen der Sonne, das Ladekabel folgt der Entität „Ladekabel steckt“.

## Bedienung

Klick oder Tippen: hinlaufen. Klick auf Herd, Dusche, Bett, Briefkasten und andere Dinge: benutzen (bewegt nur die Figur). Klick auf eine Lampe oder 💡: schalten. Klick auf ein Tier: anstupsen. Klick auf einen Laubbaum: schütteln, im Sommer und Herbst fällt Obst herunter, das die Figur isst (Sorte unter **Garten** wählbar). Das Ladekabel hängt beim Start schon am Auto, wenn die Wallbox bis zu 15 m Kabelweg entfernt ist. Klick auf Auto oder Wallbox: ab- oder anstecken, das Kabel sucht sich selbst einen freien Weg bis 30 m. Klick auf eine andere Person: sie steuern. Klick auf die Treppe: Ebene wechseln. Pfeiltasten oder WASD: laufen. Q / E: drehen. Ziehen: verschieben. Mausrad, + / −: Größe. N: Tag und Nacht. 0: außen, 1, 2 …: Ebenen von unten. Tab: Figur zeigen, bei mehreren Personen zur nächsten wechseln.

**Hausdatei** lädt eine eigene Datei und kopiert Prompt oder Fehlerbericht. **Wände** ändert Muster und Farbe von Fassade und Räumen, danach die Hausdatei speichern.

**Dein Haus wird gemerkt:** Eine geladene eigene Hausdatei und alle Änderungen daran merkt sich der Browser auf diesem Gerät. Beim nächsten Start öffnet sich dein Haus von selbst. Unter **Hausdatei** lässt es sich vergessen. Das Beispielhaus und Änderungen daran werden nicht gemerkt. Die Hausdatei bleibt die Sicherung: Beim Löschen der Browserdaten, in einem anderen Browser oder auf einem anderen Gerät ist das gemerkte Haus nicht da.

**Mit Home Assistant:** 3D fragt einmal, ob es dein Haus automatisch in Home Assistant speichern soll, als Administrator wahlweise für alle Benutzer (`frontend/set_system_data`) oder nur für dich (`frontend/set_user_data`). Danach ist es auf allen Geräten auf demselben Stand. Jeder angemeldete Benutzer kann das gemeinsame Haus abrufen. Anzeige und Abschalten unter **Hausdatei**.

**Autostart-Datei, ohne Home Assistant:** Unter **Hausdatei** kannst du `mein-haus.css` speichern. Lege sie neben `pixelhaus3d.html` (nicht auf Home Assistant, siehe Datenschutz), dann öffnet sich dein Haus in jedem Browser von selbst, auch auf dem Wandtablet und wenn der Browser seine Daten verliert. Die Datei enthält nur deine Hausdatei als Text und keinen Programmcode. Das ZIP enthält sie nicht, ein Update überschreibt sie also nicht. Hat der Browser ungesicherte Änderungen, gehen diese vor. Die Datei ist privat wie die Hausdatei selbst.

**Aktualisieren:** Neues ZIP über den alten Ordner entpacken, am selben Ort und mit denselben Namen. Die eigene Hausdatei in einem anderen Ordner aufheben.

**Leben** fügt Personen hinzu (höchstens sechs), wählt, wen du steuerst, und wie sie aussehen (Mann, Frau, Junge, Mädchen, klassisch, dazu die Haarfarbe), lässt im Frühling und Sommer Blumen säen, stellt die Jahreszeit ein (nach Datum oder fest), schaltet Tiere und Eigenleben und zeigt, was die Figur in dieser Ansicht tun kann. **Garten** stellt Gartenmöbel, Spielturm, Wetterstation, Kamera, Leuchte, Wallbox und Gartensachen auf, richtet Terrassen als Essplatz, Loungeecke oder mit Sonnenliegen ein (leere von selbst), versetzt oder entfernt sie und wechselt den Belag von Einfahrt, Wegen und Terrasse (zum Beispiel Schotter oder Schotterrasen). Danach die Hausdatei als Sicherung speichern.

**LoD2-Datei auswerten** (unter **Hausdatei**) sucht in einer amtlichen Kachel dein Gebäude und erstellt einen Auszug für die KI ohne Adresse und Koordinaten. Die Datei bleibt auf dem Gerät.

## Bauen

Im Ordner `3d`: `npm install`, dann `npm run build`. Das Ergebnis liegt in `dist/`. Für Home Assistant `dist/pixelhaus3d.html` und `dist/version-3d.json` neben die gebaute `index.html` der 2D-Version legen.
Tests: `node test/format.mjs` (Format und Fehlermeldungen), `node test/bedienung.mjs` (Browser, braucht Playwright), `node test/lod2.mjs` (LoD2-Auswertung mit erfundener Kachel), `node test/dach.mjs` (keine Wand ragt durchs Dach), `node test/gelaender.mjs` (kein Geländer steht im Laufweg), `node test/treppe.mjs` (Raumspartreppe mit seitlichem Antritt), `node test/wege.mjs beispiele/*.json` (jeder Raum erreichbar), `node test/leben.mjs beispiele/*.json` (Tiere und Figur stoßen nirgends an, jedes benutzbare Ding ist erreichbar), `node test/kabel.mjs beispiele/*.json` (Ladekabel und Fallobst gehen durch nichts hindurch), `node test/personen.mjs beispiele/*.json` (sechs Personen weichen einander aus), `node test/start.mjs` (Autostart-Datei), `node test/neu.mjs` (Geräte, Tätigkeiten, Jahreszeiten im Browser), `node test/merken.mjs` (das eigene Haus überlebt Neustart und Update), `node test/leistung.mjs` (Messung). `test/werte.ts` prüft Zuordnung, Vorzeichen und Einheiten. `test/wetter.ts` prüft die Wetterregeln, `node test/mehr.mjs` Warnleuchte, Fundstücke, Tafel und Wetter im Browser. `node test/kommen.mjs beispiele/*.json` prüft Kommen und Wegfahren, `node test/sonne.mjs` Sonne, Schatten, Kamin, Energiefluss und Unwetter, `node test/version.mjs` das Neuladen nach einem Update, `node test/sprache.mjs` vollständige Übersetzungen, `node test/englisch.mjs` die englische Oberfläche. `test/ha.mjs` bis `test/ha10.mjs` brauchen ein eigenes Test-Home-Assistant mit den erfundenen Entitäten aus `test/ha-testinstanz.py`.

| Datei | Aufgabe |
| --- | --- |
| `src/spec.ts` | das Format an einer Stelle: Prüfung, Schema, Beschreibung und Prompt entstehen daraus |
| `src/check.ts` | Prüfung und Meldungen |
| `src/model.ts` | Geometrie, Laufwege, Treppen |
| `src/build.ts`, `furniture.ts`, `ground.ts`, `art.ts` | Wände, Dächer, Möbel, Böden, Licht, Texturen |
| `src/fruit.ts`, `cable.ts` | Obst an Bäumen, Weg des Ladekabels |
| `src/crew.ts`, `meadow.ts` | Mehrere Personen und wie sie ausweichen, Wiese, gesäte Blumen und Insekten |
| `src/sun.ts` | Sonnenstand und Schatten der Bäume |
| `src/flow.ts`, `pipes.ts`, `hearth.ts` | Energiefluss und Glanz der Module, Leitungswege am Haus, Kamine und Rauch |
| `src/vehicle.ts`, `car.ts` | Format, Prüfung und mitgelieferte Autos; Zeichnen aus der Autodatei |
| `src/drive.ts`, `comings.ts` | Fahrweg des Autos, Weg zum Grundstücksrand |
| `src/i18n.ts`, `src/lang/*.json` | Übersetzung: Der deutsche Text im Code ist der Schlüssel. Neue Sprache: JSON-Datei anlegen und in `i18n.ts` eintragen |
| `src/life.ts`, `acts.ts`, `sprites.ts` | Tiere und Jahreszeiten, Tätigkeiten der Figur, kleine Pixelbilder |
| `src/weather.ts`, `warn.ts`, `finds.ts` | Wetter im Bild, Warnleuchte, Sammelstücke |
| `src/board.ts`, `twin.ts` | Tafel, eingeblendete Fenster der 2D-Version |
| `src/live.ts` | Verbindung zu Home Assistant, Zuordnung aus der 2D-Einrichtung, Lampen schalten |
| `src/lamps.ts`, `wall.ts`, `journey.ts` | Lampen, Wandtablet-Modus, Zeitreise |
| `src/pets.ts`, `feast.ts`, `flow.ts`, `night.ts` | Hund und Katze, Feste, Energiefluss, Mond und Sternschnuppen |
| `src/gml.ts`, `lod2.ts` | LoD2-Kachel lokal auswerten, Bezugsquellen |
| `src/gl.ts`, `scene.ts`, `figure.ts`, `main.ts` | Zeichnen, Kamera, Figur, Oberfläche |

## Herkunft

`src/aus2d/` enthält Zeichenfunktionen und Figuren aus `dropqube/itsapixelworld` (MIT, siehe `../LICENSE`), angepasst sind nur die Importe. Alles andere ist für dieses Projekt selbst gebaut. Fremde 3D-Modelle, Texturen oder Schriften sind nicht enthalten. Eingebaut ist eine Bibliothek: `home-assistant-js-websocket` 9.11.0 (Apache-2.0, siehe `LIZENZ-home-assistant-js-websocket.md`), dieselbe wie in der 2D-Version.

## Datenschutz

Hausdateien beschreiben ein echtes Zuhause. Sie gehören in das eigene Home Assistant, nicht in ein öffentliches Repository. Eine Sicherheitsregel in der Seite erlaubt nur Verbindungen zu der Adresse, von der sie geladen wurde, also zu deinem Home Assistant. Direkt als Datei geöffnet gibt es gar keine Verbindung. Dateien unter `/config/www/` kann jeder ohne Anmeldung abrufen, der dein Home Assistant erreicht und den Pfad kennt. Lege `mein-haus.css` und `haus.json` deshalb besser nicht dorthin, sondern speichere das Haus unter **Hausdatei** in deinem Home-Assistant-Benutzer.
