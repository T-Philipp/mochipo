# blender – Grafik-Pipeline

Python-Skripte für Blender 5.3 (auf dem Arbeits-Mac und auf CachyOS, dort aus dem Arch-Paket `blender`). Ablauf siehe `docs/konzept.md`, Abschnitt Look und Blender-Pipeline.

## Aufbau (seit M3.1, 2026-12-18)

| Datei | Inhalt |
| --- | --- |
| `base.py` | Grundfigur und Look von Testrender 04: Szene „Mochi“, Körper, Augen, Bäckchen, Mund, Blasen im Gelee, Materialien, Licht, Kamera, Welt, Render-Einstellungen, Freestyle-Kontur. Stellgrößen über `FORM` (siehe `DEFAULTS`); ohne `FORM` genau Testrender 04. Früher `entwurf_testrender04.py` |
| `formen.py` | alle Formen als Daten (`FORMS`, auch das Baby) und ihr Aufbau auf `base.py` samt Merkmalen und Blättchen (`build`), ohne zu rendern |
| `ebenen.py` | Helfer für die Ebenen: rendern, sichtbaren Ausschnitt finden, Umriss im Bild messen, Kurven; Maße (`SIZE`, `PAD`) |
| `ei.py` | Bauplan des Eis (Eiform, Tupfen, Risse, Bruchlinie, Schalenhälften) als Bibliothek; bis M3.19 `entwurf_ei.py` mit Varianten zum Vergleich |
| `durchstich.py` | Einstieg: rendert die Formen und das Ei in Ebenen samt `figur.json`, dann `gegenstaende.py` |
| `gegenstaende.py` | Effekt-Elemente und Gegenstände, einmal für alle Formen, samt `effekte.json` und `gegenstaende.json` |
| `entwurf_formen.py` | Entwürfe der Formen zum Ansehen (ganze Bilder, keine Ebenen) |
| `durchstich.sh` | ruft `durchstich.py` auf, wandelt nach WebP, schneidet zu, legt alles nach `public/figuren/` |
| `icon.py`, `icon.sh` | Favicon und App-Icons (BX, 2026-12-18): Grundfigur mit deckendem Gelee und weißem Saum, `icon.sh` legt alle Größen nach `public/icons/` (rund 10 s) |

Blender rendert nicht bitgleich: Schon zwei Läufe desselben Codes sind in keinem Bild bitgleich, rund ein Viertel weicht merklich ab (Ränder von Tupfen, selten ein Aussetzer der Kontur). Wer die Pipeline umbaut, vergleicht deshalb mit zwei Läufen von vorher und mit den JSON-Dateien, die gleich bleiben müssen. So geprüft beim Aufteilen in M3.1.

```bash
blender -b --python-exit-code 1 -P blender/base.py -- /pfad/testrender04.png   # Testrender 04 nachbauen
```

## Werkbank für Grafik und Ausdruck (M0.8, M0.6)

`durchstich.py` rendert alle Formen aus `formen.py` in Ebenen (seit M3.12 alle 15, vorher zwei Platzhalter). Je Form entstehen:

- Ebenen mit 1.024 px: Körper samt den Merkmalen darauf, Gesicht (Bäckchen), bei Bedarf eine Brille, dazu das Blättchen in jeder Fassung seiner Stufe als Ebene `choice` (Erwachsene: Knospe, Blüte, Pusteblume)
- die Augen je Zustand (offen, Lachen, zu, Spirale, seit M3.17 groß-feucht `wet` und zusammengekniffen `squint`), zugeschnitten auf den Augenbereich; dazu die Glanzpunkte als eigenes Bild `glints` (eine Zeile je Zustand mit Glanz: offen, feucht). Für offen und feucht steht je Auge der Umriss in `figur.json` (`outlines`), über ihn fällt im Browser das Lid. `> <` sind zwei gerade Striche und eine Kugel an der Spitze, verschmolzen (`solid_union`): Ein gebogener Strich schnitt sich an der Spitze selbst, die Kontur zeigte das als Fleck
- die Ankerpunkte `top`, `crown`, `tear`, `tear-right`, `brow`, `cheek-left`, `cheek-right` (seit M3.17, siehe `docs/konzept.md`, „Format der Ebenen“)
- `figur.json`: Beschreibung im Ebenen-Format (festgelegt in M2.3, `docs/konzept.md`, „Format der Ebenen“), gelesen von `src/scene/figure.ts`

Dazu einmal für alle Formen die Effekt-Bilder mit 256 px (Herz, Tropfen, Funkeln, Bläschen, Wölkchen; seit M3.20 Lobestern, Schweißtropfen, Schaum und Bissen) und `effekte.json`. Neue Effekt-Bilder kommen hinten an, die Reihenfolge muss zu `EFFECT_SPRITES` passen. Der Mund wird nicht gerendert, der Browser zeichnet ihn.

