# blender – Grafik-Pipeline

Python-Skripte für Blender 5.3 (auf dem Arbeits-Mac und auf CachyOS, dort aus dem Arch-Paket `blender`). Alle Grafiken der Figuren und Gegenstände entstehen per Skript und lassen sich jederzeit neu rendern; Animationen entstehen nicht in Blender, sondern als Daten im Browser (`src/scene/`). Die Hintergründe sind keine Renders, sondern Vektorbilder aus `npm run backdrops` (`tools/backdrops.ts`).

## Der Look (Testrender 04)

- Körper: Mochi-Kuppel, unten abgeflacht und leicht verbreitert, glatt unterteilt
- Material: halbtransparent (Alpha ca. 0,82, Render-Methode „Blended“), Klarlack für Glanz, geringe Rauheit
- Augen: dunkle, glänzende Ellipsen mit zwei leuchtenden Glanzpunkten (Flausch-Stil), rosa Bäckchen; der Mund wird im Browser gezeichnet
- Kontur: Freestyle, nur Silhouette und Rand, dunkles Blau, nicht an Bäckchen, Glanzpunkten, Blasen
- Licht: drei runde Flächenlichter (Haupt, Füll, Kante), Ansichtstransformation „Standard“ (AgX wäscht Farben aus)
- Kamera: orthografisch, frontal, leicht erhöht, transparenter Hintergrund
- Renderer: EEVEE

**Erkenntnisse:** Echte Refraktion macht das Innere milchig, deshalb Alpha-Blending. Eckige Lichter erzeugen eckige Glanzflecken, deshalb runde. Vor dunklem Hintergrund wirkt das Gelee trüb, darum lebt Mochipo immer vor einer hellen Fläche, die durchschimmern darf (auch nachts: ein sanftes Licht hinter Mochipo). Ein Herzkern wurde getestet und verworfen.

## Aufbau

| Datei | Inhalt |
| --- | --- |
| `base.py` | Grundfigur und Look: Szene „Mochi“, Körper, Augen, Bäckchen, Mund, Blasen im Gelee, Materialien, Licht, Kamera, Welt, Render-Einstellungen, Freestyle-Kontur. Stellgrößen über `FORM` (siehe `DEFAULTS`); ohne `FORM` genau Testrender 04 (`blender/testrender-04.png`). Rendert nur, wenn Blender die Datei selbst startet, nie als Bibliothek |
| `formen.py` | alle 23 Formen als Daten (`FORMS`, auch das Baby) und ihr Aufbau auf `base.py` samt Merkmalen und Blättchen (`build`), ohne zu rendern |
| `ebenen.py` | Helfer für die Ebenen: Bild einstellen (`frame`, Kontur passend zur Größe), rendern, sichtbaren Ausschnitt finden, Umriss im Bild messen, Ebenen samt Zuschnitt sammeln (`Layers`), Kurven, Beschreibungen schreiben; Maße (`SIZE`, `PAD`, `LINE_PX`, `LINE_AT`) |
| `ei.py` | Bauplan des Eis (`EGG`: Eiform, Tupfen, Risse, Bruchlinie, Schalenhälften) als Bibliothek |
| `figuren.py` | Einstieg: rendert die Formen und das Ei in Ebenen samt `figur.json`, dann `gegenstaende.py` |
| `gegenstaende.py` | Effekt-Elemente, Gegenstände und Symbole, einmal für alle Formen, samt `effekte.json` und `gegenstaende.json` |
| `figuren.sh` | ruft `figuren.py` auf, wandelt nach WebP, schneidet zu, legt alles nach `public/figuren/` |
| `icon.py`, `icon.sh` | Favicon und App-Icons: Grundfigur mit deckendem Gelee und weißem Saum, `icon.sh` legt alle Größen nach `public/icons/` |
| `gemeinsam.sh` | Gemeinsames der beiden Shell-Skripte: Werkzeuge prüfen (`need`), Blender ohne Fenster starten (`run_blender`) |
| `testrender-04.png` | Vorlage des Looks: so sieht `base.py` ohne `FORM` aus. Nach einer Änderung am Look damit vergleichen |

