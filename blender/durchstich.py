"""Grafik-Durchstich (M0.8): rendert die Figur aus `entwurf_testrender04.py` auf zwei Arten.

1. Ebenen für die Verformung im Browser: Körper, Gesicht (Bäckchen, Mund), Augen –
   je ein Standbild mit 1024 px, dazu `ebenen.json` mit den Ankerpunkten.
2. Vergleich nach altem Plan: die Animation „Hüpfen“ als 16 Einzelbilder mit 512 px.

Aufruf:  blender -b -P blender/durchstich.py -- /pfad/ausgabeordner
Danach die PNGs nach WebP wandeln und nach `public/durchstich/` legen (siehe blender/README.md).
"""

import json
import math
import os
import runpy
import sys

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
if not argv:
    raise SystemExit("Ausgabeordner fehlt: blender -b -P blender/durchstich.py -- /pfad")
out_dir = os.path.abspath(argv[0])
os.makedirs(out_dir, exist_ok=True)

# Szene aus dem Entwurf bauen, ohne dass der Entwurf selbst rendert
saved_argv = sys.argv
sys.argv = sys.argv[: sys.argv.index("--")]
runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), "entwurf_testrender04.py"))
sys.argv = saved_argv

sc = bpy.data.scenes["Mochi"]
cam = sc.camera
r = sc.render
r.image_settings.file_format = "PNG"
r.image_settings.color_mode = "RGBA"

figure = [o for o in sc.collection.all_objects if o.type in {"MESH", "CURVE"}]


def group(*prefixes):
    return [o for o in figure if o.name.startswith(prefixes)]


LAYERS = {
    "koerper": group("Body", "Bubble"),
    "gesicht": group("Blush", "Mouth"),
    "augen": group("Eye", "Glint"),
}


def render(path, visible):
    for o in figure:
        o.hide_render = o not in visible
    r.filepath = path
    bpy.ops.render.render(write_still=True, scene=sc.name)


def image_box(objects, pad=0.0):
    """Umriss der Objekte im Bild: [links, unten, rechts, oben], 0..1, Ursprung unten links."""
    deps = bpy.context.evaluated_depsgraph_get()
    xs, ys = [], []
    for o in objects:
        ev = o.evaluated_get(deps)
        mesh = ev.to_mesh()
        for v in mesh.vertices:
            p = world_to_camera_view(sc, cam, ev.matrix_world @ v.co)
            xs.append(p.x)
            ys.append(p.y)
        ev.to_mesh_clear()
    return [min(xs) - pad, min(ys) - pad, max(xs) + pad, max(ys) + pad]


# --- 1. Ebenen ---
SIZE = 1024
r.resolution_x = r.resolution_y = SIZE
r.line_thickness = 3.0 * SIZE / 768
bpy.context.view_layer.update()

body_box = image_box(group("Body"))
pad = 10 / SIZE  # Platz für Kontur und Kantenglättung
meta = {
    "size": SIZE,
    "body": body_box,
    "eyes": [image_box(group(f"Eye{sx}") , pad) for sx in (-1, 1)],
}
# Glanzpunkte gehören zum jeweiligen Auge und liegen innerhalb seines Umrisses
for name, objects in LAYERS.items():
    render(os.path.join(out_dir, f"{name}.png"), objects)

# --- 2. Vergleich: „Hüpfen“ als vorgerenderte Bildfolge ---
FRAME = 512
ORTHO = 3.6  # mehr Bildausschnitt, damit der Sprung ins Bild passt
ground_z = min((o.matrix_world @ v.co).z for o in group("Body") for v in o.data.vertices)
root = bpy.data.objects.new("Root", None)
sc.collection.objects.link(root)
root.location = (0, 0, ground_z)
bpy.context.view_layer.update()
for o in figure:
    world = o.matrix_world.copy()
    o.parent = root
    o.matrix_world = world

# (Höhe über dem Boden, Stauchung in der Höhe) je Bild, 12 Bilder pro Sekunde
HOP = [
    (0.00, 1.00), (0.00, 0.90), (0.00, 0.78), (0.00, 0.80),
    (0.06, 1.20), (0.30, 1.14), (0.46, 1.04), (0.50, 1.00),
    (0.42, 1.03), (0.22, 1.10), (0.00, 0.74), (0.00, 0.86),
    (0.00, 1.10), (0.00, 0.95), (0.00, 1.03), (0.00, 0.99),
]
cam.data.ortho_scale = ORTHO
cam.data.shift_y = 0.12
r.resolution_x = r.resolution_y = FRAME
r.line_thickness = 3.0 * FRAME / 768 * 2.9 / ORTHO
frames_dir = os.path.join(out_dir, "huepfen")
os.makedirs(frames_dir, exist_ok=True)
for i, (height, squash) in enumerate(HOP):
    wide = 1 / math.sqrt(squash)
    root.scale = (wide, wide, squash)
    root.location = (0, 0, ground_z + height)
    bpy.context.view_layer.update()
    if i == 0:
        meta["sprite"] = {
            "frame": FRAME,
            "columns": 4,
            "count": len(HOP),
            "fps": 12,
            "body": image_box(group("Body")),
        }
    render(os.path.join(frames_dir, f"{i:02d}.png"), figure)

with open(os.path.join(out_dir, "ebenen.json"), "w", encoding="utf-8") as f:
    json.dump(meta, f, indent="\t")
    f.write("\n")
print("Durchstich: fertig ->", out_dir)
