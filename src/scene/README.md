# src/scene – Szene

Was man von Mochipo sieht und hört (M2.3). Hintergründe sind Bilder im Dokument, darüber liegt eine durchsichtige Zeichenfläche mit WebGL 2: Schatten, Mochipo als Ebenen aus Blender (verformte Gitter, starre Bilder, Augen, gezeichneter Mund) und Effekt-Elemente. Animationen und Ausdrücke sind Daten. Spiel und Werkbank nutzen dieselbe Szene.

| Datei | Inhalt |
| --- | --- |
| `Scene.tsx`, `scene.css` | die Szene als Komponente: alle Hintergründe übereinander, Zeichenfläche, Bühne; achtet auf `prefers-reduced-motion` |
| `stage.ts` | Bühne: lädt Figuren und gibt sie seit M3.21 wieder frei (`keepFigures`), rechnet und zeichnet je Bild, verarbeitet den Finger (Kopf, Bauch, Seite), stellt sich nach verlorenem Grafik-Kontext wieder her. Seit M2.4: `locate` (Mund und Körper auf dem Bildschirm), `watch` (schaut auf Herangetragenes, öffnet den Mund), `attend` (mehr Einfälle). Seit M2.6: `moveTo`, `standing`, `reach`, `sceneX` (Mochipo hüpft zur Seite). Seit M2.7 (c): `fadeAway` (Abschied: aufhellen, als Licht aufsteigen) und `restore`. Seit M2.15: `setSpots` (Flecken auf dem Gelee), `placeAt` und `setHidden` (Verstecken) |
| `gl.ts` | WebGL-Hilfen: ein Programm, Umfärben, Kantenglättung für Gezeichnetes |
| `figure.ts` | **Format der Ebenen**: liest und prüft `figur.json` (rein). Beschrieben in `docs/konzept.md` |
| `looks.ts` | Aussehen je Form des Kerns: ihre eigene Figur, die Fassung des Blättchens (Blüte, Pusteblume), Verblassen im Alter (rein) |
| `expression.ts` | Zustand des Kerns → was zu sehen ist (`viewOf`, `MOOD_RULES`, Hintergrund zu Ort und Licht, Füllstände für Sauberkeit und Kraft), Reaktionen auf Aktionen, Begrüßungen und Freuden (rein) |
| `layout.ts` | Maße der Szene, geteilt mit `scene.css`; Liste der Hintergründe |
| `deform.ts` | Verformung des Körpers, Federn, starre Ebenen (rein); seit M2.17 auch Drehung um die Körpermitte (`spin`, in Umdrehungen) |
| `props.ts` | Gegenstände (M2.4): Format von `gegenstaende.json` (seit M3.21 vier Bilder nach Anlass, die Bühne lädt sie bei Bedarf), Schwerkraft, Würfe, Aufprall, Rollen, Mochipo als Kuppel für Bälle, Essen und Nachschub, trudelnde Blüten (M2.6), aufsteigende Seifenblasen (M2.15) und Fliegende (`flyer`, M2.17: Vogel und Schmetterling schweben ohne Schwerkraft und fliegen mit `glideTo` im Bogen) (rein). Gezeichnet und mit ihren Knöpfen verbunden in `stage.ts` (`setProps`, `bindProp`, `holdProp`, `launchProp`, `nudgeProp`, `consumeProp`, `propAt`, seit M2.17 `propTop` und `flyProp`; Fliegende haben ein eigenes Bild im Flug und Flügelschlag, `flying` und `flap` in `PropPlacement`); bei Licht aus dunkeln sie ab (`setDark`), im großen Moment dimmen sie mit dem Raum (`setDimmed`, M3.20), Mochipo nicht. Seit M2.7: `trueSize` (ohne Vergrößerung, die Schalenhälften) und `seat`; seit M3.19 lässt `hatch()` das Ei groß schlüpfen und `transform()` spielt die große Entwicklung (Aufhellen über `brighten` in `gl.ts`, Tausch auf dem Höhepunkt), siehe `egg.ts` und `moments.ts` |
| `clips.ts`, `face.ts`, `eyes.ts`, `effects.ts`, `moods.ts`, `character.ts` | Ausdrucks-Baukasten: Haltungen, Mund, Augen, Effekte, Stimmungen, Charaktere (rein) |
| `motion.ts` | volle oder ruhige Bewegung (rein) |
| `egg.ts` | Das Ei (M3.19): Kippeln von selbst und beim Antippen, das Baby darin (schläft, schaut, drückt), Splitter bei einem neuen Riss, der Ablauf des Schlüpfens (`hatchFrame`, `HATCH`, `HATCHED_STEPS`) (rein). Die Bühne setzt es um; die Verformung kippelt über `rock` in `deform.ts` |
| `moments.ts` | Große Momente (M3.19, CC): Ablauf einer Entwicklung mit Ankündigung, Aufbau, Höhepunkt und Enthüllung je Art (`evolve`, `bloom`, `age`), die Lichtpünktchen (`moteAt`) (rein). Die Regie dimmt den Raum (`dimmed`) und hält das Licht an (`staged`) |
| `heft.ts` | Gewicht in der Szene (M2.18): `heftOf` (−1 leicht bis 1 rundlich, stufenlos), Trägheit (`slowness`), Schnaufen (`pants`); die Bühne nimmt es über `setHeft`, die Verformung als `girth` (rein) |
| `sounds.ts`, `audio.ts` | Laute als Daten und Klangerzeugung mit Web Audio. Häufige Laute haben mehrere Fassungen, die sich abwechseln (`CUE_VARIANTS`, `pickVariant`; M4.1). Nie sprechen zwei Laute zugleich: Der zweite entfällt (`talksOver`) |
| `music.ts` | Musik der großen Momente (M3.19, CC4) als Daten mit festen Tonhöhen: Aufbau, Höhepunkt, Jubel, Willkommen, Altwerden, Knacken und Klopfen am Ei, seit M4.1 das Wiegenlied zum Abschied und die Dinge der Welt (Lichtschalter, Ball am Boden, Rubbeln; `world` in `audio.ts`); drei Fassungen (Glocken, Spieluhr, Harfe), erzeugt in `audio.ts` (`music`, `renderMusic`) (rein) |
| `backdrops/` | Hintergründe als Vektorbilder: Zimmer, Küche, Bad, Wiese, je mit und ohne Licht (`-dark`); seit M3.20 erzeugt von `npm run backdrops` (`tools/backdrops.ts`), nicht von Hand ändern |

Die Bilder der Figuren liegen in `public/figuren/` (je Figur ein Ordner, dazu die Effekt-Bilder und die Gegenstände) und entstehen mit `sh blender/durchstich.sh`. Gegenstände zeigt die Bühne um `PROP_SCALE` (`layout.ts`) größer als in Blender-Größe.

Regeln: Der Kern kennt keine Darstellung – der einzige Weg vom Kern in die Szene ist `expression.ts`. Eine Bühne für alle Figuren; eine Figur lädt, sobald sie gezeigt werden soll, und was geladen ist, bleibt geladen. Zittern, Farben und Maße als Daten, nichts fest im Zeichen-Code.