Blender rendert nicht bitgleich: Schon zwei Läufe desselben Codes sind in keinem Bild bitgleich, rund ein Viertel weicht merklich ab (Ränder von Tupfen, selten ein Aussetzer der Kontur). Wer die Pipeline umbaut, vergleicht deshalb mit zwei Läufen von vorher und mit den JSON-Dateien, die gleich bleiben müssen.

```bash
blender -b --python-exit-code 1 -P blender/base.py -- /pfad/testrender04.png   # Testrender 04 nachbauen
```

## Was die Pipeline erzeugt

`figuren.py` rendert alle 23 Formen aus `formen.py` und das Ei in Ebenen. Je Form entstehen:

- Ebenen mit 1.024 px: Körper samt den Merkmalen darauf, Gesicht (Bäckchen), bei Bedarf eine Brille, dazu das Blättchen in jeder Fassung seiner Stufe als Ebene `choice` (Erwachsene: Knospe, Blüte, Pusteblume)
- ein Vorschaubild der ganzen Figur für die Galerie (`vorschau.webp`, in `figur.json` als `preview`), auf 200 px Höhe verkleinert
- die Augen je Zustand (`EYES`: offen, Lachen, zu, Spirale, groß-feucht `wet`, zusammengekniffen `squint`), zugeschnitten auf den Augenbereich; dazu die Glanzpunkte als eigenes Bild `glints` (eine Zeile je Zustand mit Glanz: offen, feucht). Für offen und feucht steht je Auge der Umriss in `figur.json` (`outlines`), über ihn fällt im Browser das Lid. `> <` sind zwei gerade Striche, zu einem Körper verschmolzen (`solid_union`): Ein gebogener Strich schneidet sich an der Spitze selbst, die Kontur zeigt das als Fleck
- die Ankerpunkte `top`, `crown`, `tear`, `tear-right`, `brow`, `cheek-left`, `cheek-right` (siehe `src/scene/README.md`, „Format der Ebenen“)
- `figur.json`: Beschreibung im Ebenen-Format (`src/scene/README.md`, „Format der Ebenen“), gelesen von `src/scene/figure.ts`

Der Mund wird nicht gerendert, der Browser zeichnet ihn. Damit Blüte und Pusteblume ins Bild passen, stehen Kamera und Ziel um `FRAME_LIFT` höher; Blickwinkel und Maßstab bleiben gleich.

Dazu einmal für alle Formen:

