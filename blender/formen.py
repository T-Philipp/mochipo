"""Die Formen von Mochipo (M3.12): Daten und Aufbau in Blender, ohne zu rendern.

Jede Form entsteht aus `base.py` (Licht, Kamera, Kontur, Materialien) mit
eigener Silhouette, Farbe und Merkmalen. Auf dem Kopf wächst das Blättchen aus dem Konzept
(`docs/konzept.md`, „Leitmotiv: das Blättchen“): Keim, zwei Blätter, Knospe, Knospe je Form,
Blüte (Reifeform), Pusteblume (Senior).

Genutzt von `entwurf_formen.py` (ganze Bilder zum Ansehen) und `durchstich.py` (Ebenen fürs
Spiel). Laden mit `runpy.run_path(…/formen.py)`, dann `build(name, form, sprouts)`.

Objekte tragen feste Namen, nach denen die Ebenen gebildet werden: Körper `Body`, `Bubble`,
Merkmale auf dem Körper (`FEATURES_ON_BODY`), Brille `Glasses…`, Blättchen `Sprout-<fassung>-…`.
"""

import math
import os
import runpy
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

here = os.path.dirname(os.path.abspath(__file__))
LEAF = (0.3, 0.68, 0.24)

# Größe je Stufe wie im Spiel: Baby 0,62, Kind 0,75, Jugend 0,87, Erwachsen 1
STAGE_SCALE = {"baby": 0.62, "child": 0.75, "teen": 0.87, "adult": 1.0}


def bump(at, amount, width, tip=2):
    return {"at": at, "amount": amount, "width": width, "tip": tip}


