# It's a Pixel World 3D: Quellcode

Vorabversion. Die Anleitung für Nutzer steht in [README-3D.de.md](../README-3D.de.md), hier geht es ums Weiterbauen. Alle mitgelieferten Häuser und Beispielwerte sind erfunden.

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
- **Nur lesend:** 3D ruft keinen Dienst auf und schaltet kein Gerät. Schreiben kann es nur die eigene Hausdatei in den Home-Assistant-Benutzer, wenn du das unter **Werte** auslöst.
- **Fenster aus 2D:** Unter **Mehr** oder mit einem Klick auf das passende Schild öffnen sich Statistik, Erfolge, Maschinenraum, Wetterfenster, Tagesrückblick und Hausmeister. Das sind die Fenster der 2D-Version selbst, eingeblendet mit `index.html?view=…`. Geschaltet werden kann darin nichts. Sie brauchen die 2D-Version aus diesem Paket.
- **Erfolge und Album:** Neue Erfolge meldet auch 3D, Pokale stehen im Bücherregal. Fundstücke und Glühwürmchen zählen im selben Browser für 2D und 3D gemeinsam.
- **Tafel:** Ausgewählte Werte stehen dauerhaft rechts, am Handy unter dem Bild.
- **Warnleuchte:** Unter **Garten** aufstellen. Sie leuchtet, wenn der in 2D verknüpfte Warnsensor des Deutschen Wetterdienstes eine Warnung meldet.
- **Mülltonnen:** Arten, Farben und Reihenfolge wie in 2D, aus dem Abfallkalender und der Zuordnung in der Einrichtung.
- **Wetter:** folgt der Wetter-Entität aus 2D, mit denselben Regeln. Ob Schnee liegt, steht im Verlauf von Home Assistant (letzte zehn Tage, nur gelesen): Nach insgesamt sechs Stunden über 1 °C ist er geschmolzen. Ohne Verlauf zählt der Schneefall, den dieser Browser gesehen hat. **Leben → Winterzauber** lässt Schnee liegen oder fallen, unabhängig vom Wetter.
- **Anzeige:** Live sind nur verknüpfte Schilder zu sehen, „–“ heißt, dass gerade kein Wert kommt. Tag und Nacht folgen der Sonne, das Ladekabel folgt der Entität „Ladekabel steckt“.

## Bedienung

Klick oder Tippen: hinlaufen. Klick auf Herd, Dusche, Bett, Briefkasten und andere Dinge: benutzen (bewegt nur die Figur, schaltet nie ein echtes Gerät). Klick auf ein Tier: anstupsen. Klick auf einen Laubbaum: schütteln, im Sommer und Herbst fällt Obst herunter, das die Figur isst (Sorte unter **Garten** wählbar). Das Ladekabel hängt beim Start schon am Auto, wenn die Wallbox bis zu 15 m Kabelweg entfernt ist. Klick auf Auto oder Wallbox: ab- oder anstecken, das Kabel sucht sich selbst einen freien Weg bis 30 m. Klick auf eine andere Person: sie steuern. Klick auf die Treppe: Ebene wechseln. Pfeiltasten oder WASD: laufen. Q / E: drehen. Ziehen: verschieben. Mausrad, + / −: Größe. N: Tag und Nacht. 0: außen, 1, 2 …: Ebenen von unten. Tab: Figur zeigen, bei mehreren Personen zur nächsten wechseln.

**Hausdatei** lädt eine eigene Datei und kopiert Prompt oder Fehlerbericht. **Wände** ändert Muster und Farbe von Fassade und Räumen, danach die Hausdatei speichern.

**Dein Haus wird gemerkt:** Eine geladene eigene Hausdatei und alle Änderungen daran merkt sich der Browser auf diesem Gerät. Beim nächsten Start öffnet sich dein Haus von selbst. Unter **Hausdatei** lässt es sich vergessen. Das Beispielhaus und Änderungen daran werden nicht gemerkt. Die Hausdatei bleibt die Sicherung: Beim Löschen der Browserdaten, in einem anderen Browser oder auf einem anderen Gerät ist das gemerkte Haus nicht da.

**Autostart-Datei, empfohlen:** Unter **Hausdatei** kannst du `mein-haus.css` speichern. Lege sie neben `pixelhaus3d.html` (auf Home Assistant besser den Weg über **Werte** nehmen, siehe Datenschutz), dann öffnet sich dein Haus in jedem Browser von selbst, auch auf dem Wandtablet und wenn der Browser seine Daten verliert. Die Datei enthält nur deine Hausdatei als Text und keinen Programmcode. Das ZIP enthält sie nicht, ein Update überschreibt sie also nicht. Hat der Browser ungesicherte Änderungen, gehen diese vor. Die Datei ist privat wie die Hausdatei selbst.

**Aktualisieren:** Neues ZIP über den alten Ordner entpacken, am selben Ort und mit denselben Namen. Die eigene Hausdatei in einem anderen Ordner aufheben.

**Leben** fügt Personen hinzu (höchstens sechs), wählt, wen du steuerst, und wie sie aussehen (Mann, Frau, Junge, Mädchen, klassisch, dazu die Haarfarbe), lässt im Frühling und Sommer Blumen säen, stellt die Jahreszeit ein (nach Datum oder fest), schaltet Tiere und Eigenleben und zeigt, was die Figur in dieser Ansicht tun kann. **Garten** stellt Gartenmöbel, Spielturm, Wetterstation, Kamera, Leuchte, Wallbox und Gartensachen auf, richtet Terrassen als Essplatz, Loungeecke oder mit Sonnenliegen ein (leere von selbst), versetzt oder entfernt sie und wechselt den Belag von Einfahrt, Wegen und Terrasse (zum Beispiel Schotter oder Schotterrasen). Danach die Hausdatei als Sicherung speichern.

