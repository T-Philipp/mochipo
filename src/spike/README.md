# src/spike – Werkbank (Entwickler-Werkzeug)

Erreichbar über `/?durchstich`. Seit M2.3 läuft die Werkbank auf der Szene des Spiels (`src/scene/`) und hat keinen eigenen Zeichen-Code mehr. Sie bleibt, bis das Spiel ihre Teile ersetzt hat (M2.4 bis M2.10), und entfällt spätestens vor M2.12 (Entscheidung vom 2026-12-16).

| Datei | Inhalt |
| --- | --- |
| `Spike.tsx`, `state.ts`, `spike.css` | Bedienleiste: Stimmungen, Charaktere, Figur, Hintergrund, Klang |
| `Game.tsx`, `icons.tsx`, `game.css` | Entwurf des Hauptbildschirms am echten Kern |
| `Inspector.tsx` | Kern-Werte: Zeitraffer, Sprung, Pause, neues Ei, alle Aktionen, alle Werte |
| `life.ts` | ein Leben am echten Kern: Tier, Log und Snapshot in der Seite, `simulate` bis jetzt |
| `clock.ts` | Uhr der Werkbank mit Zeitraffer und Sprung (rein) |
| `keeper.ts` | Grundpflege für den Sprung zur nächsten Stufe (rein) |
