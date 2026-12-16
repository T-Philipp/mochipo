# tools – Hilfsskripte

TypeScript-Skripte für die Entwicklung: Lebenslauf-Simulator (M1.11), Ebenen-Packer (M3.6), Doku-Wächter (M0.5).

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

Nach jeder Änderung an `src/core/balance.ts` oder an den Regeln: `npm run lifesim` und den Unterschied in `docs/balancing.md` ansehen. Der Bericht ist reproduzierbar; ändert er sich ohne Regeländerung, hat sich ein Bot geändert.