**LoD2-Datei auswerten** (unter **Hausdatei**) sucht in einer amtlichen Kachel dein Gebäude und erstellt einen Auszug für die KI ohne Adresse und Koordinaten. Die Datei bleibt auf dem Gerät.

## Bauen

Im Ordner `3d`: `npm install`, dann `npm run build`. Das Ergebnis liegt in `dist/`. Für Home Assistant `dist/pixelhaus3d.html` neben die gebaute `index.html` der 2D-Version legen.
Geänderte Dokumente aus `dist/` nach `docs/3d/` übernehmen.
Tests: `node test/format.mjs` (Format und Fehlermeldungen), `node test/bedienung.mjs` (Browser, braucht Playwright), `node test/lod2.mjs` (LoD2-Auswertung mit erfundener Kachel), `node test/dach.mjs` (keine Wand ragt durchs Dach), `node test/gelaender.mjs` (kein Geländer steht im Laufweg), `node test/treppe.mjs` (Raumspartreppe mit seitlichem Antritt), `node test/wege.mjs beispiele/*.json` (jeder Raum erreichbar), `node test/leben.mjs beispiele/*.json` (Tiere und Figur stoßen nirgends an, jedes benutzbare Ding ist erreichbar), `node test/kabel.mjs beispiele/*.json` (Ladekabel und Fallobst gehen durch nichts hindurch), `node test/personen.mjs beispiele/*.json` (sechs Personen weichen einander aus), `node test/start.mjs` (Autostart-Datei), `node test/neu.mjs` (Geräte, Tätigkeiten, Jahreszeiten im Browser), `node test/merken.mjs` (das eigene Haus überlebt Neustart und Update), `node test/leistung.mjs` (Messung). `test/werte.ts` prüft Zuordnung, Vorzeichen und Einheiten. `test/wetter.ts` prüft die Wetterregeln, `node test/mehr.mjs` Warnleuchte, Fundstücke, Tafel und Wetter im Browser. `test/ha.mjs` bis `test/ha4.mjs` brauchen ein eigenes Test-Home-Assistant mit den erfundenen Entitäten aus `test/ha-testinstanz.py`.

| Datei | Aufgabe |
| --- | --- |
| `src/spec.ts` | das Format an einer Stelle: Prüfung, Schema, Beschreibung und Prompt entstehen daraus |
| `src/check.ts` | Prüfung und Meldungen |
| `src/model.ts` | Geometrie, Laufwege, Treppen |
| `src/build.ts`, `furniture.ts`, `ground.ts`, `art.ts` | Wände, Dächer, Möbel, Böden, Licht, Texturen |
| `src/fruit.ts`, `cable.ts` | Obst an Bäumen, Weg des Ladekabels |
| `src/crew.ts`, `meadow.ts` | Mehrere Personen und wie sie ausweichen, Wiese, gesäte Blumen und Insekten |
| `src/car.ts` | das Auto als gewölbter Körper |
| `src/life.ts`, `acts.ts`, `sprites.ts` | Tiere und Jahreszeiten, Tätigkeiten der Figur, kleine Pixelbilder |
| `src/weather.ts`, `warn.ts`, `finds.ts` | Wetter im Bild, Warnleuchte, Sammelstücke |
| `src/board.ts`, `twin.ts` | Tafel, eingeblendete Fenster der 2D-Version |
| `src/live.ts` | Verbindung zu Home Assistant, nur lesend, Zuordnung aus der 2D-Einrichtung |
| `src/gml.ts`, `lod2.ts` | LoD2-Kachel lokal auswerten, Bezugsquellen |
| `src/gl.ts`, `scene.ts`, `figure.ts`, `main.ts` | Zeichnen, Kamera, Figur, Oberfläche |

## Herkunft

`src/aus2d/` enthält Zeichenfunktionen und Figuren aus `dropqube/itsapixelworld` (MIT, siehe [LICENSE](../LICENSE)), angepasst sind nur die Importe. Alles andere ist für den Prototyp selbst gebaut. Fremde 3D-Modelle, Texturen oder Schriften sind nicht enthalten. Eingebaut ist eine Bibliothek: `home-assistant-js-websocket` 9.11.0 (Apache-2.0, der Lizenztext liegt im Release-ZIP in `THIRD-PARTY-NOTICES.txt`), dieselbe wie in der 2D-Version.

## Datenschutz

Hausdateien beschreiben ein echtes Zuhause. Sie gehören in das eigene Home Assistant, nicht in ein öffentliches Repository. Eine Sicherheitsregel in der Seite erlaubt nur Verbindungen zu der Adresse, von der sie geladen wurde, also zu deinem Home Assistant. Direkt als Datei geöffnet gibt es gar keine Verbindung. Dateien unter `/config/www/` kann jeder ohne Anmeldung abrufen, der dein Home Assistant erreicht und den Pfad kennt. Lege `mein-haus.css` und `haus.json` deshalb besser nicht dorthin, sondern speichere das Haus unter **Werte** in deinem Home-Assistant-Benutzer.
