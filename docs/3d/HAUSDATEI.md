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

### Hausdatei (oberste Ebene)

| Feld | Pflicht | Inhalt | Bedeutung |
| --- | --- | --- | --- |
| `format` | ja | `"itsapixelworld-house"` | Kennung des Formats. |
| `version` | ja | `1` | Version des Formats. |
| `name` | ja | Text | Anzeigename. Kein echter Name und keine Adresse nötig. |
| `north` | nein | Zahl 0 bis 360 ° | Wohin Norden auf dem Plan zeigt, im Uhrzeigersinn: 0 = oben, 90 = rechts, 180 = unten, 270 = links. Vorgabe: `0`. |
| `plot` | nein | `[x, y, Breite, Tiefe]` | Grundstücksausschnitt [x, y, Breite, Tiefe]. Fehlt er, werden rund ums Haus 4 m Garten angelegt. |
| `facade` | nein | Objekt „Fassade“ | Aussehen der Außenwände. |
| `levels` | ja | Liste von „Ebene“ | Ebenen von unten nach oben. |
| `stairs` | nein | Liste von „Treppe“ | Treppen zwischen den Ebenen. |
| `roofs` | nein | Liste von „Dach“ | Dachflächen. Mehrere sind möglich (Anbau, Garage, Winkelhaus). |
| `chimneys` | nein | Liste von `[x, y]` | Schornsteine als Liste von Punkten [x, y]. |
| `outside` | nein | Objekt „Außenbereich“ | Garten, Wege und Geräte im Freien. |
| `values` | nein | Liste von „Wert (Schild)“ | Schilder mit Werten. |
| `figure` | ja | Objekt „Figur“ | Startplatz und Aussehen der Figur. |
| `family` | nein | Liste von „Weitere Person“ | Weitere Personen, höchstens 5. Sie starten neben der Figur. |

### Fassade (`facade`)

| Feld | Pflicht | Inhalt | Bedeutung |
| --- | --- | --- | --- |
| `style` | nein | `plain`, `clinker`, `brick`, `wood` | Verputzt, Klinker, helles Mauerwerk oder Holzschalung. Vorgabe: `brick`. |
| `color` | nein | Farbe `"#rrggbb"` | Farbe der Außenwand. Vorgabe: `#e8d3b6`. |

### Ebene (`level`)

| Feld | Pflicht | Inhalt | Bedeutung |
| --- | --- | --- | --- |
| `id` | ja | Kennung | Eindeutige Kennung in der ganzen Datei: Kleinbuchstaben, Ziffern, _ und -. Fehlermeldungen nennen sie. |
| `name` | ja | Text | Anzeigename, zum Beispiel „Erdgeschoss“. |
| `elevation` | ja | Zahl -8 bis 30 m | Höhe des Fußbodens über dem Gelände. Erdgeschoss meist 0, Keller negativ. Geschosshöhe = Raumhöhe + Decke. |
| `height` | ja | Zahl 1.8 bis 6 m | Lichte Raumhöhe. |
| `rooms` | ja | Liste von „Raum“ | Räume. Sie dürfen sich nicht überlappen. |
| `walls` | ja | Liste von „Wand“ | Wände, außen und innen. |
| `openings` | nein | Liste von „Öffnung“ | Türen, Fenster und Durchgänge. |
| `furniture` | nein | Liste von „Möbel, Gerät oder Gartenobjekt“ | Möbel und Geräte. |

### Raum (`room`)

