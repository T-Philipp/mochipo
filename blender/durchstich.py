"""Werkbank für das Grunddesign (M0.8, M0.6): rendert die Figur aus `entwurf_testrender04.py` in Ebenen.

- Körper und Gesicht (Bäckchen) als Standbilder mit 1024 px
- Augen je Zustand (offen, Lachen, zu, Spirale), zugeschnitten auf den Augenbereich
- Effekt-Elemente (Herz, Tropfen, Funkeln, Bläschen, Wölkchen) mit je 256 px
- `ebenen.json` mit der Lage von Körper, Augen und Mund im Bild

Der Mund wird nicht gerendert: Der Browser zeichnet ihn als Kurve.

Aufruf:  blender -b -P blender/durchstich.py -- /pfad/ausgabeordner
Danach die PNGs zusammenfügen, nach WebP wandeln und nach `public/durchstich/` legen (siehe blender/README.md).
"""

import json
import math
import os
import runpy
import sys

import bmesh
import bpy
from bpy_extras.object_utils import world_to_camera_view

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
if not argv:
    raise SystemExit("Ausgabeordner fehlt: blender -b -P blender/durchstich.py -- /pfad")
out_dir = os.path.abspath(argv[0])
os.makedirs(out_dir, exist_ok=True)

# Szene aus dem Entwurf bauen, ohne dass der Entwurf selbst rendert
saved_argv = sys.argv
sys.argv = sys.argv[: sys.argv.index("--")]
entwurf = runpy.run_path(
    os.path.join(os.path.dirname(os.path.abspath(__file__)), "entwurf_testrender04.py")
)
sys.argv = saved_argv

sc = bpy.data.scenes["Mochi"]
layer = sc.view_layers[0]
cam = sc.camera
r = sc.render
r.image_settings.file_format = "PNG"
r.image_settings.color_mode = "RGBA"
surf, link, mat, noline = entwurf["surf"], entwurf["link"], entwurf["mat"], entwurf["noline"]
eye_m, glint_m, tgt = entwurf["eye_m"], entwurf["glint_m"], entwurf["tgt"]


