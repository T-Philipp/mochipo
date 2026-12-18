# blender – Grafik-Pipeline

Python-Skripte für Blender 5.3 (auf dem Arbeits-Mac und auf CachyOS, dort aus dem Arch-Paket `blender`). Ablauf siehe `docs/konzept.md`, Abschnitt Look und Blender-Pipeline.

## Aufbau (seit M3.1, 2026-12-18)

| Datei | Inhalt |
| --- | --- |
| `base.py` | Grundfigur und Look von Testrender 04: Szene „Mochi“, Körper, Augen, Bäckchen, Mund, Blasen im Gelee, Materialien, Licht, Kamera, Welt, Render-Einstellungen, Freestyle-Kontur. Stellgrößen über `FORM` (siehe `DEFAULTS`); ohne `FORM` genau Testrender 04. Früher `entwurf_testrender04.py` |
| `formen.py` | alle Formen als Daten (`FORMS`, auch das Baby) und ihr Aufbau auf `base.py` samt Merkmalen und Blättchen (`build`), ohne zu rendern |
| `ebenen.py` | Helfer für die Ebenen: rendern, sichtbaren Ausschnitt finden, Umriss im Bild messen, Kurven; Maße (`SIZE`, `PAD`) |
| `durchstich.py` | Einstieg: rendert die Formen und das Ei in Ebenen samt `figur.json`, dann `gegenstaende.py` |
| `gegenstaende.py` | Effekt-Elemente und Gegenstände, einmal für alle Formen, samt `effekte.json` und `gegenstaende.json` |
| `entwurf_formen.py`, `entwurf_ei.py` | Entwürfe zum Ansehen (ganze Bilder, keine Ebenen) |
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

Dazu einmal für alle Formen fünf Effekt-Bilder mit 256 px (Herz, Tropfen, Funkeln, Bläschen, Wölkchen) und `effekte.json`. Der Mund wird nicht gerendert, der Browser zeichnet ihn.

Dazu die Gegenstände (M2.4, aus M3.7 vorgezogen): Schale mit Reis, Cupcake, Kapsel, Schwamm, Wasserball, Spielball, der Glanz der Bälle als eigenes Bild (er dreht sich beim Rollen nicht mit) und das Häufchen; seit M2.6 Blüte und Blütenbaum für das Minispiel und die Stehlampe des Zimmers, an und aus; seit M2.7 die Schalenhälften des Eis; seit M2.15 Busch und Blatt (Verstecken), drei Flecken (Matsch, Gras, Krümel), die Seifenblase, Suppe und Obstteller sowie sechs Fundstücke (Muschel, Stein, Feder, Kleeblatt, Murmel, Sternchen); seit M2.17 die Turnmatte (`mat`, drei weiche Polster, um `MAT_TILT` 7° zur Kamera gekippt, sonst sähe sie im flachen Blickwinkel aus wie drei Riegel); für die Ereignisse (M2.17, AQ5) der Vogel sitzend und fliegend in drei Farben (`bird-sit-*`, `bird-fly-*`: blau, gelb, rosa; eine Kugel mit hellerem Bauch aus dem Punktattribut `Col`, gebaut mit dem Kopf nach -x und um `BIRD_YAW` zur Kamera gedreht, im Flug drei gefächerte Federn je Flügel, sonst läse sich der Flügel als Ohr), der Schmetterling mit offenen und fast geschlossenen Flügeln in zwei Farben (`butterfly-open-*`, `butterfly-closed-*`: a zitronengelb mit orangen Tupfen, b flieder mit weißen; zu heißt um `BF_FOLD` von der Kamera weggeklappt) und die Schneeflocke (`snowflake`, ein Metaball, zehnfach groß gebaut, weil Blender keine feinere Auflösung als 5 mm zulässt). Sitzen und Fliegen, offen und zu haben je denselben Ausschnitt und Standpunkt, damit beim Wechsel nichts springt. Die Liste steht in `ITEM_NAMES` in `gegenstaende.py`. Jeder in seinem eigenen Bild mit 256 px, im selben Blickwinkel wie die Figur, zusammen in `gegenstaende.webp` (vier Spalten, so viele Zeilen wie nötig, die letzte mit leeren Feldern aufgefüllt). Sehr kleine Gegenstände wie die Blüte bekommen eine dünnere Kontur (`line` in `item()`). `gegenstaende.json` nennt je Bild die Kantenlänge im Maß der Figur, den Standpunkt (Mitte der Standfläche, bei Bällen die Mitte), den Ausschnitt und bei Bällen den Radius; gelesen von `src/scene/props.ts`. Der Wasserball zeigt seinen Pol zur Kamera, so ist Drehen im Bild Rollen.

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

## Entwurf des Eis (M3.10, vorgezogen am 2026-12-16)

