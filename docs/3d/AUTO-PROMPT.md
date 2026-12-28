# KI-Prompt: dein Auto als Autodatei

Damit beschreibt eine KI dein Auto so, dass die 3D-Ansicht es zeichnen kann.

1. In der 3D-Ansicht **🚗 Auto → KI-Prompt für das Auto kopieren** und in deine KI einfügen, oder alles unterhalb der Linie kopieren.
2. Marke, Modell, Baujahr und Farbe nennen. Am besten Fotos anhängen: von vorn, von hinten und genau von der Seite. **Kennzeichen vorher abdecken.**
3. Das Ergebnis unter **🚗 Auto** einfügen oder als Datei laden.
4. Meldet die Ansicht Fehler: **Fehlerbericht für die KI kopieren** und in denselben Chat einfügen.
5. Ansehen und nachbessern lassen, zum Beispiel „Die Heckscheibe ist zu steil“. Meist braucht es zwei oder drei Runden.

> **Datenschutz:** Was du anhängst, geht an den Anbieter deiner KI. Marken und Embleme gehören ihren Herstellern. Behalte solche Dateien für dich und veröffentliche sie nicht.

Prüfen ohne Browser: `node pruefen.mjs auto.json`

---

<!-- PROMPT -->
Erstelle eine Autodatei im JSON-Format „itsapixelworld-car“, Version 1. Ein Programm baut daraus ein kleines 3D-Auto im Stil von 16-Bit-Pixelart, das man von schräg oben aus vier Richtungen sieht. Es liest die Datei streng.

## Grundregeln
- Rate nicht. Nenne ich Marke, Modell, Baujahr oder Farbe nicht, frag zuerst danach und warte. Frag auch nach Karosserieform und Antrieb, wenn es das Modell in mehreren Ausführungen gibt.
- Prüfe, ob du genau diese Generation kennst. Modelle mit gleichem Namen sehen je nach Baujahr und Antrieb verschieden aus. Kennst du sie nicht sicher, sag es und bitte um Fotos von vorn, hinten und der Seite oder such im Internet, falls du das kannst.
- Länge, Breite ohne Spiegel, Höhe und Radstand sind Herstellerangaben. Schreib dazu, woher sie stammen: Quelle, „aus dem Gedächtnis“ oder „geschätzt“. Alles andere darfst du aus Fotos ablesen: Teile die Strecke im Seitenfoto durch die Fahrzeuglänge. Habe ich keine Fotos und bitte dich zu schätzen, ist das erlaubt. Zähle dann auf, was geschätzt ist.
- Schreib kein echtes Kennzeichen in die Datei, nur ein leeres helles Feld.
- Benutze nur Felder und Werte aus der Referenz unten.

## Koordinaten, alles in Metern mit Punkt
- **x** läuft von vorn nach hinten: 0 = vorderster Punkt, length = hinterster Punkt. Die Front liegt in der Seitenansicht also LINKS.
- **Höhe** zählt ab der Straße nach oben.
- Punkte je nach Ansicht: `sides`, `left`, `right` und die Linien `top`, `roof`: [x, Höhe]. `front` und `rear`: [Abstand von der Mitte, Höhe], positive Werte genügen, "both" spiegelt sie. `top` bei details: [x, Abstand von der Mitte].
- Sitzt etwas nur auf einer Seite, etwa der Tank- oder Ladedeckel, nimm `left` oder `right`, in Fahrtrichtung gesehen.

## So entsteht die Form
1. **Karosserie ohne Kabine:** "top" ist die Linie Stoßfänger, Motorhaube, Unterkante der Seitenfenster, Heck. Das Dach gehört NICHT dazu. An der Unterkante der Seitenfenster liegt sie meist zwischen 0.9 und 1.1 m, ganz vorn und hinten tiefer (0.5 bis 0.9). "plan" reicht ebenfalls von 0 bis length, ihr größter Wert ist width / 2.
2. **Kabine:** "roof" beginnt am unteren Rand der Frontscheibe auf der Karosserie, steigt zum Dach und endet am unteren Rand der Heckscheibe wieder auf der Karosserie. Ihr höchster Punkt ist height. Limousinen haben dahinter noch Kofferraumdeckel, Kombis und SUV fallen erst ganz hinten ab.
3. **Scheiben:** "windscreen" und "rearWindow" nennen nur x-Werte auf dieser Dachlinie. Das Programm zeichnet Front- und Heckscheibe selbst, sie gehören NICHT in details. Der untere x-Wert liegt etwa 0.05 m innerhalb der Dachlinie.
4. **Seitenfenster** sind details mit "view": "sides", "color": "glass", je Fenster eine Fläche. Sie liegen über "top" und unter "roof", mit mindestens 0.05 m Abstand zur Dachlinie.
5. **Front und Heck** sind das Gesicht des Autos: Scheinwerfer, Kühlergrill oder geschlossene Front, Kennzeichen, Rückleuchten, Leuchtenband. Nimm dir dafür die meiste Zeit. Die Formen werden waagerecht auf das Auto projiziert wie ein Dia. Sie legen sich also auch auf die ersten und letzten 0.5 m von Haube und Heck, am Heck zusätzlich auf die Kabine. Was höher liegt als die Karosserie dort, verschwindet. Bei runden Autos deshalb Haube und Heck in "top" steil genug beginnen lassen.
6. **Licht:** Scheinwerfer bekommen "light": "front", Rückleuchten "light": "rear", Leuchtenbänder und Tagfahrlicht "light": "glow". Blinker und Rückstrahler bekommen kein "light".

