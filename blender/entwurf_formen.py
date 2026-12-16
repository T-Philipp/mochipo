"""Entwurf aller Formen (M3.12, vorgezogen am 2026-12-16): Blättchen und Merkmale.

Rendert jede Form aus `formen.py` als ganzes Bild zum Ansehen, dazu Reifeform und Senior als
Varianten (`EXTRA`). Ohne Rig und ohne Ebenen – die Ebenen fürs Spiel macht `durchstich.py`.
Kamera und Maßstab sind für alle gleich, die Größen je Stufe entsprechen dem Spiel.

Aufruf in Blender 5.3:
    blender -b --python-exit-code 1 -P blender/entwurf_formen.py -- /pfad/ausgabeordner [form …]
Ohne Form entstehen alle aus `FORMS` und `EXTRA`, je eine PNG-Datei mit 512 px.
"""

import os
import runpy
import sys

import bpy

here = os.path.dirname(os.path.abspath(__file__))
argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
if not argv:
    raise SystemExit("Ausgabeordner fehlt: blender -b -P blender/entwurf_formen.py -- /pfad")
out_dir = os.path.abspath(argv[0])
only = argv[1:]
os.makedirs(out_dir, exist_ok=True)

SIZE = 512
formen = runpy.run_path(os.path.join(here, "formen.py"))
FORMS, EXTRA, SPROUTS = formen["FORMS"], formen["EXTRA"], formen["SPROUTS"]


def render(name, form, variant=None):
    sprout = {"bloom": "bloom", "senior": "seed"}.get(variant, SPROUTS[form["stage"]][0])
    entwurf = formen["build"](name, form, [sprout], faded=variant == "senior")
    sc = bpy.data.scenes["Mochi"]
    # Ausschnitt für alle Formen gleich: Platz für Blättchen und Pusteblume
    sc.camera.data.ortho_scale = 3.3
    entwurf["tgt"].location.z = 0.2
    r = sc.render
    r.resolution_x = r.resolution_y = SIZE
    r.line_thickness = 3.0 * SIZE / 768
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGBA"
    r.filepath = os.path.join(out_dir, f"{name}.png")
    bpy.ops.render.render(write_still=True, scene=sc.name)


jobs = [(name, form, None) for name, form in FORMS.items()]
jobs += [(name, FORMS[base], variant) for name, (base, variant) in EXTRA.items()]
for name, form, variant in jobs:
    if only and name not in only:
        continue
    render(name, form, variant)
    print("Form fertig:", name)
print("Formen: fertig ->", out_dir)
