# Grafik-Auswahl (F2)

Regel: nur kostenlose Grafiken, bevorzugt CC0. Stilziel „Meadowbrook Farm“: pastellig, warmes Licht, Iso-Ansicht.

## So wird der Stil erreicht

- Die Modelle haben einfarbige Materialien mit Namen (z. B. `Green`, `Wood`, `Rock`).
  `src/core/palette.js` legt für jeden Namen einen Pastellton fest; unbekannte Materialien werden automatisch
  aufgehellt und entsättigt (`pastelize` in `src/core/assets.js`).
- Bäume bekommen zufällig verschiedene Blattfarben, ab und zu Kirschblüte.
- Warmes Sonnenlicht, weiche Schatten, Pfirsich-Himmel.

## Auswahl je Etappe

| Wofür | Paket | Lizenz | Stand |
| --- | --- | --- | --- |
| Wiese, Bäume, Büsche, Blumen, Steine | Quaternius Ultimate Nature | CC0 | im Spiel (F2) |
| Praxis-Einrichtung, Zuhause (F3, F13) | Quaternius Ultimate House Interior | CC0 | im Spiel (F3); statt KayKit Furniture, weil einfarbige Materialien sich wie die Natur pastellig umfärben lassen |
| Behandlungstisch, Empfangstheke | eigener Bau aus einfachen Formen | – | im Spiel (F3) |
| Menschen, Clara (F4, F17) | Quaternius Ultimate Modular Women/Men | CC0 | Clara im Spiel (F4, Figur „Casual“, umgefärbt; ab F-17 auch „Formal“ (Kleid) und „Suit“ zur Auswahl, Kittel im Code gebaut); Laufbewegung im Code, weil die Datei keine Animationen hat |
| Hunde, Lela (F5, F6) | Quaternius Ultimate Animated Animals (Shiba Inu, Husky u. a.) | CC0 | Lela im Spiel (F5): Shiba Inu golden umgefärbt, mit echten Animationen (Gehen, Rennen, Sitzen) |
| Tierbesitzer Herr Sommer (F6) | Quaternius Ultimate Modular Men „Farmer“ | CC0 | im Spiel (F6) |
| Patientenhund Bello (F6) | Quaternius Ultimate Animated Animals „Husky“ | CC0 | im Spiel (F6), humpelt per Code |
| Bilder in Sprechblasen | Emoji des Geräts | – | im Spiel (F6) |
| Pandas (F12) | Quaternius Panda | CC0 | ausgewählt, kommt mit F12 |
| Dorf, Läden außen (F15) | KayKit City Builder Bits | CC0 | ausgewählt, kommt mit F15 |

Lizenzen der eingebauten Dateien: `public/models/LICENSES.md`.
