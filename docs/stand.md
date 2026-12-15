# Stand des Projekts

> Diese Datei wird in **jeder** Arbeitssitzung aktualisiert (siehe `CLAUDE.md`). Wer neu einsteigt, liest sie direkt nach `CLAUDE.md`.

## Aktueller Stand

- **Phase:** 0 · Vorbereitung
- **Zuletzt erledigt:** M0.5 – GitHub Action (`npm run check` + Doku-Wächter, erster Lauf grün), Git-Hook und automatische Einrichtung per `npm install`; davor M0.4: live unter https://mochipo.tavra.de
- **Code:** Grundgerüst. App-Shell mit dunklem Rahmen und heller Szene im Format 9:16, i18n-System in `src/i18n/` (19 Tests). Noch kein Spielcode.
- **Versionen (2026-12-15):** Node 26.15.0, TypeScript 7.0.2, Vite 8.4.4, Preact 11.3.0, @preact/signals 2.12.0, Biome 2.6.11, Vitest 5.1.2, Playwright 1.66.0
- **Befehle:** `npm run dev` · `npm run build` · `npm run check` (Typen, Biome, i18n, Tests) · `npm run format` · `npm run check:docs` (Doku-Wächter für den letzten Commit) · Einrichtung eines Klons: nur `npm install` (Hook und Playwright-Chromium kommen automatisch)
- **Arbeitsort:** Philipps Klon unter `~/Projekte/mochipo` (CachyOS). Wird aus Claude Chat über einen verbundenen Ordner bearbeitet: dort laufen Befehle in einer Linux-VM, in der Node 26 unter `~/.npm-global/bin` nachinstalliert ist. **Pushen geht aus der VM nicht** – Claude committet, Philipp pusht.
- **Grafik:** Look festgelegt (Testrender 04, Bilder in `docs/bilder/`). `blender/entwurf_testrender04.py` baut den Look reproduzierbar nach (in Blender 5.3.1 geprüft) – Ausgangspunkt für M3.1

## Nächste Schritte

1. M0.6 Design-Runde 3 (die 14 Formen) und M0.7 offene Punkte – Philipp entscheidet

## Offene Fragen an Philipp

- Minispiel, Sprite-Aufbau, Herkunft der Geräusche (M0.7)

## Beobachtungen

_(Auffälligkeiten, die nicht zur aktuellen Aufgabe gehören – hier notieren statt nebenbei ändern.)_

- Biome 2.6 formatiert auch Markdown. Markdown und Python sind in `biome.json` ausgenommen, damit die Doku von Hand editierbar bleibt.
- `@preact/preset-vite` zieht über `vite-prerender-plugin` eine verwundbare `node-html-parser`-Version. Behoben per `overrides` in `package.json` (`node-html-parser ^9.0.22`); `npm audit` meldet 0 Lücken. Override entfernen, sobald das Plugin selbst aktualisiert ist.
- In der Linux-VM des verbundenen Ordners und in Claudes Cloud-Umgebung darf Playwright kein Chromium herunterladen. `npm install` meldet das als Warnung und läuft trotzdem durch. Auf Philipps Rechnern kommt Chromium automatisch.
- **Pushen von Workflow-Dateien** (`.github/workflows/`) braucht einen GitHub-Token mit `workflow`-Berechtigung. Mit GitHub CLI: `gh auth refresh -h github.com -s workflow`; mit Git Credential Manager: gespeicherten Zugang löschen (`printf "protocol=https\nhost=github.com\n\n" \| git credential reject`) und neu anmelden.
- **Vercel:** Projekt `mochipo` (ID `prj_E1nDLn0FTN92HBCS98XZmFsEXAAt`), jeder Push auf `main` deployt nach https://mochipo.tavra.de. Vorschauen hinter Vercel Authentication.
- **Vercel-Firewall nur im Dashboard änderbar:** Claudes Vercel-Anbindung darf die Firewall nicht ändern (403). Eingestellt: AI Crawlers und AI Assistants → Deny, Bot Protection → Challenge. Eigene Firewall-Regeln gibt es im Dashboard erst ab Pro – die Sperre für Such- und Archiv-Crawler steht deshalb als Route mit `mitigate: deny` in `vercel.json`.
- **Bot Protection fängt alle Clients ohne JavaScript ab** (Antwort 429), auch `curl` und vermutlich Link-Vorschauen von Messengern. Zum Prüfen von Headern daher den Browser nehmen (DevTools → Netzwerk).
- `tsconfig.json` erlaubt Importe mit `.ts`-Endung (`allowImportingTsExtensions`), damit Skripte in `tools/` direkt mit Node 26 laufen (`node tools/…ts`).