- **Effekte:** neun Bilder mit 256 px (Herz, Tropfen, Funkeln, Bläschen, Wölkchen, Lobestern, Schweißtropfen, Schaum, Bissen) in `effekte.webp` und `effekte.json`. Neue Effekt-Bilder kommen hinten an, die Reihenfolge muss zu `EFFECT_SPRITES` in `src/scene/effects.ts` passen.
- **Gegenstände:** 64 Stück, jeder in seinem eigenen Feld mit 256 px, im selben Blickwinkel wie die Figur. Sie liegen nach Anlass in vier Bildern (`ITEM_SHEETS`), je vier Spalten und so viele Zeilen wie nötig, die letzte mit leeren Feldern aufgefüllt. Die Bühne legt ein Bild erst in den Grafikspeicher, wenn etwas darauf gezeigt wird; ein neuer Gegenstand kommt in die Gruppe seines Anlasses.
  - `gegenstaende-grund.webp` (immer gebraucht): Schale mit Reis, Suppe, Obstteller, Cupcake, Kapsel, Schwamm, Wasserball, Spielball, der Glanz der Bälle als eigenes Bild (er dreht sich beim Rollen nicht mit), Häufchen, Blüte und Blütenbaum, Stehlampe an und aus, Busch und Blatt, drei Flecken (Matsch, Gras, Krümel), Seifenblase, Turnmatte (`mat`, drei weiche Polster, um `MAT_TILT` zur Kamera gekippt, sonst sähe sie im flachen Blickwinkel aus wie drei Riegel), Decke des Urlaubs-Modus (`blanket`) und die sechs Andenken (`keep-*`)
  - `gegenstaende-ereignisse.webp`: Vogel sitzend und fliegend in drei Farben (`bird-sit-*`, `bird-fly-*`), Schmetterling mit offenen und fast geschlossenen Flügeln in zwei Farben (`butterfly-open-*`, `butterfly-closed-*`; zu heißt um `BUTTERFLY_FOLD` von der Kamera weggeklappt), Schneeflocke (ein Metaball, zehnfach groß gebaut, weil Blender keine feinere Auflösung als 5 mm zulässt), Marienkäfer, zwei Herbstblätter, Regentropfen und Pfütze. Sitzen und Fliegen, offen und zu haben je denselben Ausschnitt und Standpunkt, damit beim Wechsel nichts springt
  - `gegenstaende-sammlung.webp`: die frühen Fundstücke (Muschel, Stein, Feder, Kleeblatt, Murmel, Sternchen), die späten Funde der Erwachsenen (Eichel, Knopf, Schlüssel, Meerglas) und das Wandbrett, auf dem sie stehen
  - `gegenstaende-momente.webp`: Schalenhälften und Splitter des Eis, Kochtopf und vier Zutaten des Küchenspiels
- **Symbole:** elf Gegenstände (`ITEM_SYMBOLS`) noch einmal klein mit 160 px in `gegenstaende-symbole.webp`, für Gedankenblasen, Wünsche und Zähler der Oberfläche. So dekodiert der Browser für eine Blase nicht die großen Bilder der Bühne.

Sehr kleine Gegenstände wie die Blüte bekommen eine dünnere Kontur (`line` in `item()`). `gegenstaende.json` (Format 2) nennt die vier Bilder und je Gegenstand sein Bild und Feld (`sheet`, `cell`), die Kantenlänge im Maß der Figur, den Standpunkt (Mitte der Standfläche, bei Bällen die Mitte), den Ausschnitt und bei Bällen den Radius, dazu die Symbole; gelesen von `src/scene/props.ts`. Der Wasserball zeigt seinen Pol zur Kamera, so ist Drehen im Bild Rollen.

```bash
sh blender/figuren.sh                      # alles: rendert, fügt zusammen, wandelt nach WebP, schneidet jede Ebene zu, hängt die Prüfsumme an den Namen, legt alles nach public/figuren/
sh blender/figuren.sh baby egg             # nur diese Figuren neu; Effekte und Gegenstände immer
sh blender/figuren.sh --nur-gegenstaende   # keine Figur, nur Effekte, Gegenstände und Symbole
```

Ein unbekannter Formname oder Schalter bricht ab, bevor Blender etwas rendert; die Meldung nennt alle gültigen Namen. Das Skript braucht `blender`, `ffmpeg`, `cwebp`, `node` und `npx` (am Ende formatiert Biome die JSON-Dateien, also vorher `npm install`). `cwebp` kommt unter CachyOS aus dem Paket `libwebp-utils`, auf dem Mac aus `webp` (Homebrew). Zum Ausprobieren einzelner Formen: `blender -b --python-exit-code 1 -P blender/figuren.py -- /pfad/ausgabe baby adult-dutiful` (nur Blender, ohne WebP).

Die Augenzustände findet der Browser über ihren Namen in `figur.json`; jede Figur muss die Zustände aus `EYE_STATES` in `src/scene/face.ts` kennen. Tests prüfen das und die Reihenfolge der Effekte.