| Feld | Pflicht | Inhalt | Bedeutung |
| --- | --- | --- | --- |
| `id` | ja | Kennung | Eindeutige Kennung in der ganzen Datei: Kleinbuchstaben, Ziffern, _ und -. Fehlermeldungen nennen sie. |
| `name` | ja | Text | Anzeigename. |
| `use` | ja | `living`, `kitchen`, `hall`, `bedroom`, `kids`, `bath`, `office`, `utility`, `storage`, `cellar`, `garage`, `balcony` | Nutzung. Sie legt Boden und Wand fest, wenn nichts anderes angegeben ist. |
| `outline` | ja | Liste von `[x, y]` | Umriss als Liste von Ecken [x, y]. Die Kanten liegen auf den ACHSEN der Wände, nicht auf deren Innenseite. Nicht schließen: Der erste Punkt wird am Ende nicht wiederholt. |
| `area` | nein | Zahl 0.3 bis 500 m² | Fläche laut Plan. Dringend empfohlen: Die Prüfung vergleicht sie mit dem Umriss und findet so falsch gelesene Maße. |
| `open` | nein | true/false | true = im Freien (Balkon, Loggia). Kanten ohne Wand bekommen ein Geländer. Vorgabe: `false`. |
| `floor` | nein | `oak`, `walnut`, `tiles_light`, `tiles_blue`, `tiles_dark`, `stone`, `concrete`, `carpet`, `deck` | Bodenbelag. |
| `wallStyle` | nein | `plain`, `stripe`, `dots`, `tile`, `wood`, `brick` | Wandmuster. |
| `wallColor` | nein | Farbe `"#rrggbb"` | Wandfarbe. |
| `light` | nein | true/false | Deckenlicht am Abend. Vorgabe: `true`. |
| `entity` | nein | Text | Entität aus Home Assistant für das Deckenlicht. Nur eintragen, wenn der Nutzer sie nennt, nie raten. Er kann sie auch unter „Werte“ wählen. |

### Wand (`wall`)

| Feld | Pflicht | Inhalt | Bedeutung |
| --- | --- | --- | --- |
| `id` | ja | Kennung | Eindeutige Kennung in der ganzen Datei: Kleinbuchstaben, Ziffern, _ und -. Fehlermeldungen nennen sie. |
| `from` | ja | `[x, y]` | Anfang der Wandachse [x, y]. |
| `to` | ja | `[x, y]` | Ende der Wandachse [x, y]. Schräge Wände sind erlaubt. |
| `thickness` | ja | Zahl 0.05 bis 0.8 m | Wanddicke. |

### Öffnung (`opening`)

| Feld | Pflicht | Inhalt | Bedeutung |
| --- | --- | --- | --- |
| `id` | ja | Kennung | Eindeutige Kennung in der ganzen Datei: Kleinbuchstaben, Ziffern, _ und -. Fehlermeldungen nennen sie. |
| `type` | ja | `door`, `entrance`, `passage`, `glass_door`, `garage_door`, `window` | Art der Öffnung. |
| `wall` | ja | Verweis auf eine id | id der Wand auf derselben Ebene. |
| `offset` | ja | Zahl 0 bis 60 m | Abstand vom Punkt "from" der Wand bis zum näheren Rand der Öffnung, entlang der Wand gemessen. |
| `width` | nein | Zahl 0.3 bis 12 m | Breite der Öffnung. |
| `height` | nein | Zahl 0.3 bis 5 m | Höhe der Öffnung. |
| `sill` | nein | Zahl 0 bis 3 m | Brüstungshöhe. Nur bei Fenstern größer 0. |
| `curtain` | nein | Farbe `"#rrggbb"` | Vorhangfarbe (nur Fenster und glass_door). |

### Möbel, Gerät oder Gartenobjekt (`item`)

