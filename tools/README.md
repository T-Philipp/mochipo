# tools – Hilfsskripte

TypeScript-Skripte für die Entwicklung, ausgeführt direkt mit Node 26 (`node tools/…ts`); Importe untereinander nennen deshalb die Endung `.ts`. Die Ebenen der Figuren packt `blender/figuren.sh`, nicht dieser Ordner.

| Datei | Inhalt |
| --- | --- |
| `doc-guard.ts`, `doc-guard-rule.ts` | Doku-Wächter (Kommando und reine Regel): Wer `src/`, `blender/` oder `tools/` ändert, muss `docs/stand.md` mitändern. Läuft als Git-Hook (`.githooks/pre-commit`, `--staged`) und in der CI (`--range`). Von Hand: `npm run check:docs` prüft den letzten Commit; das Skript gehört nicht zu `npm run check` |
| `check-i18n.ts`, `i18n-scan.ts` | `npm run check:i18n` (Kommando und reine Suche): findet sichtbaren Text direkt im JSX, gelesen mit dem Parser aus Vite (Regeln in `src/i18n/README.md`) |
| `setup.ts` | läuft nach `npm install` (`prepare`): richtet den Git-Hook ein (`git config core.hooksPath .githooks`) und lädt Playwright-Chromium, in CI und auf Vercel übersprungen |
| `lifesim.ts`, `lifesim/` | Lebenslauf-Simulator, siehe unten |
| `backdrops.ts` | `npm run backdrops`: schreibt die zehn Hintergründe nach `src/scene/backdrops/` und die Farben jenseits der Bilder in `src/scene/scene.css`. Die Bilder nie von Hand ändern; der Test `backdrops.test.ts` vergleicht sie mit dem Generator |

Tests: `npx vitest run tools`.

## Lebenslauf-Simulator

```bash
npm run lifesim                 # 100 Startwerte je Profil, schreibt docs/balancing.md (rund 25 s)
npm run lifesim -- --seeds 20   # schneller
npm run lifesim -- --stdout     # nur ausgeben
```

- `lifesim.ts` – Kommando. Der Kern importiert ohne Dateiendung (für Vite); Node 26 führt TypeScript selbst aus und bekommt die Endung über einen Auflöse-Hook (`registerHooks`) ergänzt. Die Leben sind voneinander unabhängig und laufen auf bis zu acht Kernen (`worker_threads`); der Bericht hängt nicht davon ab, wer was gerechnet hat. Keine zusätzliche Abhängigkeit.
- `lifesim/profiles.ts` – Spieler-Profile (Besuchszeiten, Ausfälle, Gewinnquote, Snacks, Erziehung, Pause, Spiele je Besuch, Ball nebenbei, Streicheln) und der Zufall der Bots. Annahmen über Spieler, keine Spielregeln. Drei Arten: Alltagsprofile (so könnten echte Spieler vorbeischauen), Spielstile (einseitige Bots wie Kuschler, Nascher, Streng) und Geschwister (der Alltag des Schulkinds mit einem anderen Liebling). Die Spielstile weisen nach, dass jede Form erreichbar ist; der Bericht nennt Formen, die kein Bot erreicht.
- `lifesim/bot.ts` – was ein Bot bei einem Besuch als Nächstes tut. Er merkt sich dabei den Besuch und würfelt mit dem Zufall seines Profils.
- `lifesim/life.ts` – ein ganzes Leben: Besuche, Log, `simulate`, Auswertung über die Ereignisse des Kerns.
- `lifesim/variety.ts` – Vielfalt: Kinder mit festem Geschmack und fester Erziehung ziehen viele Eier groß; gemessen wird, wie oft zwei gleich ausfallen und was die Erziehung ändert.
- `lifesim/report.ts` – Tabellen in Markdown.
- `lifesim/lifesim.test.ts`, `lifesim/variety.test.ts` – Tests für Bots, Leben, Bericht und Vielfalt.

Die Bots kennen nur Aktionen des Kerns. Womit sie spielen, wählen sie aus dem Katalog der Beschäftigungen: Spiele, Spielzeug samt Ball, Übungen, je nach Liebling öfter das, was darauf einzahlt. Jedes Ding zählt gleich, die Turnmatte ist eins; die meisten Profile tippen je Besuch auch bei voller Laune den Ball an (`tosses`) und streicheln ein paarmal (`pats`). Das Gericht einer Mahlzeit wählen sie zufällig. Was die App ohne Kern bietet (Wünsche, Einfälle, Fundstücke), tun sie nicht.

Nach jeder Änderung an `src/core/balance.ts` oder an den Regeln: `npm run lifesim` und den Unterschied in `docs/balancing.md` ansehen. Der Bericht ist reproduzierbar; ändert er sich ohne Regeländerung, hat sich ein Bot geändert.
