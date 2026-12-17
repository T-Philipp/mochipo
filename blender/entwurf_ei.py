"""Entwurf des Eis (M3.10, vorgezogen am 2026-12-16): das Ei im Look von Testrender 04.

Baut die Szene mit `entwurf_testrender04.py` (Licht, Kamera, Kontur, Materialien) und setzt
ein Ei hinein. Ohne Rig und ohne Ebenen; die Ebenen kommen in M3.11.

Aufruf in Blender 5.3:
    blender -b --python-exit-code 1 -P blender/entwurf_ei.py -- /pfad/ausgabeordner [variante …]
Ohne Variante entstehen alle aus `VARIANTS`, je eine PNG-Datei mit 768 px.

Andere Skripte können das Ei über die globale Variable `EGG` abwandeln (siehe `DEFAULTS`).
Kamera und Maßstab sind dieselben wie bei Testrender 04: Ei und Baby lassen sich direkt
nebeneinanderlegen.
"""

import math
import os
import runpy
import sys

import bmesh
import bpy
from mathutils import Vector

here = os.path.dirname(os.path.abspath(__file__))

# Das Baby der Werkbank, wie in `durchstich.py` (dort ohne Ausgabe nicht ladbar, darum hier abgeschrieben).
BABY = {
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
}

# Boden, auf dem alles steht: Unterkante des Babys der Werkbank (Körper unten abgeflacht).
GROUND = -0.6625 * BABY["scale"]

# Stellgrößen des Eis.
DEFAULTS = {
    "radius": 0.47,  # halbe Breite
    "top": 1.42,  # obere Hälfte so viel höher als breit (Spitze)
    "bottom": 1.0,  # untere Hälfte
    "flat": 0.08,  # Standfläche: so viel der Unterseite ist abgeflacht
    "color": (1.0, 0.86, 0.66),  # Schale, linear: warmes Cremeweiß
    "glow": 0.18,  # leichtes Eigenleuchten, damit die Schale im Schatten nicht grau wird
    "line": (0.42, 0.16, 0.26),  # Kontur: wie das Baby
    "alpha": 1.0,  # unter 1: durchscheinend
    "rough": 0.22,
    "pattern": "dots",  # "dots", "zigzag" oder None
    "pattern_colors": ((1.0, 0.62, 0.72), (0.55, 0.85, 0.72), (0.72, 0.66, 0.98)),
    "cracks": 0,  # 0 bis 3; Stufe 3 ist die Bruchlinie, an der die Schale aufspringt
    "inside": False,  # das Baby schläft im Ei (nur sinnvoll mit alpha < 1)
    "inside_scale": 0.32,
}

# Gewählt von Philipp am 2026-12-16: das durchscheinende Gelee-Ei mit Tupfen, mit Rissen.
CHOSEN = {
    "color": (1.0, 0.86, 0.88),
    "alpha": 0.62,
    "rough": 0.12,
    "inside": True,
}

VARIANTS = {
    "gewaehlt": CHOSEN,
    "gewaehlt-risse-1": {**CHOSEN, "cracks": 1},
    "gewaehlt-risse-2": {**CHOSEN, "cracks": 2},
    "gewaehlt-risse-3": {**CHOSEN, "cracks": 3},
    "baby": None,  # zum Vergleich: das Baby der Werkbank im selben Maßstab
    "tupfen": {},
    "zickzack": {"pattern": "zigzag"},
    "risse-1": {"cracks": 1},
    "risse-2": {"cracks": 2},
    "gelee": {
        "pattern": None,
        "color": (1.0, 0.78, 0.84),
        "alpha": 0.5,
        "rough": 0.1,
        "inside": True,
    },
    "gelee-tupfen": {
        "color": (1.0, 0.86, 0.88),
        "alpha": 0.62,
        "rough": 0.12,
        "inside": True,
    },
}


def build_scene(form):
    """Baut die Szene mit dem Look-Skript, ohne dass es rendert. Liefert seine Helfer."""
    saved = sys.argv
    sys.argv = sys.argv[: sys.argv.index("--")] if "--" in sys.argv else sys.argv
    try:
        return runpy.run_path(os.path.join(here, "entwurf_testrender04.py"), init_globals={"FORM": form})
    finally:
        sys.argv = saved


def figure_objects(sc):
    # Erst eine Liste bilden: Wer beim Durchlaufen von all_objects Eigenschaften setzt, bricht den Durchlauf ab
    return [o for o in sc.collection.all_objects if o.type in {"MESH", "CURVE"}]


def egg_floor(egg):
    """Tiefster Punkt der Eiform vor dem Verschieben, in Vielfachen des Radius."""
    lowest = -egg["bottom"] * (1 - egg["flat"])
    return lowest + (-egg["bottom"] - lowest) * 0.25


# Bruchlinie (seit M2.7): Zickzack quer über das Ei, in Radien über der Mitte. Von vorn gesehen;
# die Hälften werden danach geteilt, die Risse der Stufe 3 folgen ihr.
BREAK = {"z": 0.5, "amount": 0.1, "teeth": 4.5}


