# tools – Hilfsskripte

TypeScript-Skripte für die Entwicklung, ausgeführt direkt mit Node 26 (`node tools/…ts`). Die Ebenen packt `blender/durchstich.sh` (ein eigener Ebenen-Packer, früher M3.6, ist bei der Neuordnung am 2026-12-18 entfallen).

| Datei | Inhalt |
| --- | --- |
| `doc-guard.ts`, `doc-guard-rule.ts` | Doku-Wächter (M0.5): Wer `src/`, `blender/` oder `tools/` ändert, muss `docs/stand.md` mitändern. Läuft als Git-Hook (`.githooks/pre-commit`, `--staged`), in der CI (`--range`) und als `npm run check:docs` (letzter Commit) |
| `check-i18n.ts`, `i18n-scan.ts` | `npm run check:i18n`: findet sichtbaren Text direkt im JSX, gelesen mit dem Parser aus Vite (`docs/i18n.md`) |
| `setup.ts` | läuft nach `npm install` (`prepare`): richtet den Git-Hook ein und lädt Playwright-Chromium, in CI und auf Vercel übersprungen |
| `lifesim.ts`, `lifesim/` | Lebenslauf-Simulator (M1.11), siehe unten |
| `backdrops.ts` | `npm run backdrops` (M3.20): schreibt die acht Hintergründe nach `src/scene/backdrops/` und die Farben jenseits der Bilder in `src/scene/scene.css`. Die Bilder nie von Hand ändern; der Test `backdrops.test.ts` vergleicht sie mit dem Generator |

Tests: `npx vitest run tools`.

## Lebenslauf-Simulator (M1.11)

```bash
npm run lifesim                 # 100 Startwerte je Profil, schreibt docs/balancing.md (rund 40 s)
npm run lifesim -- --seeds 20   # schneller
npm run lifesim -- --stdout     # nur ausgeben
```

- `lifesim.ts` – Kommando. Der Kern importiert ohne Dateiendung (für Vite); Node 26 führt TypeScript selbst aus und bekommt die Endung über einen Auflöse-Hook (`registerHooks`) ergänzt. Keine zusätzliche Abhängigkeit.
- `lifesim/profiles.ts` – Spieler-Profile (Besuchszeiten, Ausfälle, Gewinnquote, Snacks, Erziehung, Pause, Spiele je Besuch, Streicheln) und der Zufall der Bots. Annahmen über Spieler, keine Spielregeln. Zwei Arten: Alltagsprofile (so könnten echte Spieler vorbeischauen) und Spielstile (einseitige Bots wie Kuschler, Nascher, Streng). Die Spielstile weisen nach, dass jede Form erreichbar ist; der Bericht nennt Formen, die kein Bot erreicht.
- `lifesim/bot.ts` – was ein Bot bei einem Besuch als Nächstes tut. Reine Funktion.
- `lifesim/life.ts` – ein ganzes Leben: Besuche, Log, `simulate`, Auswertung über die Ereignisse des Kerns.
- `lifesim/report.ts` – Tabellen in Markdown.
- `lifesim/lifesim.test.ts` – Tests für Bots, Leben und Bericht.

Die Bots kennen nur Aktionen des Kerns. Was die App ohne Kern bietet (Wünsche, Einfälle, Essen, Fundstücke) und das Ballspielen (`toy`) spielen sie nicht; Verstecken und Seifenblasen sind für den Kern ein Spiel (`play`) wie „Blüten fangen“.

Nach jeder Änderung an `src/core/balance.ts` oder an den Regeln: `npm run lifesim` und den Unterschied in `docs/balancing.md` ansehen. Der Bericht ist reproduzierbar; ändert er sich ohne Regeländerung, hat sich ein Bot geändert.