# Je Form: Stufe, Stellgrößen für den Körper (siehe DEFAULTS in base.py),
# Knospe (Farbe, Gestalt) und Merkmale. Alles Platzhalter-Vorschläge zum Ansehen.
FORMS = {
    "baby": {
        "stage": "baby",
        "body": {
            "height": 1.0,
            "widen": 0.08,
            "color": (1.0, 0.62, 0.72),
            "line": (0.42, 0.16, 0.26),
            "eye_x": 0.31,
            "eye_z": 0.0,
            "eye_size": 1.25,
            "blush": (0.58, -0.22),
            "mouth_z": -0.2,
        },
    },
    # Kind: ausgeglichen (M3.14, Platzhalter) – die klassische Kuppel in Kindgröße, Pfirsich
    "child-balanced": {
        "stage": "child",
        "body": {
            "height": 0.95,
            "widen": 0.1,
            "color": (1.0, 0.74, 0.6),
            "line": (0.45, 0.22, 0.12),
            "eye_x": 0.31,
            "eye_z": 0.04,
            "eye_size": 1.18,
            "blush": (0.58, -0.15),
            "mouth_z": -0.14,
        },
    },
    # Kind: lebhaft – etwas höher, Sommersprossen, Blätter keck nach oben
    "child-lively": {
        "stage": "child",
        "body": {
            "height": 1.0,
            "widen": 0.06,
            "color": (1.0, 0.58, 0.32),
            "line": (0.45, 0.2, 0.06),
            "eye_x": 0.31,
            "eye_z": 0.05,
            "eye_size": 1.15,
            "blush": (0.58, -0.15),
            "mouth_z": -0.14,
        },
        "leaves": "perky",
        "features": ["freckles"],
    },
    # Kind: sanft – breit und flach, große Augen, Blätter hängen weich
    "child-gentle": {
        "stage": "child",
        "body": {
            "height": 0.78,
            "widen": 0.2,
            "color": (0.48, 0.9, 0.62),
            "line": (0.08, 0.32, 0.18),
            "eye_x": 0.32,
            "eye_z": 0.0,
            "eye_size": 1.25,
            "eye_shape": (1.05, 1.1),
            "blush": (0.6, -0.15),
            "blush_size": 1.2,
            "mouth_z": -0.12,
        },
        "leaves": "droopy",
    },
    # Kind: planschig (M3.13, Platzhalter) – türkis, rund, Tupfen wie Bläschen
    "child-splashy": {
        "stage": "child",
        "body": {
            "height": 0.92,
            "widen": 0.12,
            "color": (0.36, 0.84, 0.92),
            "line": (0.04, 0.3, 0.36),
            "eye_x": 0.31,
            "eye_z": 0.04,
            "eye_size": 1.2,
            "blush": (0.58, -0.15),
            "mouth_z": -0.14,
        },
        "features": ["dots"],
    },
    # Jugend: ausgeglichen (M3.14, Platzhalter) – die klassische Kuppel, sanftes Mint
    "teen-balanced": {
        "stage": "teen",
        "body": {
            "color": (0.55, 0.88, 0.76),
            "line": (0.1, 0.34, 0.26),
        },
        "bud": {"color": (1.0, 0.85, 0.6)},
    },
    # Jugend: wild – drei Zacken wie eine Strähne
    "teen-wild": {
        "stage": "teen",
        "body": {
            "height": 0.95,
            "color": (1.0, 0.38, 0.34),
            "line": (0.45, 0.08, 0.08),
            "eye_shape": (1.0, 0.85),
            "bumps": (
                bump((0.0, 0.0, 1.0), 0.32, 22, 1),
                bump((-0.38, 0.0, 0.92), 0.22, 18, 1),
                bump((0.38, 0.0, 0.92), 0.2, 18, 1),
            ),
        },
        "bud": {"color": (1.0, 0.3, 0.3)},
    },
    # Jugend: sanft – Zwiebelform mit weicher Spitze
    "teen-gentle": {
        "stage": "teen",
        "body": {
            "height": 0.95,
            "pinch": 0.25,
            "color": (0.74, 0.64, 1.0),
            "line": (0.26, 0.16, 0.45),
            "eye_size": 1.1,
            "blush_size": 1.2,
            "bumps": (bump((0.0, 0.0, 1.0), 0.28, 35, 1),),
        },
        "bud": {"color": (0.8, 0.6, 1.0)},
    },
    # Jugend: rund – gedrungen und breit, dicke Bäckchen
    "teen-round": {
        "stage": "teen",
        "body": {
            "height": 0.72,
            "widen": 0.28,
            "color": (1.0, 0.82, 0.36),
            "line": (0.45, 0.3, 0.05),
            "eye_z": 0.08,
            "blush": (0.62, -0.12),
            "blush_size": 1.45,
            "mouth_z": -0.08,
        },
        "bud": {"color": (1.0, 0.75, 0.3)},
    },
    # Jugend: neugierig (M3.13, Platzhalter) – olivgrün, ein Fühler, Sommersprossen
    "teen-explorer": {
        "stage": "teen",
        "body": {
            "height": 0.98,
            "color": (0.72, 0.8, 0.34),
            "line": (0.28, 0.32, 0.05),
            "eye_size": 1.1,
            "bumps": (bump((0.25, 0.0, 0.97), 0.3, 12, 1),),
        },
        "bud": {"color": (0.95, 0.8, 0.25), "shape": "slim"},
        "features": ["freckles"],
    },
    # Jugend: planschig (M3.13, Platzhalter) – aqua, breit wie ein Tropfen, Tupfen
    "teen-splashy": {
        "stage": "teen",
        "body": {
            "height": 0.85,
            "widen": 0.22,
            "pinch": 0.2,
            "color": (0.3, 0.78, 0.95),
            "line": (0.03, 0.26, 0.4),
            "blush_size": 1.2,
        },
        "bud": {"color": (0.35, 0.7, 1.0), "shape": "round"},
        "features": ["dots"],
    },
    # Erwachsen: verspielt – Katzenöhrchen, Tupfen
    "adult-playful": {
        "stage": "adult",
        "body": {
            "color": (0.58, 0.92, 0.32),
            "line": (0.16, 0.36, 0.05),
            "bumps": (
                bump((-0.55, 0.0, 0.83), 0.34, 20, 1),
                bump((0.55, 0.0, 0.83), 0.34, 20, 1),
            ),
        },
        "bud": {"color": (1.0, 0.55, 0.15)},
        "features": ["dots"],
    },
    # Erwachsen: Vielfraß – birnenförmig, Tropfrand wie zerlaufener Sirup
    "adult-gourmand": {
        "stage": "adult",
        "body": {
            "height": 0.85,
            "widen": 0.34,
            "pinch": 0.15,
            "color": (0.98, 0.68, 0.32),
            "line": (0.42, 0.2, 0.05),
            "blush_size": 1.3,
        },
        "bud": {"color": (0.95, 0.35, 0.25), "shape": "round"},
        "features": ["glaze"],
    },
    # Erwachsen: verschmust – Schlappohren, große Bäckchen
    "adult-cuddly": {
        "stage": "adult",
        "body": {
            "color": (1.0, 0.6, 0.78),
            "line": (0.45, 0.14, 0.3),
            "blush_size": 1.5,
            "eye_shape": (1.0, 0.95),
        },
        "bud": {"color": (1.0, 0.5, 0.7)},
        "features": ["lop-ears"],
    },
    # Erwachsen: brav – aufrecht, Brille
    "adult-dutiful": {
        "stage": "adult",
        "body": {
            "height": 1.05,
            "widen": 0.08,
            "color": (0.3, 0.76, 0.78),
            "line": (0.04, 0.27, 0.3),
            "eye_size": 0.9,
        },
        "bud": {"color": (0.3, 0.5, 1.0), "shape": "slim"},
        "features": ["glasses"],
    },
    # Erwachsen: frech – schief, ein Zipfel, Pflaster
    "adult-rascal": {
        "stage": "adult",
        "body": {
            "color": (0.66, 0.44, 0.95),
            "line": (0.24, 0.08, 0.42),
            "eye_shape": (1.05, 0.8),
            "bumps": (bump((0.45, 0.0, 0.9), 0.36, 24, 1),),
        },
        "bud": {"color": (1.0, 0.3, 0.55), "tilt": -25},
        "features": ["plaster"],
    },
    # Erwachsen: neugierig (M3.13, Platzhalter) – olivgrün, zwei Fühler, Sommersprossen
    "adult-explorer": {
        "stage": "adult",
        "body": {
            "color": (0.64, 0.74, 0.28),
            "line": (0.24, 0.3, 0.04),
            "eye_size": 1.1,
            "bumps": (
                bump((-0.3, 0.0, 0.95), 0.3, 11, 1),
                bump((0.3, 0.0, 0.95), 0.3, 11, 1),
            ),
        },
        "bud": {"color": (0.95, 0.75, 0.2), "shape": "slim"},
        "features": ["freckles"],
    },
    # Erwachsen: Wasserratte (M3.13, Platzhalter) – blaugrün, eine Flosse, Tupfen
    "adult-swimmer": {
        "stage": "adult",
        "body": {
            "height": 0.88,
            "widen": 0.18,
            "color": (0.22, 0.7, 0.86),
            "line": (0.02, 0.24, 0.36),
            "bumps": (bump((0.0, 0.0, 1.0), 0.3, 14, 1),),
        },
        "bud": {"color": (0.3, 0.62, 1.0), "shape": "round"},
        "features": ["dots"],
    },
    # Erwachsen: fleißig (M3.13, Platzhalter) – orange, schlank und aufrecht, Pflaster vom Üben
    "adult-acrobat": {
        "stage": "adult",
        "body": {
            "height": 1.1,
            "widen": 0.06,
            "pinch": 0.12,
            "color": (1.0, 0.52, 0.24),
            "line": (0.45, 0.16, 0.04),
            "eye_shape": (1.0, 0.92),
        },
        "bud": {"color": (1.0, 0.4, 0.2), "shape": "slim", "tilt": 15},
        "features": ["plaster"],
    },
    # Erwachsen: ausgeglichen – die klassische Kuppel aus Testrender 04
    "adult-balanced": {
        "stage": "adult",
        "body": {},
        "bud": {"color": (1.0, 0.9, 0.95)},
    },
    # Geheim: Stern – golden, Glitzer im Gelee, Stern auf der Knospe
    "secret-star": {
        "stage": "adult",
        "body": {
            "color": (1.0, 0.8, 0.28),
            "line": (0.5, 0.3, 0.02),
            "bumps": tuple(
                bump((math.sin(math.radians(a)), 0.0, math.cos(math.radians(a))), 0.13, 15, 1)
                for a in (-72, -36, 0, 36, 72)
            ),
        },
        "bud": {"color": (1.0, 0.95, 0.5), "shape": "star"},
        "features": ["glitter"],
    },
    # Geheim: Herz – Herzform, Herz als Knospe
    "secret-heart": {
        "stage": "adult",
        "body": {
            "color": (1.0, 0.36, 0.5),
            "line": (0.45, 0.06, 0.16),
            "blush_size": 1.2,
            "bumps": (
                bump((-0.42, 0.0, 0.9), 0.24, 34),
                bump((0.42, 0.0, 0.9), 0.24, 34),
                bump((0.0, 0.0, 1.0), -0.16, 16),
            ),
        },
        "bud": {"color": (1.0, 0.2, 0.35), "shape": "heart"},
    },
    # Geheim: Mond – Nachtblau, Sterne im Gelee, Mondsichel als Knospe
    "secret-moon": {
        "stage": "adult",
        "body": {
            "color": (0.3, 0.38, 0.85),
            "line": (0.06, 0.08, 0.3),
            "eye_shape": (1.0, 0.9),
        },
        "bud": {"color": (1.0, 0.92, 0.55), "shape": "moon"},
        "features": ["stars"],
    },
}

