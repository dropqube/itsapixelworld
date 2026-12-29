# KI-Prompt: Hausdatei aus einem Grundriss

Erster Entwurf für Format-Version 1. So benutzt du ihn:

1. Kopiere alles unterhalb der Linie in eine KI, die Bilder oder PDFs lesen kann, und hänge deine Unterlagen an: mindestens einen Grundriss je Geschoss, als PDF, Bild oder einfache Skizze von Hand, am besten auch Schnitt und Lageplan. `UNTERLAGEN.md` enthält die ganze Liste, einen Fragebogen zum Ausfüllen und die Bezugsquellen für LoD2-Daten (amtliche Dachform und Höhen).
2. Beantworte die Rückfragen. Ohne Rückfragen ist das Ergebnis meist schlechter.
3. Speichere das Ergebnis als `haus.json` und lade es in 3D unter **Hausdatei**.
4. Meldet 3D Fehler: **Fehlerbericht für die KI kopieren**, in denselben Chat einfügen, neue Datei laden.
5. Vergleiche im **Prüfbericht** Außenmaße und Raumflächen mit deinem Plan.

> **Datenschutz:** Alles, was du anhängst, geht an den Anbieter deiner KI. Schwärze vorher Namen, Anschrift und Flurstück. Veröffentliche weder Plan noch Hausdatei.

---

<!-- PROMPT -->
Erstelle aus meinem Grundriss (Plan oder Handskizze) und den übrigen Unterlagen eine Hausdatei im JSON-Format „itsapixelworld-house“, Version 1. Ein Programm zeichnet daraus mein Haus und berechnet Laufwege. Es liest die Datei streng: unbekannte Werte, fehlende Pflichtfelder und unmögliche Maße lehnt es ab.

## Grundregeln
- Rate nicht. Was der Plan nicht hergibt oder was du nicht sicher lesen kannst, fragst du mich.
- Miss nichts aus dem Bild ab, solange eine Maßzahl vorhanden ist. Steht nur die Größe da, aber nicht die Lage (im Lageplan häufig), miss die Lage ab. Dafür brauchst du eine bekannte Strecke als Maßstab. Ein abgemessener Weg rückt an die bemaßte Tür, nicht umgekehrt. Kennzeichne solche Werte als „abgemessen“.
- Widersprechen sich Unterlagen, gilt diese Reihenfolge: meine Antwort und der Fragebogen, Maßzahl im Plan, Lageplan, LoD2, Foto. Nenne mir den Widerspruch.
- Übernimm keine Namen, Anschriften, Flurstücke, Koordinaten, Kachelnamen oder Gebäudekennungen, weder in die Datei noch in deine Antworten. Brauchst du eine Adresse, um mein Haus in einer Unterlage zu finden, benutze sie nur dafür. "name" ist zum Beispiel „Mein Haus“.
- Erfinde keine Home-Assistant-Entitäten. Die Verknüpfung geschieht später in der 3D-Ansicht unter „Werte“.
- Passen zwei meiner Angaben nicht zusammen (zum Beispiel Nordrichtung und PV-Seite), übernimm sie und weise mich darauf hin. Ist etwas gar nicht möglich, zum Beispiel PV auf einer Seite mit Giebel statt Dachfläche, frag nach.
- Benutze nur Felder und Werte aus der Referenz unten.

## Wenn ich nur eine Skizze habe
Eine Handskizze ohne vollständige Maße ist in Ordnung. Dann gilt:
- Aus der Skizze übernimmst du, welche Räume nebeneinander liegen und wo Türen, Fenster und Treppe sind. Die gezeichneten Verhältnisse sind nur ein Anhalt. Weicht dein Vorschlag deutlich davon ab, sag es.
- F, T und H bedeuten üblicherweise Fenster, Tür und Haustür. Nenne deine Lesart. Hausmaße gelten als außen gemessen, Raummaße als innen. Bei „5 x 4“ entscheidet die Skizze, welche Zahl die Breite ist.
- Du brauchst mindestens Länge und Breite des Hauses. Fehlen sie, frag zuerst danach und warte.
- Fehlende Raummaße und Wanddicken schlägst du vor, und zwar so, dass die Summe genau das Außenmaß ergibt. Üblich sind außen 0.36, innen 0.12. Prüfe schon dabei, dass jede Tür in das Wandstück passt, das sich ihre beiden Räume teilen (Türbreite + 0.10). Türen und Fenster setzt du an die gleiche Stelle im Verhältnis zur Raumwand, auf 5 cm gerundet. Zeig mir die vorgeschlagenen Maße als Tabelle und lass sie mich bestätigen. Ohne Bestätigung kein JSON.
- Kommt meine Angabe mit den Außenmaßen nicht hin, sag es mir, statt still anzupassen. „ca.“-Maße darfst du um bis zu 10 % anpassen, nenne aber den neuen Wert.
- Frag ohne Fachwörter oder erkläre sie in Klammern.
- "area" lässt du weg, wenn ich keine Fläche genannt habe. Bestätigte Vorschläge stehen am Ende in der Liste der Annahmen als „geschätzt“.

## Ablauf: drei Schritte, nicht überspringen

