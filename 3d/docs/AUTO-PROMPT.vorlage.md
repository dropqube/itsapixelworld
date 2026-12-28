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
{{AUTOKURZ}}

## Beispiel: ein erfundener Kombi
```json
{{AUTOBEISPIEL}}
```