Scheitert Blender, bricht das Skript ab und ersetzt nichts. Scheitert danach `ffmpeg` oder `cwebp`, sind einzelne Ordner unter `public/figuren/` schon ersetzt; dann mit `git checkout public/figuren` zurückholen.

Beim Neurendern erzeugt Blender auch für Unverändertes andere Bytes. Wer nur einzelne Formen neu rendert, setzt Effekte und Gegenstände danach mit `git checkout` zurück; wer nur Gegenstände ändert, nimmt `--nur-gegenstaende` und lässt die Figuren damit unberührt.

Wichtig für alle Skripte:

- Knoten nie nach Namen suchen, sondern nach Typ (`bl_idname`). Blender übersetzt Namen je nach Sprache der Oberfläche.
- Beim Durchlaufen von `all_objects` keine Eigenschaften setzen, sondern erst eine Liste bilden. Sonst bricht der Durchlauf stillschweigend ab.

## Formen

`formen.py` enthält die Formen als Daten (`FORMS`) und baut eine davon in Blender (`build`), ohne zu rendern. Es wird von `figuren.py` (Ebenen fürs Spiel) und `ei.py` (das Baby im Ei) geladen. Objekte tragen feste Namen, nach denen die Ebenen gebildet werden (`FEATURES_ON_BODY`, `Glasses…`, `Sprout-<fassung>-…`); ein neues Merkmal auf dem Körper braucht seinen Namen in `FEATURES_ON_BODY`, sonst fehlt es in den Ebenen.

Jede Form hat ihre eigene Silhouette, Farbe und Merkmale. Auf dem Kopf wächst das Blättchen aus dem Konzept und zeigt die Stufe: Keim, zwei Blätter, Knospe, Knospe je Form (Farbe und Gestalt: spitz, rund, schmal, Stern, Herz, Mond), Blüte (Reifeform), Pusteblume (Senior). Reifeform und Senior sind keine eigenen Figuren, sondern Fassungen des Blättchens an der Erwachsenenform. Größe je Stufe wie im Spiel.

Die Silhouette kommt aus Stellgrößen in `base.py` (ohne Angabe ändert sich nichts): `bumps` (Ausbuchtungen für Zipfel, Öhrchen, Herzform; Richtung, Höhe, Breite, Kegel oder Kuppe), `pinch` (nach oben schmaler), `eye_shape`, `blush_size`. Merkmale als eigene Objekte (`KNOWN_FEATURES`): Tupfen, Glasur mit Streuseln (klein: `glaze-small`), Hängeöhrchen (klein: `lop-ears-small`), Brille, Pflaster, Glitzer, Sterne, Fühler (`feeler`, `feelers`), Flossen (`fins`, `fins-small`) und Stirnband (`headband`, `headband-small`).

**Roter Faden:** `LEAD` in `formen.py` nennt je Vorliebe eine Leitfarbe samt Kontur; Formen einer Vorliebe nehmen sie über alle Stufen (`lead("waterbaby")`), ihr Leitmerkmal wächst: flink Wirbel → Strähne → Katzenöhrchen (Koralle), neugierig ein Fühler → zwei (Limette), fleißig schmales Stirnband → Stirnband (Orange; die neugierige Jugend bündelt neugierig und fleißig und trägt beides), Wasserratte Tupfen → kleine Flossen → Flossen (Türkis), Genießer wenig → viel Glasur (Karamell), verschmust kleine → große Schlappohren (Rosa), brav Brille (Mint), frech Zipfel und Pflaster (Lila), ausgeglichen Himmelblau. Kinderformen bündeln mehrere Vorlieben und haben eine Mischfarbe. Ein Test prüft, dass die Familien dieselbe Kontur tragen (`src/scene/figure.test.ts`).

**Andenken:** `keep-<vorliebe>` unter den Gegenständen in `gegenstaende.py`: Schleifchen (flink), Kleeblatt (neugierig), Muschel (Wasserratte; ein Tröpfchen sähe aus wie der Schweißtropfen), Stern (fleißig), Herz (verschmust), Keks (Genießer). Die Bühne hängt sie an die Plätze in `KEEPSAKE_SLOTS` (`src/scene/stage.ts`).

