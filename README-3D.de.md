# It's a Pixel World 3D

Dein Haus als begehbares Pixel-Modell: außen mit Garten, innen Etage für Etage, mit den Live-Werten aus Home Assistant.

*Zurück zur [2D-Version](README.de.md)* · alle Bilder zeigen ein erfundenes Haus mit ausgedachten Werten

![Das erfundene Beispielhaus von außen im Sommer](docs/3d/aussen.png)

> [!NOTE]
> **Vorabversion.** Die 3D-Ansicht gibt es bisher nur auf Deutsch, und das Dateiformat kann sich noch ändern. Es gilt derselbe Hinweis wie für das ganze Projekt: kein Support, Nutzung auf eigene Verantwortung.

**Du musst nichts zeichnen und nichts programmieren.** Du gibst einer KI deinen Grundriss und einen fertigen Text aus dem Programm. Sie stellt dir ein paar Fragen und erstellt daraus eine Datei, die Hausdatei. Die lädst du, fertig.

## Inhalt

1. [Installieren](#1-installieren)
2. [Dein Haus mit KI erstellen, Schritt für Schritt](#2-dein-haus-mit-ki-erstellen-schritt-für-schritt)
3. [Wenn etwas nicht stimmt](#3-wenn-etwas-nicht-stimmt)
4. [Haus fertig einrichten](#4-haus-fertig-einrichten)
5. [Live-Werte, Tafel und die Fenster aus 2D](#5-live-werte-tafel-und-die-fenster-aus-2d)
6. [Bedienung](#6-bedienung)
7. [Datenschutz](#7-datenschutz)
8. [Grenzen](#8-grenzen)

## 1. Installieren

3D ist eine einzelne Datei, `pixelhaus3d.html`. Sie liegt im selben Ordner wie die 2D-Version, also in `/config/www/itsapixelworld/`. Solange 3D eine Vorabversion ist, steckt sie nur in den Paketen mit dem Vermerk **Pre-release** auf der [Release-Seite](https://github.com/dropqube/itsapixelworld/releases). Kopiere das Paket wie bei der [Installation der 2D-Version](README.de.md#installation) nach `/config/www/`. Dann tippst du dort oben auf **🏠 3D**. Zurück geht es mit **🎮 2D**.

Zum Ausprobieren geht es auch ohne Home Assistant: `pixelhaus3d.html` herunterladen und doppelt anklicken. Dann siehst du das Beispielhaus mit Beispielwerten.

## 2. Dein Haus mit KI erstellen, Schritt für Schritt

### Was du brauchst

- **Einen Plan deines Hauses.** Ein Grundriss je Etage als PDF oder Foto ist ideal. Hast du keinen, genügt eine Skizze auf Papier.
- **Eine KI, der du Bilder oder PDF-Dateien schicken kannst**, zum Beispiel Claude. Ein möglichst leistungsfähiges Modell macht weniger Lesefehler.
- **Etwas Geduld.** Die KI stellt erst Fragen und rechnet dann. Bei einem großen Haus kann das eine Weile dauern.

### Schritt 1: Unterlagen zusammensuchen

Nötig ist nur der Grundriss oder eine Skizze. Alles andere erspart Rückfragen:

| Unterlage | Wofür |
| --- | --- |
| **Grundriss je Etage** | Räume, Wände, Türen, Fenster, Treppe |
| Schnitt | Raumhöhen, Dachneigung |
| Lageplan | Garten, Garage, Zufahrt, Himmelsrichtung |
| Ansichten oder Fotos von außen | Dachform, Farben, Fenster, Vordach |

**Kein Plan da?** Zeichne je Etage einen Umriss mit Kästen für die Räume. Schreib die Raumnamen hinein und außen die Länge und Breite des Hauses dazu. T steht für Tür, F für Fenster, H für Haustür. Dann abfotografieren. So einfach darf es sein:

![Erfundene Handskizze mit wenigen Maßen](docs/3d/vorlage-handskizze.png)

> [!TIP]
> Mach auf den Plänen Namen, Anschrift und Flurstück unkenntlich, bevor du sie einer KI gibst. Auf Fotos auch Gesichter, Kennzeichen und Hausnummer.

CAD-Dateien (DWG, DXF) können viele KI-Chats nicht lesen. Speichere sie als PDF.

### Schritt 2: Prompt kopieren

Öffne in 3D **🏠 Hausdatei** und tippe auf **KI-Prompt kopieren**. Das ist ein langer, fertiger Text. Er erklärt der KI genau, was sie tun soll. Du musst ihn nicht lesen.

![Das Fenster Hausdatei mit den Knöpfen zum Kopieren](docs/3d/hausdatei.png)

Darunter gibt es **Fragebogen kopieren**. Er ist freiwillig: eine Liste mit Dingen, die in keinem Plan stehen, etwa Dachfarbe, Bäume oder wo die Wärmepumpe steht. Fülle aus, was du weißt, und lass den Rest leer.

### Schritt 3: Alles in einen neuen KI-Chat geben

1. Öffne einen **neuen** Chat.
2. Füge den Prompt ein.
3. Füge darunter den ausgefüllten Fragebogen ein, falls du ihn benutzt.
4. Häng deine Pläne, Skizzen und Fotos an.
5. Abschicken.

### Schritt 4: Fragen beantworten

Die KI antwortet zuerst mit einer Liste, was sie in deinen Plänen erkannt hat, und mit einigen Fragen.

- **Prüfe die Liste.** Stimmen Außenmaße, Räume und Türen? Jetzt lässt sich ein Lesefehler am leichtesten korrigieren.
- **Beantworte die Fragen.** Zu den meisten macht die KI einen Vorschlag. Passt alles, reicht „ok“. Sonst zum Beispiel: „ok, außer: Raumhöhe im Erdgeschoss 2,60 m, kein Schornstein“.
- **Weißt du etwas nicht**, schreib das. Die KI soll nichts erfinden.

> [!IMPORTANT]
> Fragt die KI gar nichts und liefert sofort eine Datei, hat sie vermutlich geraten. Schreib dann: „Halte dich an den Ablauf im Prompt und beginne mit der Bestandsaufnahme.“

### Schritt 5: Hausdatei laden

Am Ende gibt dir die KI einen langen Textblock, der mit `{` beginnt, oder eine Datei namens `haus.json`.

- **Als Datei:** **🏠 Hausdatei → Datei auswählen**.
- **Als Text:** die ganze Antwort kopieren, unter **🏠 Hausdatei** in das große Feld einfügen und auf **Eingefügten Text prüfen** tippen.

Ist alles in Ordnung, steht dein Haus da.

### Schritt 6: Nachsehen, ob es stimmt

1. Öffne **✔ Prüfbericht** und vergleiche Außenmaße und Raumflächen mit deinem Plan.
2. Drehe das Haus mit **⟲** und **⟳** und schau dir Dach, Fenster und Haustür an.
3. Wechsle oben durch die Etagen und lass die Figur durch alle Räume laufen.

![Das Obergeschoss mit weggeschnittenen Wänden](docs/3d/obergeschoss.png)

Stimmt etwas nicht, beschreib es der KI im selben Chat mit normalen Worten: „Das Fenster im Bad sitzt an der falschen Wand, es gehört nach links.“ Bitte sie um die **vollständige** Datei, nicht nur um den geänderten Teil, und lade sie neu.

### Schritt 7: Speichern

Unter **🏠 Hausdatei** auf **Hausdatei speichern** tippen und die Datei gut aufheben. Dein Browser merkt sich das Haus zwar, aber nur auf diesem Gerät und nur, solange du seine Daten nicht löschst.

## 3. Wenn etwas nicht stimmt

**„Nicht geladen: … Fehler“:** Das kommt vor und ist schnell behoben. Tippe auf **Fehlerbericht für die KI kopieren**, füge ihn im selben KI-Chat ein und lade die neue Datei. Manchmal braucht es zwei oder drei Runden. Dein bisheriges Haus bleibt so lange stehen.

![Fehlerbericht nach einer falschen Maßangabe](docs/3d/fehlerbericht.png)

| Problem | Was hilft |
| --- | --- |
| Die Antwort der KI bricht mittendrin ab | „Mach genau an der Stelle weiter“ schreiben, oder um eine Datei statt Text bitten |
| Die Datei wird nicht erkannt | Vom ersten `{` bis zum letzten `}` kopieren |
| Das Haus ist riesig oder winzig | Der KI schreiben, dass die Maße in Zentimetern im Plan stehen |
| Das Haus ist spiegelverkehrt | Der KI ein klares Merkmal nennen: „Von der Straße aus ist die Garage rechts“ |
| Die KI kommt nach mehreren Runden nicht weiter | Neuen Chat öffnen, Prompt, Unterlagen und die letzte Datei zusammen hineingeben |
| Hinweise (gelb) statt Fehler (rot) | Das Haus lädt trotzdem. Lies sie durch, oft ist ein Möbelstück zu nah an der Tür |

**Sonderformen:** Ein Dach auf Stützen, eine Veranda oder ein Spitzboden gehen. Dachgauben, runde Wände und Hanglage noch nicht. Die KI soll dir dann die nächste einfache Form vorschlagen.

**Dachform unklar?** In Deutschland veröffentlichen die Vermessungsämter einfache 3D-Modelle der Gebäude, LoD2 genannt. Unter **🏠 Hausdatei → Dachform und Höhen aus LoD2-Daten** stehen die Bezugsquellen. Das Programm liest daraus auf deinem Gerät Maße, Dachform und Himmelsrichtung deines Hauses und macht einen Auszug **ohne Adresse** für die KI. Die heruntergeladene Datei selbst solltest du keiner KI geben, denn sie enthält Koordinaten und oft Adressen der ganzen Nachbarschaft.

## 4. Haus fertig einrichten

Dafür brauchst du keine KI mehr:

- **🎨 Wände:** Muster und Farbe von Fassade und Räumen, auch als HEX-Code.
- **➕ Garten:** Gartenmöbel, Spielturm, Wetterstation, Warnleuchte, Kamera, Wallbox und mehr. Auswählen, ins Bild tippen, fertig. Auch der Belag von Einfahrt, Wegen und Terrasse lässt sich ändern.
- **🌿 Leben:** bis zu sechs Personen, Tiere, die Jahreszeit und zum Ausprobieren verschiedenes Wetter. Mit **❄ Winterzauber** liegt Schnee oder es schneit, wann immer du willst.

Danach die Hausdatei noch einmal speichern.

## 5. Live-Werte, Tafel und die Fenster aus 2D

- **Anmeldung und Entitäten** übernimmt 3D aus der [Einrichtung der 2D-Version](README.de.md#einrichtung). Weitere Räume verknüpfst du unter **🔌 Werte**.
- **Wetter:** Sonne, Wolken, Regen, Schnee, Nebel, Gewitter und Wind folgen der Wetter-Entität aus 2D. Regen macht Pfützen, und die Figuren spannen draußen Schirme auf. Schnee liegt nur, wenn es wirklich geschneit hat: 3D liest dafür den Verlauf der letzten zehn Tage aus Home Assistant. Bei Tauwetter verschwindet er wieder.
- **📋 Tafel:** zeigt ausgewählte Werte dauerhaft rechts neben dem Haus, am Handy darunter. Zur Wahl stehen Warnungen, Strom, PV-Prognose, Wärme, Wetter, Räume, Auto, Müllabfuhr, Geräte und wer zu Hause ist.
- **📊 Mehr:** öffnet Statistik, Erfolge, Maschinenraum, Wetterfenster, Tagesrückblick und Hausmeister aus der 2D-Version. Viele öffnen sich auch mit einem Klick auf das passende Schild oder Ding. Erfolge stehen als Pokale im Bücherregal.
- **Sammelalbum:** Fundstücke und Glühwürmchen gibt es auch in 3D. Gezählt wird gemeinsam mit 2D, im selben Browser.
- **Warnleuchte:** leuchtet bei Wetterwarnungen in der Farbe der Warnstufe. Dafür muss in 2D der Warnsensor des Deutschen Wetterdienstes verknüpft sein.
- **Mülltonnen:** haben die Farben und die Reihenfolge aus deinem Abfallkalender. Am Tag vor der Abholung steht ein Ausrufezeichen über der Tonne.

![Nachts mit Tafel und leuchtender Warnleuchte auf dem Carport](docs/3d/nacht-tafel.png)

**3D schaltet nie ein Gerät.** Es liest nur. Klickst du auf den Herd, kocht nur die Figur.

**Wandtablet:** Unter **🔌 Werte → Haus dort speichern** legst du dein Haus in deinem Home-Assistant-Benutzer ab. Auf jedem Gerät, das mit demselben Benutzer angemeldet ist, öffnet es sich dann von selbst.

## 6. Bedienung

| Aktion | Maus und Finger | Tastatur |
| --- | --- | --- |
| Laufen | hintippen | Pfeiltasten oder WASD |
| Etwas benutzen | darauf tippen: Herd, Dusche, Schaukel, Baum … | |
| Andere Person steuern | antippen | Tab |
| Etage wechseln | oben wählen oder die Treppe antippen | 0 = außen, 1, 2 … |
| Drehen | ⟲ ⟳ | Q und E |
| Größe, Verschieben | Mausrad oder + und −, ziehen | + und − |
| Tag und Nacht | unten wählen | N |

## 7. Datenschutz

- Die Hausdatei zeigt, wie dein Haus innen aussieht. **Behandle sie wie einen Wohnungsschlüssel:** nicht veröffentlichen, nicht in ein GitHub-Issue kopieren.
- Leg sie **nicht** nach `/config/www/`. Dateien dort kann jeder ohne Anmeldung abrufen, der deine Home-Assistant-Adresse erreicht. Nimm stattdessen **🔌 Werte → Haus dort speichern**.
- 3D selbst sendet nichts ins Internet. Was du einer KI gibst, sieht aber deren Anbieter.

## 8. Grenzen

- Nicht darstellbar: Dachgauben und Dachfenster, versetzte Halbgeschosse, Wendeltreppen (nur angenähert), runde Wände, Hanglage.
- Hagel und Schneesturm haben noch kein eigenes Bild, Hagel erscheint als Regen.
- Die KI kann sich verlesen. Das Modell ist zum Anschauen da und ersetzt kein Aufmaß.
- Nötig ist ein Browser mit WebGL2. Auf älteren Wandtablets kann es ruckeln, unter **⏱ Leistung** misst du es selbst.

Für Neugierige: [Beschreibung des Dateiformats](docs/3d/HAUSDATEI.md) · [der KI-Prompt zum Nachlesen](docs/3d/KI-PROMPT.md) · [ausführliche Liste der Unterlagen](docs/3d/UNTERLAGEN.md)
