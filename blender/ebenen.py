"""Helfer für die Ebenen: Bilder einstellen und rendern, Ausschnitte finden, Umrisse messen,
Beschreibungen schreiben.

Ohne eigene Szene; geladen mit `runpy.run_path(…/ebenen.py)` von `figuren.py` (Formen und Ei),
das die Helfer an `gegenstaende.py` (Effekte und Gegenstände) weiterreicht, und von `icon.py`.
"""

import json
import os

import bpy
import numpy
from bpy_extras.object_utils import world_to_camera_view

SIZE = 1024
PAD = 10 / SIZE  # Platz für Kontur und Kantenglättung
CROP_PAD = 4  # durchsichtiger Rand um jeden Ausschnitt in Pixeln: Der Filter greift sonst über den Rand
# Kontur der Figur: so viele Pixel bei dieser Kantenlänge, wie `base.py` sie einstellt. Größere
# und kleinere Bilder rechnen um, damit die Kontur an der Figur gleich dick bleibt
LINE_PX = 3.0
LINE_AT = 768


def srgb(linear):
    """Lineare Farbe aus Blender als sRGB 0..255, wie sie im Bild ankommt."""
    out = []
    for c in linear:
        c = max(0.0, min(1.0, c))
        c = 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055
        out.append(round(c * 255))
    return out


def line_width(size, factor=1.0):
    """Dicke der Kontur in Pixeln für ein Bild mit der Kantenlänge `size`; `factor` macht sie
    dünner (unter 1) oder kräftiger."""
    return LINE_PX * size / LINE_AT * factor


def frame(sc, size, line=1.0):
    """Stellt die Szene auf ein quadratisches PNG mit Deckkraft ein: Kantenlänge `size`, Kontur
    passend dazu (`line` wie `factor` in `line_width`)."""
    r = sc.render
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGBA"
    r.resolution_x = r.resolution_y = size
    r.line_thickness = line_width(size, line)


def meshes(sc):
    # Erst eine Liste bilden: Wer beim Durchlaufen von all_objects Eigenschaften setzt, bricht den Durchlauf ab
    return [o for o in sc.collection.all_objects if o.type in {"MESH", "CURVE"}]


def render(sc, path, visible):
    for o in meshes(sc):
        o.hide_render = o not in visible
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True, scene=sc.name)


def visible_pixels(path):
    """Ausschnitt eines gerenderten Bildes, der etwas zeigt: (links, unten, rechts, oben) in Pixeln, Ursprung unten links."""
    image = bpy.data.images.load(path)
    width, height = image.size
    pixels = numpy.empty(width * height * 4, dtype=numpy.float32)
    image.pixels.foreach_get(pixels)
    bpy.data.images.remove(image)
    shown = pixels.reshape(height, width, 4)[:, :, 3] > 0.002
    rows = numpy.flatnonzero(shown.any(axis=1))
    columns = numpy.flatnonzero(shown.any(axis=0))
    if rows.size == 0:
        raise SystemExit(f"Ebene ohne Inhalt: {path}")
    return (
        max(0, int(columns[0]) - CROP_PAD),
        max(0, int(rows[0]) - CROP_PAD),
        min(width, int(columns[-1]) + 1 + CROP_PAD),
        min(height, int(rows[-1]) + 1 + CROP_PAD),
    )


class Layers:
    """Die gerenderten Ebenen einer Figur: je Ebene ein Bild mit `SIZE` px im Ordner `folder` und
    der Ausschnitt, der etwas zeigt."""

    def __init__(self, sc, folder):
        self.sc = sc
        self.folder = folder
        # Je Ebene der Ausschnitt als Anteil des Bildes: [links, unten, rechts, oben], Ursprung unten links
        self.boxes = {}
        self.crops = []

    def shoot(self, layer_id, objects):
        path = os.path.join(self.folder, f"{layer_id}.png")
        render(self.sc, path, objects)
        left, bottom, right, top = visible_pixels(path)
        self.boxes[layer_id] = [left / SIZE, bottom / SIZE, right / SIZE, top / SIZE]
        # Für cwebp: x und y der linken oberen Ecke, Breite, Höhe
        self.crops.append(f"{layer_id}\t{left}\t{SIZE - top}\t{right - left}\t{top - bottom}")

    def write_crops(self):
        """`zuschnitt.tsv`: je Ebene eine Zeile mit ihrem Ausschnitt; `figuren.sh` schneidet danach zu."""
        with open(os.path.join(self.folder, "zuschnitt.tsv"), "w", encoding="utf-8") as f:
            f.write("\n".join(self.crops) + "\n")


def image_box(sc, objects, pad=0.0):
    """Umriss der Objekte im Bild: [links, unten, rechts, oben], 0..1, Ursprung unten links."""
    deps = bpy.context.evaluated_depsgraph_get()
    xs, ys = [], []
    for o in objects:
        ev = o.evaluated_get(deps)
        mesh = ev.to_mesh()
        for v in mesh.vertices:
            p = world_to_camera_view(sc, sc.camera, ev.matrix_world @ v.co)
            xs.append(p.x)
            ys.append(p.y)
        ev.to_mesh_clear()
    return [min(xs) - pad, min(ys) - pad, max(xs) + pad, max(ys) + pad]


def thick_curve(name, points, thickness, material, link):
    """Strich mit runder Dicke durch die Punkte, etwa ein Augenbogen oder ein Fühler."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = thickness
    cu.bevel_resolution = 4
    cu.use_fill_caps = True
    sp = cu.splines.new("NURBS")
    sp.points.add(len(points) - 1)
    for p, c in zip(sp.points, points):
        p.co = (*c, 1)
    sp.order_u = 3
    sp.use_endpoint_u = True
    cu.materials.append(material)
    return link(bpy.data.objects.new(name, cu))


def write_json(path, data):
    """Schreibt eine Beschreibung (`figur.json`, `effekte.json`, `gegenstaende.json`)."""
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent="\t")
        f.write("\n")