def break_z(x):
    """Höhe der Bruchlinie bei `x` (beides in Radien, von vorn gesehen)."""
    t = (x + 1) * BREAK["teeth"]
    tooth = 1 - abs((t % 1) * 2 - 1)  # Dreieck 0..1..0
    return BREAK["z"] + BREAK["amount"] * (tooth * 2 - 1)


def egg_mesh(egg, base, part=None):
    """Eiform: unten runder, oben spitzer, mit kleiner Standfläche. `base`: Höhe der Unterkante.
    `part`: nur die obere ("top") oder untere ("bottom") Schalenhälfte, geteilt an der Bruchlinie."""
    me = bpy.data.meshes.new("Egg" if part is None else f"Egg-{part}")
    bm = bmesh.new()
    fine = part is not None
    bmesh.ops.create_uvsphere(bm, u_segments=160 if fine else 64, v_segments=120 if fine else 40, radius=1.0)
    lowest = -egg["bottom"] * (1 - egg["flat"])
    floor = egg_floor(egg)
    for v in bm.verts:
        x, y, z = v.co
        if z > 0:
            # Zur Spitze hin schmaler: eine sanfte Verjüngung statt eines Kegels
            taper = 1 - 0.18 * z * z
            x, y, z = x * taper, y * taper, z * egg["top"]
        else:
            z = max(z * egg["bottom"], lowest + (z * egg["bottom"] - lowest) * 0.25)
        v.co = Vector((x, y, z - floor)) * egg["radius"] + Vector((0, 0, base))
    if part is not None:
        # Mitte des Eis in Radien über der Unterkante, wie in `build_egg`
        middle = base - floor * egg["radius"]
        drop = []
        for f in bm.faces:
            c = f.calc_center_median()
            above = (c.z - middle) / egg["radius"] > break_z(c.x / egg["radius"])
            if above != (part == "top"):
                drop.append(f)
        bmesh.ops.delete(bm, geom=drop, context="FACES")
    for f in bm.faces:
        f.smooth = True
    bm.to_mesh(me)
    bm.free()
    return me


