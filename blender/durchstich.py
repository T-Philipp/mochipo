"""Platzhalter-Figuren (M0.8, M0.6, M2.3): rendert Figuren in Ebenen für den Browser.

Je Form aus `FORMS` (gebaut mit `entwurf_testrender04.py`, abgewandelt über Stellgrößen):
- Ebenen aus einem Bild mit 1024 px: Körper, Gesicht (Bäckchen), bei Bedarf weitere
  (z. B. ein Blättchen). `zuschnitt.tsv` nennt je Ebene den Ausschnitt, der etwas zeigt
- Augen je Zustand (offen, Lachen, zu, Spirale), zugeschnitten auf den Augenbereich
- `figur.json`: Beschreibung im Ebenen-Format (siehe `src/scene/figure.ts` und
  `docs/konzept.md`, „Format der Ebenen“)

Dazu einmal für alle Formen: Effekt-Elemente (Herz, Tropfen, Funkeln, Bläschen, Wölkchen)
mit je 256 px und `effekte.json`.

Der Mund wird nicht gerendert: Der Browser zeichnet ihn als Kurve.

Aufruf über `blender/durchstich.sh` oder direkt:
    blender -b -P blender/durchstich.py -- /pfad/ausgabeordner
"""

import json
import math
import os
import runpy
import sys

import bmesh
import bpy
import numpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
if not argv:
    raise SystemExit("Ausgabeordner fehlt: blender -b -P blender/durchstich.py -- /pfad")
out_dir = os.path.abspath(argv[0])
os.makedirs(out_dir, exist_ok=True)
here = os.path.dirname(os.path.abspath(__file__))

# Formen: Stellgrößen für `entwurf_testrender04.py`. Ohne Angaben entsteht Testrender 04.
FORMS = {
    "adult": {},
    "baby": {
        "scale": 0.62,
        "height": 1.0,
        "widen": 0.08,
        "color": (1.0, 0.62, 0.72),
        "line": (0.42, 0.16, 0.26),
        "eye_x": 0.31,
        "eye_z": 0.0,
        "eye_size": 1.25,
        "blush": (0.58, -0.22),
        "mouth_z": -0.2,
        "sprout": True,
    },
}
EYE_STATE_NAMES = ["open", "happy", "closed", "spiral"]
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


