# Mochipo

Ein glibberiges Gelee-Mochi zum Großziehen – Tamagotchi-artig, als Web-App für Familie und Freunde.

- Spielen: https://mochipo.tavra.de
- Für jede Claude-Sitzung: zuerst [`CLAUDE.md`](CLAUDE.md) lesen, dann [`docs/stand.md`](docs/stand.md).

## Einrichtung

Voraussetzung: Node 26 (`node -v`) und git.

```bash
git clone https://github.com/T-Philipp/mochipo.git
cd mochipo
npm install        # richtet automatisch Git-Hook und Playwright-Chromium ein
npm run dev        # Entwicklungsserver
npm run check      # Typen, Biome, i18n, Tests
npm run e2e        # End-to-End-Test: zwei Leben vom Ei bis zum Abschied, rund 20 Minuten
```

`package.json` legt `node-html-parser` per `overrides` auf `^9.0.22` fest: `@preact/preset-vite` zieht über `vite-prerender-plugin` sonst die verwundbare Reihe `^6.1.12` nach. Der Build selbst nutzt den Parser nicht (kein Prerendering). Der Override kann weg, sobald `npm ls node-html-parser` ohne ihn 9.0.22 oder neuer zeigt.

## Ordner

| Ordner | Inhalt |
| --- | --- |
| [`src/core/`](src/core/README.md) | Spielkern: reine Funktionen und ihre Tests |
| [`src/i18n/`](src/i18n/README.md) | Texte je Sprache, `de.ts` ist die Referenz |
| [`src/store/`](src/store/README.md) | Speicher in IndexedDB |
| [`src/sw/`](src/sw/README.md) | Service Worker: offline und Aktualisierung, gebaut als `/sw.js` |
| [`src/scene/`](src/scene/README.md) | Szene in WebGL 2: was man von Mochipo sieht und hört |
| [`src/ui/`](src/ui/README.md) | Oberfläche: Preact-Screens und Komponenten |
| `public/` | Manifest, Icons (`sh blender/icon.sh`), Schrift mit Lizenz, `robots.txt`, `figuren/` (`sh blender/figuren.sh`). Wird unverändert ausgeliefert, deshalb liegt dort keine README |
| [`blender/`](blender/README.md) | Grafik-Pipeline: Python-Skripte für Blender, die Figuren, Gegenstände und Icons rendern |
| [`tools/`](tools/README.md) | Hilfsskripte: Doku-Wächter, i18n-Prüfung, Hintergründe, Lebenslauf-Simulator, Einrichtung |
| `e2e/` | End-to-End-Test mit Playwright: zwei Leben, vorgespulte Uhr |
| `docs/` | die Dokumente unten |

## Dokumente

| Dokument | Inhalt |
| --- | --- |
| [docs/stand.md](docs/stand.md) | wo das Projekt gerade steht |
| [docs/roadmap.md](docs/roadmap.md) | Meilensteine und Aufgaben |
| [docs/konzept.md](docs/konzept.md) | Spielkonzept und Architektur |
| [docs/entscheidungen.md](docs/entscheidungen.md) | Entscheidungslog |
| [docs/design.md](docs/design.md) | Stand des Entwurfs: Look, Orte, Abläufe, Animationen |
| [docs/balancing.md](docs/balancing.md) | Bericht des Lebenslauf-Simulators (erzeugt mit `npm run lifesim`) |
| [docs/i18n.md](docs/i18n.md) | Texte und Übersetzbarkeit |