| Feld | Pflicht | Inhalt | Bedeutung |
| --- | --- | --- | --- |
| `id` | ja | Kennung | Eindeutige Kennung in der ganzen Datei: Kleinbuchstaben, Ziffern, _ und -. Fehlermeldungen nennen sie. |
| `type` | ja | siehe Katalog | Art, siehe Katalog. |
| `at` | nein | `[x, y]` | MITTELPUNKT [x, y]. Pflicht, außer das Ding ist mit "on" befestigt. |
| `on` | nein | Verweis auf eine id | Nur draußen: worauf das Ding befestigt ist, als id eines Dachs, Carports, Gartenhauses, Vordachs oder Zauns. Die Höhe ergibt sich daraus von selbst. Wandgeräte (Wallbox, Kamera, Leuchte) hängen an der Seite des Gartenhauses oder an einem Carportpfosten: "facing" ist die Seite, "z" die Höhe (nicht nötig). |
| `corner` | nein | `center`, `top_left`, `top_right`, `bottom_right`, `bottom_left` | Nur mit "on" und ohne "at": Mitte oder Ecke des Bauteils, wie sie auf dem Plan liegt. Vorgabe: `center`. |
| `facing` | nein | `top`, `right`, `bottom`, `left` | Wohin die Vorderseite auf dem Plan zeigt: oben, rechts, unten oder links. Ein Schrank an der oberen Wand hat "bottom". Vorgabe: `bottom`. |
| `size` | nein | `[Breite, Tiefe]` | [Breite, Tiefe] von vorn gesehen, vor dem Drehen. Fehlt sie, gilt die Größe aus dem Katalog. |
| `height` | nein | Zahl 0.02 bis 25 m | Höhe. Fehlt sie, gilt die Höhe aus dem Katalog. Sinnvoll vor allem bei Bäumen, Hecken und Schränken. |
| `z` | nein | Zahl 0 bis 4 m | Unterkante über dem Boden, nur für Dinge an der Wand. Wetterstation, Satellitenschüssel und Vogelhaus hängen mit "z" an der Wand, ohne "z" stehen sie auf einem Mast. |
| `color` | nein | Farbe `"#rrggbb"` | Hauptfarbe. |
| `look` | nein | Name oder Autodatei | Nur bei car: Aussehen des Autos. Das trägt der Dialog 🚗 Auto ein, für ein neues Haus weglassen. |
| `fruit` | nein | `apple`, `pear`, `plum`, `cherry`, `none` | Nur bei tree: Obst, das beim Schütteln herunterfällt. Fehlt die Angabe, sucht sich 3D eine Sorte aus. none = kein Obstbaum. |
| `entity` | nein | Text | Nur bei Lampen (wall_lamp, lantern, floor_lamp, nightstand): Entität aus Home Assistant, die ein Klick schaltet. Nur eintragen, wenn der Nutzer sie nennt, nie raten. |

### Treppe (`stair`)

| Feld | Pflicht | Inhalt | Bedeutung |
| --- | --- | --- | --- |
| `id` | ja | Kennung | Eindeutige Kennung in der ganzen Datei: Kleinbuchstaben, Ziffern, _ und -. Fehlermeldungen nennen sie. |
| `from` | ja | Verweis auf eine id | id der unteren Ebene. |
| `to` | ja | Verweis auf eine id | id der oberen Ebene. |
| `path` | ja | Liste von `[x, y]` | Lauflinie in der Mitte der Treppe von der Vorderkante der untersten bis zur Hinterkante der obersten Stufe. Zwei Punkte = gerade Treppe. Jeder Knick wird ein Podest. Halbgewendelt: vier Punkte. |
| `width` | ja | Zahl 0.5 bis 3 m | Laufbreite. |
| `type` | nein | `normal`, `space_saving` | space_saving = Raumspartreppe mit wechselseitigen Stufen. Sie darf steil sein, ohne dass die Prüfung nachfragt. Vorgabe: `normal`. |

### Dach (`roof`)

| Feld | Pflicht | Inhalt | Bedeutung |
| --- | --- | --- | --- |
| `id` | ja | Kennung | Eindeutige Kennung in der ganzen Datei: Kleinbuchstaben, Ziffern, _ und -. Fehlermeldungen nennen sie. |
| `type` | ja | `gable`, `hip`, `half_hip`, `shed`, `flat` | Satteldach, Walmdach, Krüppelwalmdach, Pultdach, Flachdach. half_hip = Satteldach, dessen Giebel oben abgewalmt sind. |
| `area` | ja | `[x, y, Breite, Tiefe]` | Überdachte Fläche ohne Überstand [x, y, Breite, Tiefe], bis zur AUSSENSEITE der Wände. |
| `ridge` | nein | `x`, `y` | Firstrichtung: x = waagerecht auf dem Plan, y = senkrecht (Satteldach, Krüppelwalmdach; beim Walmdach immer längs). Vorgabe: `x`. |
| `hip` | nein | Zahl 0.3 bis 15 m | Nur bei half_hip: Höhe der kleinen Walme, senkrecht vom First bis zu ihrer Traufe über dem Giebel. Fehlt sie, ist es ein Drittel der Dachhöhe. |
| `high` | nein | `top`, `right`, `bottom`, `left` | Hohe Seite (nur Pultdach). Vorgabe: `top`. |
| `pitch` | nein | Zahl 1 bis 70 ° | Dachneigung. Vorgabe: `35`. |
| `eaves` | nein | Zahl 0 bis 40 m | Höhe der Traufe über dem Gelände. Fehlt sie, liegt das Dach auf der obersten Ebene darunter. Für ein ausgebautes Dachgeschoss: Fußbodenhöhe + Kniestock. |
| `overhang` | nein | Zahl 0 bis 2 m | Dachüberstand. Vorgabe: `0.5`. |
| `color` | nein | Farbe `"#rrggbb"` | Farbe der Eindeckung. Vorgabe: `#b8404e`. |
| `solar` | nein | Objekt „PV-Module“ | PV-Module auf dieser Dachfläche. |
| `porch` | nein | Objekt „Dachverlängerung auf Stützen“ | Dach, das an einer Traufseite mit Knick nach außen weiterläuft und auf Stützen steht (Veranda, Schleppdach). |

