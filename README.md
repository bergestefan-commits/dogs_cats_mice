# Hund, Katze, Maus

Ein Tierarzt-Spiel für Clara: Clara ist Tierärztin, wohnt mit ihrem Hund Lela auf dem Land und hilft kranken Tieren.
Das Spiel läuft im Browser auf Tablet, Handy und Computer.

## Stand

- **F1 Grundgerüst:** Spiel läuft im Browser, isometrische 3D-Ansicht schräg von oben, warmes Licht und Pastellfarben.
  Bedienung mit Maus und Touch: ziehen verschiebt die Ansicht, Mausrad oder zwei Finger zoomen, Tippen markiert ein Feld.
  Bäume und Weg sind Platzhalter, bis die echten Grafiken kommen (F2).
- **F2 Grafiken:** echte CC0-Modelle von Quaternius (Bäume, Büsche, Blumen, Steine), per Code pastellig umgefärbt.
  Auswahl für alle Etappen: [ASSETS.md](ASSETS.md).
- **F3 Tierpraxis:** begehbarer Raum im Puppenhaus-Schnitt mit Empfang, Wartebereich und Behandlungsraum mit Behandlungstisch. Das Spiel startet mit Blick auf die Praxis.
- **F4 Clara:** Spielfigur, läuft per Tippen oder Klicken dorthin. Sie sucht sich den Weg um Bäume, Büsche, Wände und Möbel herum und geht durch die Tür. Die Kamera folgt ihr sanft; wer selbst verschiebt, übernimmt die Kamera.
- **F5 Lela:** Claras Hund läuft ihr hinterher, um Hindernisse herum. Bleibt Clara stehen, wartet Lela neben ihr; ist Clara weit weg, rennt sie.
- **F6 Erster Fall:** Kurz nach dem Start kommt Herr Sommer mit seinem humpelnden Hund Bello in den Wartebereich. Über ihm erscheint ein „!“. Antippen: Clara geht hin, Herr Sommer erzählt in Sprechblasen mit großen Bildern, was los ist. Danach warten beide im Behandlungsraum.
- **F7 Untersuchen:** Bello springt auf den Behandlungstisch. Antippen: Clara geht an den Tisch, unten erscheinen vier Werkzeuge (Stethoskop, Thermometer, Lupe, Waage). Jedes Werkzeug zeigt ein Ergebnis in Bild und kurzem Text; die Lupe findet etwas Spitzes in der Pfote. Sind alle benutzt, kommt „Fertig untersucht ✓“.
- **F8 Diagnose und Behandlung:** Danach wählt Clara aus drei Bildern, was Bello hat (Fieber, Dorn in der Pfote, Bauchweh). Ein falscher Tipp bekommt einen freundlichen Hinweis, man darf einfach nochmal. Dann die Behandlung: erst mit der Pinzette den Dorn ziehen, dann ein Pflaster. Bello humpelt danach nicht mehr.
- **F9 Belohnung:** Bello springt vom Tisch, hüpft vor Freude im Kreis und Herzchen steigen auf. Herr Sommer bedankt sich und gibt Clara 10 Münzen, die zum Münzzähler oben rechts fliegen (bleibt im Browser gespeichert). Danach gehen die beiden nach Hause.
- **F-17 Charakter erstellen:** Beim ersten Start (und jederzeit über den Knopf 👩‍⚕️ oben links) zoomt die Kamera an Clara heran. Unten gibt es vier Reiter: Haare (Farbe), Haut, Kleidung (Hose & Shirt, Kleid oder Schick, jeweils mit eigener Frisur, und Farben) und Kittel (ohne oder sechs Pastellfarben). Jede Änderung sieht man sofort. Das Aussehen bleibt im Browser gespeichert.
- **F-13 Zuhause auf dem Land:** Der Tag beginnt vor Claras Häuschen (oben links auf der Karte, Weg zum großen Weg). Oben zeigt eine kleine Liste die Morgenaufgaben: Napf antippen – Clara füllt Futter ein, Lela frisst. Lela antippen – Clara streichelt sie, Herzchen steigen auf. Danach leuchtet ein Ring vor der Praxistür, und sobald Clara die Praxis betritt, kommt Herr Sommer mit Bello.
- **F-14 Spielstand:** Münzen, Aussehen, erledigte Morgenaufgaben, behandelte Fälle und der Tageszähler liegen zusammen im Browser (`hkm.save`). Wer das Spiel schließt, macht am selben Tag weiter. Nach dem Fall ist Feierabend: Ein Ring zeigt zur Haustür, dort sagt Clara „Gute Nacht“, und es beginnt Tag 2 mit einem neuen Morgen.
- **F-15 Dorfladen:** Links unten steht ein Marktstand mit gestreiftem Dach, Frau Lind verkauft dort. Stand oder Frau Lind antippen: Clara geht hin, das Ladenmenü öffnet sich mit drei Reitern (Futter, Spielzeug, Medizin, je vier Sachen für 2–8 Münzen). Gekauftes kommt in Claras Tasche (Spielstand) und zeigt „×1, ×2 …“. Reichen die Münzen nicht, sagt Frau Lind freundlich, wie viele noch fehlen.
- **F-16 Kleidung, Möbel, Einrichten:** Im Dorfladen gibt es zwei neue Reiter. Kleidung: Sonnenhut, Haarschleife, Brille, Halstuch – gekauft wird es gleich angezogen und lässt sich beim Anziehen (Reiter 🎀 Extras) an- und ausziehen. Möbel: Bett, Nachttisch, Sofa, Teppich, Tisch & Stuhl, Bücherregal, Kamin, Stehlampe, Zimmerpflanze – gekauft steht es gleich im Haus. Claras Haus antippen: Clara geht zur Tür, das Haus klappt auf (Dach weg, vordere Wände niedrig), und man kann jedes Möbelstück aufstellen oder wegräumen.
- **F-22 Teppich-Flackern behoben:** Teppiche liegen minimal über dem Boden und werden immer davor gezeichnet.
- **F-21 Bessere Bewegungen:** Clara, Herr Sommer und Frau Lind bewegen sich mit echten Animationen aus der Quaternius Universal Animation Library (CC0) statt mit Arm- und Beinschwenken per Code. Die Bewegungen werden beim Start auf unsere Figuren übertragen (`src/world/humanAnim.js`). Clara bückt sich beim Füttern, kniet sich zum Streicheln zu Lela und benutzt die Werkzeuge sichtbar; Herr Sommer und Frau Lind gestikulieren beim Erzählen.
- **F-10 Drei weitere Hunde-Fälle:** Jeden Tag kommt ein anderer Patient, der Reihe nach: Bello (Dorn in der Pfote), Flocke mit Frau Rose (Flöhe: einschäumen, abspülen), Rudi mit Herrn Klein (Fieber: Tablette, viel trinken) und Krümel mit Oma Hilde (frisst nicht: Splitter im Maul ziehen, weiches Futter). Die Fälle stehen als reine Beschreibung in `src/world/cases.js`, der Ablauf in `src/world/patientCase.js`. Flöhe, Schaum und Splitter sieht man am Tier; Flocke schüttelt sich, Rudi und Krümel lassen den Kopf hängen, bis sie behandelt sind.
- **F-11 Telefon:** Nach dem ersten Patienten klingelt das Telefon auf der Empfangstheke (Hörer wackelt, 📞-Blase). Antippen: Clara geht hin, nimmt ab, ein Besitzer erzählt kurz, was los ist, und kommt gleich mit seinem Tier vorbei. Erst nach diesem zweiten Auftrag ist Feierabend. Der Anrufer ist immer der nächste Fall in der Reihe, also nie derselbe wie morgens. Ein angenommener Anruf bleibt gespeichert (`src/world/clinicDay.js`, `src/world/phone.js`).
- **F-12 Panda-Fälle:** Zoowärterin Jule bringt zwei Pandas in die Praxis: Panda-Baby Bao (Bauchweh: Wärmflasche, dann Kuscheln und Ruhe) und Panda-Mama Mei (Grashalm im Auge: Auge ausspülen, dann Bambus als Belohnung). Damit hat die Reihe sechs Fälle. Der Panda ist ein CC0-Modell von Quaternius, steht auf zwei Beinen und behält seine eigene Textur.

