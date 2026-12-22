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
| `load.ts` | Laden aus `public/figuren/` (`FIGURES_BASE`): Figuren, Effekt-Bild, Gegenstände; die Bilder der Gegenstände nach Bedarf, ein fehlendes einmal gemeldet |
| `parts.ts` | Teile einer Figur, fertig zum Zeichnen: Gitter und Texturen je Ebene, Ausschnitte der Effekt-Bilder |
| `gl.ts` | WebGL-Hilfen: ein Programm, Umfärben, Kantenglättung für Gezeichnetes |
| `color.ts` | Farbmatrizen (`tintMatrix`, `diagonal`) und kleine Rechnungen mit Farben (rein) |
| `figure.ts` | **Format der Ebenen**: liest und prüft `figur.json` (rein). Beschrieben unten |
| `prop-atlas.ts` | Format von `gegenstaende.json`: Bilder der Gegenstände, ihre Lage darin, Symbole für die Oberfläche (rein) |
| `props.ts` | wie sich Gegenstände bewegen: Schwerkraft, Würfe, Aufprall, Rollen, Mochipo als Kuppel für Bälle, Essen und Nachschub, trudelnde Blüten, aufsteigende Seifenblasen, Fliegende im Bogen, Büsche beim Tauschen (`slideTo`) (rein) |
| `looks.ts` | Aussehen je Form des Kerns: ihre eigene Figur, die Fassung des Blättchens, Verblassen im Alter (rein) |
| `deform.ts` | Verformung des Körpers, Drehung und Kippeln, Federn, starre Ebenen, Tippfläche (rein) |
| `egg.ts` | das Ei: Kippeln von selbst und beim Antippen, das Baby darin, Splitter und Schale, der Ablauf des Schlüpfens (rein) |
| `moments.ts` | große Momente: Ablauf einer Entwicklung je Art (`evolve`, `bloom`, `age`), Lichtpünktchen, Schein, das Licht des Abschieds (rein). Die Regie dimmt den Raum (`dimmed`) und hält das Licht an (`staged`) |
| `heft.ts` | Gewicht in der Szene: `heftOf` (−1 leicht bis 1 rundlich, stufenlos), Trägheit (`slowness`), Schnaufen (`pants`) (rein) |
| `layout.ts` | Maße der Szene, geteilt mit `scene.css`; Liste der Hintergründe und Farbe des Schattens je Hintergrund |
| `sky.ts` | Himmel der Wiese nach Uhrzeit und Monat (rein) |
| `motion.ts` | volle oder ruhige Bewegung (rein) |
| `expression.ts` | Zustand des Kerns → was zu sehen ist: Aussehen (`lookOf`), Stimmung (`moodFor`, `MOOD_RULES`), Bewegungs-Charakter (`characterFor`), Hintergrund zu Ort und Licht, Füllstände für Sauberkeit und Kraft, Ergebnis einer Aktion (`outcomeOf`), Begrüßung zum Zustand (`greetingFor`) (rein) |
| `reactions.ts` | Reaktionen als Daten (`Reaction`): Antworten auf Pflege (`REACTIONS`), Kunststücke (`TRICK_SHOWS`, Dauer aus `clips.ts`), Freuden (`JOYS`, `pickJoy`), Begrüßungen, müde Einfälle, brave Gewohnheiten (rein) |
| `quirks.ts` | Eigenheiten aus den Charakterzügen: Einfälle und Merkmale je Vorliebe (`quirksOf`, `LIKE_ACTS`), Lebenskraft des Seniors (`vigorOf`), wie oft brave Gewohnheiten kommen (`habitChance`) (rein) |
| `math.ts` | Rechen-Helfer der Darstellung: `smoothstep`, `mix`, `smooth` und `catchUp` (sanftes Nachlaufen je Sekunde), `pickOther` (zufällig, nie zweimal dieselbe Stelle) (rein); Begrenzen liegt in `src/core/math.ts` |
| `clips.ts`, `face.ts`, `eyes.ts`, `effects.ts`, `moods.ts`, `character.ts` | Ausdrucks-Baukasten: Animationen, Mund und Augenzustände, Augen auf dem verformten Körper, Effekte, Stimmungen samt ihrem Laut, Bewegungs-Charaktere samt Fingerabdruck (rein) |
| `sounds.ts`, `audio.ts` | Laute als Daten (rein) und Klangerzeugung mit Web Audio. Häufige Laute haben mehrere Fassungen, die sich abwechseln (`CUE_VARIANTS`, `pickOther`). Nie sprechen zwei Laute zugleich: Der zweite entfällt (`talksOver`) |
| `music.ts` | Musik der großen Momente als Daten mit festen Tonhöhen: Aufbau, Höhepunkt, Jubel, Willkommen, Altwerden, Knacken und Klopfen am Ei, das Wiegenlied zum Abschied und die Dinge der Welt (Lichtschalter, Ball am Boden, Rubbeln; `world` in `audio.ts`). Gespielt von einer Spieluhr über einem Klangteppich, erzeugt in `audio.ts` (`music`) (rein) |
| `backdrops/` | Hintergründe als Vektorbilder: Zimmer, Küche, Bad, Wiese, je mit und ohne Licht (`-dark`), die Wiese auch mit Morgenrot und Abendrot (`-dawn`, `-dusk`); erzeugt von `npm run backdrops` (`tools/backdrops.ts`), nicht von Hand ändern |

