# src/scene – Szene

Was man von Mochipo sieht und hört. Hintergründe sind Bilder im Dokument, darüber liegt eine durchsichtige Zeichenfläche mit WebGL 2: Schatten, Mochipo als Ebenen aus Blender (verformte Gitter, starre Bilder, Augen, gezeichneter Mund), was auf dem Körper liegt, Effekte und Gegenstände. Animationen und Ausdrücke sind Daten.

| Datei | Inhalt |
| --- | --- |
| `Scene.tsx`, `scene.css` | die Szene als Komponente: alle Hintergründe übereinander, Zeichenfläche, Bühne; achtet auf `prefers-reduced-motion` |
| `stage.ts` | Bühne: hält den Zustand, rechnet und zeichnet je Bild, verarbeitet den Finger (Kopf, Bauch, Seite), lädt Figuren bei Bedarf und gibt sie frei, stellt sich nach verlorenem Grafik-Kontext wieder her. Rechnet in festen Schritten je Bild: Raum, Gegenstände, große Momente, dann Mochipo (`update`) und zuletzt das Zeichnen |
| `stage-api.ts` | Schnittstelle der Bühne für die Oberfläche (`Stage`, `StageOptions`, `PropPlacement`, `ScreenPoint`, `Located`); die Methoden sind dort beschrieben. `stage.ts` gibt die Typen weiter |
| `view.ts` | Umrechnungen zwischen Fenster, Welt der Gegenstände und Bild der Figur, Ränder und Himmel der Bühne, Mochipo als Kuppel (rein) |
| `feel.ts` | wie sich Mochipo bewegt und anfühlt: Federn, Raten, Stupse, Wellen, Blick, Blinzeln, Einfälle (reine Daten) |
| `marks.ts` | was auf und unter dem Körper liegt: Schatten mit Schimmer, Schaum, Bissen, Decke, Andenken (rein) |
| `spots.ts` | Flecken auf dem Gelee: Plätze, welcher unter Finger oder Schwamm liegt, wie sie aussehen (rein) |
| `pace.ts` | Takt der Bühne: 30 Bilder je Sekunde in Ruhe, jedes Bild bei einem Anlass (`lively`) (rein) |
| `load.ts` | Laden aus `public/figuren/` (`FIGURES_BASE`): Figuren, Effekt-Bild, Gegenstände; die Bilder der Gegenstände nach Bedarf, ein fehlendes einmal gemeldet |
| `parts.ts` | Teile einer Figur, fertig zum Zeichnen: Gitter und Texturen je Ebene, Ausschnitte der Effekt-Bilder |
| `gl.ts` | WebGL-Hilfen: ein Programm, Umfärben, Kantenglättung für Gezeichnetes |
| `color.ts` | Farbmatrizen (`tintMatrix`, `diagonal`) und kleine Rechnungen mit Farben (rein) |
| `figure.ts` | **Format der Ebenen**: liest und prüft `figur.json` (rein). Beschrieben in `docs/konzept.md` |
| `prop-atlas.ts` | Format von `gegenstaende.json`: Bilder der Gegenstände, ihre Lage darin, Symbole für die Oberfläche (rein) |
| `props.ts` | wie sich Gegenstände bewegen: Schwerkraft, Würfe, Aufprall, Rollen, Mochipo als Kuppel für Bälle, Essen und Nachschub, trudelnde Blüten, aufsteigende Seifenblasen, Fliegende im Bogen (rein) |
| `looks.ts` | Aussehen je Form des Kerns: ihre eigene Figur, die Fassung des Blättchens, Verblassen im Alter (rein) |
| `deform.ts` | Verformung des Körpers, Drehung und Kippeln, Federn, starre Ebenen, Tippfläche (rein) |
| `egg.ts` | das Ei: Kippeln von selbst und beim Antippen, das Baby darin, Splitter und Schale, der Ablauf des Schlüpfens (rein) |
| `moments.ts` | große Momente: Ablauf einer Entwicklung je Art (`evolve`, `bloom`, `age`), Lichtpünktchen, Schein, das Licht des Abschieds (rein). Die Regie dimmt den Raum (`dimmed`) und hält das Licht an (`staged`) |
| `heft.ts` | Gewicht in der Szene: `heftOf` (−1 leicht bis 1 rundlich, stufenlos), Trägheit (`slowness`), Schnaufen (`pants`) (rein) |
| `layout.ts` | Maße der Szene, geteilt mit `scene.css`; Liste der Hintergründe und Farbe des Schattens je Hintergrund |
| `motion.ts` | volle oder ruhige Bewegung (rein) |
| `expression.ts` | Zustand des Kerns → was zu sehen ist: Aussehen (`lookOf`), Stimmung (`moodFor`, `MOOD_RULES`), Bewegungs-Charakter (`characterFor`), Hintergrund zu Ort und Licht, Füllstände für Sauberkeit und Kraft, Ergebnis einer Aktion (`outcomeOf`), Begrüßung zum Zustand (`greetingFor`) (rein) |
| `reactions.ts` | Reaktionen als Daten (`Reaction`): Antworten auf Pflege (`REACTIONS`), Kunststücke (`TRICK_SHOWS`, Dauer aus `clips.ts`), Freuden (`JOYS`, `pickJoy`), Begrüßungen, müde Einfälle, brave Gewohnheiten (rein) |
| `quirks.ts` | Eigenheiten aus den Charakterzügen: Einfälle und Merkmale je Vorliebe (`quirksOf`, `LIKE_ACTS`), Lebenskraft des Seniors (`vigorOf`), wie oft brave Gewohnheiten kommen (`habitChance`) (rein) |
| `math.ts` | Rechen-Helfer der Darstellung: `smoothstep`, `mix`, `smooth` und `catchUp` (sanftes Nachlaufen je Sekunde), `pickOther` (zufällig, nie zweimal dieselbe Stelle) (rein); Begrenzen liegt in `src/core/math.ts` |
| `clips.ts`, `face.ts`, `eyes.ts`, `effects.ts`, `moods.ts`, `character.ts` | Ausdrucks-Baukasten: Animationen, Mund und Augenzustände, Augen auf dem verformten Körper, Effekte, Stimmungen samt ihrem Laut, Bewegungs-Charaktere samt Fingerabdruck (rein) |
| `sounds.ts`, `audio.ts` | Laute als Daten (rein) und Klangerzeugung mit Web Audio. Häufige Laute haben mehrere Fassungen, die sich abwechseln (`CUE_VARIANTS`, `pickOther`). Nie sprechen zwei Laute zugleich: Der zweite entfällt (`talksOver`) |
| `music.ts` | Musik der großen Momente als Daten mit festen Tonhöhen: Aufbau, Höhepunkt, Jubel, Willkommen, Altwerden, Knacken und Klopfen am Ei, das Wiegenlied zum Abschied und die Dinge der Welt (Lichtschalter, Ball am Boden, Rubbeln; `world` in `audio.ts`). Gespielt von einer Spieluhr über einem Klangteppich, erzeugt in `audio.ts` (`music`) (rein) |
| `backdrops/` | Hintergründe als Vektorbilder: Zimmer, Küche, Bad, Wiese, je mit und ohne Licht (`-dark`); erzeugt von `npm run backdrops` (`tools/backdrops.ts`), nicht von Hand ändern |

Die Bilder der Figuren liegen in `public/figuren/` (je Figur ein Ordner, dazu die Effekt-Bilder und die Gegenstände) und entstehen mit `sh blender/figuren.sh`. Gegenstände zeigt die Bühne um `PROP_SCALE` (`layout.ts`) größer als in Blender-Größe.

Regeln: Der Kern kennt keine Darstellung. Den Zustand des Kerns lesen in der Szene nur `expression.ts`, `quirks.ts` und `heft.ts`. Eine Bühne für alle Figuren; eine Figur lädt, sobald sie gezeigt werden soll, und bleibt, bis die Oberfläche sie freigibt. Was sich ohne Zustand der Bühne rechnen lässt, steht in reinen Modulen mit Tests; `stage.ts` hält den Zustand und zeichnet. Zittern, Farben und Maße als Daten, nichts fest im Zeichen-Code.
