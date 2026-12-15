# Stand des Projekts

> Diese Datei wird in **jeder** Arbeitssitzung aktualisiert (siehe `CLAUDE.md`). Wer neu einsteigt, liest sie direkt nach `CLAUDE.md`.

## Aktueller Stand

- **Phase:** 0 · Vorbereitung
- **Zuletzt erledigt:** M0.3 – i18n-Grundlage: typisiertes `t()`, Mehrzahl und Formatierung über `Intl`, Sprachwahl als Signal, Prüfskript gegen Text im JSX
- **Code:** Grundgerüst. App-Shell mit dunklem Rahmen und heller Szene im Format 9:16, i18n-System in `src/i18n/` (19 Tests). Noch kein Spielcode.
- **Versionen (2026-12-15):** Node 26.15.0, TypeScript 7.0.2, Vite 8.4.4, Preact 11.3.0, @preact/signals 2.12.0, Biome 2.6.11, Vitest 5.1.2, Playwright 1.66.0
- **Befehle:** `npm run dev` · `npm run build` · `npm run check` (Typen, Biome, i18n, Tests) · `npm run format`
- **Arbeitsort:** Philipps Klon unter `~/Projekte/mochipo` (CachyOS). Wird aus Claude Chat über einen verbundenen Ordner bearbeitet: dort laufen Befehle in einer Linux-VM, in der Node 26 unter `~/.npm-global/bin` nachinstalliert ist. **Pushen geht aus der VM nicht** – Claude committet, Philipp pusht.
- **Grafik:** Look festgelegt (Testrender 04, Bilder in `docs/bilder/`). `blender/entwurf_testrender04.py` baut den Look reproduzierbar nach (in Blender 5.3.1 geprüft) – Ausgangspunkt für M3.1

## Nächste Schritte

1. Philipp: `git push` (löst das erste Deployment aus) und Firewall im Vercel-Dashboard einstellen (siehe Beobachtungen)
2. M0.4 abschließen: Domain, HTTPS, Header und robots.txt live prüfen
3. M0.5 CI und Doku-Wächter
4. M0.6 Design-Runde 3 (die 14 Formen) und M0.7 offene Punkte – Philipp entscheidet

## Offene Fragen an Philipp

- Minispiel, Sprite-Aufbau, Herkunft der Geräusche (M0.7)

## Beobachtungen

_(Auffälligkeiten, die nicht zur aktuellen Aufgabe gehören – hier notieren statt nebenbei ändern.)_

- Biome 2.6 formatiert auch Markdown. Markdown und Python sind in `biome.json` ausgenommen, damit die Doku von Hand editierbar bleibt.
- `@preact/preset-vite` zieht über `vite-prerender-plugin` eine verwundbare `node-html-parser`-Version. Behoben per `overrides` in `package.json` (`node-html-parser ^9.0.22`); `npm audit` meldet 0 Lücken. Override entfernen, sobald das Plugin selbst aktualisiert ist.
- In der Cloud-Arbeitsumgebung von Claude Chat dürfen Playwright-Browser nicht heruntergeladen werden; dort wird ein vorinstalliertes Chromium verwendet. Lokal: einmal `npx playwright install chromium`.
- **Vercel-Firewall per API gesperrt:** Die Vercel-Anbindung von Claude darf die Firewall nicht ändern (403). Einstellungen im Dashboard unter Projekt `mochipo` → Firewall:
  - Bot Management: **AI Bots → Deny**, **Bot Protection → Challenge**
  - eigene Regel „Suchmaschinen und Archive sperren“: User-Agent passt auf `(?i)(googlebot|google-inspectiontool|bingbot|bingpreview|duckduckbot|yandex|baiduspider|applebot|slurp|petalbot|seznambot|sogou|exabot|mojeekbot|qwantify|ia_archiver|archive\.org_bot|semrushbot|ahrefsbot|mj12bot|dotbot|bytespider|ccbot)` → **Deny**
  - Link-Vorschauen von Messengern sind bewusst nicht gesperrt, damit geteilte Links in der Familie eine Vorschau zeigen. Sperren, falls gewünscht.
- `tsconfig.json` erlaubt Importe mit `.ts`-Endung (`allowImportingTsExtensions`), damit Skripte in `tools/` direkt mit Node 26 laufen (`node tools/…ts`).

## Sitzungsprotokoll

Neueste Einträge oben. Format: Datum · Werkzeug/Gerät · Aufgabe · Ergebnis · offen.

- **2026-12-15 · Claude Chat (verbundener Ordner auf cachy) · M0.4 begonnen** · `robots.txt`, `X-Robots-Tag` in `vercel.json`, `engines.node` auf `26.x` (Vercel-Vorgabe); Vercel-Projekt `mochipo` angelegt und mit GitHub verbunden, Domain `mochipo.tavra.de` verifiziert, Vorschauen geschützt · offen: Firewall (Philipp, Dashboard), erstes Deployment und Live-Prüfung
- **2026-12-15 · Claude Chat (verbundener Ordner auf cachy) · M0.3 erledigt** · i18n-System mit Typprüfung von Schlüsseln und Parametern, Mehrzahl, `fmt`, Sprach-Signal; `check:i18n` in `npm run check`; App nutzt `t()` für Titel und Szenen-Label; 19 Tests grün, Build grün · offen: Push durch Philipp, dann M0.4
- **2026-12-15 · Claude Chat (claude.ai) · M0.2 erledigt** · Grundgerüst angelegt, `npm run check` und `npm run build` grün, Darstellung mobil und Desktop per Screenshot geprüft (Szene 9:16) · offen: M0.3
- **2026-12-15 · Claude Chat (claude.ai) · Entscheidungen zum Stack** · Preact + Signals, npm, Biome entschieden; nur Claude arbeitet am Projekt, nie parallel → `CLAUDE.md` ist die einzige Regeldatei, `AGENTS.md` entfernt · offen: M0.6, M0.7
- **2026-12-15 · Claude Chat (claude.ai) · M0.1 abgeschlossen** · Repository öffentlich angelegt (Philipp), erster Commit gepusht · offen: Framework-, Paketmanager- und Linter-Entscheidung für M0.2
- **2026-12-15 · Claude Chat (claude.ai) · Planung + M0.1** · Idee, Design-Runden 1–2, Blender-Testrender 01–04, Name Mochipo, Konzept, Entscheidungen und ausführliche Roadmap erarbeitet; `CLAUDE.md`, `README.md` und `docs/` geschrieben · offen: Repository anlegen und pushen