Dazu die Gegenstände (M2.4, aus M3.7 vorgezogen): Schale mit Reis, Cupcake, Kapsel, Schwamm, Wasserball, Spielball, der Glanz der Bälle als eigenes Bild (er dreht sich beim Rollen nicht mit) und das Häufchen; seit M2.6 Blüte und Blütenbaum für das Minispiel und die Stehlampe des Zimmers, an und aus; seit M2.7 die Schalenhälften des Eis; seit M2.15 Busch und Blatt (Verstecken), drei Flecken (Matsch, Gras, Krümel), die Seifenblase, Suppe und Obstteller sowie sechs Fundstücke (Muschel, Stein, Feder, Kleeblatt, Murmel, Sternchen); seit M2.17 die Turnmatte (`mat`, drei weiche Polster, um `MAT_TILT` 7° zur Kamera gekippt, sonst sähe sie im flachen Blickwinkel aus wie drei Riegel); für die Ereignisse (M2.17, AQ5) der Vogel sitzend und fliegend in drei Farben (`bird-sit-*`, `bird-fly-*`: blau, gelb, rosa; eine Kugel mit hellerem Bauch aus dem Punktattribut `Col`, gebaut mit dem Kopf nach -x und um `BIRD_YAW` zur Kamera gedreht, im Flug drei gefächerte Federn je Flügel, sonst läse sich der Flügel als Ohr), der Schmetterling mit offenen und fast geschlossenen Flügeln in zwei Farben (`butterfly-open-*`, `butterfly-closed-*`: a zitronengelb mit orangen Tupfen, b flieder mit weißen; zu heißt um `BF_FOLD` von der Kamera weggeklappt), die Decke des Urlaubs-Modus (`blanket`, M3.20: ein Stück Stoff mit gepolsterten Feldern in Pastell, nach vorn gewölbt; die Bühne legt ihren sichtbaren Ausschnitt als Gitter über Mochipo) und die Schneeflocke (`snowflake`, ein Metaball, zehnfach groß gebaut, weil Blender keine feinere Auflösung als 5 mm zulässt). Sitzen und Fliegen, offen und zu haben je denselben Ausschnitt und Standpunkt, damit beim Wechsel nichts springt. Die Liste steht in `ITEM_SHEETS` in `gegenstaende.py`. Jeder in seinem eigenen Bild mit 256 px, im selben Blickwinkel wie die Figur. Seit M3.21 (CM4) liegen sie nach Anlass in vier Bildern, je vier Spalten und so viele Zeilen wie nötig, die letzte mit leeren Feldern aufgefüllt: `gegenstaende-grund.webp` (immer gebraucht, samt Andenken), `gegenstaende-ereignisse.webp`, `gegenstaende-sammlung.webp` (Fundstücke und Wandbrett) und `gegenstaende-momente.webp` (Eierschale, Splitter, Topf, Zutaten). Ein neuer Gegenstand kommt in die Gruppe seines Anlasses. Die Bühne legt ein Bild erst in den Grafikspeicher, wenn etwas darauf gezeigt wird. Sehr kleine Gegenstände wie die Blüte bekommen eine dünnere Kontur (`line` in `item()`). `gegenstaende.json` (Format 2) nennt die vier Bilder und je Gegenstand sein Bild und Feld (`sheet`, `cell`), die Kantenlänge im Maß der Figur, den Standpunkt (Mitte der Standfläche, bei Bällen die Mitte), den Ausschnitt und bei Bällen den Radius; gelesen von `src/scene/props.ts`. Der Wasserball zeigt seinen Pol zur Kamera, so ist Drehen im Bild Rollen.

```bash
sh blender/durchstich.sh        # rendert, fügt zusammen, wandelt nach WebP, schneidet jede Ebene zu, hängt die Prüfsumme an den Namen, legt alles nach public/figuren/ (alle Formen rund 40 s)
sh blender/durchstich.sh baby   # nur diese Formen neu; Effekte und Gegenstände immer
```

Das Skript braucht `blender`, `ffmpeg`, `cwebp` und `node`; `cwebp` kommt unter CachyOS aus dem Paket `libwebp-utils`, auf dem Mac aus `webp` (Homebrew). Zum Ausprobieren einzelner Formen: `blender -b --python-exit-code 1 -P blender/durchstich.py -- /pfad/ausgabe baby adult-dutiful` (nur Blender, ohne WebP). Die Augenzustände findet der Browser über ihren Namen in `figur.json`; jede Figur muss die Zustände aus `EYE_STATES` in `src/scene/face.ts` kennen. Die Reihenfolge der Effekt-Bilder muss zu `EFFECT_SPRITES` in `src/scene/effects.ts` passen. Tests prüfen beides.

