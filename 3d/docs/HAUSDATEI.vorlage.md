# Die Hausdatei

Aus dieser einen JSON-Datei entstehen in 3D Bild, Türen, Laufwege, Schilder und Licht. Im Programm steht nichts Festes über ein bestimmtes Haus. Format-Version: 1 (Entwurf).

Die Tabellen unten werden beim Bauen aus `src/spec.ts` erzeugt, ebenso `haus.schema.json` und die Referenz im KI-Prompt. Prüfung und Beschreibung können dadurch nicht auseinanderlaufen.

## Regeln in Kürze

- **Einheit:** Meter, Dezimalpunkt. Winkel in Grad.
- **Koordinaten:** `[x, y]` wie auf dem Plan: x nach rechts, y nach **unten**. Höhen zählen vom Gelände aus nach oben. Alle Ebenen haben denselben Nullpunkt.
- **Achsmaße:** Raumkanten und Wände liegen auf der Mitte der Wand. Außenmaß = Achsmaß + eine Wanddicke.
- **Seiten:** `top`, `right`, `bottom`, `left` sind die Seiten des Plans, keine Himmelsrichtungen. Wo Norden liegt, sagt `north`.
- **Kennungen:** Jede `id` gibt es in der ganzen Datei nur einmal. Schilder verweisen darauf.
- **Weglassen erlaubt:** Fehlt ein optionales Feld, gilt die Vorgabe. Unbekannte Felder werden gemeldet und ignoriert, unbekannte Werte abgelehnt.

```
 [0,0] ───────── x ─────────▶
   │   ┌───────────┬──────┐      Wand "eg-oben": from [0,0] to [6,0]
   │   │           │      │      Tür in "eg-innen": offset = Abstand von "from"
   y   │  wohnen   │ bad  │                       bis zum näheren Rand
   │   │           /      │
   ▼   └────  ─────┴──────┘
```

## Wie geprüft wird

3D prüft in vier Stufen: lesbares JSON, Aufbau und Wertebereiche, Zusammenhänge und Geometrie, Erreichbarkeit. Eine fehlerhafte Datei ersetzt das angezeigte Haus nicht. Der Prüfbericht nennt außerdem Außenmaße, Raumflächen und Räume, die ohne Wand ineinander übergehen: Dort fällt eine vergessene Innenwand auf.

| Fehler (Datei wird nicht geladen) | Hinweis (Datei wird geladen) |
| --- | --- |
| kein gültiges oder abgeschnittenes JSON, mit Zeile | Raumfläche weicht vom Plan ab (`area`), ab 8 % und 0,5 m² |
| Pflichtfeld fehlt, falscher Typ, unbekannter Wert (mit Vorschlag) | an einer Raumkante fehlt die Wand |
| Maße in Zentimetern statt Metern | Raum ist für die Figur nicht erreichbar |
| doppelte `id`, Verweis ins Leere | Möbel stecken in der Wand oder ineinander |
| Räume überlappen sich, Umriss überkreuzt sich | Tür im Obergeschoss führt ins Freie |
| Öffnung ragt über die Wand hinaus oder überschneidet eine andere | Raum ohne Dach oder Ebene darüber |
| Treppe über 65° steil, ohne Platz am Antritt oder Austritt (vorn oder seitlich) | Treppe über 42° ohne `"type": "space_saving"`, sehr dicke Decke |
| Ebenen durchdringen sich | umbaute Fläche ohne Raum, Fenster ragt in die Dachschräge |

Auf der Kommandozeile (Node.js 20 oder neuer): `node pruefen.mjs haus.json`, mit englischen Meldungen `IPW_LANG=en node pruefen.mjs haus.json`. Für Editoren mit JSON-Schema liegt `haus.schema.json` bei. Das Schema kennt nur Aufbau und Wertebereiche, keine Geometrie.

## Felder

{{TABELLEN}}

## Kataloge

### Öffnungen

{{OEFFNUNGEN}}

### Raumnutzung

{{NUTZUNGEN}}

- **Fassaden:** {{FASSADEN}}, jeweils mit frei wählbarer Farbe
- **Böden:** {{BOEDEN}}
- **Nur im Freien zusätzlich:** {{BOEDENAUSSEN}}
- **Wandmuster:** {{WANDMUSTER}}
- **Beläge im Freien:** {{FLAECHEN}}
- **Arten von Werten:** {{WERTE}}

### Möbel, Geräte, Gartenobjekte

{{KATALOG}}

### Terrasse einrichten

`furnish` an einer Fläche vom Typ `terrace` ist freiwillig: `dining` (Essplatz), `lounge` (Loungeecke), `sun` (Sonnenliegen) oder `none` (nichts dazustellen). 3D wählt die größte Gruppe, die passt, und hält Haustüren, Terrassentüren und Wege frei. Unter einem Dach lässt er Schirm, Grill und Feuerschale weg.