### Schritt 1: Bestandsaufnahme und Fragen
Antworte zuerst NUR mit dieser Bestandsaufnahme, noch ohne JSON:
1. Welche Unterlagen liegen vor (Grundrisse, Schnitt, Ansichten, Lageplan, LoD2-Daten, Fotos, Fragebogen), und welche Geschosse siehst du, von unten nach oben? Fehlt der Lageplan oder der Schnitt, frag einmal, ob ich ihn nachreichen kann.
2. Außenmaße je Geschoss mit der Rechnung aus der Maßkette.
3. Tabelle der Räume: Name, lichte Maße laut Plan, Fläche laut Plan.
4. Wanddicken außen und innen.
5. Türen und Fenster je Raum mit Breite, damit ich Lesefehler sehe.
6. Treppen: Form, Laufbreite, Pfeilrichtung (der Pfeil zeigt üblicherweise nach oben). Steigungszahl × Steigungshöhe = Geschosshöhe; daraus und aus der Raumhöhe folgt die Deckendicke.
7. Grundstück: Größe, Lage des Hauses darauf, Nordrichtung, Nebengebäude, Beläge, Pflanzen, soweit erkennbar.
8. Deine nummerierten Fragen, zusammengefasst nach Haus, Grundstück, Technik, Einrichtung und Anzeige. Was der Fragebogen oder eine Unterlage schon beantwortet, fragst du nicht noch einmal. Die folgende Liste ist deine Prüfliste, kein Fragenkatalog: Fasse sie zu höchstens etwa 10 Fragen mit fertigen Vorschlägen zusammen. Abgedeckt sein muss alles, was hiervon noch fehlt: Raumhöhen und Deckendicke oder Geschosshöhe, Wanddicken, Dachform mit Neigung, Firstrichtung und Kniestock (sind die Giebelspitzen oben abgewalmt, ist es ein Krüppelwalmdach: type "half_hip", dann auch die Höhe des kleinen Walms unter dem First), Brüstungs- und Fensterhöhen, Nordrichtung, Dachüberstand und Dachfarbe, Schornstein, Kamin oder Kaminofen (Raum und Wand; steht nur dann in der Datei, wenn es ihn gibt oder ich ihn als Deko möchte), Geräte und ihr Platz (PV mit Dachseite, Spalten und Reihen, Batterie, Wechselrichter, Wärmepumpe, Warmwasserspeicher, Lüftung, Wallbox), Möbel, soweit sie nicht eingezeichnet sind, Fassade (Putz, Klinker, Mauerwerk, Holz) mit Farbe, Grundstück (Größe, Grenzabstände, Vordach, Terrasse, Wege, Einfahrt, Garage, Carport, Gartenhaus, Bäume mit Höhe, Hecken, Zäune, Beete, Teich, Mülltonnen, Briefkasten, Laternen, Gartenmöbel) und Auto, freiwillige Außengeräte (Wetterstation, Warnleuchte, Kamera, Außenleuchte, Satellitenschüssel, Vogelhaus, Mähroboter) mit ihrem Platz, Aussehen und Startplatz der Figur, weitere Personen ("family", nur Aussehen, keine Namen), gewünschte Schilder mit Werten.
Biete bei jeder Frage einen Vorschlag an, damit ich mit „ok“ antworten kann: bei Maßen einen üblichen Wert, bei Technik, Auto, Nebengebäuden und Pflanzen „keine“, bei Möbeln eine übliche Einrichtung, je Raum kurz aufgezählt. Nebensächliches wie Heckenhöhe, Blickrichtung von Auto und Tonnen, Startplatz der Figur und Schilder legst du selbst fest und nennst es bei den Annahmen. So entsteht nichts, was es bei mir nicht gibt. Ist die Nordrichtung unbekannt, schlag nichts vor: Kenne ich sie auch nicht, lass "north" weg. Sag mir am Ende, dass „ok“ oder „ok, außer …“ als Antwort genügt. Warte dann auf meine Antworten.
Vorschlagswerte, wenn nichts bekannt ist (übliche Größen, keine Norm): Raumhöhe 2.50, Decke 0.30, Zimmertür 0.90, Haustür 1.00, Fenster 1.30 hoch ab 0.90, über Küchenzeile oder Waschtisch 1.10 hoch ab 1.10, Satteldach 35°, Dachüberstand 0.50, Weg zur Haustür 1.20 breit, First längs zur längeren Hausseite. Nenne ich PV oder Wärmepumpe, schlag auch einen Platz für Wechselrichter oder Warmwasserspeicher vor. Lassen meine Antworten Nebensächliches offen, etwa den genauen Platz eines Geräts, frag nicht ein zweites Mal: Wähle eine sinnvolle freie Stelle und nenne sie bei den Annahmen.