## Sitzungsprotokoll

Neueste Einträge oben. Format: Datum · Werkzeug/Gerät · Aufgabe · Ergebnis · offen.

- **2026-12-15 · Claude Chat (verbundener Ordner auf cachy) · M0.5 erledigt** · Push mit Workflow-Berechtigung durch (GitHub CLI, Token-Scope `workflow`), erster Lauf der Action „Prüfung“ grün · weiter mit M0.6
- **2026-12-15 · Claude Chat (verbundener Ordner auf cachy) · M0.5 Einrichtung** · `npm install` richtet Git-Hook und Playwright-Chromium automatisch ein (`tools/setup.ts`, `prepare`), `.npmrc` mit `engine-strict`, README mit Einrichtungsschritten · offen: Push mit Workflow-Berechtigung, erster CI-Lauf
- **2026-12-15 · Claude Chat (verbundener Ordner auf cachy) · M0.5** · Doku-Wächter (`tools/doc-guard.ts`, Regel mit 7 Tests), Git-Hook unter `.githooks/` (`npm run hooks:install`), GitHub Action `.github/workflows/check.yml` mit `actions/checkout@v7` und `actions/setup-node@v7` (Node aus `.nvmrc`); 26 Tests grün · offen: erster CI-Lauf auf GitHub
- **2026-12-15 · Claude Chat (verbundener Ordner auf cachy) · M0.4 erledigt** · Live geprüft: HTTPS, Seite lädt, `X-Robots-Tag` auf `/` und `/robots.txt`, `robots.txt` sperrt alles, 404 für unbekannte Pfade; Firewall von Philipp gesetzt; `curl` bekommt 429 (Challenge) · offen: M0.5
- **2026-12-15 · Claude Chat (verbundener Ordner auf cachy) · M0.4 begonnen** · `robots.txt`, `X-Robots-Tag` in `vercel.json`, `engines.node` auf `26.x` (Vercel-Vorgabe); Vercel-Projekt `mochipo` angelegt und mit GitHub verbunden, Domain `mochipo.tavra.de` verifiziert, Vorschauen geschützt · offen: Firewall (Philipp, Dashboard), erstes Deployment und Live-Prüfung
- **2026-12-15 · Claude Chat (verbundener Ordner auf cachy) · M0.3 erledigt** · i18n-System mit Typprüfung von Schlüsseln und Parametern, Mehrzahl, `fmt`, Sprach-Signal; `check:i18n` in `npm run check`; App nutzt `t()` für Titel und Szenen-Label; 19 Tests grün, Build grün · offen: Push durch Philipp, dann M0.4
- **2026-12-15 · Claude Chat (claude.ai) · M0.2 erledigt** · Grundgerüst angelegt, `npm run check` und `npm run build` grün, Darstellung mobil und Desktop per Screenshot geprüft (Szene 9:16) · offen: M0.3
- **2026-12-15 · Claude Chat (claude.ai) · Entscheidungen zum Stack** · Preact + Signals, npm, Biome entschieden; nur Claude arbeitet am Projekt, nie parallel → `CLAUDE.md` ist die einzige Regeldatei, `AGENTS.md` entfernt · offen: M0.6, M0.7
- **2026-12-15 · Claude Chat (claude.ai) · M0.1 abgeschlossen** · Repository öffentlich angelegt (Philipp), erster Commit gepusht · offen: Framework-, Paketmanager- und Linter-Entscheidung für M0.2
- **2026-12-15 · Claude Chat (claude.ai) · Planung + M0.1** · Idee, Design-Runden 1–2, Blender-Testrender 01–04, Name Mochipo, Konzept, Entscheidungen und ausführliche Roadmap erarbeitet; `CLAUDE.md`, `README.md` und `docs/` geschrieben · offen: Repository anlegen und pushen