### Dachverlängerung auf Stützen (`porch`)

| Feld | Pflicht | Inhalt | Bedeutung |
| --- | --- | --- | --- |
| `side` | ja | `top`, `right`, `bottom`, `left` | Traufseite, an der das Dach weiterläuft, wie sie auf dem Plan liegt. |
| `depth` | ja | Zahl 0.5 bis 8 m | Tiefe von der Hauswand bis zur Außenkante der Verlängerung. |
| `height` | ja | Zahl 1.8 bis 20 m | Höhe des Dachs an der Außenkante über dem Gelände. Daraus und aus "eaves" ergibt sich die Neigung. |
| `from` | nein | Zahl 0 bis 60 m | Beginn entlang der Dachseite, gemessen vom linken oder oberen Ende von "area". Vorgabe: `0`. |
| `width` | nein | Zahl 0.5 bis 60 m | Länge entlang der Dachseite. Fehlt sie, bis zum Ende der Seite. |
| `posts` | nein | ganze Zahl 0 bis 12 | Anzahl der Stützen, gleichmäßig von Ende zu Ende an der Außenkante verteilt. Vorgabe: `3`. |

### PV-Module (`solar`)

| Feld | Pflicht | Inhalt | Bedeutung |
| --- | --- | --- | --- |
| `side` | ja | `top`, `right`, `bottom`, `left` | Dachseite, wie sie auf dem Plan liegt. |
| `columns` | ja | ganze Zahl 1 bis 40 | Module nebeneinander, je etwa 1,10 m breit und 1,75 m hoch. |
| `rows` | ja | ganze Zahl 1 bis 10 | Modulreihen übereinander. |

### Außenbereich (`outside`)

| Feld | Pflicht | Inhalt | Bedeutung |
| --- | --- | --- | --- |
| `areas` | nein | Liste von „Belag im Freien“ | Beläge im Garten. |
| `items` | nein | Liste von „Möbel, Gerät oder Gartenobjekt“ | Objekte im Freien, gleicher Aufbau wie Möbel. |

### Belag im Freien (`area`)

| Feld | Pflicht | Inhalt | Bedeutung |
| --- | --- | --- | --- |
| `type` | ja | `terrace`, `path`, `drive`, `bed`, `water`, `sand` | Art des Belags. |
| `outline` | ja | Liste von `[x, y]` | Umriss als Liste von Ecken [x, y]. |
| `floor` | nein | `oak`, `walnut`, `tiles_light`, `tiles_blue`, `tiles_dark`, `stone`, `concrete`, `carpet`, `deck`, `paving`, `cobble`, `gravel`, `gravel_lawn`, `grass_grid`, `bark` | Belag, zum Beispiel gravel für Schotter, gravel_lawn für blühenden Schotterrasen oder deck für Holzplanken. Fehlt er, bestimmt type das Aussehen. |
| `furnish` | nein | `dining`, `lounge`, `sun`, `none` | Nur für type terrace: Einrichtung, die 3D selbst passend aufstellt. dining = Essplatz, lounge = Loungeecke, sun = Sonnenliegen, none = nichts. Fehlt das Feld und stehen dort keine Gartenmöbel in items, wählt er selbst etwas aus. |

### Wert (Schild) (`value`)

