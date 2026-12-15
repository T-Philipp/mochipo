# blender – Grafik-Pipeline

Python-Skripte für Blender 5.3. `entwurf_testrender04.py` baut den festgelegten Look nach und ist Ausgangspunkt für `base.py` (M3.1). Ablauf siehe `docs/konzept.md`, Abschnitt Look und Blender-Pipeline.

## Werkbank für Grafik und Ausdruck (M0.8, M0.6)

`durchstich.py` rendert die Figur aus dem Entwurf in Ebenen: Körper und Gesicht (Bäckchen) mit 1.024 px, die Augen je Zustand (offen, Lachen, zu, Spirale) zugeschnitten auf den Augenbereich, dazu fünf Effekt-Bilder mit 256 px (Herz, Tropfen, Funkeln, Bläschen, Wölkchen). `ebenen.json` enthält die Lage von Körper, Augen und Mund im Bild. Der Mund wird nicht gerendert, der Browser zeichnet ihn.

```bash
blender -b -P blender/durchstich.py -- /tmp/durchstich
cd /tmp/durchstich
ffmpeg -i augen/0-open.png -i augen/1-happy.png -i augen/2-closed.png -i augen/3-spiral.png -filter_complex vstack=4 augen.png
ffmpeg -i effekte/0-heart.png -i effekte/1-drop.png -i effekte/2-sparkle.png -i effekte/3-bubble.png -i effekte/4-puff.png -filter_complex hstack=5 effekte.png
for n in koerper gesicht augen effekte; do cwebp -q 88 -alpha_q 95 -m 6 $n.png -o <repo>/public/durchstich/$n.webp; done
cp ebenen.json <repo>/public/durchstich/ && (cd <repo> && npm run format)
```

Die Reihenfolge der Augenzustände und Effekt-Bilder muss zu `EYE_STATES` in `src/spike/face.ts` und `EFFECT_SPRITES` in `src/spike/effects.ts` passen.

Wichtig für alle Skripte:

- Knoten nie nach Namen suchen, sondern nach Typ (`bl_idname`). Blender übersetzt Namen je nach Sprache der Oberfläche.
- Beim Durchlaufen von `all_objects` keine Eigenschaften setzen, sondern erst eine Liste bilden. Sonst bricht der Durchlauf stillschweigend ab.