def build_egg(look, egg, part=None):
    """Baut das Ei; `part` "top" oder "bottom": nur diese Schalenhälfte, ohne Risse."""
    sc = bpy.data.scenes["Mochi"]
    link, mat, noline = look["link"], look["mat"], look["noline"]
    suffix = "" if part is None else f"-{part}"

    shell = link(bpy.data.objects.new(f"Egg{suffix}", egg_mesh(egg, GROUND, part)))
    shell.modifiers.new("Sub", "SUBSURF").levels = 1
    translucent = egg["alpha"] < 1
    shell_m = mat(
        "Shell",
        egg["color"],
        rough=egg["rough"],
        emit=egg["glow"],
        alpha=egg["alpha"],
        coat=1.0,
        method="BLENDED" if translucent else "DITHERED",
    )
    shell_m.use_transparency_overlap = False
    shell_m.use_backface_culling = translucent
    shell.data.materials.append(shell_m)
    bpy.context.view_layer.update()

    def surface(x, z, out=0.0):
        hit, loc, n, _ = shell.ray_cast(Vector((x, -5, z)), Vector((0, 1, 0)))
        if not hit and part is not None:
            return None, None
        assert hit, f"Punkt ({x:.2f}, {z:.2f}) liegt nicht auf dem Ei"
        return loc + n * out, n

    r = egg["radius"]
    middle = GROUND - egg_floor(egg) * r

    def flat_dot(name, x, z, size, material):
        loc, n = surface(x, z, 0.004)
        if loc is None:
            return  # Der Tupfen läge auf der anderen Hälfte
        me = bpy.data.meshes.new(name)
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=12, radius=1.0)
        for f in bm.faces:
            f.smooth = True
        bm.to_mesh(me)
        bm.free()
        o = link(bpy.data.objects.new(name, me), noline)
        o.location = loc
        o.rotation_mode = "QUATERNION"
        o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(n)
        o.scale = (size, size, size * 0.08)
        me.materials.append(material)

    def line_on_shell(name, points, thickness, material, collection=None):
        cu = bpy.data.curves.new(name, "CURVE")
        cu.dimensions = "3D"
        cu.bevel_depth = thickness
        cu.bevel_resolution = 4
        cu.use_fill_caps = True
        sp = cu.splines.new("POLY")
        world = [surface(x, z, thickness * 0.5)[0] for x, z in points]
        sp.points.add(len(world) - 1)
        for p, c in zip(sp.points, world):
            p.co = (*c, 1)
        cu.materials.append(material)
        link(bpy.data.objects.new(name, cu), collection)

    dot_ms = [mat(f"Pattern{i}", c, rough=0.35, coat=0.5) for i, c in enumerate(egg["pattern_colors"])]
    if egg["pattern"] == "dots":
        # Tupfen in drei Farben, locker verstreut; am Rand kleiner, damit sie nicht abstehen
        for i, (fx, fz, size) in enumerate(
            (
                # Nicht über der Wange des Babys, sonst wirkt der Tupfen wie einseitiges Erröten
                (-0.48, 0.84, 0.07),
                (0.4, 0.8, 0.06),
                (0.5, 0.35, 0.07),
                (-0.15, 0.2, 0.085),
                (0.3, 1.25, 0.05),
                (-0.3, 1.2, 0.055),
                (0.62, 0.95, 0.05),
                (-0.68, 0.05, 0.05),
                (0.15, -0.25, 0.06),
                (-0.55, -0.3, 0.045),
                (0.6, -0.15, 0.045),
            )
        ):
            # Sitzt das Baby im Ei, bleibt sein Gesicht frei
            if egg["inside"] and abs(fx) < 0.45 and fz < 0.45:
                continue
            # Auf einer Hälfte nur die Tupfen, die ganz auf ihr liegen
            if part is not None and (abs(fz - break_z(fx)) < size * 1.6 or (fz > break_z(fx)) != (part == "top")):
                continue
            flat_dot(f"Dot{i}{suffix}", fx * r, middle + fz * r, size * r * 2, dot_ms[i % len(dot_ms)])
    elif egg["pattern"] == "zigzag":
        # Ein Zickzack-Band um die Mitte, wie beim gezeichneten Ei der Werkbank
        steps = 14
        zig = [(-0.97 + 1.94 * i / steps, (0.12 if i % 2 else -0.04)) for i in range(steps + 1)]
        line_on_shell("Zigzag", [(x * r, middle + z * r) for x, z in zig], 0.032 * r * 2, dot_ms[0], noline)

    # Risse: dunkle Linien in der Farbe der Kontur, von oben nach unten länger. Ohne eigene
    # Kontur, sonst werden sie so dick wie der Umriss. Namen `Crack<stufe>-<nr>`: Die Ebenen
    # im Browser zeigen je Stufe alle Risse bis zu ihr.
    if egg["cracks"] and part is None:
        crack_m = mat("Crack", egg["line"], rough=0.5)
        first = [(0.05, 1.32), (0.14, 1.18), (0.04, 1.06), (0.16, 0.92), (0.08, 0.8)]
        line_on_shell("Crack1-0", [(x * r, middle + z * r) for x, z in first], 0.009 * r * 2, crack_m, noline)
        if egg["cracks"] >= 2:
            more = [(0.08, 0.8), (-0.04, 0.68), (0.06, 0.62)]
            side = [(0.14, 1.18), (0.3, 1.12), (0.38, 1.0), (0.52, 0.96)]
            left = [(0.04, 1.06), (-0.12, 1.0), (-0.22, 1.08), (-0.38, 1.0)]
            for i, pts in enumerate((more, side, left)):
                line_on_shell(f"Crack2-{i}", [(x * r, middle + z * r) for x, z in pts], 0.007 * r * 2, crack_m, noline)
        if egg["cracks"] >= 3:
            # Die Bruchlinie quer über das Ei: hier springt die Schale auf
            xs = [-0.86 + 1.72 * i / 72 for i in range(73)]
            zig = [(x * r, middle + break_z(x) * r) for x in xs]
            line_on_shell("Crack3-0", zig, 0.009 * r * 2, crack_m, noline)

    return shell


def render_variant(out_dir, name, change):
    if change is None:
        build_scene(BABY)
    else:
        egg = {**DEFAULTS, **globals().get("EGG", {}), **change}
        inner = {**BABY, "scale": egg["inside_scale"]}
        look = build_scene(inner)
        sc = bpy.data.scenes["Mochi"]
        baby = figure_objects(sc)
        if egg["inside"]:
            # Das Baby sitzt unten im Ei, ein wenig über der Schale
            lift = GROUND + 0.07 - (-0.6625 * egg["inside_scale"])
            for o in baby:
                o.location.z += lift
        else:
            for o in baby:
                bpy.data.objects.remove(o, do_unlink=True)
        build_egg(look, egg)
        sc.render.line_thickness = 3.0
        fs = sc.view_layers[0].freestyle_settings
        fs.linesets[0].linestyle.color = egg["line"]
    sc = bpy.data.scenes["Mochi"]
    sc.render.filepath = os.path.join(out_dir, f"{name}.png")
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    bpy.ops.render.render(write_still=True, scene=sc.name)


argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
if argv:
    out = os.path.abspath(argv[0])
    os.makedirs(out, exist_ok=True)
    wanted = argv[1:] or list(VARIANTS)
    unknown = [n for n in wanted if n not in VARIANTS]
    if unknown:
        raise SystemExit(f"Unbekannte Variante: {', '.join(unknown)}")
    for name in wanted:
        render_variant(out, name, VARIANTS[name])
