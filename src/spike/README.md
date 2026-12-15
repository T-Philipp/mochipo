# src/spike – Werkbank für Grafik und Ausdruck (M0.8, M0.6)

Prototyp, erreichbar über `/?durchstich`. Hier wird der Grafikweg erprobt, der am 2026-12-15 entschieden wurde: Blender liefert Standbild-Ebenen, der Browser verformt sie mit WebGL 2.

| Datei | Inhalt |
| --- | --- |
| `deform.ts` | Verformung des Körpers und Federn für das Nachwabbeln (rein) |
| `clips.ts` | Haltungen als Daten: Stützpunkte je Größe (rein) |
| `face.ts` | Augenzustände und der gezeichnete Mund (rein) |
| `effects.ts` | Effekt-Elemente als zeitgesteuerte Teilchen (rein) |
| `moods.ts` | Stimmungen als Kombination aus Haltung, Augen, Mund und Effekten (rein) |
| `character.ts` | Beispiel-Charaktere und Bewegungs-Fingerabdruck (rein) |
| `sounds.ts` | Laute als Daten, Stimme aus Größe und Charakter, Mundbewegung zum Ton (rein) |
| `audio.ts` | Klangerzeugung mit Web Audio, ohne Tondateien |
| `figure.ts` | Entwurf des Ebenen-Formats: liest und prüft `figur.json` (rein) |
| `mock.ts` | Attrappe hinter dem UI-Entwurf: winziger Spielzustand mit schnellem Zeitablauf (rein, nicht der Spielkern) |
| `Game.tsx`, `icons.tsx`, `game.css` | Entwurf des Hauptbildschirms |
| `gl.ts` | WebGL-Hilfen |
| `stage.ts` | Bühne: lädt die Bilder, rechnet und zeichnet je Bild, verarbeitet den Finger |
| `Spike.tsx`, `state.ts`, `spike.css` | Bedienleiste |

Hintergründe liegen als Vektorbilder in `public/durchstich/hintergruende/`. Die Bilder der Figuren liegen in `public/durchstich/` (je Form ein Ordner unter `figuren/`) und entstehen mit `sh blender/durchstich.sh`. In M2.3 wandert das Brauchbare nach `src/scene/`, der Ordner entfällt.