def curve_on_surface(name, points, thickness, material):
    """Dicke Linie auf der Körperoberfläche: `points` sind (x, z) von vorn gesehen."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = thickness
    cu.bevel_resolution = 4
    cu.use_fill_caps = True
    sp = cu.splines.new("NURBS")
    world = []
    for x, z in points:
        loc, n = surf(x, z)
        world.append(loc + n * (thickness * 0.6))
    sp.points.add(len(world) - 1)
    for p, c in zip(sp.points, world):
        p.co = (*c, 1)
    sp.order_u = 3
    sp.use_endpoint_u = True
    cu.materials.append(material)
    return link(bpy.data.objects.new(name, cu))


# --- Weitere Augenzustände: Lachen (Bogen nach oben), zu (Bogen nach unten), Spirale ---
EYE_X, EYE_Z, ARC = 0.33, 0.15, 0.125
for sx in (-1, 1):
    cx = EYE_X * sx
    steps = [i / 6 * 2 - 1 for i in range(7)]
    curve_on_surface(
        f"Happy{sx}", [(cx + t * ARC, EYE_Z - 0.05 + 0.1 * (1 - t * t)) for t in steps], 0.044, eye_m
    )
    curve_on_surface(
        f"Closed{sx}", [(cx + t * ARC, EYE_Z + 0.02 - 0.07 * (1 - t * t)) for t in steps], 0.04, eye_m
    )
    spiral = []
    for i in range(25):
        angle = i * math.radians(30)
        radius = 0.015 + 0.105 * i / 24
        spiral.append((cx + sx * radius * math.cos(angle), EYE_Z + radius * math.sin(angle)))
    curve_on_surface(f"Spiral{sx}", spiral, 0.03, eye_m)

layer.update()
figure = [o for o in sc.collection.all_objects if o.type in {"MESH", "CURVE"}]


def group(*prefixes):
    return [o for o in figure if o.name.startswith(prefixes)]


def render(path, visible):
    # Erst eine Liste bilden: Wer beim Durchlaufen von all_objects Eigenschaften setzt, bricht den Durchlauf ab
    for o in [o for o in sc.collection.all_objects if o.type in {"MESH", "CURVE"}]:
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


# --- Körper und Gesicht ---
SIZE = 1024
r.resolution_x = r.resolution_y = SIZE
r.line_thickness = 3.0 * SIZE / 768
layer.update()
pad = 10 / SIZE  # Platz für Kontur und Kantenglättung

EYE_STATES = {
    "open": group("Eye", "Glint"),
    "happy": group("Happy"),
    "closed": group("Closed"),
    "spiral": group("Spiral"),
}
eye_boxes = [image_box(group(f"Eye{sx}"), pad) for sx in (-1, 1)]
# Augenbereich: umschließt alle Zustände, auf ganze Pixel gerundet
everything = image_box([o for objects in EYE_STATES.values() for o in objects], pad)
region = [
    math.floor(everything[0] * SIZE) / SIZE,
    math.floor(everything[1] * SIZE) / SIZE,
    math.ceil(everything[2] * SIZE) / SIZE,
    math.ceil(everything[3] * SIZE) / SIZE,
]
meta = {
    "size": SIZE,
    "body": image_box(group("Body")),
    "eyes": eye_boxes,
    "eyeRegion": region,
    "eyeStates": list(EYE_STATES),
    "mouth": image_box(group("Mouth")),
}

render(os.path.join(out_dir, "koerper.png"), group("Body", "Bubble"))
render(os.path.join(out_dir, "gesicht.png"), group("Blush"))

# --- Augen je Zustand, zugeschnitten auf den Augenbereich ---
r.use_border = True
r.use_crop_to_border = True
r.border_min_x, r.border_min_y, r.border_max_x, r.border_max_y = region
os.makedirs(os.path.join(out_dir, "augen"), exist_ok=True)
for i, (state, objects) in enumerate(EYE_STATES.items()):
    # Bögen und Spirale sind schmal: dünnere Kontur, damit der dunkle Kern sichtbar bleibt
    r.line_thickness = (3.0 if state == "open" else 1.5) * SIZE / 768
    render(os.path.join(out_dir, "augen", f"{i}-{state}.png"), objects)
r.use_border = False
r.use_crop_to_border = False


# --- Effekt-Elemente im selben Look ---
def new_mesh(name, build, material, modifiers=()):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    build(bm)
    for f in bm.faces:
        f.smooth = True
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = link(bpy.data.objects.new(name, me))
    o.location = tgt.location
    me.materials.append(material)
    for kind, settings in modifiers:
        mod = o.modifiers.new(kind, kind)
        for key, value in settings.items():
            setattr(mod, key, value)
    return o


def outline(points):
    """Fläche in der Ebene vor der Kamera aus einer Liste von (x, z)."""

    def build(bm):
        bm.faces.new([bm.verts.new((x, 0, z)) for x, z in points])

    return build


def ball(radius, at=(0, 0, 0), shape=None):
    def build(bm):
        made = bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=radius)
        for v in made["verts"]:
            if shape:
                v.co = shape(v.co)
            v.co.x += at[0]
            v.co.y += at[1]
            v.co.z += at[2]

    return build


def clear(material):
    """Durchsichtiges Material ohne sichtbare Rückseite (sonst zeigt sich eine Naht)."""
    material.use_transparency_overlap = False
    material.use_backface_culling = True
    return material


def glint(name, at, radius):
    o = new_mesh(name, ball(radius), glint_m)
    noline.objects.link(o)
    sc.collection.objects.unlink(o)
    o.location = (tgt.location.x + at[0], tgt.location.y + at[1], tgt.location.z + at[2])
    return o


def teardrop(co):
    t = co.z / 0.3
    if t <= 0:
        return co
    t = min(t, 0.999)
    narrow = (1 - t) ** 0.6 / math.sqrt(1 - t * t)
    co.x *= narrow
    co.y *= narrow
    co.z *= 1 + 1.2 * t
    return co


heart_points = []
for i in range(40):
    t = i / 40 * 2 * math.pi
    heart_points.append(
        (
            16 * math.sin(t) ** 3 / 38,
            (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 38 + 0.06,
        )
    )
star_points = [
    ((0.46 if i % 2 == 0 else 0.13) * math.sin(i * math.pi / 4), (0.46 if i % 2 == 0 else 0.13) * math.cos(i * math.pi / 4))
    for i in range(8)
]
puffy = (("SOLIDIFY", {"thickness": 0.26, "offset": 0}), ("BEVEL", {"width": 0.1, "segments": 4}))
flat = (("SOLIDIFY", {"thickness": 0.12, "offset": 0}), ("BEVEL", {"width": 0.03, "segments": 3}))

EFFECTS = {
    "heart": [
        new_mesh("FxHeart", outline(heart_points), mat("FxHeart", (1.0, 0.3, 0.42), rough=0.15, coat=1.0), puffy),
        glint("FxHeartGlint", (-0.17, -0.3, 0.2), 0.05),
    ],
    "drop": [
        new_mesh(
            "FxDrop",
            ball(0.3, (0, 0, -0.12), teardrop),
            clear(mat("FxDrop", (0.5, 0.8, 1.0), rough=0.08, alpha=0.9, coat=1.0, method="BLENDED")),
        ),
        glint("FxDropGlint", (-0.1, -0.3, -0.1), 0.05),
    ],
    "sparkle": [new_mesh("FxSparkle", outline(star_points), mat("FxSparkle", (1.0, 0.84, 0.28), rough=0.3, emit=1.1), flat)],
    "bubble": [
        new_mesh(
            "FxBubble",
            ball(0.36),
            clear(mat("FxBubble", (0.86, 0.95, 1.0), rough=0.05, emit=0.25, alpha=0.42, coat=1.0, method="BLENDED")),
        ),
        glint("FxBubbleGlint", (-0.14, -0.36, 0.15), 0.06),
    ],
    "puff": [
        new_mesh("FxPuffA", ball(0.22, (-0.19, 0, -0.06)), mat("FxPuff", (1, 1, 1), rough=0.7, emit=0.35)),
        new_mesh("FxPuffB", ball(0.24, (0.16, 0, -0.08)), mat("FxPuff", (1, 1, 1), rough=0.7, emit=0.35)),
        new_mesh("FxPuffC", ball(0.27, (0, 0, 0.1)), mat("FxPuff", (1, 1, 1), rough=0.7, emit=0.35)),
    ],
}
meta["effects"] = list(EFFECTS)

FX_SIZE = 256
cam.data.ortho_scale = 1.2
r.resolution_x = r.resolution_y = FX_SIZE
r.line_thickness = 5.0
layer.update()
os.makedirs(os.path.join(out_dir, "effekte"), exist_ok=True)
for i, (name, objects) in enumerate(EFFECTS.items()):
    render(os.path.join(out_dir, "effekte", f"{i}-{name}.png"), objects)

with open(os.path.join(out_dir, "ebenen.json"), "w", encoding="utf-8") as f:
    json.dump(meta, f, indent="\t")
    f.write("\n")
print("Durchstich: fertig ->", out_dir)
