"""Favicon (2026-12-18, auf Philipps Wunsch): Mochipo groß und gut erkennbar, durchsichtiger Hintergrund.

Die Grundfigur aus `base.py` (Testrender 04, das klassische Himmelblau), eng zugeschnitten, damit
sie das Bild fast füllt. Damit sie auf hellem und dunklem Grund gleich gut lesbar ist:
- das Gelee ist hier deckend: durchscheinend nähme es die Farbe des Hintergrunds an
- um die Figur liegt ein weißer Saum wie bei einem Sticker: Auf dunklem Grund trennt er die
  Figur vom Hintergrund, auf hellem tut es die dunkle Kontur

Schreibt ein quadratisches PNG mit 1024 px; `blender/icon.sh` verkleinert es für die App.
Aufruf: blender -b --python-exit-code 1 -P blender/icon.py -- /pfad/icon.png
"""

import os
import runpy
import sys

import bpy
import numpy

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
if not argv:
    raise SystemExit("Ausgabedatei fehlt: blender -b -P blender/icon.py -- /pfad/icon.png")
target = os.path.abspath(argv[0])
here = os.path.dirname(os.path.abspath(__file__))

RENDER = 2048  # so groß gerendert, dass die zugeschnittene Figur rund 1000 px breit ist
SIZE = 1024  # Kantenlänge des fertigen Bildes
HALO = 0.045  # Breite des weißen Saums, Anteil der Kantenlänge
MARGIN = 0.01  # durchsichtiger Rand außen, Anteil der Kantenlänge

# Grundfigur ohne eigenes Rendern (base.py rendert nur mit Argumenten nach „--“)
saved = sys.argv
sys.argv = sys.argv[: sys.argv.index("--")]
# Etwas größere Augen als in Testrender 04: Auf 32 px muss das Gesicht noch zu lesen sein
base = runpy.run_path(os.path.join(here, "base.py"), init_globals={"FORM": {"eye_size": 1.15}})
sys.argv = saved

sc = base["sc"]
jelly = bpy.data.materials["Jelly"]
base["node_of_type"](jelly.node_tree, "ShaderNodeBsdfPrincipled").inputs["Alpha"].default_value = 1.0

r = sc.render
r.resolution_x = r.resolution_y = RENDER
r.line_thickness = 3.0 * RENDER / 768 * 1.6  # kräftigere Kontur: Sie trägt die Figur auf hellem Grund
r.image_settings.file_format = "PNG"
r.image_settings.color_mode = "RGBA"
raw = target + ".roh.png"
r.filepath = raw
bpy.ops.render.render(write_still=True, scene=sc.name)

image = bpy.data.images.load(raw)
pixels = numpy.empty(RENDER * RENDER * 4, dtype=numpy.float32)
image.pixels.foreach_get(pixels)
bpy.data.images.remove(image)
os.remove(raw)
rgba = pixels.reshape(RENDER, RENDER, 4)  # Zeile 0 ist unten

# Auf die Figur zuschneiden, quadratisch, mit Platz für Saum und Rand
shown = rgba[:, :, 3] > 0.01
rows = numpy.flatnonzero(shown.any(axis=1))
cols = numpy.flatnonzero(shown.any(axis=0))
height, width = rows[-1] - rows[0] + 1, cols[-1] - cols[0] + 1
side = int(max(height, width) / (1 - 2 * (HALO + MARGIN)))
canvas = numpy.zeros((side, side, 4), dtype=numpy.float32)
top = (side - height) // 2
left = (side - width) // 2
canvas[top : top + height, left : left + width] = rgba[rows[0] : rows[-1] + 1, cols[0] : cols[-1] + 1]

# Weißer Saum: die Deckkraft der Figur Pixel für Pixel aufgeweitet (abwechselnd mit und ohne
# Diagonale, das ergibt fast einen Kreis), dann weich gezeichnet
alpha = canvas[:, :, 3]
halo = alpha.copy()
for step in range(int(HALO * side)):
    grown = numpy.maximum.reduce([halo, numpy.roll(halo, 1, 0), numpy.roll(halo, -1, 0), numpy.roll(halo, 1, 1), numpy.roll(halo, -1, 1)])
    if step % 2:
        grown = numpy.maximum.reduce([grown, *(numpy.roll(numpy.roll(halo, dy, 0), dx, 1) for dy in (-1, 1) for dx in (-1, 1))])
    halo = grown
for _ in range(3):
    halo = (halo + numpy.roll(halo, 1, 0) + numpy.roll(halo, -1, 0) + numpy.roll(halo, 1, 1) + numpy.roll(halo, -1, 1)) / 5
halo = numpy.clip(halo * 1.2, 0, 1)

# Figur über den Saum legen (vormultipliziert rechnen, dann zurück)
out = numpy.zeros_like(canvas)
figure_alpha = alpha[:, :, None]
color = canvas[:, :, :3] * figure_alpha + 1.0 * halo[:, :, None] * (1 - figure_alpha)
out_alpha = figure_alpha[:, :, 0] + halo * (1 - figure_alpha[:, :, 0])
out[:, :, :3] = numpy.where(out_alpha[:, :, None] > 0, color / numpy.maximum(out_alpha[:, :, None], 1e-6), 0)
out[:, :, 3] = out_alpha

result = bpy.data.images.new("Icon", side, side, alpha=True)
result.pixels.foreach_set(out.ravel())
result.scale(SIZE, SIZE)
result.filepath_raw = target
result.file_format = "PNG"
result.save()
print("Icon: fertig ->", target)