Die Bilder der Figuren liegen in `public/figuren/` (je Figur ein Ordner, dazu die Effekt-Bilder und die Gegenstände) und entstehen mit `sh blender/figuren.sh`. Gegenstände zeigt die Bühne um `PROP_SCALE` (`layout.ts`) größer als in Blender-Größe, einzelne noch einmal mehr (`PROP_EXTRA`, der Busch).

Regeln: Der Kern kennt keine Darstellung. Den Zustand des Kerns lesen in der Szene nur `expression.ts`, `quirks.ts` und `heft.ts`. Eine Bühne für alle Figuren; eine Figur lädt, sobald sie gezeigt werden soll, und bleibt, bis die Oberfläche sie freigibt. Was sich ohne Zustand der Bühne rechnen lässt, steht in reinen Modulen mit Tests; `stage.ts` hält den Zustand und zeichnet. Zittern, Farben und Maße als Daten, nichts fest im Zeichen-Code.

Die Bühne (`stage.ts`) hat selbst keine Tests; ihre reinen Teile sind herausgezogen und getestet. Je Bild entstehen einige kleine Arrays (Mund, Wellen); erst ansehen, wenn ein Handy ruckelt. Die Shader rechnen mit `highp`; mit geringerer Genauigkeit zeichnete Android falsch – nicht absenken.

## Format der Ebenen

Blender liefert je Form Standbilder mit 1.024 px und Transparenz: Körper (mit Kontur, Merkmalen und Blasen), Gesicht (Bäckchen), Augen je Zustand, Glanzpunkte, das Blättchen in seinen Fassungen. Dazu ein JSON mit den Ankerpunkten. Der Browser legt ein Gitter über den Körper und verformt es mit WebGL 2; die Augen sitzen an ihren Ankerpunkten und verzerren sich nur zum Teil mit. Animationen sind Daten (Stützpunkte je Größe, Federn für das Nachwabbeln) und gelten für jede Form.

Je Figur ein Ordner unter `public/figuren/<id>/` mit `figur.json` und den Bildern. Gelesen und geprüft von `figure.ts`; die Grafik-Pipeline (`blender/figuren.sh`) liefert genau dieses Format. Alle Koordinaten sind Bildkoordinaten der Figur: 0 bis 1, Ursprung unten links. Ein Umriss ist `[links, unten, rechts, oben]`.

```json
{
	"version": 1,
	"id": "baby",
	"body": [0.286, 0.159, 0.714, 0.528],
	"line": [173, 111, 139],
	"preview": "vorschau.7b334b8f.webp",
	"layers": [
		{ "id": "body", "kind": "grid", "image": "body.d51ea977.webp", "box": [0.275, 0.148, 0.725, 0.539] },
		{ "id": "face", "kind": "grid", "image": "face.6d366086.webp", "box": [0.352, 0.210, 0.648, 0.257] },
		{ "id": "mouth", "kind": "mouth", "box": [0.476, 0.216, 0.524, 0.232] },
		{ "id": "eyes", "kind": "eyes", "image": "eyes.28cd9a9f.webp",
			"states": [{ "id": "open", "blinks": true, "outlines": [[0.390, 0.225, 0.476, 0.322], [0.524, 0.225, 0.610, 0.322]] },
				{ "id": "happy" }, { "id": "closed" }, { "id": "spiral" }, { "id": "wet", "blinks": true, "outlines": […] }, { "id": "squint" }],
			"region": […], "boxes": […], "centers": […],
			"glints": { "image": "glints.….webp", "states": ["open", "wet"] } },
		{ "id": "sprout", "kind": "choice", "options": [{ "id": "keim", "image": "….webp", "box": […] }] }
	],
	"anchors": { "top": […], "crown": […], "tear": […], "tear-right": […], "brow": […], "cheek-left": […], "cheek-right": […] }
}
```