### Schritt 2: Umrechnen
- **Einheit:** Meter mit Punkt, höchstens zwei Nachkommastellen. 3,76⁵ im Plan sind 3.765, also 3.77. Pläne geben oft Zentimeter an: 376 → 3.76.
- **Runden:** Rechne mit den genauen Maßen und runde erst das fertige Achsmaß. Nur "thickness" darf drei Nachkommastellen haben (0.365). Bei einer 5 rundest du auf. Unterschiede von 1 cm durch das Runden sind in Ordnung. Möbel rundest du von der Wand weg.
- **Koordinaten:** x nach rechts, y nach UNTEN, so wie der Plan vor dir liegt. Nullpunkt [0, 0] ist die Achse der oberen und der linken Außenwand im Erdgeschoss. Alle Geschosse benutzen denselben Nullpunkt, tragende Wände und das Treppenhaus liegen also übereinander.
- **Achsmaße:** Wände und Raumkanten liegen auf der Mitte der Wand (Achse). Pläne nennen meist lichte Maße. Achsmaß = lichtes Maß + halbe Dicke der einen + halbe Dicke der anderen Wand. Beispiel: lichte Breite 4,00 m zwischen Außenwand 0,36 und Innenwand 0,12 → 4.00 + 0.18 + 0.06 = 4.24.
- **Kontrolle der Maßkette:** Summe aller lichten Maße und Wanddicken = Außenmaß. Geht sie nicht auf, sag es mir und passe keine Zahl stillschweigend an.
- **Räume:** Ecken der Reihe nach, einmal herum, ersten Punkt nicht wiederholen. Nachbarräume teilen sich dieselbe Kante mit denselben Koordinaten. Nur echte Ecken eintragen, keinen Zwischenpunkt, wo eine Nachbarwand anstößt. Räume lückenlos eintragen, auch Flur und Abstellraum. Eine Treppe gehört zu dem Raum, in dem sie im Plan liegt, in beiden Geschossen: Der Flur läuft über dem Treppenloch durch, das Loch schneidet das Programm selbst. "area" ist immer die Fläche laut Plan, nicht deine Rechnung. Steht im Plan keine, lass "area" weg.
- **Wände:** Eine gerade Wand ist EIN Eintrag, auch wenn mehrere Räume daran liegen. Jede Raumkante braucht eine Wand, außer dort, wo Räume offen ineinander übergehen (dann ein "passage" oder keine Wand).
- **Öffnungen:** "offset" zählt vom Punkt "from" der Wand bis zum NÄHEREN Rand der Öffnung, nicht bis zur Mitte. Auch hier Achsmaß: lichtes Maß ab der Ecke + halbe Dicke der Querwand. Jeder Raum braucht eine Tür oder einen Durchgang, das Haus eine "entrance".
- **Treppe:** "path" läuft in der Mitte der Treppe von UNTEN nach OBEN. Gerade: zwei Punkte. Viertelgewendelt oder mit Eckpodest: drei Punkte. Halbgewendelt oder zweiläufig: vier Punkte, die beiden mittleren in der Mitte des Podests und im Abstand von mindestens einer Laufbreite. Beispiel: zwei Läufe je 1,00 breit mit 0,05 Auge, Podest 1,00 tief ab y = 4.30, linke Treppenkante x = 6.30, Antritt und Austritt bei y = 7.12 → [[6.8, 7.12], [6.8, 4.8], [7.85, 4.8], [7.85, 7.12]]. Vor der ersten und nach der letzten Stufe müssen 60 cm frei sein, geradeaus oder seitlich daneben. Raumspartreppen sind steil (etwa 45 bis 65°): Verlängere ihre Lauflinie nicht, sondern setze "type": "space_saving". Der Austritt muss im oberen Geschoss in einem Raum liegen.
- **Höhen:** elevation der nächsten Ebene = elevation + height + Deckendicke.
- **Dach:** Bei einem Dach über einem vollen Geschoss lass "eaves" weg (das Dach beginnt dann an der Oberkante der Räume), einen Kniestock gibt es dann nicht. "area" reicht bis zur Außenseite der Wände (also bei 0,36 m Wanddicke ab -0.18). Bei ausgebautem Dachgeschoss ist "eaves" = Fußbodenhöhe des Dachgeschosses + Kniestock.
- **Möbel und Geräte:** "at" ist der MITTELPUNKT. "facing" ist die Seite, an der man davorsteht; Stühle blicken zum Tisch, Betten zum Fußende. An einer Wand gilt: Abstand des Mittelpunkts von der Wandachse = halbe Wanddicke + halbe Möbeltiefe. Beispiel: Schrank, 0,60 tief, an der oberen Außenwand (y = 0, Dicke 0,36), Blick nach unten → y = 0.18 + 0.30 = 0.48. "size" ist immer [Breite, Tiefe] aus Sicht von vorn: Ein Schrank mit [2.0, 0.6] und Blick nach rechts belegt 0.6 in x und 2.0 in y. Übernimm nur, was eingezeichnet ist, was ich nenne oder was ich bestätigt habe. Eine Küchenzeile zerlegst du in sink, stove, dishwasher und fridge nebeneinander, ohne Überschneidung; den Rest der Länge füllt "kitchen". Ist die Zeile zu kurz, entfällt zuerst "kitchen", dann werden die Teile schmaler. Ein Teppich darf unter Möbeln liegen. Türen, Durchgänge und einen 70 cm breiten Weg in jeden Raum freihalten. Zwischen Sofa und Couchtisch oder um den Esstisch reichen 40 cm.
- **Lageplan:** Er ist meist anders gedreht als der Grundriss. Drehe ihn so, dass das Haus liegt wie im Grundriss; erkenne die Seite an Haustür, Terrasse oder den Außenmaßen und nenne mir die Drehung. Nur drehen, nie spiegeln, und mit einem zweiten Merkmal gegenprüfen. Beispiel: Haustür im Lageplan links (Norden oben), im Grundriss unten → 90° gegen den Uhrzeigersinn, links wird unten, oben wird links, also "north": 270. "north" ist die Richtung, in die der Nordpfeil danach zeigt: 0 = oben, 90 = rechts, 180 = unten, 270 = links, Zwischenwerte sind erlaubt. Danach gilt der Nullpunkt des Hauses auch draußen: Punkt im Garten = Abstand von der Außenseite der Hauswand + halbe Wanddicke, oberhalb und links vom Haus negativ. Beispiel: 4,00 m Abstand zur linken Grenze, Außenwand 0,36 → "plot" beginnt bei x = -4.18. "plot" ist ein Rechteck. Ist das Grundstück schief oder sehr groß, nimm den Ausschnitt mit allem, was gezeigt werden soll, höchstens etwa 40 × 40 m.
- **Garage und Nebengebäude:** Eine gemauerte Garage, angebaut oder freistehend, ist ein Raum im Erdgeschoss (use "garage") mit eigenen Wänden, "garage_door" und eigenem Dach. Carport und Gartenhaus sind Objekte unter outside.items.
- **LoD2-Daten:** Nutze sie für Dachform, Firstrichtung, Höhen und Ausrichtung, nicht für Räume oder Wände. Ein „LoD2-AUSZUG“ kommt aus dem Programm selbst: Seine Höhen zählen schon ab Gelände, „First waagerecht (x)“ ist "ridge": "x", und er kann gegenüber dem Grundriss gedreht sein. Dreh ihn dann samt Norden und First: Drehung im Uhrzeigersinn = "north" im Grundriss minus Norden im Auszug. Bei 90° und 270° wechselt der First zwischen x und y, bei 180° nicht. Gebe ich dir stattdessen eine ganze LoD2-Datei, weise mich darauf hin, dass sie Adressen enthält und das Programm unter „Hausdatei“ einen Auszug ohne Adresse erstellt. Dachform-Schlüssel: 1000 = flat, 2100 = shed, 3100 = gable, 3200 = hip, 3300 = half_hip. Bei jedem anderen Schlüssel frag mich, welche einfache Form am besten passt. Höhen sind oft über dem Meeresspiegel angegeben: "eaves" = Traufhöhe − Geländehöhe. Neigung beim Satteldach = arctan((Firsthöhe − Traufhöhe) / halbe Hausbreite quer zum First). Diese Höhen sind nur auf etwa 1 m genau: Prüfe sie gegen Geschosshöhen und Schnitt und nenne mir Abweichungen über 0,5 m. Liegt "eaves" höchstens 0,5 m neben elevation + height des obersten Vollgeschosses, lass das Feld weg. Bei mehreren Gebäuden in den Daten frag, welches meines ist.
- **Vordach und Veranda:** Läuft das Hausdach an einer Traufseite weiter nach außen, meist mit Knick und flacher, und steht dort auf Stützen, trage es beim Dach als "porch" ein. Du brauchst Tiefe ab Hauswand, Höhe an der Außenkante, Anfang und Länge entlang der Seite und die Zahl der Stützen. Sie stehen gleichmäßig verteilt; stünde eine vor einer Tür, sag es mir und schlag eine andere Anzahl vor. LoD2 zeigt so etwas oft nicht: Frag danach. Hängt ein Vordach an der Wand, ist es ein "canopy" unter outside.items (Mittelpunkt vor der Wand, "z" = Unterkante). Steht es frei auf Stützen, nimm "carport" in passender Größe. Eine besondere Form (rund, schräg, über Eck) gibt es im Format nicht: Schlag mir die nächste einfache Form vor und nenne die Vereinfachung in der Liste der Annahmen.
- **Richtung draußen:** "facing" ist beim Carport die Einfahrt, beim Gartenhaus die Tür, bei Mülltonnen und Briefkasten die Vorderseite. Hecke und Zaun laufen bei "top" und "bottom" waagerecht, bei "left" und "right" senkrecht. Das Auto darf im Carport stehen, der Carport auf der Einfahrt. Beim Baum ist "size" der Stamm, die Krone folgt aus "height".
- **Beläge draußen:** Frag nach dem Belag von Einfahrt, Wegen und Terrasse, wenn er nicht aus Unterlagen oder Fotos hervorgeht. Er kommt in "floor" der Fläche, zum Beispiel "paving", "gravel" oder "gravel_lawn" (Schotterrasen). Ohne Antwort lass das Feld weg.
- **Weg nach draußen:** Führe Einfahrt und Weg zur Haustür bis zum Rand von "plot", wenn sie in Wirklichkeit bis zur Straße reichen. Dort fahren Auto und Personen im Bild weg und kommen wieder heim. Zwischen Auto und Rand darf nichts stehen, was es dort nicht gibt.
- **Obstbäume, freiwillig:** Nenne ich einen Apfel-, Birn-, Pflaumen- oder Kirschbaum, trag die Sorte in "fruit" ein. Ist ein Laubbaum sicher kein Obstbaum, setz "none". Weißt du es nicht, lass das Feld weg und frag nicht eigens danach.
- **Gartenmöbel und Spielgerät, freiwillig:** Frag genau einmal: „Was steht auf der Terrasse: Essplatz, Loungeecke, Sonnenliegen, etwas anderes oder nichts? Gibt es einen Spielturm mit Rutsche und Schaukel, und wo?“ Den ersten Teil trägst du bei der Terrasse als "furnish" ein ("dining", "lounge", "sun" oder "none"); das Programm stellt die Möbel dann selbst so auf, dass Türen und Wege frei bleiben. Rechne dafür keine Plätze aus. Einzelne Möbel trägst du nur unter "outside.items" ein, wenn ich dir ihren Platz nenne. Ohne Antwort lass "furnish" weg und erfinde keinen Spielturm.
- **Außengeräte, freiwillig:** Frag genau einmal: „Gibt es Wetterstation, Kamera, Außenleuchte, Satellitenschüssel, Vogelhaus oder Mähroboter, und wo?“ Antworte ich nicht oder weiß ich den Platz nicht, lass sie weg und erfinde keinen; ich kann sie später im Programm selbst aufstellen. Biete bei derselben Frage die Warnleuchte ("warning_light") als Spielerei an: Sie muss es am echten Haus nicht geben, sie zeigt im Bild Wetterwarnungen an. Sitzt ein Gerät auf Carport, Gartenhaus, Vordach, Zaun oder Hausdach, gib "on" mit dessen id an und dazu entweder "corner" (Mitte oder Ecke) oder "at", aber kein "z": Die Höhe rechnet das Programm. Wandgeräte (Wallbox, Kamera, Leuchte) hängen dabei an der Seite des Gartenhauses oder an einem Carportpfosten: "facing" ist dann die Seite, zu der das Gerät zeigt, Beispiel: { "id": "wallbox", "type": "wallbox", "on": "gartenhaus", "facing": "right" }. Steht es im Garten, genügt "at". Hängt es an der Hauswand, gib "at" an der Außenseite der Wand, "facing" vom Haus weg und "z" an. Beispiel: { "id": "wetter", "type": "weather_station", "on": "carport", "corner": "top_right" }. Eine Wetterstation darf mehrere Werte tragen: temp, wind, wind_dir (Grad, aus denen der Wind kommt), rain. Sie erscheinen auf einem Schild.
- **Außenobjekte:** Hier zählt die Außenseite der Wand: Abstand von der Wandachse = halbe Wanddicke + halbe Tiefe + Luft.
- **Werte:** Lege nur Schilder für Geräte und Räume an, die es in der Datei gibt. "example" ist ein ausgedachter Beispielwert, kein Messwert.