def render_form(name, form):
    target = os.path.join(out_dir, name)
    os.makedirs(os.path.join(target, "eyes"), exist_ok=True)

    # Szene aus dem Entwurf bauen, ohne dass der Entwurf selbst rendert
    saved_argv = sys.argv
    sys.argv = sys.argv[: sys.argv.index("--")]
    entwurf = runpy.run_path(os.path.join(here, "entwurf_testrender04.py"), init_globals={"FORM": form})
    sys.argv = saved_argv

    sc = bpy.data.scenes["Mochi"]
    layer = sc.view_layers[0]
    r = sc.render
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGBA"
    surf, link, mat, body = entwurf["surf"], entwurf["link"], entwurf["mat"], entwurf["body"]
    eye_m, F, S, E = entwurf["eye_m"], entwurf["F"], entwurf["S"], entwurf["E"]

    def on_surface(points, thickness):
        world = []
        for x, z in points:
            loc, n = surf(x, z)
            world.append(loc + n * (thickness * 0.6))
        return world

    # Weitere Augenzustände: Lachen (Bogen nach oben), zu (Bogen nach unten), Spirale
    eye_z, arc = F["eye_z"] * S, 0.125 * E
    for sx in (-1, 1):
        cx = F["eye_x"] * S * sx
        steps = [i / 6 * 2 - 1 for i in range(7)]
        happy = [(cx + t * arc, eye_z + (-0.05 + 0.1 * (1 - t * t)) * E) for t in steps]
        closed = [(cx + t * arc, eye_z + (0.02 - 0.07 * (1 - t * t)) * E) for t in steps]
        spiral = []
        for i in range(25):
            angle = i * math.radians(30)
            radius = (0.015 + 0.105 * i / 24) * E
            spiral.append((cx + sx * radius * math.cos(angle), eye_z + radius * math.sin(angle)))
        thick_curve(f"Happy{sx}", on_surface(happy, 0.044 * E), 0.044 * E, eye_m, link)
        thick_curve(f"Closed{sx}", on_surface(closed, 0.04 * E), 0.04 * E, eye_m, link)
        thick_curve(f"Spiral{sx}", on_surface(spiral, 0.03 * E), 0.03 * E, eye_m, link)

    # Zusätzliche Ebene: ein Blättchen auf dem Kopf
    if form.get("sprout"):
        _, top, _, _ = body.ray_cast(Vector((0, 0, 5)), Vector((0, 0, -1)))
        green = mat("Sprout", (0.36, 0.72, 0.3), rough=0.25, coat=1.0)
        stem = [top + Vector(p) * S for p in ((0, 0, -0.03), (0.02, 0, 0.1), (-0.01, 0, 0.2))]
        thick_curve("SproutStem", stem, 0.022 * S, green, link)
        for sx, tilt in ((-1, 38), (1, -32)):
            me = bpy.data.meshes.new("SproutLeaf")
            bm = bmesh.new()
            bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=12, radius=1.0)
            for f in bm.faces:
                f.smooth = True
            bm.to_mesh(me)
            bm.free()
            leaf = link(bpy.data.objects.new(f"SproutLeaf{sx}", me))
            leaf.scale = (0.13 * S, 0.035 * S, 0.065 * S)
            leaf.rotation_euler = (0, math.radians(tilt), 0)
            leaf.location = top + Vector((0.11 * sx, 0, 0.24 + 0.03 * sx)) * S
            me.materials.append(green)

    layer.update()
    figure = meshes(sc)

    def group(*prefixes):
        return [o for o in figure if o.name.startswith(prefixes)]

    r.resolution_x = r.resolution_y = SIZE
    r.line_thickness = 3.0 * SIZE / 768
    layer.update()

    states = {
        "open": group("Eye", "Glint"),
        "happy": group("Happy"),
        "closed": group("Closed"),
        "spiral": group("Spiral"),
    }
    assert list(states) == EYE_STATE_NAMES
    # Augenbereich: umschließt alle Zustände, auf ganze Pixel gerundet; je Auge eine Hälfte
    everything = image_box(sc, [o for objects in states.values() for o in objects], PAD)
    region = [
        math.floor(everything[0] * SIZE) / SIZE,
        math.floor(everything[1] * SIZE) / SIZE,
        math.ceil(everything[2] * SIZE) / SIZE,
        math.ceil(everything[3] * SIZE) / SIZE,
    ]
    middle = (region[0] + region[2]) / 2
    centers = []
    for sx in (-1, 1):
        box = image_box(sc, group(f"Eye{sx}"))
        centers.append([(box[0] + box[2]) / 2, (box[1] + box[3]) / 2])

    # (stabile ID, Bildname, Objekte) – die ID bleibt, auch wenn ein Skin das Bild tauscht
    layers = [("body", group("Body", "Bubble")), ("face", group("Blush"))]
    if group("Sprout"):
        layers.append(("sprout", group("Sprout")))
    boxes = {}
    crops = []
    for layer_id, objects in layers:
        path = os.path.join(target, f"{layer_id}.png")
        render(sc, path, objects)
        left, bottom, right, top = visible_pixels(path)
        boxes[layer_id] = [left / SIZE, bottom / SIZE, right / SIZE, top / SIZE]
        # Für cwebp: x und y der linken oberen Ecke, Breite, Höhe
        crops.append(f"{layer_id}\t{left}\t{SIZE - top}\t{right - left}\t{top - bottom}")
    with open(os.path.join(target, "zuschnitt.tsv"), "w", encoding="utf-8") as f:
        f.write("\n".join(crops) + "\n")

    # Augen je Zustand, zugeschnitten auf den Augenbereich
    r.use_border = True
    r.use_crop_to_border = True
    r.border_min_x, r.border_min_y, r.border_max_x, r.border_max_y = region
    for i, (state, objects) in enumerate(states.items()):
        # Bögen und Spirale sind schmal: dünnere Kontur, damit der dunkle Kern sichtbar bleibt
        r.line_thickness = (3.0 if state == "open" else 1.5) * SIZE / 768
        render(sc, os.path.join(target, "eyes", f"{i}-{state}.png"), objects)
    r.use_border = False
    r.use_crop_to_border = False

    body_box = image_box(sc, group("Body"))
    left_eye = image_box(sc, group("Eye-1"))

    def grid(layer_id):
        # "grid": wird mit dem Körper verformt. "box": der Ausschnitt der Figur, den das Bild zeigt
        return {"id": layer_id, "kind": "grid", "image": f"{layer_id}.webp", "box": boxes[layer_id]}

    meta = {
        "version": 1,
        "id": name,
        "body": body_box,
        "line": srgb(F["line"]),
        # Reihenfolge = Zeichenreihenfolge. Die Bildnamen bekommen in durchstich.sh ihre Prüfsumme.
        "layers": [
            *(grid(layer_id) for layer_id, _ in layers[:2]),
            # Der Mund wird im Browser gezeichnet; hier steht nur, wo er in Ruhe sitzt
            {"id": "mouth", "kind": "mouth", "box": image_box(sc, group("Mouth"))},
            {
                "id": "eyes",
                "kind": "eyes",
                "image": "eyes.webp",
                # Nur offene Augen blinzeln und fallen zu
                "states": [{"id": state, "blinks": state == "open"} for state in EYE_STATE_NAMES],
                "region": region,
                "boxes": [
                    [region[0], region[1], middle, region[3]],
                    [middle, region[1], region[2], region[3]],
                ],
                "centers": centers,
            },
            # Alles Weitere liegt vor dem Gesicht (Blättchen, später Accessoires)
            *(grid(layer_id) for layer_id, _ in layers[2:]),
        ],
        # Benannte Ankerpunkte, an die der Browser Effekte und später Accessoires hängt
        "anchors": {
            "top": [(body_box[0] + body_box[2]) / 2, body_box[3]],
            "tear": [left_eye[0] + 0.2 * (left_eye[2] - left_eye[0]), left_eye[1]],
        },
    }
    with open(os.path.join(target, "figur.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, indent="\t")
        f.write("\n")
    return entwurf


entwurf = {}
for form_name, form_values in FORMS.items():
    entwurf = render_form(form_name, form_values)

# --- Effekt-Elemente im selben Look, einmal für alle Formen ---
sc = bpy.data.scenes["Mochi"]
layer = sc.view_layers[0]
cam = sc.camera
r = sc.render
link, mat, noline = entwurf["link"], entwurf["mat"], entwurf["noline"]
glint_m, tgt = entwurf["glint_m"], entwurf["tgt"]
# Die Kontur der Effekte ist für alle Formen gleich: das Blau aus Testrender 04
sc.view_layers[0].freestyle_settings.linesets[0].linestyle.color = (0.12, 0.26, 0.40)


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
FX_SIZE = 256
cam.data.ortho_scale = 1.2
r.resolution_x = r.resolution_y = FX_SIZE
r.line_thickness = 5.0
layer.update()
os.makedirs(os.path.join(out_dir, "effekte"), exist_ok=True)
for i, (name, objects) in enumerate(EFFECTS.items()):
    render(sc, os.path.join(out_dir, "effekte", f"{i}-{name}.png"), objects)

with open(os.path.join(out_dir, "effekte.json"), "w", encoding="utf-8") as f:
    json.dump({"version": 1, "image": "effekte.webp", "sprites": list(EFFECTS)}, f, indent="\t")
    f.write("\n")
print("Durchstich: fertig ->", out_dir)
