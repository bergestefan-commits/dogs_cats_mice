# Hund, Katze, Maus

Ein Tierarzt-Spiel für Clara: Clara ist Tierärztin, wohnt mit ihrem Hund Lela auf dem Land und hilft kranken Tieren.
Das Spiel läuft im Browser auf Tablet, Handy und Computer.

## Stand

- **F1 Grundgerüst:** Spiel läuft im Browser, isometrische 3D-Ansicht schräg von oben, warmes Licht und Pastellfarben.
  Bedienung mit Maus und Touch: ziehen verschiebt die Ansicht, Mausrad oder zwei Finger zoomen, Tippen markiert ein Feld.
  Bäume und Weg sind Platzhalter, bis die echten Grafiken kommen (F2).

## Starten

```bash
npm install
npm run dev      # Entwicklungsserver, auch im WLAN erreichbar (z. B. vom Tablet)
npm run build    # fertige Dateien in dist/
```

Nach dem Zusammenführen in `main` baut GitHub das Spiel automatisch und stellt es auf GitHub Pages bereit.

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
| `src/world/world.js` | Spielfeld aus Feldern, Platzhalter-Bäume |