## Starten

```bash
npm install
npm run dev      # Entwicklungsserver, auch im WLAN erreichbar (z. B. vom Tablet)
npm run build    # fertige Dateien in dist/
```

Nach dem Zusammenführen in `main` baut GitHub das Spiel automatisch und stellt es auf GitHub Pages bereit.
Wichtig: In den Repo-Einstellungen unter Settings → Pages muss bei „Source“ **GitHub Actions** stehen, nicht „Deploy from a branch“. Sonst werden die ungebauten Quelldateien ausgeliefert und das Spiel bleibt bei „Lädt …“ hängen.

## Technik

- [Three.js](https://threejs.org) für die 3D-Darstellung, [Vite](https://vite.dev) als Build-Werkzeug
- Orthografische Kamera im echten Iso-Winkel (45° gedreht, ca. 35° von oben)
- Grafiken nur kostenlos (CC0): KayKit und Quaternius, siehe Konzept-Dokument

## Aufbau

| Datei | Inhalt |
| --- | --- |
| `src/main.js` | Start: Renderer, Licht, Spielschleife |
| `src/core/isoCamera.js` | Iso-Kamera, passt sich an jede Bildschirmgröße an |
| `src/core/input.js` | Maus und Touch: verschieben, zoomen, tippen |
| `src/core/palette.js` | Farbpalette (Pastell, warmes Licht) |
| `src/core/assets.js` | Modelle laden, pastellig umfärben, skalieren |
| `src/world/world.js` | Spielfeld aus Feldern, Natur verteilen |
| `src/world/clinic.js` | Tierpraxis: Wände, Böden, Einrichtung, Schild |
| `src/world/clara.js` | Clara: Laufen entlang eines Pfads, Arm- und Beinbewegung |
| `src/world/lela.js` | Lela: folgt Clara, Animationen Gehen/Rennen/Stehen |
| `src/world/firstCase.js` | Erster Fall: Ankunft, Gespräch, Weg zum Behandlungstisch |
| `src/ui/dialog.js` | Sprechblasen-Dialog (Bilder + kurzer Text, antippen = weiter) |
| `src/world/nav.js` | Laufgitter und Wegfindung (A*) |
| `public/models/` | 3D-Modelle (CC0) mit Lizenzliste |

## App-Symbol

Im Browser „Zum Home-Bildschirm“ wählen (iPad/iPhone: Teilen-Knopf, Android: Menü ⋮). Dann erscheint die Pfote mit Herz als App-Symbol, und das Spiel öffnet sich ohne Browserleiste. Quelle ist `public/icons/icon.svg`, die PNG-Größen sind daraus gerendert.