Beim Gestalten gelernt:

- Merkmale auf Stirnhöhe (Sirupspuren) lesen sich wie Kratzer oder Brauen. Was oben auf dem Kopf liegt (Glasur), wirkt sofort.
- Die Reifeform braucht eine große Blüte, sonst fällt der Höhepunkt kaum auf.
- Ausbuchtungen an den Seiten wirken wie breite Backen, nicht wie Ohren. Ohren brauchen eigene Objekte.
- Sommersprossen sind zu klein, um sie zu sehen.

## Das Ei

`ei.py` baut das Ei im Look der Figuren: Licht, Kamera, Kontur und Materialien aus `base.py`, das Baby aus `formen.py`. Die Stellgrößen stehen in `EGG`: das durchscheinende Gelee-Ei mit Tupfen, in dem das Baby sitzt, mit drei Stufen von Rissen. Kamera und Maßstab sind dieselben wie bei den Formen. Die Datei rendert nichts selbst.

`figuren.py` rendert das Ei mit `render_egg()` nach `public/figuren/egg/`:

```bash
sh blender/figuren.sh egg    # nur das Ei, dazu Effekte und Gegenstände
```

| Ebene | Inhalt |
| --- | --- |
| `inside` | das Baby in drei Fassungen: `asleep` mit Augen zu, `awake` mit offenen Augen, `push` gestreckt und angehoben mit `> <`, wie es gegen die Schale drückt (`PUSH`). Die Augen zu und `> <` kommen aus `closed_eye` und `squint_eye`, dieselben wie bei den Formen |
| `shell` | Schale samt Tupfen in einem Bild |
| `cracks` | Fassungen `1`, `2`, `3`, jede mit allen Rissen bis zu ihr; Stufe 3 ist die Zickzack-Bruchlinie (`BREAK`, `break_z`). Ohne Risse wählt die Szene `none` |
| `light` | Licht in allen Rissen: dicker, warmweiß leuchtend, ohne Kontur (`CRACK_LIGHT`); die Szene blendet es kurz vor dem Schlüpfen ein |

Ankerpunkte: `top` und `crack` (Mitte der ersten Risse; dort springen die Splitter ab). Die Hälften (`shell-top`, `shell-bottom`) und die Splitter (`shard-a`, `shard-b`) sind Gegenstände in `gegenstaende.py`; die Hälften mit `trueSize` und `seat`, damit sie genau aufs Ei passen.

**Übersicht aller Zustände:** zum Ansehen nach dem Rendern, nicht im Repo (`figuren.sh` nennt am Ende den Pfad, `$TMPDIR/mochipo-ei-uebersicht.png`), von links: schläft, schaut beim ersten Riss, drückt beim zweiten, Licht in den Rissen. `render_egg()` rendert dafür ganze Bilder nach `egg-uebersicht/` samt Ausschnitt (`zuschnitt.txt`), `figuren.sh` schneidet sie zu und setzt sie mit `ffmpeg` nebeneinander auf hellen Grund. Die Übersicht entsteht also bei jedem Rendern des Eis neu.

Beim Gestalten gelernt:

- Die Schale braucht etwas Eigenleuchten (`glow`), sonst wird sie im Schatten grau.
- Risse gehören in die Sammlung `NoLine`. Sonst zieht die Kontur einen Umriss um jede Risslinie, und die Risse werden so dick wie der Umriss.
- Die Tupfen bleiben aus dem Gesicht des Babys weg; ein Tupfen auf der Wange wirkte wie einseitiges Erröten.

Wie sich das Ei im Browser bewegt (Kippeln, Splitter, Schlüpfen), steht in `src/scene/egg.ts` und `docs/design.md`.