# Reifeform und Senior: keine neue Figur, sondern Varianten der Erwachsenenform
EXTRA = {
    "adult-playful@bloom": ("adult-playful", "bloom"),
    "adult-playful@senior": ("adult-playful", "senior"),
    "adult-cuddly@bloom": ("adult-cuddly", "bloom"),
    "secret-heart@bloom": ("secret-heart", "bloom"),
}


# Fassungen des Blättchens je Stufe; die erste ist die gewöhnliche
SPROUTS = {"baby": ["keim"], "child": ["leaves"], "teen": ["bud"], "adult": ["bud", "bloom", "seed"]}
# Merkmale, die auf dem Körper sitzen und mit ihm verformt werden (Ebene „body“)
FEATURES_ON_BODY = ("Freckle", "Dot", "Glaze", "Sprinkle", "Ear", "Plaster", "Glitter", "Star")


def build(name, form, sprouts, faded=False):
    """Baut eine Form in der Szene „Mochi“ samt den genannten Fassungen des Blättchens.

    `faded`: Farbe verblasst Richtung Grau (Senior im Entwurf; im Spiel blasst der Browser).
    Gibt die Werte aus `base.py` zurück (Szene, Helfer, Stellgrößen).
    """
    body_values = {**form["body"], "scale": STAGE_SCALE[form["stage"]]}
    if faded:
        r, g, b = body_values.get("color", (0.42, 0.74, 0.97))
        grey = 0.3 * r + 0.59 * g + 0.11 * b
        body_values["color"] = tuple(0.45 * c + 0.55 * (0.6 * grey + 0.4) for c in (r, g, b))

    # Der Entwurf liest sonst die Argumente nach „--“ als Ausgabepfad und rendert selbst
    saved_argv = sys.argv
    if "--" in sys.argv:
        sys.argv = sys.argv[: sys.argv.index("--")]
    entwurf = runpy.run_path(os.path.join(here, "base.py"), init_globals={"FORM": body_values})
    sys.argv = saved_argv

    link, mat, noline, body = entwurf["link"], entwurf["mat"], entwurf["noline"], entwurf["body"]
    surf, place, F, S = entwurf["surf"], entwurf["place"], entwurf["F"], entwurf["S"]
    sphere_mesh = entwurf["sphere_mesh"]

    def curve(cname, points, thickness, material, cyclic=False, col=None):
        cu = bpy.data.curves.new(cname, "CURVE")
        cu.dimensions = "3D"
        cu.bevel_depth = thickness
        cu.bevel_resolution = 4
        cu.use_fill_caps = not cyclic
        sp = cu.splines.new("NURBS")
        sp.points.add(len(points) - 1)
        for p, c in zip(sp.points, points):
            p.co = (*c, 1)
        sp.order_u = 3
        sp.use_endpoint_u = not cyclic
        sp.use_cyclic_u = cyclic
        cu.materials.append(material)
        return link(bpy.data.objects.new(cname, cu), col)

    def blob(bname, location, scale, material, rotation=(0, 0, 0), col=None, segs=24):
        o = link(bpy.data.objects.new(bname, sphere_mesh(bname, segs, segs // 2)), col)
        o.location = location
        o.scale = scale
        o.rotation_euler = rotation
        o.data.materials.append(material)
        return o

    def flat_shape(sname, points, depth, material, location, size, col=None, rotation=(0, 0, 0)):
        """Fläche aus (x, z)-Punkten, aufgedickt und abgerundet (Stern, Herz, Mond)."""
        me = bpy.data.meshes.new(sname)
        bm = bmesh.new()
        bm.faces.new([bm.verts.new((x, 0, z)) for x, z in points])
        bm.to_mesh(me)
        bm.free()
        o = link(bpy.data.objects.new(sname, me), col)
        o.location = location
        o.scale = (size, size, size)
        o.rotation_euler = rotation
        solid = o.modifiers.new("Solid", "SOLIDIFY")
        solid.thickness = depth
        solid.offset = 0
        bevel = o.modifiers.new("Bevel", "BEVEL")
        bevel.width = depth * 0.4
        bevel.segments = 4
        me.materials.append(material)
        return o

    # --- Blättchen auf dem Kopf: zeigt die Stufe ---
    _, top, _, _ = body.ray_cast(Vector((0, 0, 5)), Vector((0, 0, -1)))
    green = mat("Leaf", LEAF, rough=0.25, coat=1.0)
    bud = form.get("bud", {})
    lean = Matrix.Rotation(math.radians(bud.get("tilt", 0)), 3, "Y")
    color = bud.get("color", (1.0, 0.6, 0.75))
    petal = mat("Petal" + name, color, rough=0.3, coat=0.6, emit=0.1)
    shape = bud.get("shape", "pointed")

    def up(dz, dx=0.0):
        return top + lean @ (Vector((dx, 0, dz)) * S)

    for option in sprouts:
        p = f"Sprout-{option}-"
        teen = option == "bud" and form["stage"] == "teen"

        def leaf(at, length, width, angle, p=p):
            return blob(p + "Leaf", at, (length * S, 0.035 * S, width * S), green, (0, math.radians(angle), 0))

        stem_height = {"keim": 0.2, "leaves": 0.24, "bud": 0.26 if teen else 0.28, "bloom": 0.3, "seed": 0.34}[option]
        curve(p + "Stem", [up(-0.03), up(stem_height * 0.5, 0.02), up(stem_height)], 0.022 * S, green)

        if option == "keim":
            # Keim: zwei winzige Blättchen
            for sx, a in ((-1, 38), (1, -32)):
                leaf(up(0.24 + 0.03 * sx, 0.11 * sx), 0.13, 0.065, a)
        elif option == "leaves":
            # Zwei Blätter: keck nach oben oder weich hängend
            droop = form.get("leaves") == "droopy"
            for sx in (-1, 1):
                leaf(up(stem_height - (0.04 if droop else -0.02), 0.17 * sx), 0.2, 0.085, (-12 if droop else 35) * -sx)
        else:
            # Kelchblätter unter Knospe, Blüte oder Pusteblume
            for sx in (-1, 1):
                leaf(up(stem_height - 0.03, 0.1 * sx), 0.12, 0.05, 30 * -sx)

        if teen:
            # Jugend: kleine, noch grüne Knospe mit einem Hauch der späteren Farbe
            tint = tuple(0.65 * g + 0.35 * c for g, c in zip(LEAF, color))
            blob(p + "Bud", up(stem_height + 0.08), (0.07 * S, 0.06 * S, 0.11 * S), mat("BudTeen" + name, tint, rough=0.3, coat=0.8))
        elif option == "bud":
            if shape == "star":
                pts = [
                    ((0.5 if i % 2 == 0 else 0.22) * math.sin(i * math.pi / 5), (0.5 if i % 2 == 0 else 0.22) * math.cos(i * math.pi / 5))
                    for i in range(10)
                ]
                flat_shape(p + "Bud", pts, 0.18, petal, up(stem_height + 0.12), 0.32 * S)
            elif shape == "heart":
                pts = []
                for i in range(40):
                    t = i / 40 * 2 * math.pi
                    pts.append((16 * math.sin(t) ** 3 / 34, (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 34))
                flat_shape(p + "Bud", pts, 0.22, petal, up(stem_height + 0.13), 0.3 * S)
            elif shape == "moon":
                pts = []
                for i in range(24):
                    a = math.radians(-150 + 300 * i / 23)
                    pts.append((0.5 * math.sin(a), 0.5 * math.cos(a)))
                for i in range(24):
                    a = math.radians(150 - 300 * i / 23)
                    pts.append((0.18 + 0.36 * math.sin(a), 0.36 * math.cos(a)))
                flat_shape(p + "Bud", pts, 0.18, petal, up(stem_height + 0.13), 0.36 * S, rotation=(0, math.radians(-20), 0))
            else:
                sizes = {"pointed": (0.095, 0.085, 0.16), "round": (0.12, 0.11, 0.12), "slim": (0.07, 0.065, 0.18)}[shape]
                blob(p + "Bud", up(stem_height + sizes[2] * 0.75), tuple(v * S for v in sizes), petal)
        elif option == "bloom":
            # Reifeform: Die Knospe blüht auf – sechs Blütenblätter und ein Herz
            center = up(stem_height + 0.2)
            for i in range(6):
                a = math.radians(90 + i * 60)
                offset = Vector((math.cos(a), -0.05, math.sin(a))) * 0.19 * S
                blob(p + "Petal", center + offset, (0.16 * S, 0.05 * S, 0.11 * S), petal, (0, -a, 0))
            blob(p + "Heart", center + Vector((0, -0.06 * S, 0)), (0.085 * S, 0.05 * S, 0.085 * S), mat("BloomHeart", (1.0, 0.85, 0.3), rough=0.4, emit=0.3))
        elif option == "seed":
            # Pusteblume: Samen auf feinen Stielen
            center = up(stem_height + 0.2)
            seed_m = mat("Seed", (1, 1, 1), rough=0.6, emit=0.5)
            blob(p + "Core", center, (0.035 * S,) * 3, mat("SeedCore", (0.85, 0.8, 0.65), rough=0.6))
            n = 34
            for i in range(n):
                # Fibonacci-Kugel, nur die Hälfte zur Kamera hin
                z = 1 - 2 * (i + 0.5) / n
                r = math.sqrt(1 - z * z)
                a = i * math.pi * (3 - math.sqrt(5))
                d = Vector((r * math.cos(a), -abs(r * math.sin(a)), z))
                end = center + d * 0.22 * S
                curve(p + "Stalk", [center + d * 0.03 * S, center + d * 0.12 * S, end], 0.005 * S, seed_m, col=noline)
                blob(p + "Seed", end, (0.024 * S,) * 3, seed_m, col=noline, segs=8)

    # --- Merkmale ---
    features = form.get("features", [])
    if "freckles" in features:
        brown = mat("Freckle", (0.55, 0.25, 0.1), rough=0.6, alpha=0.75, method="BLENDED")
        for sx in (-1, 1):
            for dx, dz in ((0.0, 0.0), (0.07, 0.03), (0.06, -0.05)):
                place("Freckle", (0.5 + dx) * S * sx, (-0.07 + dz) * S, (0.022 * S, 0.022 * S, 0.008 * S), brown, 0.004 * S, noline)
    if "dots" in features:
        spot = mat("Dot" + name, (1.0, 0.55, 0.12), rough=0.3, alpha=0.9, method="BLENDED")
        for x, z, r in ((-0.62, 0.35, 0.09), (0.6, 0.42, 0.08), (-0.75, -0.25, 0.07), (0.72, -0.3, 0.09), (0.25, 0.62, 0.065), (-0.3, 0.64, 0.06)):
            place("Dot", x * S, z * S, (r * S, r * S, 0.01 * S), spot, 0.004 * S, noline)
    if "glaze" in features:
        # Glasur wie auf einem Donut: eine Haut über dem Kopf, unten gewellt mit hängenden Tropfen
        glaze_m = mat("Glaze", (0.62, 0.24, 0.1), rough=0.06, alpha=0.92, coat=1.0, method="BLENDED")
        glaze_m.use_backface_culling = True
        me = body.data.copy()
        bm = bmesh.new()
        bm.from_mesh(me)

        def edge(v):
            a = math.atan2(v.co.y, v.co.x)
            # Grundlinie mit Wellen und drei längeren Tropfen nach vorn
            drops = sum(0.16 * math.exp(-(((a - c + math.pi) % (2 * math.pi) - math.pi) / 0.12) ** 2) for c in (-2.35, -1.57, -0.79))
            return 0.4 * S - 0.03 * S * math.sin(5 * a) - drops * S

        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < edge(v)], context="VERTS")
        bm.to_mesh(me)
        bm.free()
        cap = link(bpy.data.objects.new("Glaze", me))
        cap.scale = (1.025, 1.025, 1.02)
        cap.data.materials.clear()
        cap.data.materials.append(glaze_m)
        sub = cap.modifiers.new("Sub", "SUBSURF")
        sub.levels = 2
        solid = cap.modifiers.new("Solid", "SOLIDIFY")
        solid.thickness = 0.025 * S
        # Streusel
        sprinkle_colors = ((1.0, 0.9, 0.3), (0.5, 0.85, 1.0), (1.0, 1.0, 1.0), (0.6, 1.0, 0.5))
        for i in range(14):
            a = -2.7 + i * 0.17
            x, z = 0.55 * math.cos(a + 1.57) * 1.0, 0.62 + 0.12 * math.sin(i * 2.1)
            try:
                loc, n = surf(x * S, z * S)
            except AssertionError:
                continue
            c = sprinkle_colors[i % len(sprinkle_colors)]
            blob("Sprinkle", loc + n * 0.035 * S, (0.035 * S, 0.012 * S, 0.012 * S), mat(f"Sprinkle{i % 4}", c, rough=0.4, emit=0.2), (0, math.radians(i * 47), 0), col=noline, segs=8)
    if "lop-ears" in features:
        # Hängeöhrchen aus Gelee: oben seitlich angesetzt, hängen außen herab
        jelly = bpy.data.materials["Jelly"]
        for sx in (-1, 1):
            loc, n = surf(0.62 * S * sx, 0.55 * S)
            blob("Ear", loc + Vector((0.16 * sx, 0.0, -0.2)) * S, (0.13 * S, 0.1 * S, 0.3 * S), jelly, (0, math.radians(-22 * sx), 0))
    if "glasses" in features:
        frame = mat("Glasses", (0.12, 0.12, 0.16), rough=0.3, coat=0.8)
        centers = []
        for sx in (-1, 1):
            loc, n = surf(F["eye_x"] * S * sx, F["eye_z"] * S)
            c = loc + n * 0.1 * S
            centers.append(c)
            radius = 0.2 * S * F["eye_size"]
            ring = [c + Vector((radius * math.cos(a), 0, radius * 0.92 * math.sin(a))) for a in (i * math.pi / 8 for i in range(16))]
            curve("GlassesRing", ring, 0.018 * S, frame, cyclic=True)
        mid = (centers[0] + centers[1]) / 2
        r = 0.2 * S * F["eye_size"]
        curve("GlassesBridge", [centers[0] + Vector((r, 0, 0.02 * S)), mid + Vector((0, -0.02 * S, 0.06 * S)), centers[1] + Vector((-r, 0, 0.02 * S))], 0.016 * S, frame)
    if "plaster" in features:
        tape = mat("Plaster", (1.0, 0.82, 0.62), rough=0.7)
        loc, n = surf(-0.52 * S, 0.42 * S)
        me = bpy.data.meshes.new("Plaster")
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        bm.to_mesh(me)
        bm.free()
        o = link(bpy.data.objects.new("Plaster", me))
        o.location = loc + n * 0.02 * S
        o.rotation_mode = "QUATERNION"
        o.rotation_quaternion = Vector((0, -1, 0)).rotation_difference(-n) @ Matrix.Rotation(math.radians(35), 4, "Y").to_quaternion()
        o.scale = (0.2 * S, 0.02 * S, 0.075 * S)
        bev = o.modifiers.new("Bevel", "BEVEL")
        bev.width = 0.03
        bev.segments = 4
        me.materials.append(tape)
        pad = mat("PlasterPad", (0.95, 0.7, 0.5), rough=0.8)
        blob("PlasterPad", loc + n * 0.035 * S, (0.05 * S, 0.012 * S, 0.045 * S), pad, col=noline)
    if "glitter" in features:
        sparkle = mat("Glitter", (1.0, 1.0, 0.85), emit=3.0)
        for i in range(16):
            a = i * 2.4
            rr = 0.25 + 0.5 * ((i * 37) % 11) / 11
            x, z = rr * math.cos(a), rr * math.sin(a) * 0.8 - 0.1
            blob("Glitter", Vector((x * S, -0.55 * S, z * S)), (0.018 * S,) * 3, sparkle, col=noline, segs=8)
    if "stars" in features:
        starlight = mat("Starlight", (1.0, 0.95, 0.7), emit=3.5)
        pts = [((0.5 if i % 2 == 0 else 0.2) * math.sin(i * math.pi / 4), (0.5 if i % 2 == 0 else 0.2) * math.cos(i * math.pi / 4)) for i in range(8)]
        for x, z, s in ((-0.6, 0.38, 0.09), (0.62, 0.32, 0.07), (-0.35, -0.35, 0.06), (0.4, -0.38, 0.08), (0.05, 0.62, 0.06), (-0.78, -0.05, 0.05), (0.8, 0.02, 0.05)):
            loc, n = surf(x * S, z * S)
            flat_shape("Star", pts, 0.05, starlight, loc + n * 0.01 * S, s * S, col=noline)

    return entwurf
