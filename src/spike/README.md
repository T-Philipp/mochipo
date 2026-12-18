# src/spike – Werkbank (Entwickler-Werkzeug)

Erreichbar über `/?durchstich`. Seit M2.3 läuft die Werkbank auf der Szene des Spiels (`src/scene/`) und hat keinen eigenen Zeichen-Code mehr. Sie bleibt als Entwickler-Werkzeug (Philipp, 2026-12-16) und entfällt in M4.3 (bis 2026-12-18 M2.16) „Großes Aufräumen vor der Testwoche“ (Philipp, 2026-12-18).

| Datei | Inhalt |
| --- | --- |
| `Spike.tsx`, `state.ts`, `spike.css` | Bedienleiste: Stimmungen, Charaktere, Figur, Hintergrund, Klang; ein Link zum Spiel im Zeitraffer (`/?zeitraffer`) |

Das Spiel der Werkbank (Entwurf des Hauptbildschirms, Kern-Werte, Sprung zur nächsten Stufe) ist am 2026-12-17 entfernt: Das echte Spiel unter `/?zeitraffer` ersetzt es (Philipp: „zeitraffer reicht“). Symbole und Spieluhr liegen seit M2.4 in `src/ui/`.