Damit Blüte und Pusteblume ins Bild passen, stehen Kamera und Ziel um `FRAME_LIFT` höher; Blickwinkel und Maßstab bleiben, die Figur ist im Browser so groß wie vorher.

Scheitert Blender, bricht das Skript ab und ersetzt nichts.

Wichtig für alle Skripte:

- Knoten nie nach Namen suchen, sondern nach Typ (`bl_idname`). Blender übersetzt Namen je nach Sprache der Oberfläche.
- Beim Durchlaufen von `all_objects` keine Eigenschaften setzen, sondern erst eine Liste bilden. Sonst bricht der Durchlauf stillschweigend ab.

## Formen (M3.12, vorgezogen am 2026-12-16)

`formen.py` enthält die Formen als Daten (`FORMS`) und baut eine davon in Blender (`build`), ohne zu rendern. Es wird von zwei Skripten geladen: `entwurf_formen.py` rendert ganze Bilder zum Ansehen, `durchstich.py` die Ebenen fürs Spiel. Objekte tragen feste Namen, nach denen die Ebenen gebildet werden (`FEATURES_ON_BODY`, `Glasses…`, `Sprout-<fassung>-…`); ein neues Merkmal auf dem Körper braucht seinen Namen in `FEATURES_ON_BODY`, sonst fehlt es in den Ebenen.

`entwurf_formen.py` zeigt alle 15 Formen im Look von Testrender 04, jede mit eigener Silhouette, Farbe und Merkmalen, dazu Reifeform und Senior als Varianten (`EXTRA`). Auf dem Kopf wächst das Blättchen aus dem Konzept und zeigt die Stufe: Keim, zwei Blätter, Knospe, Knospe je Form (Farbe und Gestalt: spitz, rund, schmal, Stern, Herz, Mond), Blüte, Pusteblume. Größe je Stufe wie im Spiel. Ohne Rig und ohne Ebenen, ein Entwurf zum Ansehen; Kamera und Ausschnitt sind für alle gleich (512 px, etwas mehr Platz nach oben als bei den Ebenen).

```bash
blender -b --python-exit-code 1 -P blender/entwurf_formen.py -- /pfad/ausgabe                 # alle, rund 15 s
blender -b --python-exit-code 1 -P blender/entwurf_formen.py -- /pfad/ausgabe adult-rascal    # nur eine
```

Die Silhouette kommt aus neuen Stellgrößen in `base.py` (damals `entwurf_testrender04.py`) (ohne Angabe ändert sich nichts, Testrender 04 bleibt gleich): `bumps` (Ausbuchtungen für Zipfel, Öhrchen, Herzform; Richtung, Höhe, Breite, Kegel oder Kuppe), `pinch` (nach oben schmaler), `eye_shape`, `blush_size`. Merkmale als eigene Objekte: Tupfen, Glasur mit Streuseln (klein: `glaze-small`), Hängeöhrchen (klein: `lop-ears-small`), Brille, Pflaster, Glitzer, Sterne, seit M3.18 Fühler (`feeler`, `feelers`), Flossen (`fins`, `fins-small`) und Stirnband (`headband`); die Sommersprossen sind mit M3.18 entfallen (zu klein, um sie zu sehen).

**Roter Faden (M3.18, BV):** `LEAD` in `formen.py` nennt je Vorliebe eine Leitfarbe samt Kontur; Formen einer Vorliebe nehmen sie über alle Stufen (`lead("waterbaby")`), ihr Leitmerkmal wächst: flink Wirbel → Strähne → Katzenöhrchen (Koralle), neugierig ein Fühler → zwei (Limette), fleißig schmales Stirnband → Stirnband (Orange; die neugierige Jugend bündelt neugierig und fleißig und trägt beides), Wasserratte Tupfen → kleine Flossen → Flossen (Türkis), Genießer wenig → viel Glasur (Karamell), verschmust kleine → große Schlappohren (Rosa), brav Brille (Mint), frech Zipfel und Pflaster (Lila), ausgeglichen Himmelblau. Kinderformen bündeln mehrere Vorlieben und haben eine Mischfarbe. Ein Test prüft, dass die Familien dieselbe Kontur tragen (`src/scene/figure.test.ts`). Übersicht `docs/bilder/formen-m3.18.png`; die Entwurfsbilder unten stammen von M3.12.

