# It's a Pixel World

Ein Dashboard für Home Assistant, das dein Zuhause als Pixel-Haus mit Live-Werten zeigt: PV, Batterie, Netz, Wärmepumpe, Heizung und Warmwasser, Lüftung, E-Auto, Wetter und Müllabfuhr.

*[English](README.md)* · alle Bilder zeigen ausgedachte Beispieldaten

> [!CAUTION]
> ## KEIN SUPPORT
> **Das Projekt wird so weitergegeben, wie es ist. Es gibt KEINEN Support: keine Hilfe bei Installation oder Einrichtung, keine Fehlerbehebung auf Zuruf und keine Feature-Wünsche.**
> **Wer etwas ändern oder ergänzen möchte, forkt das Repository und entwickelt es selbst weiter.**

> [!WARNING]
> Das Dashboard kann in deinem Haus schalten (Heizung, Warmwasser, Lüftung, Heizkurve, Lampen). Heizung, Lüftung und Heizkurve sind gesperrt, bis du sie entsperrst; Lampen schalten mit einem Klick. Prüfe die Verknüpfungen sorgfältig. Nutzung auf eigene Verantwortung.

> [!TIP]
> ## Neu in 0.4.0: dein Haus in 3D
> Lass dir von einer KI aus deinem Grundriss ein begehbares Pixel-Modell bauen, mit Garten, Etagen und denselben Live-Werten. Ausführliche Anleitung Schritt für Schritt: **[README-3D.de.md](README-3D.de.md)**.

![Das Haus an einem Winterabend mit Weihnachtsbeleuchtung](docs/screenshots/winter-night-de.png)

**Dieselbe Idee in 3D:** Leben im Garten, ein Blick ins Haus, Gewitter, Nebel und eine Winternacht an einem erfundenen Beispielhaus.

[![Die 3D-Ansicht als Animation: Kinder auf dem Spielturm im Sommer, das Erdgeschoss mit kochender Figur, Gewitter, Nebel und eine verschneite Nacht, in der das Auto heimkommt](docs/screenshots/3d-de.gif)](README-3D.de.md)

➡️ **So kommt dein eigenes Haus in 3D: [README-3D.de.md](README-3D.de.md)**

> [!IMPORTANT]
> ## Die Einrichtung kann dein KI-Assistent übernehmen
> **Du musst nicht alle Entitäten von Hand eintragen.** Ist ein KI-Assistent (zum Beispiel Claude) per MCP mit deinem Home Assistant verbunden, kann er die komplette Einrichtungsdatei erstellen, die du nur noch importierst. Anleitung und fertiger Prompt (englisch): **[AI_SETUP.md](AI_SETUP.md)**.
>
> Der Assistent braucht dafür eine Verbindung, die **Entitäts-IDs** liefert. Bei der offiziellen Integration *Model Context Protocol Server* ist das der Werkzeugsatz **Home Assistant** (braucht ein Administratorkonto) mit eingeschaltetem **Read-only** (nur lesen). **Device control** (Gerätesteuerung) allein reicht nicht: Sie liefert keine Entitäts-IDs.

## Ein Rundgang durchs Haus

Das Dashboard ist zum Anschauen da, aber auch zum Spielen. Vieles erscheint erst, wenn die passenden Entitäten verknüpft sind, manches nur bei passendem Wetter, zur richtigen Jahreszeit oder Tageszeit.

### 🏡 Ein Haus, das mitlebt
- **Energie zum Zusehen:** Lichtpunkte laufen durch die Leitungen vom Dach zu Haus, Batterie, Wärmepumpe, Auto und Netz, bei mehr Leistung schneller. Die Module glänzen, Batterie und Auto zeigen ihren Ladestand, der Speicher seine Warmwasserschichten, die Ventilatoren drehen mit ihrer Drehzahl.
- **Dein Wetter:** Sonne, Wolken, Regen, Schnee, Nebel, Gewitter und Wind. Nach dem Regen bleiben Pfützen und trocknen langsam. Bei Schnee wächst ein Schneemann, der wieder wegtaut, wenn es wärmer wird.
- **Ein echter Nachthimmel:** der Mond in seiner tatsächlichen Phase, der Große Wagen, in den Wintermonaten der Orion, dazu Sternschnuppen, deutlich mehr während der Perseiden und Geminiden.
- **Die Wanduhr** im Wohnzimmer geht richtig.