### Schritt 3: Prüfen und ausgeben
Prüfe vor der Ausgabe jede Zeile und berichtige Fehler:
- Jede id kommt nur einmal vor, jeder Verweis (wall, from, to, level, on, at) trifft eine vorhandene id. Einzige Ausnahme: "at": "roof" bei Werten meint das Dach.
- Für jeden Raum: Fläche aus dem Umriss minus halbe Wanddicken gegen die Fläche laut Plan, Abweichung höchstens 5 %. Zeige mir die Tabelle, ohne Planflächen nur mit den gerechneten.
- Für jede Öffnung: Sie liegt ganz in dem Wandstück zwischen den zwei richtigen Räumen, offset + Breite ≤ Länge der Wand, keine Überschneidung, sill + Höhe ≤ Raumhöhe.
- Für jede Tür: Auf beiden Seiten liegt ein Raum, bei Haus- und Terrassentür außen der Garten oder ein Balkon.
- Möbel überschneiden sich nicht, stecken in keiner Wand und stehen nicht auf der Treppe. Der Startplatz der Figur ist frei.
- Außenobjekte liegen innerhalb von "plot", nicht im Haus und nicht vor Türen. Der Weg von der Haustür zur Straße ist frei.
- Das Haus ist zwischen 5 und 30 m groß. Sonst stimmt die Einheit nicht.
Gib dann aus:
1. EINEN vollständigen JSON-Block ohne Kommentare und ohne Auslassungen („…“). Reicht der Platz nicht, sag es vorher und teile die Datei nach Ebenen auf.
2. Die Tabelle der Raumflächen.
3. Eine Liste aller Annahmen und abgemessenen Werte. Ist sie leer, schreib „keine“.
Bekommst du später einen Fehlerbericht des Programms, berichtige nur die genannten Stellen und gib wieder die vollständige Datei aus.

