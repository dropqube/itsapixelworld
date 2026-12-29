# It's a Pixel World 3D

Dein Haus als begehbares Pixel-Modell: außen mit Garten, innen Etage für Etage, mit den Live-Werten aus Home Assistant.

*Zurück zur [2D-Version](README.de.md)* · *[English](README-3D.md)* · alle Bilder zeigen ein erfundenes Haus mit ausgedachten Werten

![Das erfundene Beispielhaus von außen im Sommer](docs/3d/aussen.png)

> [!NOTE]
> Das Dateiformat kann sich mit späteren Versionen noch ändern. Noch nicht getestet sind die Home-Assistant-App, Firefox und Safari. Es gilt derselbe Hinweis wie für das ganze Projekt: kein Support, Nutzung auf eigene Verantwortung.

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

3D ist eine einzelne Datei, `pixelhaus3d.html`. Sie liegt im selben Ordner wie die 2D-Version, also in `/config/www/itsapixelworld/`. Ab Version 0.4.0 steckt sie im Paket auf der [Release-Seite](https://github.com/dropqube/itsapixelworld/releases/latest). Kopiere das Paket wie bei der [Installation der 2D-Version](README.de.md#installation) nach `/config/www/`. Dann tippst du dort oben auf **🏠 3D**. Zurück geht es mit **🎮 2D**.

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

Unter **🏠 Hausdatei** auf **Hausdatei speichern** tippen und die Datei gut aufheben. Zusätzlich fragt 3D dort, ob es dein Haus automatisch in Home Assistant speichern soll. Ohne das merkt es sich nur dein Browser, nur auf diesem Gerät und nur, solange du seine Daten nicht löschst.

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

**Sonderformen:** Ein Krüppelwalmdach, ein Dach auf Stützen, eine Veranda oder ein Spitzboden gehen. Dachgauben, runde Wände und Hanglage noch nicht. Die KI soll dir dann die nächste einfache Form vorschlagen.

**Dachform unklar?** In Deutschland veröffentlichen die Vermessungsämter einfache 3D-Modelle der Gebäude, LoD2 genannt. Unter **🏠 Hausdatei → Dachform und Höhen aus LoD2-Daten** stehen die Bezugsquellen. Das Programm liest daraus auf deinem Gerät Maße, Dachform und Himmelsrichtung deines Hauses und macht einen Auszug **ohne Adresse** für die KI. Die heruntergeladene Datei selbst solltest du keiner KI geben, denn sie enthält Koordinaten und oft Adressen der ganzen Nachbarschaft.

## 4. Haus fertig einrichten

Dafür brauchst du keine KI mehr:

- **🎨 Wände:** Muster und Farbe von Fassade und Räumen, auch als HEX-Code.
- **➕ Garten:** Gartenmöbel, Spielturm, Wetterstation, Warnleuchte, Kamera, Wallbox und mehr. Auswählen, ins Bild tippen, fertig. Bei **Versetzen** leuchtet das gemeinte Ding im Bild auf. Die **Höhe** von Bäumen, Sträuchern und Hecken stellst du mit einem Regler ein. Auch der Belag von Einfahrt, Wegen und Terrasse lässt sich ändern.
- **🔥 Kamin:** Unter **➕ Garten → Im Haus** stellst du einen offenen Kamin oder Kaminofen an eine Wand, auch nur als Deko. Ein Klick zündet das Feuer an oder löscht es. Hat das Haus einen Schornstein, raucht er dann. Den Schornstein selbst trägt die KI in die Hausdatei ein.
- **🌿 Leben:** bis zu sechs Personen, Hund und Katze, Gartentiere, Feste wie Advent und Silvester, die Jahreszeit und zum Ausprobieren verschiedenes Wetter. Mit **❄ Winterzauber** liegt Schnee oder es schneit, wann immer du willst.

Danach die Hausdatei noch einmal speichern.

**Sprache:** 3D übernimmt die Sprache der 2D-Version. Umstellen kannst du sie oben unter **🌐**. Es gibt dieselben 15 Sprachen wie in 2D. KI-Prompt, Fragebogen und Prüfbericht gibt es auf Deutsch und Englisch; in allen anderen Sprachen bekommst du sie auf Englisch.

### Dein Auto

Unter **🚗 Auto** wählst du Kompaktwagen, Kombi, SUV oder Kleinwagen und die Lackfarbe, auch als HEX-Wert. Dein eigenes Auto beschreibt dir eine KI:

1. **KI-Prompt für das Auto kopieren** und in deine KI einfügen. Nenne Modell, Baujahr und Farbe.
2. Hänge Fotos von vorn, hinten und der Seite an. **Decke das Kennzeichen vorher ab.**
3. Beantworte die Rückfragen und füge die Antwort unter **🚗 Auto** ein oder lade sie als Datei.
4. Meldet 3D Fehler, kopiere den Fehlerbericht in denselben Chat. Gefällt dir etwas nicht, schick der KI ein Bildschirmfoto.

Das Auto steht in echter Größe auf dem Stellplatz. Ist dort zu wenig Platz, wird es im Ganzen verkleinert, und 3D sagt es dir. Es gehört danach zu deiner Hausdatei und wird mit ihr gespeichert.

**Licht:** Automatisch leuchtet es, wenn das Auto im Dunkeln fährt. Nachts schaltest du es mit **🔦** am Auto. Das gilt nur im Bild, dein echtes Auto schaltet 3D nicht.

> Marken und Embleme gehören ihren Herstellern. Behalte eine Datei mit Emblem für dich.

## 5. Live-Werte, Tafel und die Fenster aus 2D

- **Anmeldung und Entitäten** übernimmt 3D aus der [Einrichtung der 2D-Version](README.de.md#einrichtung). Weitere Räume verknüpfst du unter **🔌 Werte**.
- **Wetter:** Sonne, Wolken, Regen, Schnee, Nebel, Gewitter und Wind folgen der Wetter-Entität aus 2D. Regen macht Pfützen, und die Figuren spannen draußen Schirme auf. Schnee liegt nur, wenn es wirklich geschneit hat: 3D liest dafür den Verlauf der letzten zehn Tage aus Home Assistant. Bei Tauwetter verschwindet er wieder.
- **Unwetter:** Starkregen, Hagel, Sturm und Schneesturm haben eigene Bilder. 3D richtet sich nach Wetter-Entität und Windgeschwindigkeit. Gilt eine Sturm- oder Schneewarnung des Deutschen Wetterdienstes, wird das Bild entsprechend stärker. Unter **🌿 Leben** kannst du alles ausprobieren.
- **Wettereffekte:** Bei **Räumlich** ziehen Wolken über das Grundstück und werfen Schatten, Nebel liegt am Boden, und ein Blitz leuchtet in einer Wolke. **Einfach** zeichnet flache Wolken und einen Nebelschleier und schont langsame Geräte. **Automatisch** ist voreingestellt: 3D misst beim ersten räumlichen Wetter kurz nach und nimmt „Einfach“, wenn das Gerät zu langsam ist. Die Wahl steht unter **🌿 Leben → Wetter** und gilt nur für dieses Gerät.
- **Sonne und Schatten:** Haus und Bäume werfen Schatten nach dem echten Sonnenstand an deinem Standort aus Home Assistant. Durch die Fenster fällt Sonne in die Räume. Die Schatten sind so genau wie die Höhen und `north` in deiner Hausdatei. Nachbarhäuser und Berge sind nicht dabei. Unter **🌿 Leben → Sonne und Schatten** läuft ein ganzer Tag im Zeitraffer ab, auch für den 21. Juni oder 21. Dezember.
- **Familie:** Wer in 2D als Person eingerichtet ist, wohnt auch in 3D. Verlässt jemand laut Home Assistant das Haus, geht die Figur über den Weg zum Rand des Grundstücks. Kommt die Person heim, kommt auch die Figur zurück. Unter **🌿 Leben** kannst du stattdessen eigene Figuren zeigen und das Kommen und Gehen ausprobieren.
- **Auto:** Es fährt weg und kommt heim, wenn in 2D ein Standort-Tracker oder das Ladekabel verknüpft ist. Führe Einfahrt und Weg in der Hausdatei bis zum Grundstücksrand, dann findet es sich am besten zurecht.
- **📋 Tafel:** zeigt ausgewählte Werte dauerhaft rechts neben dem Haus, am Handy darunter. Zur Wahl stehen Warnungen, Strom, PV-Prognose, Wärme, Wetter, Räume, Auto, Müllabfuhr, Geräte und wer zu Hause ist.
- **📊 Mehr:** öffnet Statistik, Erfolge, Maschinenraum, Wetterfenster, Tagesrückblick und Hausmeister aus der 2D-Version. Viele öffnen sich auch mit einem Klick auf das passende Schild oder Ding. Erfolge stehen als Pokale im Bücherregal.
- **Wind:** Der Pfeil der Wetterstation zeigt mit der roten Spitze dorthin, wo der Wind herkommt, passend zu `north` in deiner Hausdatei. Weiße Linien ziehen in Windrichtung, bei mehr Wind schneller und dichter. Meldet Home Assistant keine Windrichtung, fehlt der Pfeil.
- **Sammelalbum:** Fundstücke und Glühwürmchen gibt es auch in 3D. Gezählt wird gemeinsam mit 2D, gespeichert in deinem Home-Assistant-Benutzer.
- **Warnleuchte:** leuchtet bei Wetterwarnungen in der Farbe der Warnstufe. Dafür muss in 2D der Warnsensor des Deutschen Wetterdienstes verknüpft sein.
- **Mülltonnen:** haben die Farben und die Reihenfolge aus deinem Abfallkalender. Drei Tage vor der Abholung leuchtet die Tonne auf, und darüber hüpft ein Pfeil mit „in 3 Tagen“, „morgen“ oder „heute“. Unter **🌿 Leben → Mülltonnen** stellst du ein, wie viele Tage vorher das beginnt (Nie, 1, 2, 3, 5 oder 7), und probierst es aus.

![Nachts mit Tafel und leuchtender Warnleuchte auf dem Carport](docs/3d/nacht-tafel.png)

### Schalten

3D kann dasselbe schalten wie 2D:

- **Lampen:** Ein Klick auf die Lampe oder auf **💡** im Raum schaltet sie sofort. Lampen aus 2D sind schon da. Weitere verknüpfst du unter **🔌 Werte → Lampen**, auch das Deckenlicht jedes Raums. Ist eine Lampe aus, bleibt auch ihr Raum im Bild dunkel. Verknüpfe hier wirklich nur Lampen, denn es gibt keine Rückfrage.
- **Heizung, Warmwasser, Lüftung und Heizkurve:** Klick auf das passende Schild oder **📊 Mehr → Steuern**. Es öffnet sich das Fenster aus 2D. Es ist gesperrt, bis du es entsperrst, und sperrt sich nach zwei Minuten wieder.

Alles andere bewegt nur die Figur: Klickst du auf den Herd, kocht die Figur, dein echter Herd bleibt aus. Was die Figuren von allein tun, schaltet nie etwas.

### Hinweise, Geräte und Energiefluss

- **Hinweise:** Die Figuren sagen dir Bescheid, zum Beispiel wenn die Spülmaschine fertig ist oder der Lüftungsfilter fällig wird. Es sind dieselben Hinweise wie in 2D. Abschalten kannst du sie unter **🌿 Leben**.
- **Laufende Geräte:** Trockner und Spülmaschine wackeln, solange die echten laufen. An der Wärmepumpe dreht sich der Ventilator.
- **Energiefluss:** zeigt, wohin der Strom fließt, vom Dach zu Batterie, Wärmepumpe, Auto und Netz. Unter **🌿 Leben** wählst du die Darstellung: **Leitungen am Haus** (Vorgabe, laufen vom Dach an der Wand herunter und am Haus entlang), **Lichtpunkte** oder **Nur an den Geräten** (Pfeile nach oben: liefert Strom, nach unten: nimmt Strom auf). Bei Leitungen und Geräten steigt außerdem Wärme auf, solange die Wärmepumpe läuft. Ein Glanz läuft um die PV-Module, solange sie Strom erzeugen.

### Zeitreise

Unter **📊 Mehr → Zeitreise** läuft ein vergangener Tag im Haus ab, mit den Werten aus Home Assistant: Sonne, Batterie, Temperaturen und Wetter. Mit dem Regler springst du zu einer Uhrzeit. Solange du unterwegs bist, lässt sich nichts schalten. **Zurück zu heute** beendet die Reise.

### Wandtablet

**🖼 Wandtablet** zeigt nur noch das Haus, im Vollbild und nachts gedimmt. Das erste Antippen blendet Schilder und Bedienung ein, erst das nächste schaltet oder bewegt etwas.

### Auf allen Geräten dasselbe Haus

Beim ersten eigenen Haus fragt 3D, ob es das Haus **automatisch in Home Assistant speichern** soll. Als Administrator wählst du, für wen:

- **Für alle Benutzer:** Jeder, der an deinem Home Assistant angemeldet ist, sieht dieses Haus, auch ein Wandtablet mit eigenem Benutzer. Ändern kann es nur ein Administrator. **Bedenke:** Auch ein Gastkonto kann dann deinen Grundriss abrufen.
- **Nur für mich:** Das Haus gilt nur für deinen Benutzer. Es geht dem gemeinsamen vor.

Danach gilt:

- Spätere Änderungen (Wände, Garten, Lampen, Personen) speichert 3D von selbst dort.
- Auf jedem angemeldeten Gerät öffnet sich das Haus und bleibt auf demselben Stand.
- Es bleibt erhalten, wenn der Browser seine Daten verliert.

Ob gespeichert ist, steht unter **🏠 Hausdatei**. Dort kannst du es auch abschalten oder löschen. Wurde das Haus auf zwei Geräten unterschiedlich geändert, fragt 3D, welcher Stand gelten soll. Ältere Fassungen von Home Assistant kennen den gemeinsamen Speicher nicht. Dann speichert 3D nur je Benutzer und sagt es dir.

**Nach einem Update** prüfen 2D und 3D beim Start, ob der Browser noch eine alte Fassung zeigt, und laden sich dann selbst neu.

## 6. Bedienung

| Aktion | Maus und Finger | Tastatur |
| --- | --- | --- |
| Laufen | hintippen | Pfeiltasten oder WASD |
| Etwas benutzen | darauf tippen: Herd, Dusche, Schaukel, Baum … | |
| Lampe schalten | auf die Lampe oder 💡 tippen | |
| Andere Person steuern | antippen | Tab |
| Etage wechseln | oben wählen oder die Treppe antippen | 0 = außen, 1, 2 … |
| Drehen | ⟲ ⟳ | Q und E |
| Größe, Verschieben | Mausrad oder + und −, ziehen | + und − |
| Tag und Nacht | unten wählen | N |

## 7. Datenschutz

- Die Hausdatei zeigt, wie dein Haus innen aussieht. **Behandle sie wie einen Wohnungsschlüssel:** nicht veröffentlichen, nicht in ein GitHub-Issue kopieren.
- Leg sie **nicht** nach `/config/www/`. Dateien dort kann jeder ohne Anmeldung abrufen, der deine Home-Assistant-Adresse erreicht. Nimm stattdessen das automatische Speichern in Home Assistant (**🏠 Hausdatei**).
- „Für alle Benutzer“ heißt: Jeder mit einem Konto in deinem Home Assistant kann das Haus abrufen.
- 3D selbst sendet nichts ins Internet. Was du einer KI gibst, sieht aber deren Anbieter.

## 8. Grenzen

- Nicht darstellbar: Dachgauben, Dachfenster und Mansarddächer, versetzte Halbgeschosse, Wendeltreppen (nur angenähert), runde Wände, Hanglage.
- Die KI kann sich verlesen. Das Modell ist zum Anschauen da und ersetzt kein Aufmaß.
- Nötig ist ein Browser mit WebGL2. Auf älteren Wandtablets kann es ruckeln, unter **⏱ Leistung** misst du es selbst.

Für Neugierige: [Beschreibung des Dateiformats](docs/3d/HAUSDATEI.md) · [der KI-Prompt zum Nachlesen](docs/3d/KI-PROMPT.md) · [ausführliche Liste der Unterlagen](docs/3d/UNTERLAGEN.md)