| Feld | Bedeutung |
| --- | --- |
| `version` | Nummer des Formats. Eine fremde Nummer wird abgelehnt |
| `id` | stabiler Name der Figur |
| `body` | Umriss des Körpers in Ruhe: Darauf beziehen sich Verformung, Größe, Schatten und Stimme |
| `line` | Farbe der Kontur (0 bis 255); in ihr wird der Mund gezeichnet |
| `preview` | Dateiname eines kleinen Bilds der ganzen Figur für Galerie und Status; die Szene liest es nicht (nicht beim Ei) |
| `layers` | Ebenen in Zeichenreihenfolge. Jede hat eine stabile `id` und eine Art `kind` |
| `anchors` | benannte Punkte für Effekte, starre Ebenen und Anhängsel: `top` (Scheitel des Körpers), `crown` (über dem höchsten Blättchen; Herzen, Sterne, Schlaf-Bläschen), `tear` und `tear-right` (Augenwinkel), `brow` (Stirn über dem rechten Auge; Schweiß), `cheek-left` und `cheek-right` (Bäckchen; Andenken). Das Ei hat `top` und `crack` |

Arten von Ebenen:

| `kind` | Angaben | Verhalten |
| --- | --- | --- |
| `grid` | `image`, `box` | Bild, das mit dem Körper verformt wird. `box` ist der Ausschnitt der Figur, den das Bild zeigt; das Gitter liegt über diesem Ausschnitt, nicht über dem ganzen Bild |
| `rigid` | `image`, `box`, `anchor` | Bild, das Form und Größe behält (Hut). Es wandert mit seinem Ankerpunkt und neigt sich mit dem Körper |
| `eyes` | `image`, `states`, `region`, `boxes`, `centers`, optional `glints` | Das Bild zeigt je Zeile einen Zustand, jede Zeile den Ausschnitt `region`. Je Auge ein Teil davon und eine Mitte. Ein Zustand mit `blinks: true` hat ein Lid: Er blinzelt und fällt zu; das Lid deckt das Auge von oben ab und fällt über den Umriss `outlines` (je Auge, sonst der Ausschnitt des Auges), mit einem Strich in der Konturfarbe. Die übrigen Zustände werden beim Wechsel gestaucht. `glints`: die Glanzpunkte als eigenes Bild mit denselben Ausschnitten, eine Zeile je genanntem Zustand; sie verzerren nicht mit und verschwinden unter dem Lid. Kennt die Figur einen Zustand nicht, gilt der erste |
| `mouth` | `box` | Umriss des Ruhemundes; gezeichnet wird im Browser |
| `choice` | `options`: je Fassung `id`, `image`, `box` | Mehrere Fassungen einer Ebene, gezeigt wird genau eine, verformt wie `grid`: das Blättchen (Baby `keim`, Kind `leaves`, Jugend `bud`, Erwachsene `bud`, `bloom`, `seed`), beim Ei Inhalt, Risse und Licht. Welche, sagt das Aussehen der Form; ohne Wahl oder bei einer unbekannten Fassung gilt die erste, mit `none` keine |

Regeln:

- **Augen und Mund sind Einträge in der Reihenfolge** wie jede andere Ebene – so kann etwas davor liegen (Brille, Hutkrempe). **Beide dürfen fehlen** (Ei).
- **Unbekannte Arten werden übersprungen, unbekannte Felder überlesen.** Solche Ergänzungen erhöhen die Version nicht. Nur was eine ältere App falsch zeichnen ließe, bekommt eine neue Nummer.
- **Bilder tragen ihre Prüfsumme im Namen** (`body.d51ea977.webp`, die ersten acht Stellen von SHA-256) und liegen neben der Beschreibung; `image` ist ein Dateiname, kein Pfad. `figur.json` selbst hat einen festen Namen. So passen Bild und Beschreibung nach einem Update zusammen, und Bilder dürfen dauerhaft im Cache bleiben.
- **Jedes Bild ist zugeschnitten** auf das, was es zeigt, mit vier Pixeln durchsichtigem Rand.
- **Ein Skin tauscht Bilder, ein Accessoire ist eine weitere Ebene.** Die IDs der Ebenen bleiben.
- Die Effekt-Bilder gelten für alle Figuren: `public/figuren/effekte.json` nennt das Bild und die Reihenfolge der Spalten. Die Gegenstände stehen in `public/figuren/gegenstaende.json` (vier Bilder nach Anlass, dazu kleine Symbole für die Oberfläche); auch die Andenken sind Gegenstände (`keep-*`), die die Bühne an die Wangen und den Kopf hängt.

Welche Form des Kerns welche Figur zeigt und welche Fassung des Blättchens, steht nicht im Format, sondern in `src/scene/looks.ts`. Jede Form hat ihre eigene Figur, der Ordner heißt wie die Form; die Reifeform zeigt die Blüte, Senioren die Pusteblume und blassen im Browser ab. Das Ei hat eine Figur ohne Augen und Mund (Baby darin schlafend, wach oder drückend, Schale, Risse in drei Stufen, Licht).