![Ein Sommertag mit voller Sonne](docs/screenshots/summer-de.png)

### 👨‍👩‍👧‍👦 Die Familie
![Die Familie im Haus: jemand schläft, jemand sitzt auf dem Sofa, ein Kind schaukelt, das Auto fährt weg und kommt wieder](docs/screenshots/family-de.gif)

- **Bis zu sechs Personen**, jede mit eigener `person`-Entität. Wählbar sind Mann, Frau, Junge, Mädchen oder die Figur mit dem Rucksack, dazu fünf Haarfarben. Ihre Kleidung passt zum Wetter.
- **Zu sehen ist, wer daheim ist.** Nur der Zustand `home` zählt. Wer geht, verlässt das Grundstück, wer heimkommt, läuft ins Haus. Fällt der Status kurz aus, gilt bis zu etwa zehn Minuten der letzte bekannte Stand.
- **Sie leben mit:** sitzen auf dem Sofa, gehen in den Garten, die Kinder schaukeln. Nachts schlafen zwei im Bett, die anderen dösen auf dem Sofa.
- **Du steuerst eine Figur** und wechselst mit einem Klick auf eine andere oder mit den Tasten **1** bis **6**.
- Namen über den Figuren sind ausgeschaltet. Bedenke vor dem Einschalten, dass auf einem Wandtablet jeder Besucher sieht, wer daheim ist.
- **Auch das Auto kommt und geht:** mit verknüpftem Standort oder einem Sensor für das eingesteckte Ladekabel.

### 🚶 Laufen, klettern, ausruhen
![Die Figur setzt sich aufs Sofa, klettert die Leiter hoch, schläft und badet](docs/screenshots/figure-de.gif)

- Laufen mit **← →** (oder A / D) oder per Klick, springen mit **↑**, W oder Leertaste.
- **Leiter:** davor **↑** drücken, und sie klettert ins Obergeschoss, mit **↓** (oder S) wieder herunter.
- **Ausruhen** mit **↓**: vor dem Sofa setzt sie sich hin, vor dem Bett schläft sie ein (ZzZzZ), vor der Badewanne nimmt sie ein Schaumbad mit Seifenblasen, und auf der **Schaukel** im Garten schwingt sie sich hoch. Jede andere Pfeiltaste holt sie wieder heraus.
- Mit Maus oder Finger genügt ein Klick auf Sofa, Bett, Wanne oder Schaukel, den Weg findet sie allein.
- Die Figur zieht sich passend zur Temperatur an, trägt an sonnigen Sommertagen Sonnenbrille, spannt bei Regen den Schirm auf, und ihr Schal weht im Wind.
- Sie **meldet sich**, wenn etwas wichtig ist: Die Tonne muss heute Abend raus, der Geschirrspüler ist fertig, genug Überschuss für eine Waschladung, die Batterie ist voll, das Auto fast leer, Regen oder Frost sind im Anmarsch und mehr. Ist niemand daheim oder schläft die Figur, übernimmt das Haustier.

### 🐈 Katze, Hund oder beide
- **Streichle die Katze.** Sie sitzt auf dem Zaun, bei Regen oder Schnee schläft sie auf dem Sofa, und die Familie setzt sich daneben.
- **Der Hund** läuft der gesteuerten Figur hinterher, wartet am Fuß der Leiter und liegt bei Regen und nachts auf seinem Kissen. Klick ihn an, und er bellt.