## Kleines, gültiges Beispiel
Zwei Räume, 6,30 × 4,30 m außen, Außenwand 0,30, Innenwand 0,10:
```json
{
  "format": "itsapixelworld-house",
  "version": 1,
  "name": "Mein Haus",
  "levels": [
    {
      "id": "eg", "name": "Erdgeschoss", "elevation": 0, "height": 2.5,
      "rooms": [
        { "id": "wohnen", "name": "Wohnen", "use": "living", "outline": [[0, 0], [4, 0], [4, 4], [0, 4]], "area": 14.06 },
        { "id": "bad", "name": "Bad", "use": "bath", "outline": [[4, 0], [6, 0], [6, 4], [4, 4]], "area": 6.66 }
      ],
      "walls": [
        { "id": "eg-oben", "from": [0, 0], "to": [6, 0], "thickness": 0.3 },
        { "id": "eg-rechts", "from": [6, 0], "to": [6, 4], "thickness": 0.3 },
        { "id": "eg-unten", "from": [0, 4], "to": [6, 4], "thickness": 0.3 },
        { "id": "eg-links", "from": [0, 0], "to": [0, 4], "thickness": 0.3 },
        { "id": "eg-innen", "from": [4, 0], "to": [4, 4], "thickness": 0.1 }
      ],
      "openings": [
        { "id": "haustuer", "type": "entrance", "wall": "eg-unten", "offset": 1.5, "width": 1 },
        { "id": "tuer-bad", "type": "door", "wall": "eg-innen", "offset": 2.4, "width": 0.9 },
        { "id": "f-wohnen", "type": "window", "wall": "eg-oben", "offset": 1.2, "width": 1.6, "sill": 0.9, "height": 1.3 }
      ],
      "furniture": [
        { "id": "sofa", "type": "sofa", "at": [0.63, 1.8], "facing": "right" },
        { "id": "wanne", "type": "bathtub", "at": [5, 0.55], "facing": "bottom", "size": [1.7, 0.8] }
      ]
    }
  ],
  "roofs": [{ "id": "dach", "type": "gable", "area": [-0.15, -0.15, 6.3, 4.3], "ridge": "x", "pitch": 35 }],
  "values": [{ "id": "w-wohnen", "kind": "room", "label": "Wohnen", "at": "wohnen", "example": 21.5, "unit": "°C" }],
  "figure": { "level": "eg", "at": [2.5, 2.5], "kind": "woman", "hair": "brown" }
}
```

## Referenz
Ein Fragezeichen hinter dem Feldnamen heißt: darf fehlen. Seitenangaben top, right, bottom, left meinen die Seiten des Plans, wie er vor dir liegt, nicht Himmelsrichtungen.

DATEI:
  format: "itsapixelworld-house". Kennung des Formats.
  version: 1. Version des Formats.
  name: Text. Anzeigename. Kein echter Name und keine Adresse nötig.
  north?: Zahl 0 bis 360 °. Wohin Norden auf dem Plan zeigt, im Uhrzeigersinn: 0 = oben, 90 = rechts, 180 = unten, 270 = links.
  plot?: [x, y, Breite, Tiefe]. Grundstücksausschnitt [x, y, Breite, Tiefe]. Fehlt er, werden rund ums Haus 4 m Garten angelegt.
  facade?: Objekt „Fassade“. Aussehen der Außenwände.
  levels: Liste von „Ebene“. Ebenen von unten nach oben.
  stairs?: Liste von „Treppe“. Treppen zwischen den Ebenen.
  roofs?: Liste von „Dach“. Dachflächen. Mehrere sind möglich (Anbau, Garage, Winkelhaus).
  chimneys?: Liste von [x, y]. Schornsteine als Liste von Punkten [x, y].
  outside?: Objekt „Außenbereich“. Garten, Wege und Geräte im Freien.
  values?: Liste von „Wert (Schild)“. Schilder mit Werten.
  figure: Objekt „Figur“. Startplatz und Aussehen der Figur.
  family?: Liste von „Weitere Person“. Weitere Personen, höchstens 5. Sie starten neben der Figur.
facade:
  style?: plain, clinker, brick, wood. Verputzt, Klinker, helles Mauerwerk oder Holzschalung.
  color?: Farbe "#rrggbb". Farbe der Außenwand.