- Fehlt `furnish` und steht dort noch kein Gartenmöbel, richtet er die Terrasse selbst ein. Auf sehr kleinen Terrassen bleibt es leer.
- Fehlt `furnish` und stehen dort eigene Möbel aus `items`, kommt nichts dazu.
- Diese Möbel stehen nicht in der Hausdatei. Erst wenn man eines davon unter **➕ Garten** versetzt, dreht oder entfernt oder dort selbst ein Möbel aufstellt, schreibt 3D alle als `items` hinein und setzt `furnish` auf `none`.

Der **Spielturm** (`play_tower`) braucht 5,2 × 3,6 m und dazu je 80 cm vor Rampe und Rutsche. Die Rutsche zeigt in Richtung `facing`; schaut man von vorn auf sie, liegt die Rampe links und die Schaukeln rechts.

### Geräte befestigen

Wetterstation, Warnleuchte, Satellitenschüssel, Vogelhaus, Außenkamera und Außenleuchte sind freiwillig. Fehlen sie, ist die Datei trotzdem vollständig. In 3D lassen sie sich unter **➕ Garten** nachträglich aufstellen und mit der Hausdatei speichern.

| Standort | Angabe |
| --- | --- |
| Garten | `"at": [x, y]`, das Gerät bekommt einen eigenen Mast (nicht Kamera und Leuchte) |
| Carport, Gartenhaus, Vordach, Zaun | `"on": "<id>"` und `"corner"` oder `"at"` |
| Hausdach | `"on": "<id des Dachs>"` und `"corner"` oder `"at"` |
| Seite vom Gartenhaus oder Carportpfosten, nur Wandgeräte (Wallbox, Kamera, Leuchte) | `"on": "<id>"`, `"facing"` als Seite, `"corner"` oder `"at"`, bei Bedarf `"z"` als Höhe |
| Hauswand | `"at"` vor der Außenseite der Wand, `"facing"` vom Haus weg, `"z"` als Höhe |

Mit `on` ergibt sich die Höhe von selbst, und mit `corner` wandert das Gerät mit, wenn sich das Bauteil verschiebt:

```json
{ "id": "wetter", "type": "weather_station", "on": "carport", "corner": "top_right" }
```

Mehrere Werte an derselben Wetterstation stehen auf einem Schild. `wind` treibt das Windrad an, `wind_dir` stellt die Fahne (Grad, aus denen der Wind kommt, 0 = Norden).

Die Warnleuchte (`warning_light`) braucht keinen Wert in der Datei. Sie leuchtet, wenn in der 2D-Version der Warnsensor des Deutschen Wetterdienstes verknüpft ist und eine Warnung meldet.

### Kommen und Wegfahren

Wer laut Home Assistant das Haus verlässt oder heimkommt, geht im Bild zwischen Haustür und Rand des Grundstücks. Das Auto sucht sich seinen Weg vom Stellplatz zum Rand. Beide bevorzugen Wege (`path`) und Einfahrt (`drive`), die deshalb bis zum Rand von `plot` reichen sollten. Ist das Auto zugebaut, verschwindet es einfach. Bewegt wird das Auto mit dem Schild vom Typ `car`, sonst das erste.

### Was sich von selbst ergibt

Mülltonnen (`bins`) zeigen live die Arten, Farben und Reihenfolge aus dem Abfallkalender der 2D-Version. Ohne Kalender stehen Restmüll, Bio, Papier und Gelbe Tonne in dieser Reihenfolge da, so viele, wie in die Breite passen.

Tiere, Jahreszeiten und benutzbare Dinge brauchen keine Angaben. Laubbäume (`tree`) tragen im Sommer und Herbst Obst, das beim Schütteln herunterfällt, Kirschen nur im Sommer. Welche Sorte, steht auf Wunsch in `fruit` (`apple`, `pear`, `plum`, `cherry`, `none`). Laubbäume bekommen im Frühling und Sommer ein Nest, ein Teich über 1,5 m² eine Ente, größerer Rasen Hasen und Maulwurf. Igel und Laubhaufen liegen unter dem höchsten Laubbaum oder dort, wo ein `leaf_pile` steht. Alle bewegen sich nur auf freiem Rasen: Wände, Möbel, Beete, Wege und Teich sind für sie gesperrt.

## Was Version 1 nicht kann

- Dachgauben, Dachfenster und Mansarddächer. Beim Krüppelwalmdach haben die kleinen Walme dieselbe Neigung wie das übrige Dach. Mehrere einfache Dächer lassen sich kombinieren.
- Halbgeschosse und Höhenversätze innerhalb einer Ebene, Galerien und Lufträume über zwei Geschosse (außer dem Treppenloch).
- Gewendelte Stufen: Knicke der Lauflinie werden als Podest dargestellt. Spindeltreppen gehen nur näherungsweise.
- Runde Wände (als kurze gerade Stücke möglich), Gelände mit Hanglage, Lichtschächte.
- Aufschlagrichtung von Türen. Das Programm wählt sie selbst.
- Drehen von Möbeln in anderen Winkeln als 90°.
