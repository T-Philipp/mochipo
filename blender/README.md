# blender – Grafik-Pipeline

Python-Skripte für Blender 5.3. `entwurf_testrender04.py` baut den festgelegten Look nach und ist Ausgangspunkt für `base.py` (M3.1). Ablauf siehe `docs/konzept.md`, Abschnitt Look und Blender-Pipeline.

## Grafik-Durchstich (M0.8)

`durchstich.py` rendert die Figur aus dem Entwurf auf zwei Arten: als Ebenen (Körper, Gesicht, Augen, je 1.024 px) für die Verformung im Browser und als Bildfolge „Hüpfen“ (16 Bilder, 512 px) zum Vergleich. `ebenen.json` enthält die Lage von Körper und Augen im Bild.

```bash
blender -b -P blender/durchstich.py -- /tmp/durchstich
cd /tmp/durchstich
ffmpeg -i huepfen/%02d.png -vf tile=4x4 -frames:v 1 huepfen.png
for n in koerper gesicht augen huepfen; do cwebp -q 88 -alpha_q 95 -m 6 $n.png -o <repo>/public/durchstich/$n.webp; done
cp ebenen.json <repo>/public/durchstich/ && (cd <repo> && npm run format)
```

Wichtig für alle Skripte: Knoten nie nach Namen suchen, sondern nach Typ (`bl_idname`). Blender übersetzt Namen je nach Sprache der Oberfläche.