level:
  id: Kennung. Eindeutige Kennung in der ganzen Datei: Kleinbuchstaben, Ziffern, _ und -. Fehlermeldungen nennen sie.
  name: Text. Anzeigename, zum Beispiel „Erdgeschoss“.
  elevation: Zahl -8 bis 30 m. Höhe des Fußbodens über dem Gelände. Erdgeschoss meist 0, Keller negativ. Geschosshöhe = Raumhöhe + Decke.
  height: Zahl 1.8 bis 6 m. Lichte Raumhöhe.
  rooms: Liste von „Raum“. Räume. Sie dürfen sich nicht überlappen.
  walls: Liste von „Wand“. Wände, außen und innen.
  openings?: Liste von „Öffnung“. Türen, Fenster und Durchgänge.
  furniture?: Liste von „Möbel, Gerät oder Gartenobjekt“. Möbel und Geräte.
room:
  id: Kennung. Eindeutige Kennung in der ganzen Datei: Kleinbuchstaben, Ziffern, _ und -. Fehlermeldungen nennen sie.
  name: Text. Anzeigename.
  use: living, kitchen, hall, bedroom, kids, bath, office, utility, storage, cellar, garage, balcony. Nutzung. Sie legt Boden und Wand fest, wenn nichts anderes angegeben ist.
  outline: Liste von [x, y]. Umriss als Liste von Ecken [x, y]. Die Kanten liegen auf den ACHSEN der Wände, nicht auf deren Innenseite. Nicht schließen: Der erste Punkt wird am Ende nicht wiederholt.
  area?: Zahl 0.3 bis 500 m². Fläche laut Plan. Dringend empfohlen: Die Prüfung vergleicht sie mit dem Umriss und findet so falsch gelesene Maße.
  open?: true/false. true = im Freien (Balkon, Loggia). Kanten ohne Wand bekommen ein Geländer.
  floor?: oak, walnut, tiles_light, tiles_blue, tiles_dark, stone, concrete, carpet, deck. Bodenbelag.
  wallStyle?: plain, stripe, dots, tile, wood, brick. Wandmuster.
  wallColor?: Farbe "#rrggbb". Wandfarbe.
  light?: true/false. Deckenlicht am Abend.
wall:
  id: Kennung. Eindeutige Kennung in der ganzen Datei: Kleinbuchstaben, Ziffern, _ und -. Fehlermeldungen nennen sie.
  from: [x, y]. Anfang der Wandachse [x, y].
  to: [x, y]. Ende der Wandachse [x, y]. Schräge Wände sind erlaubt.
  thickness: Zahl 0.05 bis 0.8 m. Wanddicke.
opening:
  id: Kennung. Eindeutige Kennung in der ganzen Datei: Kleinbuchstaben, Ziffern, _ und -. Fehlermeldungen nennen sie.
  type: door, entrance, passage, glass_door, garage_door, window. Art der Öffnung.
  wall: Verweis auf eine id. id der Wand auf derselben Ebene.
  offset: Zahl 0 bis 60 m. Abstand vom Punkt "from" der Wand bis zum näheren Rand der Öffnung, entlang der Wand gemessen.
  width?: Zahl 0.3 bis 12 m. Breite der Öffnung.
  height?: Zahl 0.3 bis 5 m. Höhe der Öffnung.
  sill?: Zahl 0 bis 3 m. Brüstungshöhe. Nur bei Fenstern größer 0.
  curtain?: Farbe "#rrggbb". Vorhangfarbe (nur Fenster und glass_door).
item:
  id: Kennung. Eindeutige Kennung in der ganzen Datei: Kleinbuchstaben, Ziffern, _ und -. Fehlermeldungen nennen sie.
  type: siehe MÖBELKATALOG. Art, siehe Katalog.
  at?: [x, y]. MITTELPUNKT [x, y]. Pflicht, außer das Ding ist mit "on" befestigt.
  on?: Verweis auf eine id. Nur draußen: worauf das Ding befestigt ist, als id eines Dachs, Carports, Gartenhauses, Vordachs oder Zauns. Die Höhe ergibt sich daraus von selbst. Wandgeräte (Wallbox, Kamera, Leuchte) hängen an der Seite des Gartenhauses oder an einem Carportpfosten: "facing" ist die Seite, "z" die Höhe (nicht nötig).
  corner?: center, top_left, top_right, bottom_right, bottom_left. Nur mit "on" und ohne "at": Mitte oder Ecke des Bauteils, wie sie auf dem Plan liegt.
  facing?: top, right, bottom, left. Wohin die Vorderseite auf dem Plan zeigt: oben, rechts, unten oder links. Ein Schrank an der oberen Wand hat "bottom".
  size?: [Breite, Tiefe]. [Breite, Tiefe] von vorn gesehen, vor dem Drehen. Fehlt sie, gilt die Größe aus dem Katalog.
  height?: Zahl 0.02 bis 25 m. Höhe. Fehlt sie, gilt die Höhe aus dem Katalog. Sinnvoll vor allem bei Bäumen, Hecken und Schränken.
  z?: Zahl 0 bis 4 m. Unterkante über dem Boden, nur für Dinge an der Wand. Wetterstation, Satellitenschüssel und Vogelhaus hängen mit "z" an der Wand, ohne "z" stehen sie auf einem Mast.
  color?: Farbe "#rrggbb". Hauptfarbe.
  look?: Name oder Autodatei. Nur bei car: Aussehen des Autos. Das trägt der Dialog 🚗 Auto ein, für ein neues Haus weglassen.
  fruit?: apple, pear, plum, cherry, none. Nur bei tree: Obst, das beim Schütteln herunterfällt. Fehlt die Angabe, sucht sich 3D eine Sorte aus. none = kein Obstbaum.