`entwurf_ei.py` baut das Ei im Look von Testrender 04. Licht, Kamera, Kontur und Materialien kommen aus `base.py`, das Baby aus `formen.py`. Stellgrößen stehen in `DEFAULTS` (Form, Farbe, Durchsichtigkeit, Muster, Risse, Baby darin), Varianten in `VARIANTS`. Kamera und Maßstab sind dieselben wie bei den Formen, Ei und Baby stehen auf demselben Boden.

```bash
blender -b --python-exit-code 1 -P blender/entwurf_ei.py -- /pfad/ausgabe            # alle Varianten
blender -b --python-exit-code 1 -P blender/entwurf_ei.py -- /pfad/ausgabe gelee      # nur eine
```

**Gewählt (Philipp, 2026-12-16): das durchscheinende Gelee-Ei mit Tupfen, in dem das Baby sitzt, mit Rissen** – `CHOSEN` im Skript, Varianten `gewaehlt`, `gewaehlt-risse-1`, `gewaehlt-risse-2`, Bild `docs/bilder/entwurf-ei-gewaehlt.png`. Sitzt das Baby im Ei, bleiben die Tupfen aus seinem Gesicht weg.

Übersicht aller Entwürfe in `docs/bilder/entwurf-ei-varianten.png`, von links: Baby zum Vergleich, Tupfen, Zickzack-Band, Riss Stufe 1, Riss Stufe 2, durchscheinendes Gelee-Ei mit Baby, Gelee-Ei mit Tupfen.

Gelernt beim Entwurf:

- Die Schale braucht etwas Eigenleuchten (`glow`), sonst wird Cremeweiß im Schatten grau.
- Risse gehören in die Sammlung `NoLine`. Sonst zieht die Kontur einen Umriss um jede Risslinie, und die Risse werden so dick wie der Umriss.
- ~~Das Baby für den Vergleich war aus `durchstich.py` abgeschrieben.~~ Seit M3.1 kommt es aus `formen.py`.

**Vorschlag für die Ebenen im Browser (hängt am Format aus M2.3; gebaut in M2.7, Feinschliff in M3.19):**

| Ebene | Inhalt | im Browser |
| --- | --- | --- |
| Schale | Eiform mit Glanz und Kontur, wie der Körper einer Form | verformt wie der Körper: Wackeln, Delle beim Stupsen, Nachwabbeln |
| Muster | Tupfen oder Band, eigene Ebene über der Schale | mitverformt; austauschbar, ohne die Schale neu zu rendern |
| Risse | Zustände wie die Augen: keine, Stufe 1, Stufe 2 (weitere möglich), zugeschnitten auf die obere Hälfte | mitverformt; die Stufe folgt der Hilfe beim Schlüpfen |
| Inhalt | nur beim durchscheinenden Ei: das Baby als eigene Ebene hinter der Schale | bewegt sich für sich: atmet, blinzelt, drückt gegen die Schale |
| Hälften | für das Aufplatzen: oberer und unterer Teil der Schale entlang der Bruchlinie | fallen beim Schlüpfen auseinander |

Augen und Mund hat das Ei nicht; das Format muss beides optional erlauben (offener Punkt in M2.3).

**Gebaut in M2.7 (aus M3.11 vorgezogen, 2026-12-17):** `durchstich.py` rendert das Ei mit `render_egg()` nach `public/figuren/egg/`, aufgerufen mit `sh blender/durchstich.sh egg` (ohne Form: alle Formen samt Ei). `entwurf_ei.py` wird dafür als Bibliothek geladen (`load_ei()`, ohne Argumente rendert es nichts). Abweichend vom Vorschlag oben:

| Ebene | Inhalt |
| --- | --- |
| `inside` | das Baby im Ei, ohne eigene Bewegung |
| `shell` | Schale samt Tupfen in einem Bild (ein eigenes Muster braucht es erst, wenn es mehrere Eier gibt) |
| `cracks` | Auswahl-Ebene mit den Fassungen `1`, `2`, `3`, jede mit allen Rissen bis zu ihr; Stufe 3 ist die Zickzack-Bruchlinie (`BREAK`, `break_z`). Ohne Risse wählt die Szene `none` |

Die Hälften (`shell-top`, `shell-bottom`) sind Gegenstände im Gegenstandsbild, geteilt an der Bruchlinie (`build_egg(..., part=...)`), mit `trueSize` (die Bühne vergrößert sie nicht wie die übrigen Gegenstände, sie passen genau aufs Ei) und `seat` (Höhe über dem Boden, auf der die Hälfte am ganzen Ei sitzt). Der rosa Tupfen, der auf der Wange des Babys lag, sitzt jetzt oben links.

Nicht entschieden, nur Ideen: Muster oder Farbe des Eis aus dem Startwert, als Hinweis auf das angeborene Temperament; das Baby im durchscheinenden Ei mit geschlossenen Augen (es schläft).
