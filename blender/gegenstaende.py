"""Effekt-Elemente und Gegenstände: einmal für alle Formen gerendert.

Kein eigener Aufruf: `figuren.py` lädt die Datei mit `runpy.run_path(…, init_globals=…)` und
reicht herein, was sie braucht (siehe „Von außen“).

- Effekt-Elemente (`EFFECTS`: Herz, Tropfen, Funkeln, Bläschen, Wölkchen, Lobestern,
  Schweißtropfen, Schaum und Bissen) mit je 256 px und `effekte.json`
- Gegenstände (`ITEM_SHEETS`) mit je 256 px in vier Bildern nach Anlass, die Symbole für die
  Oberfläche (`ITEM_SYMBOLS`) und `gegenstaende.json`
"""

import math
import os
import shutil

import bmesh
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Quaternion, Vector

# --- Von außen: Diese Namen reicht `figuren.py` herein ---
_given = globals()
out_dir = _given["out_dir"]  # Ausgabeordner
look = _given["look"]  # die Szene aus `base.py` samt Helfern, in der zuletzt eine Figur stand
ei = _given["ei"]  # Bauplan des Eis (`ei.py`)
ebenen = _given["ebenen"]  # Helfer für die Ebenen (`ebenen.py`)
EGG = ei["EGG"]
render, image_box = ebenen["render"], ebenen["image_box"]
thick_curve, write_json = ebenen["thick_curve"], ebenen["write_json"]

# --- Effekt-Elemente im selben Look, einmal für alle Formen ---
sc = bpy.data.scenes["Mochi"]
layer = sc.view_layers[0]
cam = sc.camera
r = sc.render
link, mat, noline = look["link"], look["mat"], look["noline"]
glint_m, tgt = look["glint_m"], look["tgt"]
# Kontur der Effekte und der meisten Gegenstände, für alle Formen gleich: das Blau der Grundfigur
LINE_COLOR = look["DEFAULTS"]["line"]
layer.freestyle_settings.linesets[0].linestyle.color = LINE_COLOR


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


def no_line(o):
    """Nimmt ein Objekt aus der Kontur: Es zieht in die Sammlung `NoLine` um."""
    noline.objects.link(o)
    sc.collection.objects.unlink(o)


def glint(name, at, radius):
    o = new_mesh(name, ball(radius), glint_m)
    no_line(o)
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
# Fünfzackiger Stern mit runden Spitzen (die Rundung macht der Bevel aus `puffy`)
fx_star = [
    ((0.44 if i % 2 == 0 else 0.2) * math.sin(i * math.pi / 5), (0.44 if i % 2 == 0 else 0.2) * math.cos(i * math.pi / 5) - 0.02)
    for i in range(10)
]


def sweat_shape(co):
    """Tropfen mit kurzer Spitze: fast rund, oben etwas spitz."""
    t = co.z / 0.24
    if t <= 0:
        return co
    t = min(t, 0.999)
    narrow = (1 - t) ** 0.45 / math.sqrt(1 - t * t)
    co.x *= narrow
    co.y *= narrow
    co.z *= 1 + 0.55 * t
    return co