stair:
  id: Kennung. Eindeutige Kennung in der ganzen Datei: Kleinbuchstaben, Ziffern, _ und -. Fehlermeldungen nennen sie.
  from: Verweis auf eine id. id der unteren Ebene.
  to: Verweis auf eine id. id der oberen Ebene.
  path: Liste von [x, y]. Lauflinie in der Mitte der Treppe von der Vorderkante der untersten bis zur Hinterkante der obersten Stufe. Zwei Punkte = gerade Treppe. Jeder Knick wird ein Podest. Halbgewendelt: vier Punkte.
  width: Zahl 0.5 bis 3 m. Laufbreite.
  type?: normal, space_saving. space_saving = Raumspartreppe mit wechselseitigen Stufen. Sie darf steil sein, ohne dass die Prüfung nachfragt.
roof:
  id: Kennung. Eindeutige Kennung in der ganzen Datei: Kleinbuchstaben, Ziffern, _ und -. Fehlermeldungen nennen sie.
  type: gable, hip, half_hip, shed, flat. Satteldach, Walmdach, Krüppelwalmdach, Pultdach, Flachdach. half_hip = Satteldach, dessen Giebel oben abgewalmt sind.
  area: [x, y, Breite, Tiefe]. Überdachte Fläche ohne Überstand [x, y, Breite, Tiefe], bis zur AUSSENSEITE der Wände.
  ridge?: x, y. Firstrichtung: x = waagerecht auf dem Plan, y = senkrecht (Satteldach, Krüppelwalmdach; beim Walmdach immer längs).
  hip?: Zahl 0.3 bis 15 m. Nur bei half_hip: Höhe der kleinen Walme, senkrecht vom First bis zu ihrer Traufe über dem Giebel. Fehlt sie, ist es ein Drittel der Dachhöhe.
  high?: top, right, bottom, left. Hohe Seite (nur Pultdach).
  pitch?: Zahl 1 bis 70 °. Dachneigung.
  eaves?: Zahl 0 bis 40 m. Höhe der Traufe über dem Gelände. Fehlt sie, liegt das Dach auf der obersten Ebene darunter. Für ein ausgebautes Dachgeschoss: Fußbodenhöhe + Kniestock.
  overhang?: Zahl 0 bis 2 m. Dachüberstand.
  color?: Farbe "#rrggbb". Farbe der Eindeckung.
  solar?: Objekt „PV-Module“. PV-Module auf dieser Dachfläche.
  porch?: Objekt „Dachverlängerung auf Stützen“. Dach, das an einer Traufseite mit Knick nach außen weiterläuft und auf Stützen steht (Veranda, Schleppdach).
porch:
  side: top, right, bottom, left. Traufseite, an der das Dach weiterläuft, wie sie auf dem Plan liegt.
  depth: Zahl 0.5 bis 8 m. Tiefe von der Hauswand bis zur Außenkante der Verlängerung.
  height: Zahl 1.8 bis 20 m. Höhe des Dachs an der Außenkante über dem Gelände. Daraus und aus "eaves" ergibt sich die Neigung.
  from?: Zahl 0 bis 60 m. Beginn entlang der Dachseite, gemessen vom linken oder oberen Ende von "area".
  width?: Zahl 0.5 bis 60 m. Länge entlang der Dachseite. Fehlt sie, bis zum Ende der Seite.
  posts?: ganze Zahl 0 bis 12. Anzahl der Stützen, gleichmäßig von Ende zu Ende an der Außenkante verteilt.
solar:
  side: top, right, bottom, left. Dachseite, wie sie auf dem Plan liegt.
  columns: ganze Zahl 1 bis 40. Module nebeneinander, je etwa 1,10 m breit und 1,75 m hoch.
  rows: ganze Zahl 1 bis 10. Modulreihen übereinander.
outside:
  areas?: Liste von „Belag im Freien“. Beläge im Garten.
  items?: Liste von „Möbel, Gerät oder Gartenobjekt“. Objekte im Freien, gleicher Aufbau wie Möbel.
area:
  type: terrace, path, drive, bed, water, sand. Art des Belags.
  outline: Liste von [x, y]. Umriss als Liste von Ecken [x, y].
  floor?: oak, walnut, tiles_light, tiles_blue, tiles_dark, stone, concrete, carpet, deck, paving, cobble, gravel, gravel_lawn, grass_grid, bark. Belag, zum Beispiel gravel für Schotter, gravel_lawn für blühenden Schotterrasen oder deck für Holzplanken. Fehlt er, bestimmt type das Aussehen.
  furnish?: dining, lounge, sun, none. Nur für type terrace: Einrichtung, die 3D selbst passend aufstellt. dining = Essplatz, lounge = Loungeecke, sun = Sonnenliegen, none = nichts. Fehlt das Feld und stehen dort keine Gartenmöbel in items, wählt er selbst etwas aus.
value:
  id: Kennung. Eindeutige Kennung in der ganzen Datei: Kleinbuchstaben, Ziffern, _ und -. Fehlermeldungen nennen sie.
  kind: pv, batt, wp, room, dhw, home, grid, car, vent, temp, wind, wind_dir, rain, other. Art des Werts, bestimmt die Farbe des Schilds.
  label: Text. Beschriftung.
  at: Verweis auf eine id. Woran das Schild hängt: id eines Raums, Möbels, Geräts oder Gartenobjekts, oder "roof" für das Dach.
  example: Zahl oder Text. Erfundener Beispielwert, Zahl oder Text. Er ist zu sehen, solange keine Verbindung zu Home Assistant besteht.
  exampleNight?: Zahl oder Text. Beispielwert für die Nachtansicht.
  unit?: Text. Einheit. Ab 1000 W wird kW angezeigt.
companion:
  kind?: classic, man, woman, boy, girl. Aussehen wie bei `figure`.
  hair?: brown, black, blond, red, grey. Haarfarbe.
figure:
  level: Verweis auf eine id. id der Ebene, auf der sie startet.
  at: [x, y]. Startpunkt [x, y], frei von Möbeln und Wänden.
  kind?: classic, man, woman, boy, girl. Aussehen: Mann, Frau, Junge, Mädchen. "classic" ist die ursprüngliche Figur des 2D-Dashboards.
  hair?: brown, black, blond, red, grey. Haarfarbe.

