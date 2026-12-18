"""Helfer für die Ebenen (M3.1, 2026-12-18, AV): rendern, Ausschnitte finden, Umrisse messen.

Ohne eigene Szene; geladen mit `runpy.run_path(…/ebenen.py)` von `durchstich.py` (Formen und
Ei) und weitergereicht an `gegenstaende.py` (Effekte und Gegenstände).
"""

import bpy
import numpy
from bpy_extras.object_utils import world_to_camera_view

SIZE = 1024
PAD = 10 / SIZE  # Platz für Kontur und Kantenglättung
CROP_PAD = 4  # durchsichtiger Rand um jeden Ausschnitt in Pixeln: Der Filter greift sonst über den Rand


def srgb(linear):
    """Lineare Farbe aus Blender als sRGB 0..255, wie sie im Bild ankommt."""
    out = []
    for c in linear:
        c = max(0.0, min(1.0, c))
        c = 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055
        out.append(round(c * 255))
    return out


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