sparkle_flat = (("SOLIDIFY", {"thickness": 0.12, "offset": 0}), ("BEVEL", {"width": 0.03, "segments": 3}))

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
    "sparkle": [new_mesh("FxSparkle", outline(star_points), mat("FxSparkle", (1.0, 0.84, 0.28), rough=0.3, emit=1.1), sparkle_flat)],
    "bubble": [
        new_mesh(
            "FxBubble",
            ball(0.36),
            clear(mat("FxBubble", (0.86, 0.95, 1.0), rough=0.05, emit=0.25, alpha=0.42, coat=1.0, method="BLENDED")),
        ),
        glint("FxBubbleGlint", (-0.14, -0.36, 0.15), 0.06),
    ],
    "puff": [
        new_mesh(f"FxPuff{key}", ball(radius, at), mat("FxPuff", (1, 1, 1), rough=0.7, emit=0.35))
        for key, radius, at in (("A", 0.22, (-0.19, 0, -0.06)), ("B", 0.24, (0.16, 0, -0.08)), ("C", 0.27, (0, 0, 0.1)))
    ],
    # Stern beim Loben: rund und weich wie ein Sticker, damit er sich vom Funkeln abhebt
    "star": [
        new_mesh("FxStar", outline(fx_star), mat("FxStar", (1.0, 0.8, 0.22), rough=0.2, coat=1.0, emit=0.25), puffy),
        glint("FxStarGlint", (-0.1, -0.3, 0.12), 0.045),
    ],
    # Schweißtropfen: kleiner, runder und heller als die Träne, damit beide nicht verwechselt werden
    "sweat": [
        new_mesh(
            "FxSweat",
            ball(0.24, (0, 0, -0.08), sweat_shape),
            clear(mat("FxSweat", (0.66, 0.9, 1.0), rough=0.08, alpha=0.92, coat=1.0, method="BLENDED")),
        ),
        glint("FxSweatGlint", (-0.08, -0.26, -0.04), 0.045),
    ],
    # Schaum beim Rubbeln: ein Häufchen Seifenbläschen, durchscheinend wie die Seifenblase,
    # damit es nicht wie das Dampfwölkchen aussieht
    "foam": [
        part
        for i, (radius, x, z) in enumerate(
            [(0.17, -0.17, -0.12), (0.2, 0.12, -0.1), (0.15, -0.02, 0.1), (0.11, -0.3, 0.04), (0.1, 0.3, 0.08), (0.08, 0.14, 0.24), (0.07, -0.16, 0.2)]
        )
        for part in (
            new_mesh(
                f"FxFoam{i}",
                ball(radius, (x, 0, z)),
                clear(mat("FxFoam", (0.9, 0.97, 1.0), rough=0.05, emit=0.35, alpha=0.6, coat=1.0, method="BLENDED")),
            ),
            glint(f"FxFoamGlint{i}", (x - radius * 0.35, -radius - 0.02, z + radius * 0.4), radius * 0.22),
        )
    ],
    # Bissen im Gelee: ein weicher Klumpen, hell, damit die Bühne ihn je Essen einfärben kann
    "bite": [
        new_mesh("FxBite", ball(0.3, (0, 0, 0), lambda co: Vector((co.x * 1.1, co.y * 0.8, co.z * 0.85))), mat("FxBite", (1.0, 0.97, 0.92), rough=0.5, coat=0.3, emit=0.1)),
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

write_json(os.path.join(out_dir, "effekte.json"), {"version": 1, "image": "effekte.webp", "sprites": list(EFFECTS)})

# --- Gegenstände: je ein quadratisches Bild, im selben Blickwinkel wie Mochipo ---
# Die Bühne zeichnet sie mit Schwerkraft, Drehung und Kontaktschatten (`src/scene/props.ts`).
# Maße in Metern wie die Figur: Mochipo ist rund 1,25 m breit, das Bild der Figur zeigt 2,9 m
FIGURE_ORTHO = 2.9
ITEM_TILE = 256
ITEM_COLUMNS = 4
# Kontur feiner als bei der Figur (`LINE_PX` bei `LINE_AT` auf 2,9 m): Die Bühne zeigt Gegenstände
# um PROP_SCALE (src/scene/layout.ts) größer, dann ist die Kontur etwas feiner als Mochipos
FIGURE_LINE = 0.55 * ebenen["LINE_PX"] / ebenen["LINE_AT"]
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


# Schale der Mahlzeiten als Profil (Radius, Höhe): Reis und Suppe stehen in derselben
BOWL = [(0, 0), (0.12, 0), (0.13, 0.025), (0.21, 0.07), (0.275, 0.15), (0.3, 0.2), (0.3, 0.215), (0, 0.215)]
bowl = soft("ItemBowl", (0.42, 0.66, 0.93), rough=0.25, coat=0.8)
bowl_inside = soft("ItemBowlInside", (0.93, 0.96, 1.0), rough=0.3, coat=0.6)
rice = soft("ItemRice", (0.99, 0.96, 0.88), rough=0.7, coat=0.0, emit=0.08)
item(
    "meal",
    [
        (lathe(BOWL), bowl),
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

# --- Abwechslung beim Füttern: Suppe und Obstteller neben der Reisschale ---
# Gleiche Schale, damit alle drei gleich groß wirken und gleich in der Küche stehen
soup = soft("ItemSoup", (1.0, 0.72, 0.38), rough=0.25, coat=0.6, emit=0.06)
carrot = soft("ItemCarrot", (1.0, 0.55, 0.22), rough=0.4, coat=0.4)
herb = soft("ItemHerb", (0.42, 0.76, 0.36), rough=0.35, coat=0.5)
item(
    "meal-soup",
    [
        (lathe(BOWL), bowl),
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
    no_line(o)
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
    no_line(o)

# Glanz der Bälle als eigenes Bild: Er dreht sich nicht mit, das Licht bleibt, wo es ist
shine = clear(mat("ItemShine", (1, 1, 1), rough=0.05, alpha=0.05, coat=1.0, method="BLENDED"))
# Glanzpunkt oben links auf der Seite zur Kamera
spot = (towards_camera * 0.75 + Vector((-0.45, 0, 0.45))).normalized() * 0.2
item("shine", [(ball(0.2, (0, 0, 0.2)), shine)], frame=0.48, height=0.4, radius=0.2,
     glints=[((spot.x, spot.y, spot.z + 0.2), 0.026)])
for o in items["shine"]["objects"]:
    if o.name not in noline.objects:
        no_line(o)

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

# --- Minispiel „Blüten fangen“: Blüte, die vom Himmel trudelt, und der Blütenbaum ---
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
no_line(items["petal"]["objects"][-1])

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

# --- Verstecken auf der Wiese: Busch und Blatt ---
# Ein Busch aus Gelee-Kugeln, groß genug, dass Mochipo dahinter verschwindet; ein einzelnes Blatt
# für den Blätterregen, der die Sicht kurz verdeckt
bush_back = soft("ItemBush", (0.42, 0.78, 0.46), rough=0.4, coat=0.45, emit=0.06)
bush_front = soft("ItemBushFront", (0.55, 0.87, 0.52), rough=0.4, coat=0.45, emit=0.1)
bush_bloom = soft("ItemBushBloom", (1.0, 0.7, 0.82), rough=0.35, coat=0.5, emit=0.15)
BUSH_SCALE = 0.74  # Maßstab: groß genug für ein Baby, drei passen nebeneinander aufs Handy
BUSH_TALL = 1.45  # höher als breit: Mochipo duckt sich dahinter, nur das Blättchen lugt hervor


def bush_ball(r, at):
    x, y, z = at
    return ball(r * BUSH_SCALE, (x * BUSH_SCALE, y * BUSH_SCALE, z * BUSH_SCALE * BUSH_TALL))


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
    frame=1.5 * BUSH_SCALE * 1.15,
    height=0.86 * BUSH_SCALE * BUSH_TALL,
)

leaf_green = soft("ItemLeaf", (0.48, 0.82, 0.45), rough=0.4, coat=0.4, emit=0.1)
item(
    "leaf",
    [(petal_leaf(0.4), leaf_green)],
    frame=0.2,
    height=2 * PETAL_LIFT,
    line=0.45,
)

# --- Flecken auf dem Gelee: flach zur Kamera wie die Blütenblätter ---
# Matsch (vom Spielen auf der Wiese), Grasfleck, Krümel (vom Naschen). Die Bühne setzt sie auf den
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

# --- Seifenblase: zarte, hellblaue Kugel mit Glanz, steigt im Bad auf ---
bubble_skin = soft("ItemBubble", (0.72, 0.88, 1.0), rough=0.05, coat=1.0, emit=0.14)
BUBBLE_RADIUS = 0.135
bubble_spot = towards_camera * BUBBLE_RADIUS + Vector((-0.035, 0, 0.035))
item(
    "bubble",
    [(ball(BUBBLE_RADIUS, (0, 0, BUBBLE_RADIUS)), bubble_skin)],
    frame=0.36,
    height=2 * BUBBLE_RADIUS,
    radius=BUBBLE_RADIUS,
    glints=[((bubble_spot.x, bubble_spot.y, bubble_spot.z + BUBBLE_RADIUS), 0.022)],
    line=0.5,
)

# --- Fundstücke: Kleinigkeiten, die Mochipo nach einer gewonnenen Runde manchmal findet ---
# Sie liegen danach im Zimmer an der Wand. Klein und schlicht, im Gelee-Look
FIND_SCALE = 2.3  # Maßstab: so groß, dass man die Funde an der Wand erkennt


def scaled_blobs(factor):
    """Aufbau gestauchter Kugeln im Maßstab `factor`: Radius, Ort und Stauchung je Achse."""

    def blob(radius, at, scale):
        sx, sy, sz = scale
        at = tuple(v * factor for v in at)
        return ball(radius * factor, at, lambda co: Vector((co.x * sx, co.y * sy, co.z * sz)))

    return blob


find_blob = scaled_blobs(FIND_SCALE)


def find_ball(radius, at):
    return ball(radius * FIND_SCALE, tuple(v * FIND_SCALE for v in at))


shell_m = soft("ItemFindShell", (1.0, 0.82, 0.74), rough=0.3, coat=0.7, emit=0.05)
item(
    "find-shell",
    [(find_blob(0.05, (dx, 0, 0.03 + abs(dx) * -0.3), (0.45, 0.8, 0.5)), shell_m) for dx in (-0.06, -0.03, 0, 0.03, 0.06)]
    + [(find_blob(0.03, (0, 0.02, 0.015), (1.2, 0.6, 0.5)), shell_m)],
    frame=0.26 * FIND_SCALE,
    height=0.08 * FIND_SCALE,
    line=0.5,
)
item(
    "find-pebble",
    [(find_blob(0.06, (0, 0, 0.028), (1.2, 0.9, 0.45)), soft("ItemFindPebble", (0.55, 0.68, 0.82), rough=0.25, coat=0.8))],
    frame=0.26 * FIND_SCALE,
    height=0.06 * FIND_SCALE,
    line=0.5,
)
feather_m = soft("ItemFindFeather", (0.98, 0.96, 1.0), rough=0.5, coat=0.2, emit=0.05)
item(
    "find-feather",
    [(find_blob(0.07, (0, 0, 0.02), (0.38, 1.4, 0.15)), feather_m),
     (find_blob(0.006, (0, 0.0, 0.03), (1, 18, 1)), soft("ItemFindQuill", (0.75, 0.7, 0.85), rough=0.4))],
    frame=0.3 * FIND_SCALE,
    height=0.05 * FIND_SCALE,
    line=0.45,
)
clover_m = soft("ItemFindClover", (0.4, 0.78, 0.38), rough=0.35, coat=0.5, emit=0.06)
item(
    "find-clover",
    [(find_blob(0.035, (0.03 * math.cos(a), 0.03 * math.sin(a), 0.03), (1, 1, 0.4)), clover_m) for a in (math.pi / 2, math.pi / 2 + 2.1, math.pi / 2 + 4.2)]
    + [(find_blob(0.006, (0, -0.04, 0.02), (1, 6, 1)), clover_m)],
    frame=0.26 * FIND_SCALE,
    height=0.06 * FIND_SCALE,
    line=0.5,
)
item(
    "find-marble",
    [(find_ball(0.04, (0, 0, 0.04)), soft("ItemFindMarble", (0.55, 0.85, 0.95), rough=0.05, coat=1.0, emit=0.1)),
     (find_blob(0.025, (0.01, -0.02, 0.045), (1, 0.4, 0.4)), soft("ItemFindSwirl", (1.0, 0.55, 0.7), rough=0.1, coat=1.0))],
    frame=0.22 * FIND_SCALE,
    height=0.08 * FIND_SCALE,
    radius=0.04 * FIND_SCALE,
    line=0.5,
)
star_m = soft("ItemFindStar", (1.0, 0.85, 0.35), rough=0.3, coat=0.6, emit=0.15)
item(
    "find-star",
    [(find_blob(0.03, (0.035 * math.cos(math.pi / 2 + k * 2 * math.pi / 5), 0, 0.04 + 0.035 * math.sin(math.pi / 2 + k * 2 * math.pi / 5)), (0.8, 0.35, 0.8)), star_m) for k in range(5)]
    + [(find_blob(0.03, (0, 0, 0.04), (1, 0.4, 1)), star_m)],
    frame=0.26 * FIND_SCALE,
    height=0.12 * FIND_SCALE,
    line=0.5,
)

# --- Lampe im Zimmer: Stehlampe mit runder Glocke, einmal leuchtend, einmal aus ---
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

# --- Turnmatte im Zimmer: Mochipo übt daneben Kunststücke ---
# Flach auf dem Boden, drei weiche Polster nebeneinander wie bei einer Faltmatte; die Fugen
# dazwischen sind die Querrillen. Auf jedem Polster ein hellerer Spiegel, sein Rand wirkt wie eine Naht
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
        no_line(o)


# --- Ereignisse: Vogel, Schmetterling, Schneeflocke ---
# Der Vogel am Fenster (sitzend und fliegend, drei Farben), der Schmetterling (Flügel offen und
# fast zu, im Wechsel flattert er; zwei Farben) und die Schneeflocke. Sitzen und Fliegen, offen
# und zu haben je denselben Ausschnitt und Standpunkt: Wechselt die Bühne das Bild, springt nichts
def quiet(name, indices):
    """Teile eines Gegenstands ohne Kontur (Augen, Bäckchen, Tupfen), sonst trägt jedes einen Ring."""
    for k in indices:
        no_line(items[name]["objects"][k])


def posed(build, move):
    """Aufbau, danach jeder Punkt durch `move` (Vector -> Vector)."""

    def wrapped(bm):
        build(bm)
        for v in bm.verts:
            v.co = move(v.co.copy())

    return wrapped


def smoothstep(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def tinted(name, rough=0.4, coat=0.5, emit=0.0):
    """Material mit der Farbe aus dem Punktattribut `Col`: So geht der Bauch weich in den Rücken über."""
    m = soft(name, (1, 1, 1), rough=rough, coat=coat, emit=emit)
    nodes = m.node_tree.nodes
    principled = next(n for n in nodes if n.bl_idname == "ShaderNodeBsdfPrincipled")
    attribute = next((n for n in nodes if n.bl_idname == "ShaderNodeAttribute"), None) or nodes.new("ShaderNodeAttribute")
    attribute.attribute_name = "Col"
    m.node_tree.links.new(attribute.outputs["Color"], principled.inputs["Base Color"])
    m.node_tree.links.new(attribute.outputs["Color"], principled.inputs["Emission Color"])
    return m


# Vogel: fast eine Kugel mit Schnäbelchen, Punktauge, Bäckchen, kleinem Flügel und Schwanzfeder.
# Gebaut mit dem Kopf nach -x, dann um BIRD_YAW zur Kamera gedreht: Er schaut nach links
BIRD_R = 0.12  # mit Schnabel und Schwanz etwas kleiner als der Spielball
BIRD_SHAPE = Vector((1.08, 1.0, 0.94))
BIRD_FEET = 0.014
BIRD_YAW = math.radians(28)
BIRD_HEIGHT = BIRD_FEET + 2 * BIRD_R * BIRD_SHAPE.z
BIRD_FRAME = 0.52
bird_center = Vector((0, 0, BIRD_FEET + BIRD_R * BIRD_SHAPE.z))
BIRD_BELLY = Vector((-0.5, 0, -0.62)).normalized()
BIRD_EYE = (-0.74, -0.5, 0.42)
BIRD_CHEEK = (-0.6, -0.72, 0.1)
bird_skin = tinted("ItemBird", rough=0.35, coat=0.6, emit=0.15)
bird_eye = soft("ItemBirdEye", (0.04, 0.09, 0.16), rough=0.08, coat=1.0)
bird_feet = soft("ItemBirdFeet", (1.0, 0.6, 0.38), rough=0.4, coat=0.4)
# Rücken, Bauch, Flügel und Schwanz, Schnabel, Bäckchen
BIRD_COLORS = {
    "blue": ((0.28, 0.6, 0.95), (0.86, 0.94, 1.0), (0.16, 0.42, 0.82), (1.0, 0.6, 0.16), (1.0, 0.5, 0.66)),
    "yellow": ((1.0, 0.76, 0.12), (1.0, 0.95, 0.72), (0.98, 0.56, 0.1), (1.0, 0.42, 0.14), (1.0, 0.45, 0.55)),
    "pink": ((1.0, 0.55, 0.7), (1.0, 0.9, 0.93), (0.92, 0.36, 0.56), (1.0, 0.6, 0.16), (1.0, 0.3, 0.48)),
}


def bird_turn(co):
    c, s = math.cos(BIRD_YAW), math.sin(BIRD_YAW)
    return Vector((co.x * c - co.y * s, co.x * s + co.y * c, co.z))


def bird_surface(direction, out=0.0):
    """Punkt und Normale auf dem Körper in Richtung `direction` (vor dem Drehen)."""
    d = Vector(direction).normalized()
    n = Vector((d.x / BIRD_SHAPE.x, d.y / BIRD_SHAPE.y, d.z / BIRD_SHAPE.z)).normalized()
    return bird_center + Vector((d.x * BIRD_SHAPE.x, d.y * BIRD_SHAPE.y, d.z * BIRD_SHAPE.z)) * BIRD_R + n * out, n


def bird_body(back, belly):
    def build(bm):
        bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=32, radius=BIRD_R)
        color = bm.verts.layers.float_color.new("Col")
        for v in bm.verts:
            t = smoothstep(0.4, 0.48, v.co.normalized().dot(BIRD_BELLY))
            v[color] = (*(a + (b - a) * t for a, b in zip(back, belly)), 1.0)
            v.co = Vector((v.co.x * BIRD_SHAPE.x, v.co.y * BIRD_SHAPE.y, v.co.z * BIRD_SHAPE.z)) + bird_center

    return posed(build, bird_turn)


def bird_blob(size, place, taper=0.0, bend=0.0):
    """Weiches Ellipsoid mit den Halbachsen `size`, zur -x-Seite um `taper` schmaler (Tropfen), die
    Enden um `bend` nach +y gebogen; `place` legt es an den Körper."""
    sx, sy, sz = size
    # Die Pole der Kugel auf die flachen Seiten legen: Am Umriss zeichnet die Kontur dort sonst Zacken
    thin = min(range(3), key=lambda i: size[i])

    def shape(co):
        co = Vector(co)
        co[thin], co.z = co.z, co[thin]
        k = 1 - taper * max(0.0, -co.x)
        p = Vector((co.x * sx, co.y * sy * k + bend * co.x * co.x, co.z * sz * k))
        return place(p)

    return posed(ball(1.0, (0, 0, 0), shape), bird_turn)


def bird_dot(direction, radius, squash, out=0.0):
    """Flacher Punkt auf dem Körper (Auge, Bäckchen)."""
    p, n = bird_surface(direction, out)
    return posed(ball(radius, p, lambda co: co - n * co.dot(n) * squash), bird_turn)


def bird_tail(tilt):
    def place(p):
        p = Quaternion((0, 1, 0), -tilt) @ Vector((p.x + 0.05, p.y, p.z))
        return p + Vector((BIRD_R * BIRD_SHAPE.x * 0.78, 0, bird_center.z + 0.012))

    return bird_blob((0.052, 0.042, 0.012), place, taper=0.6)


def bird_sit_wing(p):
    p = Quaternion((0, 1, 0), -0.3) @ Vector((-p.x, p.y, p.z))  # schmal nach hinten, Spitze etwas hoch
    p = Quaternion((0, 0, 1), 0.22) @ p  # vorn etwas vom Körper ab, sonst taucht die Kante ein
    return p + Vector((0.012, -BIRD_R * 0.99, bird_center.z - 0.012))


def bird_fly_wing(side):
    """Hochgeschlagener Flügel aus drei Federn, nach hinten gefächert, und einer Decke über ihren
    Wurzeln; `side` -1 auf der Seite zur Kamera (setzt seitlich am Körper an wie der Flügel im
    Sitzen), 1 dahinter (kleiner, lugt über dem Rücken hervor). Die Federn machen ihn zum Flügel,
    eine glatte Form läse sich als Ohr."""
    near = side < 0
    root = Vector((-0.025, -BIRD_R * 0.88, bird_center.z + 0.04)) if near else Vector((0.065, BIRD_R * 0.5, bird_center.z + 0.07))
    scale = 1.15 if near else 0.85
    lean = 0.0 if near else 0.2

    def place(length, sweep):
        def move(p):
            p = Quaternion((0, 1, 0), -math.pi / 2) @ Vector((p.x + length * 0.85, p.y, p.z))  # Wurzel unten, Spitze oben
            p = Quaternion((0, 1, 0), sweep + lean) @ p  # nach hinten
            p = Quaternion((1, 0, 0), -side * 0.3) @ p  # nach außen
            return p + root

        return move

    feathers = [
        bird_blob((length * scale, 0.011, 0.024 * scale), place(length * scale, sweep), taper=0.5, bend=-side * 0.006)
        for length, sweep in ((0.068, 0.36), (0.062, 0.8), (0.052, 1.24))
    ]
    return [bird_blob((0.04 * scale, 0.016, 0.034 * scale), place(0.03 * scale, 0.75), taper=0.3, bend=-side * 0.01)] + feathers


def bird(name, colors, flying):
    back, belly, wing, beak, blush = colors
    key = name.rsplit("-", 1)[-1]
    wing_m = soft(f"ItemBirdWing-{key}", wing, rough=0.35, coat=0.6)
    beak_m = soft(f"ItemBirdBeak-{key}", beak, rough=0.3, coat=0.6)
    blush_m = soft(f"ItemBirdBlush-{key}", blush, rough=0.6, coat=0.0, emit=0.15)
    beak_at, _ = bird_surface((-1, 0, 0.12))
    eye_at, eye_n = bird_surface(BIRD_EYE)
    parts = [
        (bird_body(back, belly), bird_skin),
        (bird_dot(BIRD_EYE, 0.019, 0.5), bird_eye),
        (bird_dot(BIRD_CHEEK, 0.021, 0.85, out=0.001), blush_m),
        (bird_blob((0.026, 0.02, 0.017), lambda q: q + beak_at + Vector((0.007, 0, 0)), taper=0.75), beak_m),
    ]
    if flying:
        parts += [(bird_tail(0.25), wing_m)] + [(b, wing_m) for side in (1, -1) for b in bird_fly_wing(side)]
    else:
        parts += [
            (bird_tail(0.55), wing_m),
            (bird_blob((0.075, 0.018, 0.048), bird_sit_wing, taper=0.5, bend=0.006), wing_m),
        ] + [(bird_blob((0.024, 0.012, 0.009), lambda q, y=y: q + Vector((-0.03, y, 0.009))), bird_feet) for y in (-0.04, 0.04)]
    shine = eye_at + eye_n * 0.011
    item(
        name,
        parts,
        frame=BIRD_FRAME,
        height=BIRD_HEIGHT,
        glints=[
            (bird_turn(shine + Vector((0.005, 0, 0.006))), 0.0055),
            (bird_turn(shine + Vector((-0.005, 0, -0.005))), 0.0028),
        ],
        line=0.7,
    )
    quiet(name, [1, 2])


for pose in ("sit", "fly"):
    for color, values in BIRD_COLORS.items():
        bird(f"bird-{pose}-{color}", values, pose == "fly")

# Schmetterling von vorn, etwas von oben: Flügel flach zur Kamera, zu heißt fast zusammengeklappt
# (beide Flügel um BUTTERFLY_FOLD von der Kamera weg). Etwa halb so groß wie der Vogel
BUTTERFLY_LIFT = 0.09
BUTTERFLY_TILT = math.radians(-12)
BUTTERFLY_FOLD = math.radians(62)
BUTTERFLY_FRAME = 0.26
butterfly_body = soft("ItemButterflyBody", (0.36, 0.26, 0.42), rough=0.3, coat=0.6)
# Vorderflügel, Hinterflügel, Tupfen
BUTTERFLY_COLORS = {
    "a": ((1.0, 0.86, 0.18), (1.0, 0.74, 0.2), (1.0, 0.42, 0.1), 0.0),
    "b": ((0.72, 0.55, 0.98), (0.62, 0.45, 0.92), (1.0, 1.0, 1.0), 0.3),
}


def butterfly_view(co):
    """Aus der Bildebene (x rechts, y oben, z zur Kamera) in die Welt, etwas von oben gesehen."""
    v = face_camera @ (Quaternion((1, 0, 0), BUTTERFLY_TILT) @ co)
    v.z += BUTTERFLY_LIFT
    return v


def butterfly_wing(side, size, angle, root, taper, fold, spots):
    """Ein Flügel samt Tupfen (u, v auf dem Flügel, -1..1; Radius); `side` -1 links, 1 rechts."""
    sx, sy, sz = size

    def to_view(p):
        p = Quaternion((0, 0, 1), angle) @ Vector((p.x + sx * 0.85, p.y, p.z))
        p = Vector((side * (p.x + root[0]), p.y + root[1], p.z - 0.004))
        return butterfly_view(Quaternion((0, 1, 0), side * fold) @ p)

    def on_wing(u, v, out=0.0):
        k = 1 - taper * max(0.0, -u)
        return Vector((u * sx, v * sy * k, sz * k * math.sqrt(max(0.0, 1 - u * u - v * v)) + out))

    def wing_shape(co):
        k = 1 - taper * max(0.0, -co.x)
        return to_view(Vector((co.x * sx, co.y * sy * k, co.z * sz * k)))

    wing = ball(1.0, (0, 0, 0), wing_shape)
    dots = [ball(r, (0, 0, 0), lambda co, u=u, v=v, r=r: to_view(on_wing(u, v, -r * 0.15) + Vector((co.x, co.y, co.z * 0.35)))) for u, v, r in spots]
    return wing, dots


def butterfly(name, colors, fold):
    fore, hind, dot, dot_glow = colors
    key = name.rsplit("-", 1)[-1]
    fore_m = soft(f"ItemButterflyFore-{key}", fore, rough=0.35, coat=0.6, emit=0.08)
    hind_m = soft(f"ItemButterflyHind-{key}", hind, rough=0.35, coat=0.6, emit=0.08)
    dot_m = soft(f"ItemButterflyDot-{key}", dot, rough=0.4, coat=0.4, emit=dot_glow)
    parts, spotted = [], []
    for side in (-1, 1):
        for size, angle, root, taper, m, spots in (
            ((0.036, 0.029, 0.005), -0.6, (0.004, -0.01), 0.45, hind_m, [(0.3, 0.0, 0.008)]),
            ((0.05, 0.036, 0.0055), 0.5, (0.004, 0.008), 0.5, fore_m, [(0.38, 0.12, 0.011), (-0.2, -0.25, 0.0065)]),
        ):
            wing, dots = butterfly_wing(side, size, angle, root, taper, fold, spots)
            parts.append((wing, m))
            for d in dots:
                spotted.append(len(parts))
                parts.append((d, dot_m))
    parts += [
        (ball(1.0, (0, 0, 0), lambda co: butterfly_view(Vector((co.x * 0.011, co.y * 0.034 - 0.01, co.z * 0.011 + 0.002)))), butterfly_body),
        (ball(0.015, (0, 0, 0), lambda co: butterfly_view(co + Vector((0, 0.03, 0.003)))), butterfly_body),
    ]
    item(
        name,
        parts,
        frame=BUTTERFLY_FRAME,
        height=2 * BUTTERFLY_LIFT,
        glints=[(butterfly_view(Vector((side * 0.0062, 0.033, 0.0165))), 0.0032) for side in (-1, 1)],
        line=0.5,
    )
    quiet(name, spotted)
    # Fühler: dünne Bögen mit Knöpfchen, ohne Kontur
    for side in (-1, 1):
        points = [butterfly_view(Vector((side * x, y, 0.004))) for x, y in ((0.005, 0.042), (0.01, 0.06), (0.02, 0.072))]
        feeler = thick_curve(f"Item-{name}-feeler{side}", points, 0.0016, butterfly_body, link)
        knob = new_mesh(f"Item-{name}-knob{side}", ball(0.0045, points[-1]), butterfly_body)
        for o in (feeler, knob):
            o.location = tgt.location.copy()
            o.location.z -= BUTTERFLY_LIFT
            no_line(o)
            items[name]["objects"].append(o)


for variant, values in BUTTERFLY_COLORS.items():
    butterfly(f"butterfly-open-{variant}", values, 0.0)
    butterfly(f"butterfly-closed-{variant}", values, BUTTERFLY_FOLD)

# Schneeflocke: sechs pummelige Strahlen mit runden Enden, als Metaball verschmolzen (ein Umriss
# ohne Nähte), dann flach gedrückt und zur Kamera gedreht
SNOW_LIFT = 0.05
SNOW_META = 10  # Metaballs zehnfach groß bauen: Blender lässt keine feinere Auflösung als 5 mm zu


def snowflake(bm):
    mb = bpy.data.metaballs.new("ItemSnowMeta")
    mb.resolution = mb.render_resolution = 0.008

    def add(kind, at, radius, angle=0.0, half=0.0):
        e = mb.elements.new(type=kind)
        e.co = Vector(at) * SNOW_META
        e.radius = radius * SNOW_META
        if kind == "CAPSULE":
            e.size_x = half * SNOW_META
            e.rotation = Quaternion((0, 0, 1), angle)

    add("BALL", (0, 0, 0), 0.022)
    for k in range(6):
        a = math.pi / 2 + k * math.pi / 3
        d = Vector((math.cos(a), math.sin(a), 0))
        add("CAPSULE", d * 0.022, 0.0105, a, 0.014)
        add("BALL", d * 0.042, 0.0145)
        # Zweiglein als V, schräg nach außen
        for s in (-1, 1):
            twig = a + s * math.radians(55)
            add("CAPSULE", d * 0.03 + Vector((math.cos(twig), math.sin(twig), 0)) * 0.007, 0.0078, twig, 0.004)
    o = link(bpy.data.objects.new("ItemSnowMeta", mb))
    layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(layer.depsgraph))
    bpy.data.objects.remove(o)
    bpy.data.metaballs.remove(mb)
    bm.from_mesh(me)
    bpy.data.meshes.remove(me)
    for v in bm.verts:
        v.co = face_camera @ (Vector((v.co.x, v.co.y, v.co.z * 0.65)) / SNOW_META)
        v.co.z += SNOW_LIFT


snow_shine = face_camera @ Vector((-0.009, 0.01, 0.008))
item(
    "snowflake",
    [(snowflake, soft("ItemSnow", (0.84, 0.92, 1.0), rough=0.12, coat=1.0, emit=0.22), (("SUBSURF", {"levels": 1, "render_levels": 2}),))],
    frame=0.13,
    height=2 * SNOW_LIFT,
    glints=[((snow_shine.x, snow_shine.y, snow_shine.z + SNOW_LIFT), 0.0035)],
    line=0.45,
)

# --- Wandbrett im Zimmer für die späten Funde: ein helles Holzbrett auf zwei Konsolen ---
shelf_wood = soft("ItemShelf", (0.86, 0.68, 0.5), rough=0.55, coat=0.2)
shelf_dark = soft("ItemShelfBracket", (0.7, 0.52, 0.38), rough=0.55, coat=0.2)
item(
    "shelf",
    [
        (box((1.0, 0.2, 0.06), (0, 0, 0.11)), shelf_wood, (("BEVEL", {"width": 0.012, "segments": 3}),)),
        (box((0.05, 0.12, 0.08), (-0.36, 0.04, 0.04)), shelf_dark, (("BEVEL", {"width": 0.01, "segments": 2}),)),
        (box((0.05, 0.12, 0.08), (0.36, 0.04, 0.04)), shelf_dark, (("BEVEL", {"width": 0.01, "segments": 2}),)),
    ],
    frame=1.1,
    height=0.14,
)

# --- Späte Funde: Nur Erwachsene finden sie, sie stehen auf dem Wandbrett ---
# Kleiner als die frühen (die liegen vorn am Boden), damit vier nebeneinander aufs Brett passen
LATE_FIND_SCALE = 1.8
late_find_blob = scaled_blobs(LATE_FIND_SCALE)

acorn_m = soft("ItemFindAcorn", (0.78, 0.52, 0.3), rough=0.3, coat=0.6, emit=0.04)
acorn_cap = soft("ItemFindAcornCap", (0.55, 0.38, 0.26), rough=0.7, coat=0.1)
item(
    "find-acorn",
    [
        (late_find_blob(0.035, (0, 0, 0.038), (1, 1, 1.25)), acorn_m),
        (late_find_blob(0.04, (0, 0, 0.075), (1, 1, 0.5)), acorn_cap),
        (late_find_blob(0.008, (0, 0, 0.1), (1, 1, 1.8)), acorn_cap),
    ],
    frame=0.22 * LATE_FIND_SCALE,
    height=0.11 * LATE_FIND_SCALE,
    line=0.5,
)
button_m = soft("ItemFindButton", (0.98, 0.5, 0.6), rough=0.25, coat=0.8, emit=0.05)
button_hole = soft("ItemFindButtonHole", (0.72, 0.3, 0.4), rough=0.4)
item(
    "find-button",
    [(late_find_blob(0.05, (0, 0, 0.05), (1, 0.3, 1)), button_m)]
    + [(late_find_blob(0.009, (dx, -0.014, 0.05 + dz), (1, 0.4, 1)), button_hole) for dx, dz in ((-0.014, 0.014), (0.014, 0.014), (-0.014, -0.014), (0.014, -0.014))],
    frame=0.24 * LATE_FIND_SCALE,
    height=0.1 * LATE_FIND_SCALE,
    line=0.5,
)
key_m = soft("ItemFindKey", (1.0, 0.8, 0.36), rough=0.2, coat=0.9, emit=0.08)
item(
    "find-key",
    [
        (torus(0.032 * LATE_FIND_SCALE, 0.011 * LATE_FIND_SCALE, 0), key_m),
        (box((0.085 * LATE_FIND_SCALE, 0.016 * LATE_FIND_SCALE, 0.014 * LATE_FIND_SCALE), (0.07 * LATE_FIND_SCALE, 0, 0)), key_m),
        (box((0.016 * LATE_FIND_SCALE, 0.03 * LATE_FIND_SCALE, 0.014 * LATE_FIND_SCALE), (0.1 * LATE_FIND_SCALE, -0.018 * LATE_FIND_SCALE, 0)), key_m),
        (box((0.016 * LATE_FIND_SCALE, 0.022 * LATE_FIND_SCALE, 0.014 * LATE_FIND_SCALE), (0.075 * LATE_FIND_SCALE, -0.014 * LATE_FIND_SCALE, 0)), key_m),
    ],
    frame=0.3 * LATE_FIND_SCALE,
    height=0.09 * LATE_FIND_SCALE,
    line=0.5,
)
# Der Schlüssel steht zur Kamera gedreht wie ein Bild, nicht flach am Boden
for o in items["find-key"]["objects"]:
    o.rotation_euler = face_camera.to_euler()
    o.location.z += 0.045 * LATE_FIND_SCALE
    o.location.x -= 0.04 * LATE_FIND_SCALE
seaglass_m = soft("ItemFindSeaglass", (0.55, 0.9, 0.78), rough=0.15, coat=1.0, emit=0.12)
item(
    "find-seaglass",
    [(late_find_blob(0.05, (0, 0, 0.03), (1.15, 0.8, 0.6)), seaglass_m)],
    frame=0.26 * LATE_FIND_SCALE,
    height=0.07 * LATE_FIND_SCALE,
    line=0.5,
)

# --- Küchenspiel „Rezept“: ein Kochtopf und vier Zutaten ---
pot_m = soft("ItemPot", (0.95, 0.42, 0.36), rough=0.3, coat=0.7)
pot_rim = soft("ItemPotRim", (0.98, 0.9, 0.86), rough=0.3, coat=0.6)
pot_inside = soft("ItemPotInside", (0.5, 0.2, 0.2), rough=0.5)
item(
    "pot",
    [
        (lathe([(0, 0), (0.2, 0), (0.24, 0.03), (0.25, 0.08), (0.25, 0.26), (0.24, 0.28), (0, 0.28)]), pot_m),
        (lathe([(0.225, 0.27), (0.265, 0.27), (0.27, 0.29), (0.265, 0.305), (0.225, 0.305)]), pot_rim),
        (lathe([(0, 0.285), (0.225, 0.285), (0.225, 0.29), (0, 0.29)]), pot_inside),
        (ball(0.045, (-0.28, 0, 0.23), lambda co: Vector((co.x * 1.4, co.y * 0.6, co.z * 0.5))), pot_rim),
        (ball(0.045, (0.28, 0, 0.23), lambda co: Vector((co.x * 1.4, co.y * 0.6, co.z * 0.5))), pot_rim),
    ],
    frame=0.72,
    height=0.31,
)
# Zutaten doppelt so groß gebaut wie gezeichnet: Kinder tippen sie an, mindestens 44 px
INGREDIENT_SCALE = 2.0


def grown(name):
    """Vergrößert einen eben gebauten Gegenstand um INGREDIENT_SCALE, mit dem Boden als Bezug."""
    for o in items[name]["objects"]:
        o.scale = (INGREDIENT_SCALE, INGREDIENT_SCALE, INGREDIENT_SCALE)


carrot_green = soft("ItemCarrotGreen", (0.42, 0.76, 0.36), rough=0.35, coat=0.5)
item(
    "ing-carrot",
    [
        (lathe([(0, 0), (0.012, 0.0), (0.04, 0.08), (0.055, 0.15), (0.05, 0.175), (0, 0.18)]), carrot),
        (ball(0.02, (-0.015, 0, 0.2), lambda co: Vector((co.x * 0.6, co.y * 0.4, co.z * 1.8))), carrot_green),
        (ball(0.02, (0.015, 0, 0.2), lambda co: Vector((co.x * 0.6, co.y * 0.4, co.z * 1.8))), carrot_green),
    ],
    frame=0.34 * INGREDIENT_SCALE,
    height=0.24 * INGREDIENT_SCALE,
    line=0.6,
)
grown("ing-carrot")
shroom_cap = soft("ItemShroomCap", (0.95, 0.36, 0.34), rough=0.3, coat=0.7)
shroom_stem = soft("ItemShroomStem", (0.98, 0.95, 0.88), rough=0.5, coat=0.2)
item(
    "ing-mushroom",
    [
        (lathe([(0, 0), (0.035, 0), (0.03, 0.08), (0, 0.08)]), shroom_stem),
        (ball(0.075, (0, 0, 0.09), lambda co: Vector((co.x, co.y, max(co.z, -0.01) * 0.8))), shroom_cap),
    ]
    + [(build, shroom_stem) for build in front_dots(0.075, [(0.9, 0.45), (2.3, 0.5), (4.6, 0.25)], 0.01)],
    frame=0.3 * INGREDIENT_SCALE,
    height=0.16 * INGREDIENT_SCALE,
    line=0.6,
)
grown("ing-mushroom")
# Die Tupfen sitzen auf der Kappe, nicht auf einer Kugel am Boden; ohne Kontur, sonst Ringe
for o in items["ing-mushroom"]["objects"][2:]:
    o.location.z += (0.09 - 0.075) * INGREDIENT_SCALE
    no_line(o)
tomato_m = soft("ItemTomato", (0.98, 0.3, 0.28), rough=0.2, coat=0.9, emit=0.04)
item(
    "ing-tomato",
    [(ball(0.075, (0, 0, 0.068), lambda co: Vector((co.x, co.y, co.z * 0.9))), tomato_m)]
    + [(ball(0.01, (0.016 * math.cos(a), 0.016 * math.sin(a), 0.132), lambda co: Vector((co.x * 1.6, co.y * 0.7, co.z * 0.6))), carrot_green) for a in (0.3, 1.55, 2.8, 4.05, 5.3)]
    + [(ball(0.007, (0, 0, 0.145), lambda co: Vector((co.x, co.y, co.z * 1.8))), carrot_green)],
    frame=0.26 * INGREDIENT_SCALE,
    height=0.15 * INGREDIENT_SCALE,
    line=0.6,
)
grown("ing-tomato")
broc_m = soft("ItemBroccoli", (0.36, 0.68, 0.34), rough=0.45, coat=0.4)
broc_stem = soft("ItemBroccoliStem", (0.62, 0.84, 0.5), rough=0.45, coat=0.4)
item(
    "ing-broccoli",
    [(lathe([(0, 0), (0.03, 0), (0.025, 0.09), (0, 0.09)]), broc_stem)]
    + [(ball(r, at), broc_m) for r, at in ((0.05, (0, 0, 0.14)), (0.042, (-0.05, 0, 0.11)), (0.042, (0.05, 0, 0.11)), (0.038, (-0.03, -0.03, 0.17)), (0.038, (0.03, -0.03, 0.17)))],
    frame=0.3 * INGREDIENT_SCALE,
    height=0.2 * INGREDIENT_SCALE,
    line=0.6,
)
grown("ing-broccoli")

# --- Ereignisse: Marienkäfer, Herbstblätter, Regentropfen, Pfütze ---
bug_red = soft("ItemLadybug", (0.95, 0.22, 0.2), rough=0.2, coat=0.9, emit=0.05)
bug_black = soft("ItemLadybugDots", (0.15, 0.13, 0.16), rough=0.4, coat=0.5)
LADYBUG_RADIUS = 0.035
item(
    "ladybug",
    [
        (ball(LADYBUG_RADIUS, (0, 0, LADYBUG_RADIUS)), bug_red),
        (ball(LADYBUG_RADIUS * 0.45, (LADYBUG_RADIUS * 0.95, 0, LADYBUG_RADIUS * 0.7)), bug_black),
    ]
    + [(build, bug_black) for build in front_dots(LADYBUG_RADIUS, [(0.8, 0.5), (2.4, 0.5), (4.4, 0.45)], LADYBUG_RADIUS * 0.14)],
    frame=0.12,
    height=LADYBUG_RADIUS * 2,
    line=0.4,
)
for o in items["ladybug"]["objects"][2:]:
    no_line(o)
for name, color in (("leaf-orange", (1.0, 0.6, 0.22)), ("leaf-red", (0.9, 0.3, 0.22))):
    item(
        name,
        [(petal_leaf(0.4 if name == "leaf-orange" else -0.5), soft(f"Item-{name}", color, rough=0.45, coat=0.3, emit=0.06))],
        frame=0.2,
        height=2 * PETAL_LIFT,
        line=0.45,
    )
rain_m = clear(mat("ItemRain", (0.55, 0.78, 1.0), rough=0.05, alpha=0.85, coat=1.0, method="BLENDED"))
item(
    "raindrop",
    [(ball(0.02, (0, 0, 0.02), lambda co: teardrop(co * 15) / 15), rain_m)],
    frame=0.12,
    height=0.06,
    line=0.4,
)
puddle_m = soft("ItemPuddle", (0.32, 0.56, 0.9), rough=0.7, coat=0.0)
item(
    "puddle",
    [(ball(0.28, (0, 0, 0.012), lambda co: Vector((co.x * 1.3, co.y * 1.3, co.z * 0.1))), puddle_m)],
    frame=0.9,
    height=0.04,
    glints=[((-0.12, -0.05, 0.02), 0.02)],
    line=0.5,
)

# --- Schalenhälften: Beim Schlüpfen springt die Schale an der Bruchlinie auf ---
# In echter Größe (`trueSize`: die Bühne vergrößert sie nicht), damit sie genau zum Ei passen;
# `seat`: so hoch über dem Boden sitzt die Hälfte am ganzen Ei, im Maß der Figur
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

# --- Splitter: Zeigt sich ein neuer Riss, rieseln zwei, drei davon herab ---
# Gewölbte Scherben in der Farbe der Schale, eine mit Tupfen, mit der Kontur des Eis
shard_m = clear(mat("ItemShard", EGG["color"], rough=EGG["rough"], emit=EGG["glow"], alpha=0.85, coat=1.0, method="BLENDED"))
shard_dot = soft("ItemShardDot", EGG["pattern_colors"][0], rough=0.35, coat=0.5)
shard_flat = (("SOLIDIFY", {"thickness": 0.012, "offset": 0}), ("BEVEL", {"width": 0.004, "segments": 2}))
for shard_name, corners, dot in (
    ("shard-a", ((-0.05, 0.0), (0.045, -0.012), (0.03, 0.04), (-0.01, 0.055)), (0.005, 0.02)),
    ("shard-b", ((-0.04, 0.0), (0.04, 0.008), (-0.005, 0.045)), None),
):
    shard_parts = [(outline([(x, 0.03 + z) for x, z in corners]), shard_m, shard_flat)]
    if dot:
        shard_parts.append((ball(0.012, (dot[0], -0.008, 0.03 + dot[1]), lambda co: Vector((co.x, co.y * 0.3, co.z))), shard_dot))
    item(shard_name, shard_parts, frame=0.16, height=0.06, line=0.45)
    items[shard_name]["line_color"] = EGG["line"]

# --- Andenken: kleine Anhängsel an Mochipo, je Vorliebe eins, wie Haarspangen ---
# Sie kleben an Wangen und Kopf und bleiben durch alle Stufen
KEEPSAKE_FRAME = 0.2  # Bildausschnitt in Metern; die Bühne zeigt sie etwa so groß wie ein Bäckchen
keep_flat = (("SOLIDIFY", {"thickness": 0.022, "offset": 0}), ("BEVEL", {"width": 0.008, "segments": 3}))


def keep_outline(points, scale, z=0.05):
    return outline([(x * scale, z + y * scale) for x, y in points])


bow_m = soft("ItemKeepBow", (0.95, 0.26, 0.36), rough=0.3, coat=0.7)
item(
    "keep-nimble",
    [
        (ball(0.034, (-0.042, 0, 0.05), lambda co: Vector((co.x * 1.25, co.y * 0.45, co.z * 0.85))), bow_m),
        (ball(0.034, (0.042, 0, 0.05), lambda co: Vector((co.x * 1.25, co.y * 0.45, co.z * 0.85))), bow_m),
        (ball(0.018, (0, -0.012, 0.05)), soft("ItemKeepKnot", (0.8, 0.14, 0.26), rough=0.3, coat=0.7)),
    ],
    frame=KEEPSAKE_FRAME,
    height=0.1,
    line=0.45,
)
leaf_m = soft("ItemKeepClover", (0.36, 0.76, 0.34), rough=0.35, coat=0.5, emit=0.06)
item(
    "keep-curious",
    [
        (ball(0.026, (0.026 * math.cos(a), 0, 0.055 + 0.026 * math.sin(a)), lambda co: Vector((co.x, co.y * 0.4, co.z))), leaf_m)
        for a in (math.pi / 2, math.pi / 2 + 2.1, math.pi / 2 + 4.2)
    ]
    + [(ball(0.006, (0.01, 0, 0.018), lambda co: Vector((co.x, co.y, co.z * 5))), leaf_m)],
    frame=KEEPSAKE_FRAME,
    height=0.1,
    line=0.45,
)
# Wasserratte: eine Muschel. Ein blaues Tröpfchen sähe aus wie der Schweißtropfen an der Stirn
shell_keep = soft("ItemKeepShell", (1.0, 0.78, 0.7), rough=0.3, coat=0.7, emit=0.05)
item(
    "keep-waterbaby",
    [
        (ball(0.016, (0.034 * math.sin(a), 0, 0.03 + 0.034 * math.cos(a)), lambda co: Vector((co.x * 0.75, co.y * 0.5, co.z * 1.5))), shell_keep)
        for a in (-1.0, -0.5, 0.0, 0.5, 1.0)
    ]
    + [
        (ball(0.03, (0, 0, 0.05), lambda co: Vector((co.x * 1.1, co.y * 0.45, co.z))), shell_keep),
        (ball(0.012, (0, 0, 0.022), lambda co: Vector((co.x * 1.4, co.y * 0.5, co.z * 0.6))), soft("ItemKeepShellFoot", (0.95, 0.66, 0.6), rough=0.3, coat=0.6)),
    ],
    frame=KEEPSAKE_FRAME,
    height=0.1,
    line=0.45,
)
star5 = [((0.5 if i % 2 == 0 else 0.22) * math.sin(i * math.pi / 5), (0.5 if i % 2 == 0 else 0.22) * math.cos(i * math.pi / 5)) for i in range(10)]
item(
    "keep-diligent",
    [(keep_outline(star5, 0.13), soft("ItemKeepStar", (1.0, 0.82, 0.25), rough=0.3, coat=0.6, emit=0.15), keep_flat)],
    frame=KEEPSAKE_FRAME,
    height=0.1,
    line=0.45,
)
item(
    "keep-cuddly",
    [(keep_outline(heart_points, 0.14, 0.045), soft("ItemKeepHeart", (1.0, 0.32, 0.48), rough=0.2, coat=0.9), keep_flat)],
    frame=KEEPSAKE_FRAME,
    height=0.1,
    line=0.45,
)
chip_m = soft("ItemKeepChip", (0.35, 0.2, 0.12), rough=0.5)
item(
    "keep-gourmet",
    [(ball(0.04, (0, 0, 0.05), lambda co: Vector((co.x, co.y * 0.35, co.z))), soft("ItemKeepCookie", (0.86, 0.6, 0.32), rough=0.6, coat=0.1))]
    # Unregelmäßig verteilt: zwei Stückchen nebeneinander lesen sich sonst als Augen
    + [(ball(r, (x, -0.013, 0.05 + z)), chip_m) for x, z, r in ((-0.02, 0.004, 0.008), (0.006, 0.021, 0.007), (0.019, -0.004, 0.009), (-0.004, -0.019, 0.006), (0.0, 0.002, 0.005))],
    frame=KEEPSAKE_FRAME,
    height=0.1,
    line=0.45,
)

# --- Decke im Urlaubs-Modus: Patchwork in Pastell, nach vorn gewölbt ---
# Die Bühne legt sie über die untere Körperhälfte und lässt sie mit dem Atem gehen; Breite etwa
# wie Mochipo (1,25 m)
QUILT_COLUMNS, QUILT_ROWS, QUILT_PATCH = 5, 2, 0.27
quilt_colors = [
    soft("ItemQuiltPink", (1.0, 0.55, 0.68), rough=0.5, coat=0.25, emit=0.22),
    soft("ItemQuiltMint", (0.45, 0.85, 0.7), rough=0.5, coat=0.25, emit=0.22),
    soft("ItemQuiltYellow", (1.0, 0.82, 0.38), rough=0.5, coat=0.25, emit=0.22),
    soft("ItemQuiltLilac", (0.7, 0.6, 0.98), rough=0.5, coat=0.25, emit=0.22),
]
quilt_width = QUILT_COLUMNS * QUILT_PATCH
quilt_height = QUILT_ROWS * QUILT_PATCH


def quilt(bm):
    """Ein Stück Stoff, auf eine Wölbung zur Kamera gelegt. Jedes Feld ist gepolstert und an den
    Nähten eingezogen; die Farbe wählt jedes Feld über den Materialindex."""
    per = 10  # Teilungen je Feld
    nx, nz = QUILT_COLUMNS * per, QUILT_ROWS * per
    grid = []
    for j in range(nz + 1):
        row = []
        for i in range(nx + 1):
            u, v = i / nx, j / nz
            x = (u - 0.5) * quilt_width
            z = v * quilt_height
            # Wölbung: in der Mitte am weitesten vorn, oben weniger, die Decke liegt auf dem Körper
            bulge = 0.24 * math.cos((u - 0.5) * math.pi * 0.96) * (1 - 0.3 * v)
            # Polster je Feld: zwischen den Nähten nach vorn gewölbt
            pu, pv = (i % per) / per, (j % per) / per
            puff = 0.035 * math.sin(math.pi * pu) * math.sin(math.pi * pv)
            # Unten fällt der Stoff in sanften Falten
            fold = 0.012 * math.sin(u * math.pi * 9) * (1 - v) ** 2
            row.append(bm.verts.new((x, -bulge - puff - fold, z)))
        grid.append(row)
    for j in range(nz):
        for i in range(nx):
            f = bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
            column, row_ = i // per, j // per
            f.material_index = (column + row_ * 2) % len(quilt_colors)


item(
    "blanket",
    [(quilt, quilt_colors, (("SOLIDIFY", {"thickness": 0.03, "offset": 0}),))],
    frame=1.6,
    height=quilt_height,
    line=0.8,
)

KEEPSAKES = ["keep-nimble", "keep-curious", "keep-waterbaby", "keep-diligent", "keep-cuddly", "keep-gourmet"]

# --- Vier Bilder nach Anlass ---
# In den Grafikspeicher kommt ein Bild erst, wenn etwas darauf gezeigt wird. Die Grundausstattung
# ist immer da; Andenken trägt Mochipo ab dem Kind am Körper, deshalb gehören sie dazu. Ein neuer
# Gegenstand kommt in die Gruppe seines Anlasses.
ITEM_SHEETS = {
    "basic": ("grund", ["meal", "meal-soup", "meal-fruit", "snack", "medicine", "sponge", "ball", "toy", "shine", "poop", "petal", "tree", "lamp-on", "lamp-off", "bush", "leaf", "spot-mud", "spot-grass", "spot-crumbs", "bubble", "mat", "blanket", *KEEPSAKES]),
    "events": ("ereignisse", ["bird-sit-blue", "bird-sit-yellow", "bird-sit-pink", "bird-fly-blue", "bird-fly-yellow", "bird-fly-pink", "butterfly-open-a", "butterfly-closed-a", "butterfly-open-b", "butterfly-closed-b", "snowflake", "ladybug", "leaf-orange", "leaf-red", "raindrop", "puddle"]),
    "collection": ("sammlung", ["find-shell", "find-pebble", "find-feather", "find-clover", "find-marble", "find-star", "find-acorn", "find-button", "find-key", "find-seaglass", "shelf"]),
    "moments": ("momente", ["shell-top", "shell-bottom", "shard-a", "shard-b", "pot", "ing-carrot", "ing-mushroom", "ing-tomato", "ing-broccoli"]),
}
ITEM_NAMES = [name for _, names in ITEM_SHEETS.values() for name in names]
assert sorted(ITEM_NAMES) == sorted(items), "Jeder Gegenstand braucht genau einen Platz in einem Bild"
# Symbole für die Oberfläche: Gedankenblasen, Wünsche und Zähler zeigen diese Gegenstände
# klein, in einem eigenen Bild mit 160 px je Feld (verkleinert in `figuren.sh`).
# So dekodiert der Browser für eine Blase nicht die großen Bilder der Bühne.
ITEM_SYMBOLS = ["ball", "snack", "petal", "bush", "bubble", "mat", "pot", "ing-carrot", "ing-mushroom", "ing-tomato", "ing-broccoli"]
assert set(ITEM_SYMBOLS) <= set(ITEM_NAMES), "Ein Symbol braucht einen Gegenstand"
r.resolution_x = r.resolution_y = ITEM_TILE
# Leere Felder, bis die letzte Zeile voll ist: Die Shell setzt immer vier nebeneinander
blank = bpy.data.images.new("ItemBlank", ITEM_TILE, ITEM_TILE, alpha=True)
blank.pixels = [0.0] * (4 * ITEM_TILE * ITEM_TILE)
blank.file_format = "PNG"
sheets = []
sprites = []
for sheet, (stem, names) in ITEM_SHEETS.items():
    folder = os.path.join(out_dir, f"gegenstaende-{stem}")
    os.makedirs(folder, exist_ok=True)
    for cell, name in enumerate(names):
        spec = items[name]
        frame = spec["frame"]
        cam.data.ortho_scale = frame
        # Kontur so dick wie bei der Figur, gemessen an der Welt
        r.line_thickness = FIGURE_LINE * FIGURE_ORTHO / frame * ITEM_TILE * spec["line"]
        # Kontur in der Farbe des Gegenstands, sonst im Blau der Effekte
        layer.freestyle_settings.linesets[0].linestyle.color = spec.get("line_color", LINE_COLOR)
        layer.update()
        # Zweistellig, damit die Bilder in der Shell in dieser Reihenfolge kommen
        render(sc, os.path.join(folder, f"{cell:02d}-{name}.png"), spec["objects"])
        # Ankerpunkt: Mitte der Standfläche, bei Bällen die Mitte der Kugel (0..1, Ursprung unten links)
        base = tgt.matrix_world.translation + Vector((0, 0, -spec["height"] / 2 + (spec["radius"] or 0)))
        anchor = world_to_camera_view(sc, cam, base)
        sprite = {"id": name, "sheet": sheet, "cell": cell, "size": round(frame / FIGURE_ORTHO, 5), "anchor": [round(anchor.x, 4), round(anchor.y, 4)]}
        # Was der Gegenstand im Bild einnimmt (Schatten, Tippfläche): links, unten, rechts, oben, 0..1
        sprite["box"] = [round(v, 4) for v in image_box(sc, [o for o in spec["objects"] if o.type == "MESH"])]
        if spec["radius"]:
            sprite["radius"] = round(spec["radius"] / FIGURE_ORTHO, 5)
        if spec.get("trueSize"):
            sprite["trueSize"] = True
            sprite["seat"] = round(spec["seat"], 5)
        sprites.append(sprite)
    rows = math.ceil(len(names) / ITEM_COLUMNS)
    for cell in range(len(names), rows * ITEM_COLUMNS):
        blank.filepath_raw = os.path.join(folder, f"{cell:02d}-leer.png")
        blank.save()
    sheets.append({"id": sheet, "image": f"gegenstaende-{stem}.webp", "rows": rows})

# Die Symbole: Kopien der fertigen Bilder, aufgefüllt bis zur vollen Zeile
paths = {name: os.path.join(out_dir, f"gegenstaende-{stem}", f"{names.index(name):02d}-{name}.png") for stem, names in ITEM_SHEETS.values() for name in names}
symbols_dir = os.path.join(out_dir, "symbole")
os.makedirs(symbols_dir, exist_ok=True)
for cell, name in enumerate(ITEM_SYMBOLS):
    shutil.copy(paths[name], os.path.join(symbols_dir, f"{cell:02d}-{name}.png"))
for cell in range(len(ITEM_SYMBOLS), math.ceil(len(ITEM_SYMBOLS) / ITEM_COLUMNS) * ITEM_COLUMNS):
    blank.filepath_raw = os.path.join(symbols_dir, f"{cell:02d}-leer.png")
    blank.save()
symbols = {"image": "gegenstaende-symbole.webp", "columns": ITEM_COLUMNS, "rows": math.ceil(len(ITEM_SYMBOLS) / ITEM_COLUMNS), "ids": ITEM_SYMBOLS}

write_json(
    os.path.join(out_dir, "gegenstaende.json"),
    {"version": 2, "columns": ITEM_COLUMNS, "sheets": sheets, "symbols": symbols, "sprites": sprites},
)