### ✨ Sammeln
- **Glühwürmchen** tauchen im Dunkeln auf, wenn es trocken ist. Fang sie ein, dann leuchten sie im Glas über dem Pokalregal (bis zu 10 am Tag).
- **Fundstücke** funkeln irgendwo rund ums Haus (bis zu 3 am Tag). Manche hängen weit oben, also springen. Es gibt zehn: einige nur im Frühling, Sommer, Herbst oder Winter, eines nur bei Regen, eines nur nachts.
- Deine Sammlung steht im **Album** im Pokalfenster und wird in deinem Home-Assistant-Benutzer gespeichert. Funde von mehreren Geräten werden zusammengeführt.

### 🏆 Erfolge
- Bronze, Silber und Gold für deine eigenen Rekorde: sonnigster Tag und Monat, Selbstversorger-Tag, Serien, Einspeisung, Arbeitszahl der Wärmepumpe, Gesamtertrag, gespartes Geld, der kälteste überstandene Tag. Die Werte kommen aus der Langzeitstatistik von Home Assistant.
- **Vier geheime Erfolge.** Wir verraten nichts.
- Die Pokale stehen im Regal neben dem Fernseher. Ein neuer Rekord wird mit Pokal über dem Haus und Konfetti gefeiert.

### 🖱️ Anklickbares
| Klick auf … | … und du bekommst |
| --- | --- |
| ein Schild | den Verlauf des Werts, dazu die Steuerung für Heizung, Warmwasser und Lüftung |
| die Außentemperatur | die Wetterstation mit Verläufen |
| den Himmel oder die Schüssel auf dem Dach | die Wetterwarte mit Vorhersage (in Deutschland auch Regenradar) |
| den Fernseher | die Statistik für Tag, Woche, Monat und Jahr, in drei Diagrammstilen |
| das Pokalregal | Erfolge und Album |
| den Briefkasten | den Tagesrückblick (abends geht das Fähnchen hoch) |
| die Wärmepumpe | den Maschinenraum: ein Schnittbild des Kältekreises |
| Kühlschrank, Trockner, Geschirrspüler | was sie gerade tun |
| Sofa, Bett, Badewanne, Leiter, Schaukel | die Figur geht hin und setzt sich, schläft, badet, klettert oder schaukelt |
| eine andere Person | du steuerst ab jetzt diese |
| die Lampen an der Garderobe und über der Tür | **sie werden geschaltet** (im Live-Modus) |

![Der Maschinenraum: Schnittbild der Wärmepumpe](docs/screenshots/plantroom-de.png)

### 🌱 Jahreszeiten, Anlässe und das Leben unter der Erde
- Blumen und Schmetterlinge, Glühwürmchen in Sommernächten, fallendes Laub im Herbst.
- Ein Igel auf Runde (im Winter schläft er im Laubhaufen), Meisen am Futterhaus, wenn es kalt ist.
- Unter der Erde: eine Mäusefamilie und ein Maulwurf mit eigenem Alltag in jeder Jahreszeit, und ein Wurm unter dem Carport.
- **Weihnachtsschmuck** mit Baum und Adventskranz, **Ostereier** samt Hase, leuchtende **Kürbisse** im Herbst, **Feuerwerk** an Silvester.

### 🧰 Auch nützlich
- **Müllabfuhr:** Am Tag vor der Abholung leuchtet die Tonne, die raus muss, und bekommt einen Pfeil.
- **Heizkurve:** zwei Punkte ziehen, gesendet wird erst nach deiner Bestätigung.
- **Beste Zeit** zum Waschen oder Laden aus der PV-Prognose.
- **Zeitreise:** einen vergangenen Tag wählen und das Haus von damals sehen. Durch den Tag schieben oder abspielen.
- **Hausmeister:** meldet einmal, wenn ein vom Dashboard genutztes Gerät ausfällt, und listet schwache Batterien.
- **Wetterwarnungen** lassen eine Warnleuchte auf dem Dach in der Warnfarbe kreisen (Deutscher Wetterdienst).
- **Wandtablet-Modus:** Vollbild, nachts gedimmt; das erste Antippen zeigt nur die Werte, damit nichts aus Versehen geschaltet wird.

![Statistik eines Monats](docs/screenshots/statistics-de.png)

