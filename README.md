# Mochipo

Ein glibberiges Gelee-Mochi zum Großziehen – Tamagotchi-artig, als Web-App für Familie und Freunde.

- Spielen: https://mochipo.tavra.de (sobald veröffentlicht)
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

## Dokumente

| Dokument | Inhalt |
| --- | --- |
| [docs/stand.md](docs/stand.md) | wo das Projekt gerade steht |
| [docs/roadmap.md](docs/roadmap.md) | Meilensteine und Aufgaben |
| [docs/konzept.md](docs/konzept.md) | Spielkonzept und Architektur |
| [docs/entscheidungen.md](docs/entscheidungen.md) | Entscheidungslog |
| [docs/design.md](docs/design.md) | Grunddesign: Ausdruck, Klang, Hintergründe, Bedienung, Abläufe |
| [docs/balancing.md](docs/balancing.md) | Bericht des Lebenslauf-Simulators (erzeugt mit `npm run lifesim`) |
| [docs/i18n.md](docs/i18n.md) | Texte und Übersetzbarkeit |