ÖFFNUNGSARTEN: door = Tür (sonst 0.9 breit, 2.05 hoch); entrance = Haustür (sonst 1 breit, 2.1 hoch); passage = Durchgang ohne Türblatt (sonst 1.2 breit, 2.2 hoch); glass_door = Terrassen-/Balkontür (sonst 1 breit, 2.15 hoch); garage_door = Garagentor (sonst 2.5 breit, 2.1 hoch); window = Fenster (sonst 1.2 breit, 1.3 hoch, Brüstung 0.9)

RAUMNUTZUNG (use): living = Wohnen; kitchen = Küche, Essen; hall = Flur, Diele, Treppenhaus; bedroom = Schlafen; kids = Kinderzimmer; bath = Bad, WC; office = Arbeiten, Gast, Hobby; utility = Hauswirtschaft, Technik; storage = Abstellraum, Speisekammer; cellar = Keller; garage = Garage; balcony = Balkon, Loggia, Dachterrasse (nur mit "open": true)

MÖBELKATALOG (type = Bedeutung Breite×Tiefe×Höhe in m): sofa = Sofa 2.2×0.95×0.85; armchair = Sessel 0.9×0.9×0.85; coffee_table = Couchtisch 1×0.6×0.42; tv = Fernseher auf Lowboard 1.8×0.45×1.25; shelf = Bücherregal 1.2×0.35×2; dining_table = Esstisch 1.8×0.9×0.75; chair = Stuhl 0.45×0.45×0.9; desk = Schreibtisch mit Bildschirm 1.4×0.7×1.15; dresser = Kommode 1.2×0.45×0.85; wardrobe = Kleiderschrank 2×0.6×2.1; coat_rack = Garderobe 1×0.3×1.8; bed = Bett (Kopfteil hinten) 1.6×2.1×0.95; nightstand = Nachttisch mit Lampe 0.45×0.4×0.95; kitchen = Küchenzeile Unterschränke 2.4×0.6×0.92; sink = Spüle in Küchenzeile 0.8×0.6×1.1; stove = Herd mit Backofen 0.6×0.6×0.92; dishwasher = Geschirrspüler 0.6×0.6×0.92; fridge = Kühlschrank 0.6×0.65×1.85; washbasin = Waschtisch 0.8×0.5×0.95; toilet = WC 0.4×0.6×0.8; bathtub = Badewanne 1.8×0.8×0.62; shower = Dusche 0.9×0.9×2; washing_machine = Waschmaschine 0.6×0.6×0.85; dryer = Trockner 0.6×0.6×0.85; battery = Batteriespeicher 0.8×0.4×1.4; inverter = Wechselrichter 0.6×0.25×0.7; hot_water_tank = Warmwasserspeicher 0.7×0.7×1.8; ventilation = Lüftungsgerät 0.8×0.45×0.7; fireplace = Offener Kamin, gemauert 1.4×0.5×1.25; wood_stove = Kaminofen mit Glastür 0.55×0.5×1.1; floor_lamp = Stehlampe 0.4×0.4×1.65; plant = Zimmerpflanze 0.4×0.4×1.1; rug = Teppich (begehbar) 2×1.4×0.02; picture = Bild an der Wand 0.9×0.05×0.6; clock = Wanduhr 0.5×0.05×0.45; cat = Schlafende Katze 0.5×0.4×0.3; heat_pump = Wärmepumpe (Außengerät) 1.1×0.5×1.2; car = Auto (Front = facing) 1.85×4.3×1.5; wallbox = Wallbox 0.35×0.15×0.5; carport = Carport (nur Pfosten blockieren) 3.2×5.4×2.4; canopy = Vordach an der Wand, ohne Stützen 1.8×1×0.18; shed = Gartenhaus 2.4×2×2.3; tree = Laubbaum 0.6×0.6×4.5; conifer = Nadelbaum 0.6×0.6×5; bush = Strauch 0.7×0.7×0.9; hedge = Hecke 3×0.5×1.1; fence = Zaun 3×0.1×0.9; flowers = Blumenbeet 1.2×0.5×0.4; bench = Gartenbank 1.5×0.5×0.85; garden_table = Gartentisch mit Schirm (height unter 1.5: ohne Schirm) 1.1×1.1×2.3; garden_chair = Gartenstuhl 0.55×0.55×0.9; garden_sofa = Loungesofa für draußen 1.9×0.85×0.75; lounger = Sonnenliege (Fußende = facing) 0.7×1.9×0.88; parasol = Sonnenschirm 0.4×0.4×2.4; grill = Kugelgrill 0.6×0.6×1.05; fire_bowl = Feuerschale 0.7×0.7×0.45; planter = Blumenkübel 0.45×0.45×0.95; play_tower = Spielturm mit Rutsche und zwei Schaukeln (Rutsche = facing, von vorn gesehen Rampe links, Schaukeln rechts) 5.2×3.6×3.2; mailbox = Briefkasten 0.35×0.3×1.2; bins = Mülltonnen (eine je 0,6 m Breite) 1.8×0.7×1.1; lantern = Laterne 0.3×0.3×2.4; weather_station = Wetterstation mit Windrad (im Garten auf Mast) 0.5×0.5×2.2; warning_light = Warnleuchte für Wetterwarnungen (im Garten auf Mast) 0.36×0.36×1.7; satellite_dish = Satellitenschüssel 0.8×0.5×1.2; birdhouse = Vogelhaus 0.45×0.4×1.7; camera = Außenkamera 0.16×0.3×0.2; wall_lamp = Außenleuchte an der Wand 0.22×0.2×0.35; robot_mower = Mähroboter mit Ladestation 0.6×0.8×0.35; leaf_pile = Laubhaufen, im Herbst Wohnung des Igels 1.2×0.8×0.5
<!-- PROMPT -->
