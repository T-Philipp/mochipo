# blender – Grafik-Pipeline

Python-Skripte für Blender 5.3 (auf dem Arbeits-Mac und auf CachyOS, dort aus dem Arch-Paket `blender`). `entwurf_testrender04.py` baut den festgelegten Look nach und ist Ausgangspunkt für `base.py` (M3.1). Ablauf siehe `docs/konzept.md`, Abschnitt Look und Blender-Pipeline.

## Werkbank für Grafik und Ausdruck (M0.8, M0.6)

`durchstich.py` rendert alle Formen aus seiner Liste `FORMS` in Ebenen. Jede Form ist der Entwurf aus `entwurf_testrender04.py`, abgewandelt über Stellgrößen (Größe, Höhe, Farbe, Kontur, Augen, Bäckchen, Mund). Je Form entstehen:

- Ebenen mit 1.024 px: Körper, Gesicht (Bäckchen), bei Bedarf weitere (beim Baby ein Blättchen)
- die Augen je Zustand (offen, Lachen, zu, Spirale), zugeschnitten auf den Augenbereich
- `figur.json`: Beschreibung im Ebenen-Format (festgelegt in M2.3, `docs/konzept.md`, „Format der Ebenen“), gelesen von `src/scene/figure.ts`

Dazu einmal für alle Formen fünf Effekt-Bilder mit 256 px (Herz, Tropfen, Funkeln, Bläschen, Wölkchen) und `effekte.json`. Der Mund wird nicht gerendert, der Browser zeichnet ihn.

```bash
sh blender/durchstich.sh    # rendert, fügt zusammen, wandelt nach WebP, schneidet jede Ebene zu, hängt die Prüfsumme an den Namen, legt alles nach public/figuren/
```

Das Skript braucht `blender`, `ffmpeg`, `cwebp` und `node`. Die Augenzustände findet der Browser über ihren Namen in `figur.json`; jede Figur muss die Zustände aus `EYE_STATES` in `src/spike/face.ts` kennen. Die Reihenfolge der Effekt-Bilder muss zu `EFFECT_SPRITES` in `src/spike/effects.ts` passen. Tests prüfen beides.

Scheitert Blender, bricht das Skript ab und ersetzt nichts.

Wichtig für alle Skripte:

- Knoten nie nach Namen suchen, sondern nach Typ (`bl_idname`). Blender übersetzt Namen je nach Sprache der Oberfläche.
- Beim Durchlaufen von `all_objects` keine Eigenschaften setzen, sondern erst eine Liste bilden. Sonst bricht der Durchlauf stillschweigend ab.

## Entwurf des Eis (M3.10, vorgezogen am 2026-12-16)

`entwurf_ei.py` baut das Ei im Look von Testrender 04. Licht, Kamera, Kontur und Materialien kommen aus `entwurf_testrender04.py`. Stellgrößen stehen in `DEFAULTS` (Form, Farbe, Durchsichtigkeit, Muster, Risse, Baby darin), Varianten in `VARIANTS`. Kamera und Maßstab sind dieselben wie bei den Formen, Ei und Baby stehen auf demselben Boden.

```bash
blender -b --python-exit-code 1 -P blender/entwurf_ei.py -- /pfad/ausgabe            # alle Varianten
blender -b --python-exit-code 1 -P blender/entwurf_ei.py -- /pfad/ausgabe gelee      # nur eine
```

**Gewählt (Philipp, 2026-12-16): das durchscheinende Gelee-Ei mit Tupfen, in dem das Baby sitzt, mit Rissen** – `CHOSEN` im Skript, Varianten `gewaehlt`, `gewaehlt-risse-1`, `gewaehlt-risse-2`, Bild `docs/bilder/entwurf-ei-gewaehlt.png`. Sitzt das Baby im Ei, bleiben die Tupfen aus seinem Gesicht weg.

Übersicht aller Entwürfe in `docs/bilder/entwurf-ei-varianten.png`, von links: Baby zum Vergleich, Tupfen, Zickzack-Band, Riss Stufe 1, Riss Stufe 2, durchscheinendes Gelee-Ei mit Baby, Gelee-Ei mit Tupfen.

Gelernt beim Entwurf:

- Die Schale braucht etwas Eigenleuchten (`glow`), sonst wird Cremeweiß im Schatten grau.
- Risse gehören in die Sammlung `NoLine`. Sonst zieht die Kontur einen Umriss um jede Risslinie, und die Risse werden so dick wie der Umriss.
- Das Baby für den Vergleich ist aus `durchstich.py` abgeschrieben (`BABY`), weil sich jenes Skript ohne Ausgabe nicht laden lässt. In M3.1 (`base.py`) sollten die Formen an einer Stelle stehen.

**Vorschlag für die Ebenen im Browser (für M3.11, hängt am Format aus M2.3):**

| Ebene | Inhalt | im Browser |
| --- | --- | --- |
| Schale | Eiform mit Glanz und Kontur, wie der Körper einer Form | verformt wie der Körper: Wackeln, Delle beim Stupsen, Nachwabbeln |
| Muster | Tupfen oder Band, eigene Ebene über der Schale | mitverformt; austauschbar, ohne die Schale neu zu rendern |
| Risse | Zustände wie die Augen: keine, Stufe 1, Stufe 2 (weitere möglich), zugeschnitten auf die obere Hälfte | mitverformt; die Stufe folgt der Hilfe beim Schlüpfen |
| Inhalt | nur beim durchscheinenden Ei: das Baby als eigene Ebene hinter der Schale | bewegt sich für sich: atmet, blinzelt, drückt gegen die Schale |
| Hälften | für das Aufplatzen: oberer und unterer Teil der Schale entlang der Bruchlinie | fallen beim Schlüpfen auseinander |

Augen und Mund hat das Ei nicht; das Format muss beides optional erlauben (offener Punkt in M2.3).

Nicht entschieden, nur Ideen: Muster oder Farbe des Eis aus dem Startwert, als Hinweis auf das angeborene Temperament; das Baby im durchscheinenden Ei mit geschlossenen Augen (es schläft).