### 🧪 Alles gleich ausprobieren
Du musst nicht auf den Winter warten: Zwei Beispieltage laufen ohne Home Assistant, der Knopf **Test** spielt Anlässe, Jahreszeiten, Warnungen, Geräte und Geräteausfälle durch, und über die Wetterauswahl lässt du es regnen oder schneien. Dabei ändert sich nur die Anzeige, geschaltet wird nichts.

## Voraussetzungen

- Home Assistant
- [Node.js](https://nodejs.org) 20.19 oder neuer, nur wenn du selbst baust

## Installation

1. `itsapixelworld-….zip` aus dem [neuesten Release](https://github.com/dropqube/itsapixelworld/releases/latest) herunterladen und entpacken. („Source code“ dort ist nicht das fertige Paket.)
2. Den Ordner `itsapixelworld` nach `/config/www/` auf deinem Home Assistant kopieren.
   Gab es den Ordner `www` vorher nicht, Home Assistant einmal neu starten.
3. `http://<dein-home-assistant>:8123/local/itsapixelworld/index.html` öffnen.
   Für die Seitenleiste ein Dashboard vom Typ „Webseite“ mit dieser Adresse anlegen.
4. **Live** anklicken und anmelden. Beim ersten Verbinden öffnet sich die Einrichtung.

### Selbst bauen

Nur nötig, wenn du den Code ändern oder eigene Grafiken verwenden willst. Repository klonen, `npm ci` und `npm run build` ausführen, dann den **Inhalt** von `dist/` nach `/config/www/itsapixelworld/` kopieren.

Nach einem Update die neuen Dateien kopieren und mit Strg+F5 neu laden.

Zum Entwickeln: `npm run dev`, dann mit der Adresse deines Home Assistant und einem Long-Lived Access Token verbinden. Ohne Token klappt die Anmeldung nur, wenn Home Assistant die Weiterleitung zulässt.

## Einrichtung

**⚙ Einrichtung** öffnen. „Vorschläge eintragen“ liest das Energie-Dashboard und einige verbreitete Integrationen aus (Solcast, Forecast.Solar, Ecowitt und ähnliche Stationen, DWD, Vallox, Samsung EHS-Sentinel, Home Connect, Autos mit Standort und Ladestand). Es füllt nur leere Felder. **Bitte jeden Vorschlag prüfen**, dann speichern.

- Ein per MCP verbundener KI-Assistent kann die ganze Einrichtung vorbereiten: siehe [AI_SETUP.md](AI_SETUP.md) (englisch).
- Speichert ein Administrator die Einrichtung **für alle Benutzer**, gilt sie für jeden in deinem Home Assistant, auch für ein Wandtablet mit eigenem Benutzer. Mit **Nur für mich** gilt sie nur für dich. Ältere Fassungen von Home Assistant können nur je Benutzer speichern.
- Erfolge, Fundstücke, Hausmeister-Merkzettel und Diagrammstil bleiben je Benutzer. Sie liegen in deinem Home-Assistant-Benutzer und im Browser.
- Mit **Exportieren** und **Importieren** überträgst du die Einrichtung auf ein anderes Home Assistant oder sicherst sie.
- Die Exportdatei enthält deine Entitätsnamen, den Namen des Autos und deine Tarife. Nicht veröffentlichen.
- Die Tonnenfarben werden aus den Namen im Abfallkalender geraten. Wird ein örtlicher Name nicht erkannt, wählst du die Tonnenart in der Einrichtung unter „Müllabfuhr“.
- Unter „Familie und Haustiere“ verknüpfst du die Personen und wählst Figuren, Haarfarben, Haustier und Schaukel. Die Vorschläge tragen Personen ein, die Figuren wählst du selbst. Mit Schaukel ist der Garten breiter und das Haus auf breiten Bildschirmen etwas kleiner.
- Trag deinen Strompreis und deine Einspeisevergütung ein; die voreingestellten Werte sind Platzhalter.

## Sprachen

Deutsch, Englisch, Niederländisch, Französisch, Spanisch, Italienisch, Portugiesisch, Polnisch, Schwedisch, Dänisch, Norwegisch, Tschechisch, Finnisch, Russisch, Chinesisch (vereinfacht).

Das Dashboard übernimmt die Sprache von Home Assistant; in der Einrichtung lässt sie sich festlegen.

**Gepflegt werden Deutsch und Englisch. Die übrigen 13 sind maschinelle Übersetzungen, die kein Muttersprachler geprüft hat.**

Die Texte sind JSON-Dateien in `public/lang/` (nach dem Bauen: `lang/`). Du kannst sie direkt auf dem Server ändern. Für eine neue Sprache `en.json` kopieren, übersetzen und eine Zeile in `index.json` ergänzen. Fehlende Texte erscheinen auf Englisch.

## Grenzen

- Die Einheiten folgen dem Einheitensystem deines Home Assistant: °C, km/h, mm, hPa und l/min oder °F, mph, Zoll, inHg und gal/min. Die Beispieltage sind bis zur Verbindung metrisch.
- Wetterwarnungen, Wetterbericht und Regenradar brauchen die Integrationen des Deutschen Wetterdienstes und gelten nur für Deutschland.
- Vorschläge für Maschinenraum und Heizkurve gibt es nur für Samsung-Wärmepumpen mit EHS-Sentinel. Andere Anlagen müssen von Hand verknüpft werden, und Zustandstexte (Ventil, Abtauen) werden eventuell nicht erkannt.
- Die Lüftungssteuerung erwartet eine `fan`-Entität mit den Profilen Home, Away und Boost.
- Die beste Zeit zum Waschen braucht Halbstundenwerte, wie Solcast sie liefert, sonst nur Tageswerte.

## Datenschutz

Das Dashboard spricht nur mit deinem Home Assistant und sendet nichts woanders hin. Der Browser behält die Anmeldung bei Home Assistant, die Einrichtung, Erfolge und Fundstücke in seinem lokalen Speicher. Alles außer der Anmeldung liegt zusätzlich in Home Assistant, die Einrichtung je nach Wahl für alle Benutzer oder nur für dich. Ein Long-Lived Token bleibt nur im Arbeitsspeicher.

## Eigene Grafiken

PNG-Dateien in `src/sprites/` ersetzen die gezeichneten Objekte, siehe `src/sprites/README.txt`. Die Kommentare im Code sind deutsch.

### 🚗 Dein eigenes Auto unter dem Carport

Das grüne Auto ist nur ein Platzhalter. So parkt dort deins:

1. Den Quellcode holen (Repository klonen oder „Source code“ aus dem Release). Das fertige ZIP reicht hier nicht, weil die Bilder beim Bauen fest eingebaut werden.
2. `vorlagen/auto.png` als Vorlage nehmen: **210 × 70 Pixel, transparenter Hintergrund, Front nach links, Räder am unteren Rand.** Übermalen oder ein eigenes Pixel-Bild in dieser Größe zeichnen, ohne Kantenglättung.
3. Das Bild als `src/sprites/auto.png` speichern. Der Name muss genau so lauten.
4. Bauen und kopieren wie unter [Selbst bauen](#selbst-bauen), dann mit Strg+F5 neu laden.

Die Ladeanzeige zeichnet das Dashboard an einer festen Stelle über die Türen. Das Auto erscheint, sobald eines verknüpft ist, und ohne Home Assistant an den Beispieltagen. Bei einem Update muss das Bild vor dem Bauen wieder in `src/sprites/` liegen, heb es also gut auf.

Mit den anderen Bildern aus `vorlagen/` geht es genauso, zum Beispiel mit Sofa, Bett oder Katze. Wenn du deinen Fork veröffentlichst, nimm nur Bilder, die du weitergeben darfst.

## Lizenz

[MIT](LICENSE). Du darfst den Code nutzen, ändern und weitergeben, solange der Lizenzhinweis erhalten bleibt. Es gibt keinerlei Gewährleistung.