| Feld | Pflicht | Inhalt | Bedeutung |
| --- | --- | --- | --- |
| `id` | ja | Kennung | Eindeutige Kennung in der ganzen Datei: Kleinbuchstaben, Ziffern, _ und -. Fehlermeldungen nennen sie. |
| `kind` | ja | `pv`, `batt`, `wp`, `room`, `dhw`, `home`, `grid`, `car`, `vent`, `temp`, `wind`, `wind_dir`, `rain`, `other` | Art des Werts, bestimmt die Farbe des Schilds. |
| `label` | ja | Text | Beschriftung. |
| `at` | ja | Verweis auf eine id | Woran das Schild hängt: id eines Raums, Möbels, Geräts oder Gartenobjekts, oder "roof" für das Dach. |
| `example` | ja | Zahl oder Text | Erfundener Beispielwert, Zahl oder Text. Er ist zu sehen, solange keine Verbindung zu Home Assistant besteht. |
| `exampleNight` | nein | Zahl oder Text | Beispielwert für die Nachtansicht. |
| `unit` | nein | Text | Einheit. Ab 1000 W wird kW angezeigt. |
| `entity` | nein | Text | Entität aus Home Assistant für dieses Schild, etwa für die Temperatur eines Raums. Meist nicht nötig: Was in der 2D-Version eingerichtet ist, übernimmt 3D von selbst, den Rest wählt der Nutzer unter „Werte“. Nur eintragen, wenn der Nutzer sie nennt, nie raten. |

### Weitere Person (`companion`)

| Feld | Pflicht | Inhalt | Bedeutung |
| --- | --- | --- | --- |
| `kind` | nein | `classic`, `man`, `woman`, `boy`, `girl` | Aussehen wie bei `figure`. Vorgabe: `man`. |
| `hair` | nein | `brown`, `black`, `blond`, `red`, `grey` | Haarfarbe. Vorgabe: `brown`. |

### Figur (`figure`)

| Feld | Pflicht | Inhalt | Bedeutung |
| --- | --- | --- | --- |
| `level` | ja | Verweis auf eine id | id der Ebene, auf der sie startet. |
| `at` | ja | `[x, y]` | Startpunkt [x, y], frei von Möbeln und Wänden. |
| `kind` | nein | `classic`, `man`, `woman`, `boy`, `girl` | Aussehen: Mann, Frau, Junge, Mädchen. "classic" ist die ursprüngliche Figur des 2D-Dashboards. Vorgabe: `woman`. |
| `hair` | nein | `brown`, `black`, `blond`, `red`, `grey` | Haarfarbe. Vorgabe: `brown`. |

## Kataloge

### Öffnungen

| type | Bedeutung | Breite × Höhe, Brüstung in m |
| --- | --- | --- |
| `door` | Tür | 0,9 × 2,05, 0 |
| `entrance` | Haustür | 1 × 2,1, 0 |
| `passage` | Durchgang ohne Türblatt | 1,2 × 2,2, 0 |
| `glass_door` | Terrassen-/Balkontür | 1 × 2,15, 0 |
| `garage_door` | Garagentor | 2,5 × 2,1, 0 |
| `window` | Fenster | 1,2 × 1,3, 0,9 |

### Raumnutzung

| use | Bedeutung | Boden | Wand |
| --- | --- | --- | --- |
| `living` | Wohnen | `oak` | `wood` #e8a870 |
| `kitchen` | Küche, Essen | `tiles_light` | `stripe` #f0d080 |
| `hall` | Flur, Diele, Treppenhaus | `walnut` | `stripe` #e8d3b6 |
| `bedroom` | Schlafen | `oak` | `dots` #8f84d0 |
| `kids` | Kinderzimmer | `oak` | `dots` #6ab0e0 |
| `bath` | Bad, WC | `tiles_blue` | `tile` #5cc4b4 |
| `office` | Arbeiten, Gast, Hobby | `oak` | `stripe` #8ab878 |
| `utility` | Hauswirtschaft, Technik | `tiles_dark` | `plain` #aab6d0 |
| `storage` | Abstellraum, Speisekammer | `concrete` | `plain` #b8ac9c |
| `cellar` | Keller | `concrete` | `brick` #7c80a4 |
| `garage` | Garage | `concrete` | `brick` #a09cac |
| `balcony` | Balkon, Loggia, Dachterrasse (nur mit "open": true) | `deck` | `plain` #e8d3b6 |