## Wie fein?
Ein Bildpunkt ist etwa 0.05 m groß. Flächen unter 0.05 m und Linien unter 0.04 m verschwinden. Lieber wenige kräftige Merkmale, an denen man das Modell erkennt, als viele kleine. 15 bis 40 details sind üblich. Typenschilder und Schriftzüge weglassen. Ein Emblem nur als einfache Form, mindestens 0.2 m groß, sonst ist es ein Fleck. Lass zwischen Emblem und Kennzeichen 0.05 m frei.

## Ablauf
1. Antworte zuerst mit einer kurzen Bestandsaufnahme: Modell mit Generation, Maße mit Quelle, fünf bis acht Merkmale, an denen man es erkennt, und deine Fragen. Noch kein JSON.
2. Nach meiner Antwort: die vollständige Datei in EINEM Codeblock, gültiges JSON ohne Kommentare.
3. Prüfe vorher selbst: "top" reicht von 0 bis length, höchster Punkt von "roof" = height, Radstand = rear − front, kein Punkt außerhalb des Autos (0 bis length, höchstens width / 2 neben der Mitte, höchstens height), jede Fläche läuft der Reihe nach um ihren Rand.
4. Nenne darunter, was geschätzt ist.
5. Schicke ich dir einen Fehlerbericht oder ein Bildschirmfoto, korrigiere nur das Genannte und gib wieder die ganze Datei aus.

Eigene Kotflügel, vorstehende Stoßstangen und Trittbretter kennt das Format nicht. Deute sie mit Linien und Flächen an.

