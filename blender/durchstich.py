"""Figuren (M0.8, M0.6, M2.3, seit M3.12 alle Formen): rendert Figuren in Ebenen für den Browser.

Je Form aus `formen.py` (Silhouette, Farbe, Merkmale, Blättchen):
- Ebenen aus einem Bild mit 1024 px: Körper (mit den Merkmalen darauf), Gesicht (Bäckchen),
  bei Bedarf eine Brille, dazu das Blättchen in jeder Fassung seiner Stufe (Erwachsene: Knospe,
  Blüte, Pusteblume). `zuschnitt.tsv` nennt je Ebene den Ausschnitt, der etwas zeigt
- Augen je Zustand (offen, Lachen, zu, Spirale), zugeschnitten auf den Augenbereich
- `figur.json`: Beschreibung im Ebenen-Format (siehe `src/scene/figure.ts` und
  `docs/konzept.md`, „Format der Ebenen“)

Dazu einmal für alle Formen: Effekt-Elemente (Herz, Tropfen, Funkeln, Bläschen, Wölkchen)
mit je 256 px und `effekte.json`, die Gegenstände (`ITEM_NAMES`) in einem Bild mit
`gegenstaende.json` und das Ei (`render_egg`, seit M2.7).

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

# Formen: Daten und Aufbau in `formen.py`
formen = runpy.run_path(os.path.join(here, "formen.py"))
FORMS, SPROUTS, FEATURES_ON_BODY = formen["FORMS"], formen["SPROUTS"], formen["FEATURES_ON_BODY"]
only = argv[1:]
# Kamera und Ziel so weit nach oben, dass Blüte und Pusteblume ins Bild passen. Beide gleich weit:
# Blickwinkel und Maßstab bleiben, die Figur ist im Browser so groß wie vorher
FRAME_LIFT = 0.6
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

    sprouts = SPROUTS[form["stage"]]
    entwurf = formen["build"](name, form, sprouts)
    entwurf["cam"].location.z += FRAME_LIFT
    entwurf["tgt"].location.z += FRAME_LIFT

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
    layers = [("body", group("Body", "Bubble", *FEATURES_ON_BODY)), ("face", group("Blush"))]
    if group("Glasses"):
        layers.append(("glasses", group("Glasses")))
    for option in sprouts:
        layers.append((f"sprout-{option}", group(f"Sprout-{option}-")))
    # Vorschaubild für die Galerie (M2.7 c): die ganze Figur mit offenen Augen, Mund und dem
    # gewöhnlichen Blättchen; durchstich.sh verkleinert es
    preview = layers[0][1] + layers[1][1] + group("Glasses", "Mouth") + states["open"] + group(f"Sprout-{sprouts[0]}-")
    layers.append(("vorschau", preview))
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
        # Vorschau für die Galerie, kein Teil der Szene
        "preview": "vorschau.webp",
        # Reihenfolge = Zeichenreihenfolge. Die Bildnamen bekommen in durchstich.sh ihre Prüfsumme.
        "layers": [
            grid("body"),
            grid("face"),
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
            # Alles Weitere liegt vor dem Gesicht: Brille, Blättchen, später Accessoires
            *([grid("glasses")] if "glasses" in boxes else []),
            # Das Blättchen: eine Fassung je Zustand, die Szene wählt (die erste ist die gewöhnliche)
            {
                "id": "sprout",
                "kind": "choice",
                "options": [
                    {"id": option, "image": f"sprout-{option}.webp", "box": boxes[f"sprout-{option}"]} for option in sprouts
                ],
            },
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


def load_ei():
    """`entwurf_ei.py` als Bibliothek: ohne Argumente baut und rendert es nichts."""
    saved = sys.argv
    sys.argv = [sys.argv[0]]
    try:
        return runpy.run_path(os.path.join(here, "entwurf_ei.py"))
    finally:
        sys.argv = saved


ei = load_ei()
# Gewählt in M3.10: das durchscheinende Gelee-Ei mit Tupfen und Baby darin
EGG = {**ei["DEFAULTS"], **ei["CHOSEN"], "cracks": 3}
EGG_STAGES = 3


def render_egg():
    """Das Ei als Figur (M2.7, aus M3.11 vorgezogen): Baby darin, Schale mit Tupfen darüber,
    Risse als Auswahl-Ebene in Stufen. Ohne Augen und Mund; das Format erlaubt das."""
    target = os.path.join(out_dir, "egg")
    os.makedirs(target, exist_ok=True)
    look = ei["build_scene"]({**ei["BABY"], "scale": EGG["inside_scale"]})
    look["cam"].location.z += FRAME_LIFT
    look["tgt"].location.z += FRAME_LIFT
    sc = bpy.data.scenes["Mochi"]
    layer = sc.view_layers[0]
    r = sc.render
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGBA"
    baby = ei["figure_objects"](sc)
    # Das Baby sitzt unten im Ei, ein wenig über der Schale (wie im Entwurf)
    lift = ei["GROUND"] + 0.07 - (-0.6625 * EGG["inside_scale"])
    for o in baby:
        o.location.z += lift
    shell = ei["build_egg"](look, EGG)
    layer.freestyle_settings.linesets[0].linestyle.color = EGG["line"]
    r.resolution_x = r.resolution_y = SIZE
    r.line_thickness = 3.0 * SIZE / 768
    layer.update()
    figure = meshes(sc)

    def cracks(stage):
        prefixes = tuple(f"Crack{k}-" for k in range(1, stage + 1))
        return [o for o in figure if o.name.startswith(prefixes)]

    layers = [
        ("inside", baby),
        ("shell", [o for o in figure if o.name == "Egg" or o.name.startswith("Dot")]),
        *[(f"crack-{k}", cracks(k)) for k in range(1, EGG_STAGES + 1)],
    ]
    boxes, crops = {}, []
    for layer_id, objects in layers:
        path = os.path.join(target, f"{layer_id}.png")
        render(sc, path, objects)
        left, bottom, right, top = visible_pixels(path)
        boxes[layer_id] = [left / SIZE, bottom / SIZE, right / SIZE, top / SIZE]
        crops.append(f"{layer_id}\t{left}\t{SIZE - top}\t{right - left}\t{top - bottom}")
    with open(os.path.join(target, "zuschnitt.tsv"), "w", encoding="utf-8") as f:
        f.write("\n".join(crops) + "\n")

    def grid(layer_id):
        return {"id": layer_id, "kind": "grid", "image": f"{layer_id}.webp", "box": boxes[layer_id]}

    body_box = image_box(sc, [shell])
    meta = {
        "version": 1,
        "id": "egg",
        "body": body_box,
        "line": srgb(EGG["line"]),
        "layers": [
            grid("inside"),
            grid("shell"),
            # Risse je Stufe; die Szene wählt „none“ für ein Ei ohne Risse
            {
                "id": "cracks",
                "kind": "choice",
                "options": [
                    {"id": str(k), "image": f"crack-{k}.webp", "box": boxes[f"crack-{k}"]} for k in range(1, EGG_STAGES + 1)
                ],
            },
        ],
        "anchors": {"top": [(body_box[0] + body_box[2]) / 2, body_box[3]]},
    }
    with open(os.path.join(target, "figur.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, indent="\t")
        f.write("\n")
    return look


entwurf = {}
# Das Ei zuerst: Effekte und Gegenstände entstehen danach in der Szene einer Form
if not only or "egg" in only:
    entwurf = render_egg()
for form_name, form_values in FORMS.items():
    if only and form_name not in only:
        continue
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

# --- Gegenstände (M2.4, aus M3.7 vorgezogen): je ein quadratisches Bild, im selben Blickwinkel wie
# Mochipo. Die Bühne zeichnet sie mit Schwerkraft, Drehung und Kontaktschatten (`src/scene/props.ts`).
# Maße in Metern wie die Figur: Mochipo ist rund 1,25 m breit, das Bild der Figur zeigt 2,9 m
FIGURE_ORTHO = 2.9
ITEM_TILE = 256
ITEM_COLUMNS = 4
# Kontur feiner als bei der Figur (3 px bei 768 px auf 2,9 m): Die Bühne zeigt Gegenstände
# um PROP_SCALE (src/scene/layout.ts) größer, dann ist die Kontur etwas feiner als Mochipos
FIGURE_LINE = 0.55 * 3.0 / 768
towards_camera = (cam.matrix_world.translation - tgt.matrix_world.translation).normalized()
face_camera = Vector((0, 0, 1)).rotation_difference(towards_camera).to_matrix()


def lathe(profile, segments=48, ripple=None):
    """Drehkörper aus (Radius, Höhe); `ripple(winkel, höhe)` verformt den Radius (Rillen)."""

    def build(bm):
        verts = [bm.verts.new((r, 0, z)) for r, z in profile]
        edges = [bm.edges.new((a, b)) for a, b in zip(verts, verts[1:])]
        bmesh.ops.spin(
            bm, geom=verts + edges, cent=(0, 0, 0), axis=(0, 0, 1), angle=2 * math.pi, steps=segments, use_duplicate=False
        )
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        if ripple:
            for v in bm.verts:
                factor = ripple(math.atan2(v.co.y, v.co.x), v.co.z)
                v.co.x *= factor
                v.co.y *= factor

    return build


def torus(major, minor, z, segments=48, rings=16):
    def build(bm):
        rows = []
        for i in range(segments):
            a = i / segments * 2 * math.pi
            row = []
            for j in range(rings):
                b = j / rings * 2 * math.pi
                radius = major + minor * math.cos(b)
                row.append(bm.verts.new((radius * math.cos(a), radius * math.sin(a), z + minor * math.sin(b))))
            rows.append(row)
        for i in range(segments):
            for j in range(rings):
                a, b = rows[i], rows[(i + 1) % segments]
                bm.faces.new((a[j], b[j], b[(j + 1) % rings], a[(j + 1) % rings]))

    return build


def box(size, at=(0, 0, 0)):
    def build(bm):
        bmesh.ops.create_cube(bm, size=1.0)
        for v in bm.verts:
            v.co.x = v.co.x * size[0] + at[0]
            v.co.y = v.co.y * size[1] + at[1]
            v.co.z = v.co.z * size[2] + at[2]

    return build


def painted_ball(radius, colors, cap=None, segments=6):
    """Kugel in Streifen (Wasserball); der Pol schaut zur Kamera, damit Drehen im Bild Rollen ist."""

    def build(bm):
        bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=24, radius=radius)
        for f in bm.faces:
            c = f.calc_center_median()
            if cap is not None and abs(c.z) > radius * 0.93:
                f.material_index = cap
            else:
                f.material_index = int((math.atan2(c.y, c.x) + math.pi) / (2 * math.pi) * segments) % segments % len(colors)
        for v in bm.verts:
            v.co = face_camera @ v.co
            v.co.z += radius

    return build


def front_dots(radius, dots, size):
    """Tupfen auf der sichtbaren Seite einer Kugel; (Winkel im Bild, Abstand von der Mitte 0..1)."""
    made = []
    right = Vector((1, 0, 0))
    up = towards_camera.cross(right).normalized()
    for angle, distance in dots:
        direction = (towards_camera * math.sqrt(max(0.0, 1 - distance * distance))
                     + (right * math.cos(angle) + up * math.sin(angle)) * distance).normalized()
        at = direction * radius
        made.append(ball(size, (at.x, at.y, at.z + radius), lambda co, d=direction: co - d * co.dot(d) * 0.6))
    return made


def soft(name, color, rough=0.45, coat=0.4, emit=0.0):
    return mat(name, color, rough=rough, coat=coat, emit=emit)


# Je Gegenstand: Teile (Aufbau, Material, ohne Kontur), Bildausschnitt in Metern, Höhe, Kugelradius
items = {}


def item(name, parts, frame, height, radius=None, glints=(), line=1.0):
    """`line`: Kontur dünner (<1) für sehr kleine Gegenstände, bei denen sie sonst das Bild füllt."""
    objects = []
    for i, (build, material, *rest) in enumerate(parts):
        # Mehrere Materialien (Wasserball): die Flächen wählen ihres über den Index
        many = material if isinstance(material, list) else [material]
        o = new_mesh(f"Item-{name}-{i}", build, many[0], rest[0] if rest else ())
        for m in many[1:]:
            o.data.materials.append(m)
        objects.append(o)
    for j, (at, size) in enumerate(glints):
        objects.append(glint(f"Item-{name}-glint-{j}", at, size))
    # Mitte des Gegenstands auf das Ziel der Kamera, der Boden liegt eine halbe Höhe darunter
    for o in objects:
        o.location.z -= height / 2
    items[name] = {"objects": objects, "frame": frame, "height": height, "radius": radius, "line": line}


bowl = soft("ItemBowl", (0.42, 0.66, 0.93), rough=0.25, coat=0.8)
bowl_inside = soft("ItemBowlInside", (0.93, 0.96, 1.0), rough=0.3, coat=0.6)
rice = soft("ItemRice", (0.99, 0.96, 0.88), rough=0.7, coat=0.0, emit=0.08)
item(
    "meal",
    [
        (lathe([(0, 0), (0.12, 0), (0.13, 0.025), (0.21, 0.07), (0.275, 0.15), (0.3, 0.2), (0.3, 0.215), (0, 0.215)]), bowl),
        (lathe([(0, 0.18), (0.27, 0.18), (0.285, 0.21), (0, 0.21)]), bowl_inside),
        (ball(0.235, (0, 0, 0.19), lambda co: Vector((co.x, co.y, co.z * 0.5))), rice),
        (
            lathe([(0, 0), (0.07, 0), (0.075, 0.012), (0.07, 0.024), (0, 0.024)]),
            soft("ItemNaruto", (1.0, 0.62, 0.72), rough=0.4),
        ),
        (ball(0.04, (-0.085, -0.07, 0.265)), soft("ItemPea", (0.42, 0.76, 0.36), rough=0.35, coat=0.5)),
        (ball(0.032, (-0.02, -0.12, 0.255)), soft("ItemPea2", (0.42, 0.76, 0.36), rough=0.35, coat=0.5)),
    ],
    frame=0.72,
    height=0.29,
)
# Die Scheibe obenauf liegt schräg zur Kamera
naruto = items["meal"]["objects"][3]
naruto.rotation_euler = (math.radians(-35), 0, 0)
naruto.location += Vector((0.08, -0.1, 0.27))

# --- Abwechslung beim Füttern (M2.15 f): Suppe und Obstteller neben der Reisschale. Gleiche
# Schale, damit alle drei gleich groß wirken und gleich in der Küche stehen
soup = soft("ItemSoup", (1.0, 0.72, 0.38), rough=0.25, coat=0.6, emit=0.06)
carrot = soft("ItemCarrot", (1.0, 0.55, 0.22), rough=0.4, coat=0.4)
herb = soft("ItemHerb", (0.42, 0.76, 0.36), rough=0.35, coat=0.5)
item(
    "meal-soup",
    [
        (lathe([(0, 0), (0.12, 0), (0.13, 0.025), (0.21, 0.07), (0.275, 0.15), (0.3, 0.2), (0.3, 0.215), (0, 0.215)]), bowl),
        (lathe([(0, 0.2), (0.27, 0.2), (0.28, 0.222), (0, 0.226)]), soup),
        (ball(0.04, (-0.08, -0.06, 0.232), lambda co: Vector((co.x, co.y, co.z * 0.5))), carrot),
        (ball(0.036, (0.09, -0.04, 0.232), lambda co: Vector((co.x, co.y, co.z * 0.5))), carrot),
        (ball(0.024, (0.0, -0.13, 0.234)), herb),
        (ball(0.022, (-0.12, 0.05, 0.234)), herb),
    ],
    frame=0.72,
    height=0.29,
)
plate = soft("ItemPlate", (0.95, 0.97, 1.0), rough=0.3, coat=0.6)
apple = soft("ItemApple", (1.0, 0.42, 0.45), rough=0.3, coat=0.6)
apple_in = soft("ItemAppleIn", (1.0, 0.95, 0.8), rough=0.5, coat=0.2)
berry = soft("ItemBerry", (0.45, 0.4, 0.85), rough=0.3, coat=0.6)
item(
    "meal-fruit",
    [
        (lathe([(0, 0), (0.2, 0), (0.3, 0.04), (0.32, 0.06), (0, 0.06)]), plate),
        (ball(0.09, (-0.09, 0.02, 0.12), lambda co: Vector((co.x, co.y * 0.6, co.z))), apple),
        (ball(0.06, (-0.04, -0.03, 0.13), lambda co: Vector((co.x, co.y * 0.4, co.z))), apple_in),
        (ball(0.085, (0.1, 0.04, 0.12), lambda co: Vector((co.x, co.y * 0.6, co.z))), apple),
        (ball(0.035, (0.02, -0.12, 0.1)), berry),
        (ball(0.032, (0.12, -0.1, 0.09)), berry),
        (ball(0.03, (-0.15, -0.1, 0.09)), berry),
    ],
    frame=0.72,
    height=0.29,
)

frosting = soft("ItemFrosting", (1.0, 0.63, 0.76), rough=0.3, coat=0.7)
item(
    "snack",
    [
        (
            lathe(
                [(0, 0), (0.11, 0), (0.115, 0.01), (0.15, 0.15), (0.12, 0.15), (0, 0.15)],
                segments=64,
                ripple=lambda angle, z: 1 + 0.045 * math.cos(angle * 18) * min(1.0, z / 0.02),
            ),
            soft("ItemLiner", (0.53, 0.84, 0.76), rough=0.5),
        ),
        (torus(0.115, 0.065, 0.165), frosting),
        (torus(0.07, 0.055, 0.235), frosting),
        (ball(0.055, (0, 0, 0.29), lambda co: Vector((co.x, co.y, co.z * (1.4 if co.z > 0 else 1)))), frosting),
        (ball(0.045, (0.01, -0.01, 0.37)), soft("ItemCherry", (0.9, 0.16, 0.26), rough=0.15, coat=1.0)),
    ],
    frame=0.48,
    height=0.42,
)


def capsule_half(side, length, radius):
    def shape(co):
        x = co.x if co.x * side > 0 else 0.0
        return Vector((x + side * (length / 2 - radius) * (1 if co.x * side > 0 else 0) - side * 0.004, co.y, co.z))

    return ball(radius, (0, 0, radius), shape)


item(
    "medicine",
    [
        (capsule_half(-1, 0.38, 0.085), soft("ItemPillWhite", (0.97, 0.97, 0.99), rough=0.12, coat=1.0)),
        (capsule_half(1, 0.38, 0.085), soft("ItemPillPink", (1.0, 0.42, 0.6), rough=0.12, coat=1.0)),
    ],
    frame=0.48,
    height=0.17,
)
items["medicine"]["objects"][0].rotation_euler.z = math.radians(-14)
items["medicine"]["objects"][1].rotation_euler.z = math.radians(-14)

sponge_pore = soft("ItemPore", (0.88, 0.66, 0.2), rough=0.8, coat=0.0)
pores = [(-0.11, 0.035), (-0.03, 0.06), (0.06, 0.03), (0.12, 0.07), (-0.07, 0.085), (0.02, 0.095)]
item(
    "sponge",
    [
        (box((0.36, 0.22, 0.12), (0, 0, 0.06)), soft("ItemSponge", (1.0, 0.84, 0.32), rough=0.75, coat=0.0, emit=0.05),
         (("BEVEL", {"width": 0.035, "segments": 4}),)),
        (box((0.36, 0.22, 0.05), (0, 0, 0.145)), soft("ItemScrub", (0.36, 0.72, 0.44), rough=0.6),
         (("BEVEL", {"width": 0.02, "segments": 3}),)),
    ],
    frame=0.48,
    height=0.17,
)
for k, (x, z) in enumerate(pores):
    o = new_mesh(f"Item-sponge-pore-{k}", ball(0.016, (x, -0.112, z), lambda co: Vector((co.x, co.y * 0.35, co.z))), sponge_pore)
    noline.objects.link(o)
    sc.collection.objects.unlink(o)
    o.location.z -= items["sponge"]["height"] / 2
    items["sponge"]["objects"].append(o)

white = soft("ItemBallWhite", (0.98, 0.98, 0.98), rough=0.4, coat=0.0, emit=0.2)
beach = [
    soft("ItemBallPink", (1.0, 0.32, 0.52), rough=0.4, coat=0.0, emit=0.2),
    white,
    soft("ItemBallYellow", (1.0, 0.75, 0.15), rough=0.4, coat=0.0, emit=0.2),
    white,
    soft("ItemBallBlue", (0.25, 0.58, 0.95), rough=0.4, coat=0.0, emit=0.2),
    white,
]
BALL_RADIUS = 0.2
item(
    "ball",
    [(painted_ball(BALL_RADIUS, beach, cap=1), beach)],
    frame=0.48,
    height=2 * BALL_RADIUS,
    radius=BALL_RADIUS,
)

TOY_RADIUS = 0.16
dots = soft("ItemToyDot", (1.0, 0.4, 0.6), rough=0.4, coat=0.0, emit=0.3)
item(
    "toy",
    [(ball(TOY_RADIUS, (0, 0, TOY_RADIUS)), soft("ItemToy", (0.3, 0.8, 0.7), rough=0.4, coat=0.0, emit=0.3))]
    + [(b, dots) for b in front_dots(TOY_RADIUS, [(0.3, 0.0), (1.9, 0.62), (3.6, 0.6), (5.2, 0.7)], 0.034)],
    frame=0.38,
    height=2 * TOY_RADIUS,
    radius=TOY_RADIUS,
)
# Tupfen ohne Kontur, sonst zerfällt die Kugel in Flecken
for o in items["toy"]["objects"][1:]:
    noline.objects.link(o)
    sc.collection.objects.unlink(o)

# Glanz der Bälle als eigenes Bild: Er dreht sich nicht mit, das Licht bleibt, wo es ist
shine = clear(mat("ItemShine", (1, 1, 1), rough=0.05, alpha=0.05, coat=1.0, method="BLENDED"))
# Glanzpunkt oben links auf der Seite zur Kamera
spot = (towards_camera * 0.75 + Vector((-0.45, 0, 0.45))).normalized() * 0.2
item("shine", [(ball(0.2, (0, 0, 0.2)), shine)], frame=0.48, height=0.4, radius=0.2,
     glints=[((spot.x, spot.y, spot.z + 0.2), 0.026)])
for o in items["shine"]["objects"]:
    if o.name not in noline.objects:
        noline.objects.link(o)
        sc.collection.objects.unlink(o)

poo = soft("ItemPoop", (0.56, 0.37, 0.25), rough=0.35, coat=0.6)
item(
    "poop",
    [
        (torus(0.13, 0.075, 0.075), poo),
        (torus(0.085, 0.062, 0.175), poo),
        (ball(0.07, (0, 0, 0.25), lambda co: Vector((co.x * (1 - 0.5 * max(0, co.z) / 0.07), co.y * (1 - 0.5 * max(0, co.z) / 0.07), co.z * (1.5 if co.z > 0 else 1)))), poo),
    ],
    frame=0.5,
    height=0.36,
)

# --- Minispiel „Blüten fangen“ (M2.6): Blüte, die vom Himmel trudelt, und der Blütenbaum
petal_pink = soft("ItemPetal", (1.0, 0.66, 0.78), rough=0.35, coat=0.5, emit=0.12)
petal_heart = soft("ItemPetalHeart", (1.0, 0.8, 0.25), rough=0.4, coat=0.3, emit=0.1)
PETAL_LIFT = 0.07


def petal_leaf(angle):
    """Ein Blütenblatt in der Ebene zur Kamera, um `angle` gedreht."""
    c, s = math.cos(angle), math.sin(angle)

    def shape(co):
        x, y, z = co.x * 0.62, co.y + 0.042, co.z * 0.22
        v = face_camera @ Vector((x * c - y * s, x * s + y * c, z))
        v.z += PETAL_LIFT
        return v

    return ball(0.045, (0, 0, 0), shape)


heart_at = towards_camera * 0.012
item(
    "petal",
    [(petal_leaf(k * 2 * math.pi / 5), petal_pink) for k in range(5)]
    + [(ball(0.02, (heart_at.x, heart_at.y, heart_at.z + PETAL_LIFT)), petal_heart)],
    frame=0.2,
    height=2 * PETAL_LIFT,
    line=0.45,
)
# Die Mitte ohne Kontur, sonst sitzt ein Ring darum
heart = items["petal"]["objects"][-1]
noline.objects.link(heart)
sc.collection.objects.unlink(heart)

bark = soft("ItemBark", (0.6, 0.42, 0.3), rough=0.7, coat=0.0)
crown_back = soft("ItemCrown", (1.0, 0.72, 0.82), rough=0.45, coat=0.3, emit=0.1)
crown_front = soft("ItemCrownFront", (1.0, 0.82, 0.88), rough=0.45, coat=0.3, emit=0.15)
item(
    "tree",
    [
        (lathe([(0, 0), (0.1, 0), (0.075, 0.12), (0.06, 0.45), (0.05, 0.62), (0, 0.62)]), bark),
        (ball(0.3, (0, 0, 0.82)), crown_back),
        (ball(0.22, (-0.25, 0, 0.7)), crown_back),
        (ball(0.23, (0.26, 0, 0.72)), crown_back),
        (ball(0.2, (-0.13, 0, 1.0)), crown_front),
        (ball(0.19, (0.15, 0, 1.0)), crown_front),
    ],
    frame=1.3,
    height=1.2,
)

# --- Verstecken auf der Wiese (M2.15 a2): Busch aus Gelee-Kugeln, groß genug, dass Mochipo
# dahinter verschwindet; ein einzelnes Blatt für den Blätterregen, der die Sicht kurz verdeckt
bush_back = soft("ItemBush", (0.42, 0.78, 0.46), rough=0.4, coat=0.45, emit=0.06)
bush_front = soft("ItemBushFront", (0.55, 0.87, 0.52), rough=0.4, coat=0.45, emit=0.1)
bush_bloom = soft("ItemBushBloom", (1.0, 0.7, 0.82), rough=0.35, coat=0.5, emit=0.15)
BUSH = 0.74  # Maßstab: groß genug für ein Baby, drei passen nebeneinander aufs Handy


BUSH_TALL = 1.45  # höher als breit: Mochipo duckt sich dahinter, nur das Blättchen lugt hervor


def bush_ball(r, at):
    x, y, z = at
    return ball(r * BUSH, (x * BUSH, y * BUSH, z * BUSH * BUSH_TALL))


item(
    "bush",
    [
        (bush_ball(0.34, (0, 0.05, 0.36)), bush_back),
        (bush_ball(0.3, (-0.36, 0.04, 0.3)), bush_back),
        (bush_ball(0.3, (0.37, 0.04, 0.3)), bush_back),
        (bush_ball(0.27, (-0.18, -0.12, 0.27)), bush_front),
        (bush_ball(0.27, (0.2, -0.12, 0.26)), bush_front),
        (bush_ball(0.24, (0.0, 0.02, 0.6)), bush_front),
        (bush_ball(0.26, (-0.2, 0.06, 0.52)), bush_back),
        (bush_ball(0.26, (0.22, 0.06, 0.5)), bush_back),
        (bush_ball(0.045, (-0.22, -0.36, 0.42)), bush_bloom),
        (bush_ball(0.04, (0.27, -0.35, 0.36)), bush_bloom),
        (bush_ball(0.038, (0.05, -0.27, 0.72)), bush_bloom),
    ],
    frame=1.5 * BUSH * 1.15,
    height=0.86 * BUSH * BUSH_TALL,
)

leaf_green = soft("ItemLeaf", (0.48, 0.82, 0.45), rough=0.4, coat=0.4, emit=0.1)
item(
    "leaf",
    [(petal_leaf(0.4), leaf_green)],
    frame=0.2,
    height=2 * PETAL_LIFT,
    line=0.45,
)

# --- Flecken auf dem Gelee (M2.15 f, AE2): flach zur Kamera wie die Blütenblätter. Matsch
# (vom Spielen auf der Wiese), Grasfleck, Krümel (vom Naschen). Die Bühne setzt sie auf den
# Körper und lässt sie mitwackeln.
def splat(radius, at, stretch=(1.0, 1.0)):
    """Ein flacher Klecks in der Ebene zur Kamera, um `at` (x, y in der Bildebene) versetzt."""
    sx, sy = stretch

    def shape(co):
        v = face_camera @ Vector((co.x * sx + at[0], co.y * sy + at[1], co.z * 0.18))
        v.z += PETAL_LIFT
        return v

    return ball(radius, (0, 0, 0), shape)


mud = soft("ItemSpotMud", (0.55, 0.38, 0.26), rough=0.6, coat=0.2)
grass = soft("ItemSpotGrass", (0.45, 0.72, 0.32), rough=0.55, coat=0.2)
crumb = soft("ItemSpotCrumb", (0.92, 0.75, 0.48), rough=0.6, coat=0.1)
item(
    "spot-mud",
    [
        (splat(0.05, (0, 0)), mud),
        (splat(0.032, (0.045, 0.02)), mud),
        (splat(0.028, (-0.04, -0.025)), mud),
        (splat(0.014, (0.07, -0.035)), mud),
    ],
    frame=0.24,
    height=2 * PETAL_LIFT,
    line=0.4,
)
item(
    "spot-grass",
    [
        (splat(0.03, (0, 0), (2.2, 0.7)), grass),
        (splat(0.024, (0.02, -0.035), (1.8, 0.6)), grass),
    ],
    frame=0.24,
    height=2 * PETAL_LIFT,
    line=0.4,
)
item(
    "spot-crumbs",
    [
        (splat(0.014, (0, 0)), crumb),
        (splat(0.011, (0.035, 0.018)), crumb),
        (splat(0.012, (-0.03, 0.022)), crumb),
        (splat(0.009, (0.012, -0.03)), crumb),
    ],
    frame=0.2,
    height=2 * PETAL_LIFT,
    line=0.4,
)

# --- Seifenblase (M2.15 a3): zarte, hellblaue Kugel mit Glanz, steigt im Bad auf
bubble_skin = soft("ItemBubble", (0.72, 0.88, 1.0), rough=0.05, coat=1.0, emit=0.14)
bubble_r = 0.135
bubble_spot = towards_camera * bubble_r + Vector((-0.035, 0, 0.035))
item(
    "bubble",
    [(ball(bubble_r, (0, 0, bubble_r)), bubble_skin)],
    frame=0.36,
    height=2 * bubble_r,
    radius=bubble_r,
    glints=[((bubble_spot.x, bubble_spot.y, bubble_spot.z + bubble_r), 0.022)],
    line=0.5,
)

# --- Fundstücke (M2.15 e): Kleinigkeiten, die Mochipo nach einer gewonnenen Runde manchmal
# findet; sie liegen danach im Zimmer an der Wand. Klein und schlicht, im Gelee-Look
FIND = 2.3  # so groß, dass man die Funde an der Wand erkennt


def flat(radius, at, scale):
    sx, sy, sz = scale
    at = tuple(v * FIND for v in at)
    return ball(radius * FIND, at, lambda co: Vector((co.x * sx, co.y * sy, co.z * sz)))


def fball(radius, at):
    return ball(radius * FIND, tuple(v * FIND for v in at))


shell_m = soft("ItemFindShell", (1.0, 0.82, 0.74), rough=0.3, coat=0.7, emit=0.05)
item(
    "find-shell",
    [(flat(0.05, (dx, 0, 0.03 + abs(dx) * -0.3), (0.45, 0.8, 0.5)), shell_m) for dx in (-0.06, -0.03, 0, 0.03, 0.06)]
    + [(flat(0.03, (0, 0.02, 0.015), (1.2, 0.6, 0.5)), shell_m)],
    frame=0.26 * FIND,
    height=0.08 * FIND,
    line=0.5,
)
item(
    "find-pebble",
    [(flat(0.06, (0, 0, 0.028), (1.2, 0.9, 0.45)), soft("ItemFindPebble", (0.55, 0.68, 0.82), rough=0.25, coat=0.8))],
    frame=0.26 * FIND,
    height=0.06 * FIND,
    line=0.5,
)
feather_m = soft("ItemFindFeather", (0.98, 0.96, 1.0), rough=0.5, coat=0.2, emit=0.05)
item(
    "find-feather",
    [(flat(0.07, (0, 0, 0.02), (0.38, 1.4, 0.15)), feather_m),
     (flat(0.006, (0, 0.0, 0.03), (1, 18, 1)), soft("ItemFindQuill", (0.75, 0.7, 0.85), rough=0.4))],
    frame=0.3 * FIND,
    height=0.05 * FIND,
    line=0.45,
)
clover_m = soft("ItemFindClover", (0.4, 0.78, 0.38), rough=0.35, coat=0.5, emit=0.06)
item(
    "find-clover",
    [(flat(0.035, (0.03 * math.cos(a), 0.03 * math.sin(a), 0.03), (1, 1, 0.4)), clover_m) for a in (math.pi / 2, math.pi / 2 + 2.1, math.pi / 2 + 4.2)]
    + [(flat(0.006, (0, -0.04, 0.02), (1, 6, 1)), clover_m)],
    frame=0.26 * FIND,
    height=0.06 * FIND,
    line=0.5,
)
item(
    "find-marble",
    [(fball(0.04, (0, 0, 0.04)), soft("ItemFindMarble", (0.55, 0.85, 0.95), rough=0.05, coat=1.0, emit=0.1)),
     (flat(0.025, (0.01, -0.02, 0.045), (1, 0.4, 0.4)), soft("ItemFindSwirl", (1.0, 0.55, 0.7), rough=0.1, coat=1.0))],
    frame=0.22 * FIND,
    height=0.08 * FIND,
    radius=0.04 * FIND,
    line=0.5,
)
star_m = soft("ItemFindStar", (1.0, 0.85, 0.35), rough=0.3, coat=0.6, emit=0.15)
item(
    "find-star",
    [(flat(0.03, (0.035 * math.cos(math.pi / 2 + k * 2 * math.pi / 5), 0, 0.04 + 0.035 * math.sin(math.pi / 2 + k * 2 * math.pi / 5)), (0.8, 0.35, 0.8)), star_m) for k in range(5)]
    + [(flat(0.03, (0, 0, 0.04), (1, 0.4, 1)), star_m)],
    frame=0.26 * FIND,
    height=0.12 * FIND,
    line=0.5,
)

# --- Lampe im Zimmer (seit 2026-12-17 ein Gegenstand der Bühne statt eines Bildes im Dokument):
# Stehlampe mit runder Glocke, einmal leuchtend, einmal aus
lamp_wood = soft("ItemLampWood", (0.6, 0.45, 0.34), rough=0.55, coat=0.2)
LAMP_BASE = lathe([(0, 0), (0.17, 0), (0.185, 0.025), (0.16, 0.06), (0, 0.06)])
LAMP_STEM = lathe([(0, 0.05), (0.024, 0.05), (0.024, 0.68), (0, 0.68)])
LAMP_SHADE = lathe(
    [(0, 0.98), (0.07, 0.98), (0.15, 0.94), (0.23, 0.83), (0.28, 0.7), (0.285, 0.665), (0.25, 0.655), (0, 0.655)]
)
for name, shade, bulb in [
    (
        "lamp-on",
        soft("ItemShadeOn", (1.0, 0.72, 0.28), rough=0.4, coat=0.3, emit=0.45),
        soft("ItemBulbOn", (1.0, 0.95, 0.7), rough=0.2, coat=0.5, emit=1.5),
    ),
    (
        "lamp-off",
        soft("ItemShadeOff", (0.78, 0.76, 0.86), rough=0.5, coat=0.3),
        soft("ItemBulbOff", (0.92, 0.92, 0.95), rough=0.2, coat=0.6),
    ),
]:
    item(
        name,
        [
            (LAMP_BASE, lamp_wood),
            (LAMP_STEM, lamp_wood),
            (LAMP_SHADE, shade),
            (ball(0.055, (0, 0, 0.64)), bulb),
        ],
        frame=1.1,
        height=0.98,
    )

# --- Turnmatte im Zimmer: Mochipo übt daneben Kunststücke. Flach auf dem Boden, drei weiche
# Polster nebeneinander wie bei einer Faltmatte; die Fugen dazwischen sind die Querrillen. Auf
# jedem Polster ein hellerer Spiegel, sein Rand wirkt wie eine Naht
MAT_WIDTH, MAT_DEPTH, MAT_HEIGHT = 0.8, 0.46, 0.05
MAT_PADS, MAT_GAP = 3, 0.008
# Etwas zur Kamera gekippt: Im flachen Blickwinkel der Figur sähe man die Liegefläche sonst kaum
MAT_TILT = math.radians(7)


def pad(width, depth, height, x, z=0.0, round_corner=0.35, round_side=0.4):
    """Weiches Polster (Superellipsoid): Unterseite auf Höhe `z`, Ecken und Kanten gerundet."""

    def curve(t, e):
        return math.copysign(abs(t) ** e, t)

    def build(bm):
        bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=32, radius=1.0)
        for v in bm.verts:
            d = v.co.normalized()
            up = math.asin(max(-1.0, min(1.0, d.z)))
            around = math.atan2(d.y, d.x)
            ring = curve(math.cos(up), round_side)
            v.co = Vector((
                x + width / 2 * ring * curve(math.cos(around), round_corner),
                depth / 2 * ring * curve(math.sin(around), round_corner),
                z + height / 2 * (1 + curve(math.sin(up), round_side)),
            ))

    return build


mat_blue = soft("ItemMat", (0.09, 0.28, 0.66), rough=0.6, coat=0.45)
mat_panel = soft("ItemMatPanel", (0.16, 0.4, 0.8), rough=0.7, coat=0.1)
pad_width = (MAT_WIDTH - (MAT_PADS - 1) * MAT_GAP) / MAT_PADS
pad_x = [(k - (MAT_PADS - 1) / 2) * (pad_width + MAT_GAP) for k in range(MAT_PADS)]
item(
    "mat",
    [(pad(pad_width, MAT_DEPTH, MAT_HEIGHT, x), mat_blue) for x in pad_x]
    + [(pad(pad_width - 0.05, MAT_DEPTH - 0.06, 0.008, x, MAT_HEIGHT - 0.007, round_side=0.3), mat_panel) for x in pad_x],
    frame=0.92,
    height=MAT_HEIGHT,
    line=0.75,
)
for k, o in enumerate(items["mat"]["objects"]):
    o.rotation_euler.x = MAT_TILT
    # Die Spiegel ohne Kontur, sonst trägt jedes Polster einen zweiten Umriss
    if k >= MAT_PADS:
        noline.objects.link(o)
        sc.collection.objects.unlink(o)

# --- Schalenhälften (M2.7): Beim Schlüpfen springt die Schale an der Bruchlinie auf. In echter
# Größe (`trueSize`: die Bühne vergrößert sie nicht), damit sie genau zum Ei passen; `seat`: so
# hoch über dem Boden sitzt die Hälfte am ganzen Ei, im Maß der Figur
egg_r = EGG["radius"]
egg_middle = ei["GROUND"] - ei["egg_floor"](EGG) * egg_r
egg_top = egg_middle + EGG["top"] * egg_r
egg_break = {
    "low": egg_middle + (ei["BREAK"]["z"] - ei["BREAK"]["amount"]) * egg_r,
    "high": egg_middle + (ei["BREAK"]["z"] + ei["BREAK"]["amount"]) * egg_r,
}
for part, anchor_z, height in (
    ("bottom", ei["GROUND"], egg_break["high"] - ei["GROUND"]),
    ("top", egg_break["low"], egg_top - egg_break["low"]),
):
    before = set(bpy.data.objects)
    ei["build_egg"]({"link": link, "mat": mat, "noline": noline}, {**EGG, "cracks": 0}, part)
    made = [o for o in bpy.data.objects if o not in before]
    # Standpunkt der Hälfte auf die Stelle, die `item()` für Gegenstände annimmt
    shift = tgt.location + Vector((0, 0, -height / 2 - anchor_z))
    for o in made:
        o.location += shift
    items[f"shell-{part}"] = {
        "objects": made,
        "frame": 1.2,
        "height": height,
        "radius": None,
        "line": 1.0,
        "line_color": EGG["line"],
        "trueSize": True,
        "seat": (anchor_z - ei["GROUND"]) / FIGURE_ORTHO,
    }

ITEM_NAMES = ["meal", "meal-soup", "meal-fruit", "snack", "medicine", "sponge", "ball", "toy", "shine", "poop", "petal", "tree", "lamp-on", "lamp-off", "shell-top", "shell-bottom", "bush", "leaf", "spot-mud", "spot-grass", "spot-crumbs", "bubble", "find-shell", "find-pebble", "find-feather", "find-clover", "find-marble", "find-star", "mat"]
assert sorted(ITEM_NAMES) == sorted(items), "Jeder Gegenstand braucht einen Platz im Bild"
os.makedirs(os.path.join(out_dir, "gegenstaende"), exist_ok=True)
r.resolution_x = r.resolution_y = ITEM_TILE
sprites = []
for i, name in enumerate(ITEM_NAMES):
    spec = items[name]
    frame = spec["frame"]
    cam.data.ortho_scale = frame
    # Kontur so dick wie bei der Figur, gemessen an der Welt
    r.line_thickness = FIGURE_LINE * FIGURE_ORTHO / frame * ITEM_TILE * spec["line"]
    # Kontur in der Farbe des Gegenstands, sonst im Blau der Effekte
    layer.freestyle_settings.linesets[0].linestyle.color = spec.get("line_color", (0.12, 0.26, 0.40))
    layer.update()
    # Zweistellig, damit die Bilder in der Shell in dieser Reihenfolge kommen
    render(sc, os.path.join(out_dir, "gegenstaende", f"{i:02d}-{name}.png"), spec["objects"])
    # Ankerpunkt: Mitte der Standfläche, bei Bällen die Mitte der Kugel (0..1, Ursprung unten links)
    base = tgt.matrix_world.translation + Vector((0, 0, -spec["height"] / 2 + (spec["radius"] or 0)))
    anchor = world_to_camera_view(sc, cam, base)
    sprite = {"id": name, "size": round(frame / FIGURE_ORTHO, 5), "anchor": [round(anchor.x, 4), round(anchor.y, 4)]}
    # Was der Gegenstand im Bild einnimmt (Schatten, Tippfläche): links, unten, rechts, oben, 0..1
    sprite["box"] = [round(v, 4) for v in image_box(sc, [o for o in spec["objects"] if o.type == "MESH"])]
    if spec["radius"]:
        sprite["radius"] = round(spec["radius"] / FIGURE_ORTHO, 5)
    if spec.get("trueSize"):
        sprite["trueSize"] = True
        sprite["seat"] = round(spec["seat"], 5)
    sprites.append(sprite)
cam.data.ortho_scale = 1.2
# Leere Felder, bis die letzte Zeile voll ist: Die Shell setzt immer vier nebeneinander
blank = bpy.data.images.new("ItemBlank", ITEM_TILE, ITEM_TILE, alpha=True)
blank.pixels = [0.0] * (4 * ITEM_TILE * ITEM_TILE)
blank.file_format = "PNG"
for i in range(len(ITEM_NAMES), math.ceil(len(ITEM_NAMES) / ITEM_COLUMNS) * ITEM_COLUMNS):
    blank.filepath_raw = os.path.join(out_dir, "gegenstaende", f"{i:02d}-leer.png")
    blank.save()

with open(os.path.join(out_dir, "gegenstaende.json"), "w", encoding="utf-8") as f:
    json.dump(
        {"version": 1, "image": "gegenstaende.webp", "columns": ITEM_COLUMNS, "rows": math.ceil(len(sprites) / ITEM_COLUMNS), "sprites": sprites},
        f,
        indent="\t",
    )
    f.write("\n")
print("Durchstich: fertig ->", out_dir)
