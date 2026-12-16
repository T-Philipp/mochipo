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
    "cracks": 0,  # 0 bis 2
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


def egg_mesh(egg, base):
    """Eiform: unten runder, oben spitzer, mit kleiner Standfläche. `base`: Höhe der Unterkante."""
    me = bpy.data.meshes.new("Egg")
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=40, radius=1.0)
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
    for f in bm.faces:
        f.smooth = True
    bm.to_mesh(me)
    bm.free()
    return me


def build_egg(look, egg):
    sc = bpy.data.scenes["Mochi"]
    link, mat, noline = look["link"], look["mat"], look["noline"]

    shell = link(bpy.data.objects.new("Egg", egg_mesh(egg, GROUND)))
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
        assert hit, f"Punkt ({x:.2f}, {z:.2f}) liegt nicht auf dem Ei"
        return loc + n * out, n

    r = egg["radius"]
    middle = GROUND - egg_floor(egg) * r

    def flat_dot(name, x, z, size, material):
        loc, n = surface(x, z, 0.004)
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
                (-0.42, 0.55, 0.075),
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
            flat_dot(f"Dot{i}", fx * r, middle + fz * r, size * r * 2, dot_ms[i % len(dot_ms)])
    elif egg["pattern"] == "zigzag":
        # Ein Zickzack-Band um die Mitte, wie beim gezeichneten Ei der Werkbank
        steps = 14
        zig = [(-0.97 + 1.94 * i / steps, (0.12 if i % 2 else -0.04)) for i in range(steps + 1)]
        line_on_shell("Zigzag", [(x * r, middle + z * r) for x, z in zig], 0.032 * r * 2, dot_ms[0], noline)

    # Risse: dunkle Linien in der Farbe der Kontur, von oben nach unten länger. Ohne eigene
    # Kontur, sonst werden sie so dick wie der Umriss.
    if egg["cracks"]:
        crack_m = mat("Crack", egg["line"], rough=0.5)
        first = [(0.05, 1.32), (0.14, 1.18), (0.04, 1.06), (0.16, 0.92), (0.08, 0.8)]
        line_on_shell("Crack1", [(x * r, middle + z * r) for x, z in first], 0.009 * r * 2, crack_m, noline)
        if egg["cracks"] >= 2:
            more = [(0.08, 0.8), (-0.04, 0.68), (0.06, 0.56), (-0.06, 0.44)]
            side = [(0.14, 1.18), (0.3, 1.12), (0.38, 1.0), (0.52, 0.96)]
            left = [(0.04, 1.06), (-0.12, 1.0), (-0.22, 1.08), (-0.38, 1.0)]
            for name, pts in (("Crack2", more), ("Crack3", side), ("Crack4", left)):
                line_on_shell(name, [(x * r, middle + z * r) for x, z in pts], 0.007 * r * 2, crack_m, noline)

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