## Referenz (? = darf fehlen, in Klammern der Wert, der dann gilt)
DATEI:
  format: "itsapixelworld-car". Kennung des Formats.
  version: 1. Version des Formats.
  name: Text. Name des Autos.
  length: Zahl 2 bis 7 m. Länge über alles.
  width: Zahl 1.2 bis 2.4 m. Breite ohne Außenspiegel.
  height: Zahl 1 bis 3 m. Höhe über alles.
  paint: Farbe "#rrggbb". Lackfarbe. Schwarz nicht als "#000000", sondern als dunkles Grau wie "#23262e", sonst verschwinden die Formen.
  roofColor?: Farbe "#rrggbb". Farbe des Dachs, zum Beispiel bei schwarzem Dach oder Glasdach. Fehlt sie, hat das Dach die Lackfarbe.
  trim?: Farbe "#rrggbb" (#14161c). Farbe von Schwellern, Kunststoff und Fugen.
  glass?: Farbe "#rrggbb" (#2c426c). Farbe der Scheiben.
  clearance?: Zahl 0.08 bis 0.6 m (0.2). Unterkante der Karosserie über der Straße.
  top: Liste von [x, y]. Oberkante der Karosserie OHNE Kabine in der Seitenansicht, von vorn nach hinten: Stoßfänger, Motorhaube, Fensterunterkante, Heck. Beginnt bei x = 0 und endet bei x = length.
  plan?: Liste von [x, y]. Halbe Breite von oben gesehen, von vorn nach hinten: [[0, 0.75], [0.5, 0.92], …]. Fehlt sie, werden Front und Heck normal gerundet.
  cabin: Objekt „Kabine“. Kabine mit Dach und Scheiben.
  wheels: Objekt „Räder“. Räder.
  mirrors?: Objekt „Außenspiegel“. Außenspiegel.
  rails?: Farbe "#rrggbb". Farbe der Dachreling. Weglassen, wenn es keine gibt.
  details: Liste von „Detail“. Alles, was auf der Karosserie sitzt: Seitenfenster, Scheinwerfer, Kühlergrill, Rückleuchten, Kennzeichen, Türfugen, Griffe. Spätere Einträge liegen über früheren.
cabin:
  roof: Liste von [x, y]. Dachlinie in der Seitenansicht, vom unteren Rand der Frontscheibe über das Dach bis zum unteren Rand der Heckscheibe. Der höchste Punkt ist height. Beginnt und endet auf der Oberkante der Karosserie.
  windscreen: [x, y]. Frontscheibe: [x unten, x oben].
  rearWindow: [x, y]. Heckscheibe: [x oben, x unten].
  pillar?: Zahl 0.02 bis 0.3 m (0.08). Breite der Dachsäulen neben Front- und Heckscheibe.
  inset?: Zahl 0 bis 0.35 m (0.09). So weit steht die Kabine unten auf jeder Seite gegenüber der Karosserie zurück.
  lean?: Zahl 0 bis 0.4 m (0.17). So weit neigen sich die Seitenscheiben bis zum Dach nach innen.
wheels:
  front: Zahl 0.2 bis 3 m. x der Vorderachse.
  rear: Zahl 1 bis 6.8 m. x der Hinterachse. Abstand zur Vorderachse = Radstand.
  radius: Zahl 0.2 bis 0.6 m. Halber Durchmesser des Rads mit Reifen, meist 0,30 bis 0,37.
  rim?: Farbe "#rrggbb" (#dfe6f4). Farbe der Felgen.
  edge?: Farbe "#rrggbb". Farbe des Felgenrands, falls abweichend.
  spokes?: ganze Zahl 0 bis 15 (5). Zahl der Speichen. 0 = glatte Scheibe oder Radkappe.
mirrors:
  at: [x, y]. Mitte des Spiegels [x, Höhe]. Er sitzt auf beiden Seiten.
  color?: Farbe "#rrggbb". Farbe. Fehlt sie, gilt die Lackfarbe.
detail:
  note?: Text. Was es ist, zum Beispiel "Scheinwerfer". Nur für Menschen.
  view: sides, left, right, front, rear, top. Ansicht, in der die Form gezeichnet ist. sides = beide Seiten gleich, left und right = nur eine Seite, in Fahrtrichtung gesehen.
  kind?: area, line, dots (area). area = gefüllte Fläche, line = Linie durch die Punkte, dots = Punktmuster in der Fläche.
  color: Text. "#rrggbb" oder "paint", "trim", "glass", "roof". Fenster haben "glass".
  shape: Liste von [x, y]. Punkte der Form in der gewählten Ansicht, siehe Koordinaten.
  both?: true/false (true). Nur bei front, rear und top: gespiegelt auch auf der anderen Seite. false bei allem, was nur einmal vorkommt und nicht in der Mitte sitzt.
  light?: none, front, rear, glow (none). Leuchtet, wenn das Licht an ist. front = Scheinwerfer, rear = Rückleuchte, glow = leuchtet nur selbst, zum Beispiel ein Leuchtenband.
  width?: Zahl 0.03 bis 0.4 m (0.05). Strichstärke bei line, Größe der Punkte bei dots.
  gap?: Zahl 0.08 bis 0.6 m (0.13). Abstand der Punkte bei dots.

## Beispiel: ein erfundener Kombi
```json
{
 "format": "itsapixelworld-car",
 "version": 1,
 "name": "Kombi",
 "length": 4.7,
 "width": 1.84,
 "height": 1.48,
 "paint": "#3f6fc0",
 "rails": "#c4ccda",
 "top": [[0,0.68],[0.15,0.76],[0.8,0.87],[1.45,0.94],[4.2,0.98],[4.7,0.92]],
 "cabin": {"roof":[[1.25,0.93],[2,1.4],[2.5,1.48],[3.4,1.47],[4.1,1.4],[4.36,1.24],[4.6,0.96]],"windscreen":[1.3,1.95],"rearWindow":[4.14,4.52]},
 "wheels": {"front":0.9,"rear":3.65,"radius":0.33,"spokes":7},
 "mirrors": {"at":[1.6,0.98]},
 "details": [
  {"view":"sides","color":"glass","shape":[[1.75,0.97],[2.55,0.97],[2.55,1.37],[2.14,1.34]]},
  {"view":"sides","color":"glass","shape":[[2.64,0.97],[3.35,0.97],[3.35,1.37],[2.64,1.37]]},
  {"view":"sides","color":"glass","shape":[[3.44,0.98],[4.16,1.01],[4,1.3],[3.44,1.37]]},
  {"view":"sides","kind":"line","color":"trim","width":0.04,"shape":[[1.64,0.4],[1.62,0.92]]},
  {"view":"sides","kind":"line","color":"trim","width":0.04,"shape":[[2.6,0.36],[2.6,0.93]]},
  {"view":"sides","kind":"line","color":"trim","width":0.04,"shape":[[3.4,0.72],[3.4,0.95]]},
  {"view":"front","color":"trim","shape":[[-0.42,0.48],[0.42,0.48],[0.42,0.62],[-0.42,0.62]]},
  {"view":"front","color":"#f6f3d8","light":"front","shape":[[0.46,0.49],[0.92,0.54],[0.92,0.65],[0.46,0.62]]},
  {"view":"front","color":"#eef2fa","shape":[[-0.26,0.36],[0.26,0.36],[0.26,0.47],[-0.26,0.47]]},
  {"view":"rear","color":"#d8243f","light":"rear","shape":[[0.5,0.66],[0.92,0.66],[0.92,0.84],[0.5,0.84]]},
  {"view":"rear","color":"#eef2fa","shape":[[-0.26,0.4],[0.26,0.4],[0.26,0.51],[-0.26,0.51]]}
 ]
}
```