- **Fassaden:** `plain` (Verputzt), `clinker` (Klinker), `brick` (Mauerwerk), `wood` (Holz), jeweils mit frei wählbarer Farbe
- **Böden:** `oak` (helles Holz), `walnut` (dunkles Holz), `tiles_light` (helle Fliesen), `tiles_blue` (blaugrüne Fliesen), `tiles_dark` (dunkle Fliesen), `stone` (Steinplatten), `concrete` (Beton/Estrich), `carpet` (Teppichboden), `deck` (Holzdeck)
- **Nur im Freien zusätzlich:** `paving` (Betonpflaster), `cobble` (Natursteinpflaster), `gravel` (Schotter), `gravel_lawn` (Schotterrasen mit Kräutern und Blüten), `grass_grid` (Rasengittersteine), `bark` (Rindenmulch)
- **Wandmuster:** `plain` (glatt), `stripe` (Streifen), `dots` (Punkte), `tile` (Fliesen), `wood` (Holz), `brick` (Mauerwerk)
- **Beläge im Freien:** `terrace` (Terrasse), `path` (Weg), `drive` (Einfahrt), `bed` (Beet), `water` (Teich), `sand` (Sandkasten)
- **Arten von Werten:** `pv` (PV-Leistung), `batt` (Batterie), `wp` (Wärmepumpe), `room` (Raumtemperatur), `dhw` (Warmwasser), `home` (Hausverbrauch), `grid` (Netz), `car` (E-Auto), `vent` (Lüftung), `temp` (Außentemperatur), `wind` (Windgeschwindigkeit), `wind_dir` (Windrichtung in Grad, aus der der Wind kommt (0 = Norden, 90 = Osten)), `rain` (Regenmenge), `other` (sonstiger Wert)

### Möbel, Geräte, Gartenobjekte