**Andenken (M3.18):** `keep-<vorliebe>` unter den Gegenständen in `gegenstaende.py`: Schleifchen (flink), Kleeblatt (neugierig), Muschel (Wasserratte; ein Tröpfchen sähe aus wie der Schweißtropfen), Stern (fleißig), Herz (verschmust), Keks (Genießer). Die Bühne hängt sie an die Plätze in `KEEPSAKE_SLOTS` (`src/scene/stage.ts`).

Beim Neurendern einzelner Formen erzeugt Blender auch für Unverändertes andere Bytes: unveränderte Formen, Ei und Effekte danach mit `git checkout` zurücksetzen.

Übersicht: `docs/bilder/entwurf-formen-lebenslauf.png` (ein Leben von Baby bis Senior) und `docs/bilder/entwurf-formen-alle.png` (alle Formen).

Gelernt beim Entwurf:

- Merkmale auf Stirnhöhe (Sirupspuren) lesen sich wie Kratzer oder Brauen. Was oben auf dem Kopf liegt (Glasur), wirkt sofort.
- Die Reifeform braucht eine große Blüte, sonst fällt der Höhepunkt kaum auf.
- Ausbuchtungen an den Seiten wirken wie breite Backen, nicht wie Ohren. Ohren brauchen eigene Objekte.

## Das Ei (M3.10 Entwurf, M2.7 Einbau, M3.19 ausgestaltet)

`ei.py` baut das Ei im Look von Testrender 04: Licht, Kamera, Kontur und Materialien aus `base.py`, das Baby aus `formen.py`. Stellgrößen in `DEFAULTS`, gewählt ist `CHOSEN` (Philipp, 2026-12-16): das durchscheinende Gelee-Ei mit Tupfen, in dem das Baby sitzt, mit Rissen. Kamera und Maßstab sind dieselben wie bei den Formen. Die Datei rendert nichts selbst; bis M3.19 hieß sie `entwurf_ei.py` und renderte Varianten zum Vergleich (Tupfen, Zickzack-Band, Gelee ohne Tupfen). Die Varianten sind mit der Entscheidung entfallen (CD, 2026-12-18).

`durchstich.py` rendert das Ei mit `render_egg()` nach `public/figuren/egg/`:

```bash
sh blender/durchstich.sh egg    # nur das Ei, dazu Effekte und Gegenstände (rund 1,5 Minuten)
```

| Ebene | Inhalt |
| --- | --- |
| `inside` | das Baby in drei Fassungen (M3.19, CA1): `asleep` mit Augen zu, `awake` mit offenen Augen, `push` gestreckt und angehoben mit `> <`, wie es gegen die Schale drückt (`PUSH`). Die Augen zu und `> <` kommen aus `closed_eye` und `squint_eye`, dieselben wie bei den Formen |
| `shell` | Schale samt Tupfen in einem Bild |
| `cracks` | Fassungen `1`, `2`, `3`, jede mit allen Rissen bis zu ihr; Stufe 3 ist die Zickzack-Bruchlinie (`BREAK`, `break_z`). Ohne Risse wählt die Szene `none` |
| `light` | Licht in allen Rissen (M3.19, CC3): dicker, warmweiß leuchtend, ohne Kontur (`CRACK_LIGHT`); die Szene blendet es kurz vor dem Schlüpfen ein |

Ankerpunkte: `top` und `crack` (Mitte der ersten Risse; dort springen die Splitter ab). Die Hälften (`shell-top`, `shell-bottom`) und die Splitter (`shard-a`, `shard-b`, M3.19) sind Gegenstände in `gegenstaende.py`; die Hälften mit `trueSize` und `seat`, damit sie genau aufs Ei passen.

**Übersicht aller Zustände:** `docs/bilder/ei-m3.19.png`, von links: schläft, schaut beim ersten Riss, drückt beim zweiten, Licht in den Rissen. `render_egg()` rendert dafür ganze Bilder nach `egg-uebersicht/` samt Ausschnitt (`zuschnitt.txt`), `durchstich.sh` schneidet sie zu und setzt sie mit `ffmpeg` nebeneinander auf den Grund der Entwürfe. Die Übersicht entsteht also bei jedem Rendern des Eis neu.

Gelernt beim Entwurf:

- Die Schale braucht etwas Eigenleuchten (`glow`), sonst wird Cremeweiß im Schatten grau.
- Risse gehören in die Sammlung `NoLine`. Sonst zieht die Kontur einen Umriss um jede Risslinie, und die Risse werden so dick wie der Umriss.
- Sitzt das Baby im Ei, bleiben die Tupfen aus seinem Gesicht weg; ein Tupfen auf der Wange wirkte wie einseitiges Erröten.

Wie sich das Ei im Browser bewegt (Kippeln, Splitter, Schlüpfen), steht in `src/scene/egg.ts` und `docs/design.md`.