| type | Bedeutung | Breite × Tiefe × Höhe in m |
| --- | --- | --- |
| `sofa` | Sofa | 2,2 × 0,95 × 0,85 |
| `armchair` | Sessel | 0,9 × 0,9 × 0,85 |
| `coffee_table` | Couchtisch | 1 × 0,6 × 0,42 |
| `tv` | Fernseher auf Lowboard | 1,8 × 0,45 × 1,25 |
| `shelf` | Bücherregal | 1,2 × 0,35 × 2 |
| `dining_table` | Esstisch | 1,8 × 0,9 × 0,75 |
| `chair` | Stuhl | 0,45 × 0,45 × 0,9 |
| `desk` | Schreibtisch mit Bildschirm | 1,4 × 0,7 × 1,15 |
| `dresser` | Kommode | 1,2 × 0,45 × 0,85 |
| `wardrobe` | Kleiderschrank | 2 × 0,6 × 2,1 |
| `coat_rack` | Garderobe | 1 × 0,3 × 1,8 |
| `bed` | Bett (Kopfteil hinten) | 1,6 × 2,1 × 0,95 |
| `nightstand` | Nachttisch mit Lampe | 0,45 × 0,4 × 0,95 |
| `kitchen` | Küchenzeile Unterschränke | 2,4 × 0,6 × 0,92 |
| `sink` | Spüle in Küchenzeile | 0,8 × 0,6 × 1,1 |
| `stove` | Herd mit Backofen | 0,6 × 0,6 × 0,92 |
| `dishwasher` | Geschirrspüler | 0,6 × 0,6 × 0,92 |
| `fridge` | Kühlschrank | 0,6 × 0,65 × 1,85 |
| `washbasin` | Waschtisch | 0,8 × 0,5 × 0,95 |
| `toilet` | WC | 0,4 × 0,6 × 0,8 |
| `bathtub` | Badewanne | 1,8 × 0,8 × 0,62 |
| `shower` | Dusche | 0,9 × 0,9 × 2 |
| `washing_machine` | Waschmaschine | 0,6 × 0,6 × 0,85 |
| `dryer` | Trockner | 0,6 × 0,6 × 0,85 |
| `battery` | Batteriespeicher | 0,8 × 0,4 × 1,4 |
| `inverter` | Wechselrichter, hängt an der Wand | 0,6 × 0,25 × 0,7 |
| `hot_water_tank` | Warmwasserspeicher | 0,7 × 0,7 × 1,8 |
| `ventilation` | Lüftungsgerät, hängt an der Wand | 0,8 × 0,45 × 0,7 |
| `fireplace` | Offener Kamin, gemauert | 1,4 × 0,5 × 1,25 |
| `wood_stove` | Kaminofen mit Glastür | 0,55 × 0,5 × 1,1 |
| `floor_lamp` | Stehlampe | 0,4 × 0,4 × 1,65 |
| `plant` | Zimmerpflanze | 0,4 × 0,4 × 1,1 |
| `rug` | Teppich (begehbar) | 2 × 1,4 × 0,02 |
| `picture` | Bild an der Wand, hängt an der Wand | 0,9 × 0,05 × 0,6 |
| `clock` | Wanduhr, hängt an der Wand | 0,5 × 0,05 × 0,45 |
| `cat` | Schlafende Katze | 0,5 × 0,4 × 0,3 |
| `heat_pump` | Wärmepumpe (Außengerät) | 1,1 × 0,5 × 1,2 |
| `car` | Auto (Front = facing) | 1,85 × 4,3 × 1,5 |
| `wallbox` | Wallbox, hängt an der Wand | 0,35 × 0,15 × 0,5 |
| `carport` | Carport (nur Pfosten blockieren) | 3,2 × 5,4 × 2,4 |
| `canopy` | Vordach an der Wand, ohne Stützen, hängt an der Wand | 1,8 × 1 × 0,18 |
| `shed` | Gartenhaus | 2,4 × 2 × 2,3 |
| `tree` | Laubbaum | 0,6 × 0,6 × 4,5 |
| `conifer` | Nadelbaum | 0,6 × 0,6 × 5 |
| `bush` | Strauch | 0,7 × 0,7 × 0,9 |
| `hedge` | Hecke | 3 × 0,5 × 1,1 |
| `fence` | Zaun | 3 × 0,1 × 0,9 |
| `flowers` | Blumenbeet | 1,2 × 0,5 × 0,4 |
| `bench` | Gartenbank | 1,5 × 0,5 × 0,85 |
| `garden_table` | Gartentisch mit Schirm (height unter 1.5: ohne Schirm) | 1,1 × 1,1 × 2,3 |
| `garden_chair` | Gartenstuhl | 0,55 × 0,55 × 0,9 |
| `garden_sofa` | Loungesofa für draußen | 1,9 × 0,85 × 0,75 |
| `lounger` | Sonnenliege (Fußende = facing) | 0,7 × 1,9 × 0,88 |
| `parasol` | Sonnenschirm | 0,4 × 0,4 × 2,4 |
| `grill` | Kugelgrill | 0,6 × 0,6 × 1,05 |
| `fire_bowl` | Feuerschale | 0,7 × 0,7 × 0,45 |
| `planter` | Blumenkübel | 0,45 × 0,45 × 0,95 |
| `play_tower` | Spielturm mit Rutsche und zwei Schaukeln (Rutsche = facing, von vorn gesehen Rampe links, Schaukeln rechts) | 5,2 × 3,6 × 3,2 |
| `mailbox` | Briefkasten | 0,35 × 0,3 × 1,2 |
| `bins` | Mülltonnen (eine je 0,6 m Breite) | 1,8 × 0,7 × 1,1 |
| `lantern` | Laterne | 0,3 × 0,3 × 2,4 |
| `weather_station` | Wetterstation mit Windrad (im Garten auf Mast) | 0,5 × 0,5 × 2,2 |
| `warning_light` | Warnleuchte für Wetterwarnungen (im Garten auf Mast) | 0,36 × 0,36 × 1,7 |
| `satellite_dish` | Satellitenschüssel | 0,8 × 0,5 × 1,2 |
| `birdhouse` | Vogelhaus | 0,45 × 0,4 × 1,7 |
| `camera` | Außenkamera, hängt an der Wand | 0,16 × 0,3 × 0,2 |
| `wall_lamp` | Außenleuchte an der Wand, hängt an der Wand | 0,22 × 0,2 × 0,35 |
| `robot_mower` | Mähroboter mit Ladestation | 0,6 × 0,8 × 0,35 |
| `leaf_pile` | Laubhaufen, im Herbst Wohnung des Igels | 1,2 × 0,8 × 0,5 |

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
