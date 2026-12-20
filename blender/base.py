"""Grundfigur und Look: baut die Szene „Mochi“.

Körper, Augen mit Glanzpunkten, Bäckchen, Mund, Blasen im Gelee, Materialien, Licht, Kamera,
Welt, Render-Einstellungen und die Freestyle-Kontur. Jede Form (`formen.py`), das Ei (`ei.py`)
und das Icon (`icon.py`) bauen darauf auf: Sie laden die Datei mit `runpy.run_path` und wandeln
die Form über die globale Variable `FORM` ab (siehe `DEFAULTS`).

Ohne `FORM` entsteht genau Testrender 04 (`docs/bilder/testrender-04-transparent.png`).
Direkt aufgerufen rendert die Datei dieses Bild, wenn ein Pfad nach „--“ steht:
    blender -b -P blender/base.py -- /pfad/ausgabe.png
Als Bibliothek geladen rendert sie nie.
"""

import math
import sys

import bmesh
import bpy
from mathutils import Vector

# Stellgrößen der Form. Die Vorgaben ergeben Testrender 04.
DEFAULTS = {
    "scale": 1.0,  # Größe der ganzen Figur
    "height": 0.9,  # Höhe der Kuppel: 1.0 ist kugelig
    "widen": 0.14,  # Verbreiterung zum Boden hin
    "color": (0.42, 0.74, 0.97),
    "line": (0.12, 0.26, 0.40),  # Farbe der Kontur
    "eye_x": 0.33,
    "eye_z": 0.15,
    "eye_size": 1.0,
    "blush": (0.6, -0.06),
    "mouth_z": -0.03,
    # Silhouette und Gesicht je Form. Die Vorgaben ändern nichts.
    "pinch": 0.0,  # nach oben schmaler (positiv) oder breiter (negativ)
    # Ausbuchtungen für Zipfel, Öhrchen, Herzform, Tropfrand: Richtung (x, y, z) vom Mittelpunkt,
    # Höhe in Radien (negativ = Delle), Breite in Grad, Spitze (1 = Kegel, 2 = rund)
    "bumps": (),
    "eye_shape": (1.0, 1.0),  # Breite und Höhe der Augen
    "blush_size": 1.0,
}
F = {**DEFAULTS, **globals().get("FORM", {})}
S = F["scale"]

sc = bpy.data.scenes.get("Mochi") or bpy.data.scenes.new("Mochi")
if bpy.context.window:
    bpy.context.window.scene = sc
for o in list(sc.collection.all_objects):
    bpy.data.objects.remove(o, do_unlink=True)
noline = bpy.data.collections.get("NoLine") or bpy.data.collections.new("NoLine")
if noline.name not in sc.collection.children:
    sc.collection.children.link(noline)


def link(o, col=None):
    (col or sc.collection).objects.link(o)
    return o


def node_of_type(tree, idname):
    # Nach Typ suchen, nicht nach Name: Blender übersetzt Knotennamen je nach Sprache der Oberfläche
    return next(n for n in tree.nodes if n.bl_idname == idname)


def mat(name, color, rough=0.4, emit=0.0, alpha=1.0, coat=0.0, method="DITHERED"):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    p = node_of_type(m.node_tree, "ShaderNodeBsdfPrincipled")
    p.inputs["Base Color"].default_value = (*color, 1)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Alpha"].default_value = alpha
    p.inputs["Coat Weight"].default_value = coat
    p.inputs["Coat Roughness"].default_value = 0.03
    if emit:
        p.inputs["Emission Color"].default_value = (*color, 1)
        p.inputs["Emission Strength"].default_value = emit
    m.surface_render_method = method
    return m


def sphere_mesh(name, segs=32, rings=16, radius=1.0):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=radius)
    for f in bm.faces:
        f.smooth = True
    bm.to_mesh(me)
    bm.free()
    return me


# --- Körper: Mochi-Kuppel, unten abgeflacht und verbreitert ---
me = bpy.data.meshes.new("Body")
bm = bmesh.new()
bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=32, radius=1.0)
for v in bm.verts:
    d = v.co.normalized()
    grow = 1.0
    for bump in F["bumps"]:
        axis = Vector(bump["at"]).normalized()
        angle = math.degrees(d.angle(axis))
        if angle < bump["width"]:
            t = 1 - angle / bump["width"]
            # Kegel (Spitze 1) oder sanfte Kuppe (Spitze 2)
            grow += bump["amount"] * (t if bump.get("tip", 2) == 1 else t * t * (3 - 2 * t))
    x, y, z = v.co * grow
    z *= F["height"]
    if z < -0.55:
        z = -0.55 + (z + 0.55) * 0.25
    w = (1 + F["widen"] * max(0.0, -z)) * (1 - F["pinch"] * max(0.0, z))
    v.co = Vector((x * w, y * w, z)) * S
for f in bm.faces:
    f.smooth = True
bm.to_mesh(me)
bm.free()
body = link(bpy.data.objects.new("Body", me))
body.modifiers.new("Sub", "SUBSURF").levels = 1
jelly = mat("Jelly", F["color"], rough=0.12, alpha=0.82, coat=1.0, method="BLENDED")
jelly.use_transparency_overlap = False
jelly.use_backface_culling = True
me.materials.append(jelly)
bpy.context.view_layer.update()


def surf(x, z):
    hit, loc, n, _ = body.ray_cast(Vector((x, -5, z)), Vector((0, 1, 0)))
    assert hit, f"Punkt ({x:.2f}, {z:.2f}) liegt nicht auf dem Körper – Stellgrößen der Form prüfen"
    return loc, n


def place(name, x, z, scale, m, out=0.0, col=None):
    loc, n = surf(x, z)
    o = link(bpy.data.objects.new(name, sphere_mesh(name)), col)
    o.location = loc + n * out
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(n)
    o.scale = scale
    o.data.materials.append(m)
    return o


# --- Gesicht: Flausch-Augen, Glanzpunkte, Bäckchen, Mund ---
eye_m = mat("Eye", (0.04, 0.09, 0.16), rough=0.08, coat=1.0)
glint_m = mat("Glint", (1, 1, 1), emit=4.0)
blush_m = mat("Blush", (1.0, 0.45, 0.62), rough=0.6, emit=0.15, alpha=0.6, method="BLENDED")
E = S * F["eye_size"]
for sx in (-1, 1):
    ex, ez = F["eye_x"] * S * sx, F["eye_z"] * S
    ew, eh = F["eye_shape"]
    place(f"Eye{sx}", ex, ez, (0.165 * E * ew, 0.185 * E * eh, 0.07 * E), eye_m, 0.01 * S)
    for dx, dz, r in ((0.05, 0.06, 0.05), (-0.045, -0.055, 0.024)):
        # Je Auge benannt: Die Glanzpunkte sind im Spiel eine eigene Ebene
        place(f"Glint{sx}", ex + dx * E, ez + dz * E, (r * E, r * E, r * 0.4 * E), glint_m, 0.085 * E, noline)
    place(f"Blush{sx}", F["blush"][0] * S * sx, F["blush"][1] * S, (0.13 * S * F["blush_size"], 0.075 * S * F["blush_size"], 0.015 * S), blush_m, 0.005 * S, noline)

cu = bpy.data.curves.new("Mouth", "CURVE")
cu.dimensions = "3D"
cu.bevel_depth = 0.016 * S
cu.bevel_resolution = 4
cu.use_fill_caps = True
sp = cu.splines.new("NURBS")
pts = []
for i in range(5):
    x = -0.1 + i * 0.05
    z = F["mouth_z"] - 0.05 * (1 - (x / 0.1) ** 2)
    loc, n = surf(x * S, z * S)
    pts.append(loc + n * 0.006 * S)
sp.points.add(len(pts) - 1)
for p, c in zip(sp.points, pts):
    p.co = (*c, 1)
sp.order_u = 3
sp.use_endpoint_u = True
link(bpy.data.objects.new("Mouth", cu))
cu.materials.append(eye_m)

# --- Blasen im Gelee ---
bub_m = mat("Bubble", (1, 1, 1), rough=0.05, emit=0.5, alpha=0.6, method="BLENDED")
for x, y, z, r in ((0.5, -0.45, -0.3, 0.045), (0.42, -0.5, -0.43, 0.028), (-0.55, -0.4, 0.5, 0.03)):
    b = link(bpy.data.objects.new("Bubble", sphere_mesh("Bub", 16, 8, r * S)), noline)
    b.location = (x * S, y * S, z * S * F["height"] / 0.9)
    b.data.materials.append(bub_m)

# --- Licht und Kamera ---
tgt = link(bpy.data.objects.new("Target", None))
tgt.location = (0, 0, -0.05)


def light(name, loc, energy, size, color=(1, 1, 1)):
    ld = bpy.data.lights.new(name, "AREA")
    ld.energy, ld.size, ld.color, ld.shape = energy, size, color, "DISK"
    o = link(bpy.data.objects.new(name, ld))
    o.location = loc
    o.constraints.new("TRACK_TO").target = tgt


light("Key", (-3, -4, 5), 260, 2.0)
light("Fill", (4, -3, 0.5), 70, 4.0, (0.9, 0.95, 1.0))
light("Rim", (0, 4, 3), 280, 3.0)

cd = bpy.data.cameras.new("Cam")
cd.type = "ORTHO"
cd.ortho_scale = 2.9
cam = link(bpy.data.objects.new("Cam", cd))
cam.location = (0, -10, 2.0)
cam.constraints.new("TRACK_TO").target = tgt
sc.camera = cam

w = bpy.data.worlds.get("MochiWorld") or bpy.data.worlds.new("MochiWorld")
w.use_nodes = True
bg = node_of_type(w.node_tree, "ShaderNodeBackground")
bg.inputs[0].default_value = (0.85, 0.9, 1.0, 1)
bg.inputs[1].default_value = 0.35
sc.world = w

# --- Render-Einstellungen und Kontur ---
r = sc.render
r.engine = "BLENDER_EEVEE"
r.resolution_x = r.resolution_y = 768
r.film_transparent = True
sc.view_settings.view_transform = "Standard"
r.use_freestyle = True
r.line_thickness_mode = "ABSOLUTE"
r.line_thickness = 3.0
fs = sc.view_layers[0].freestyle_settings
ls = fs.linesets[0] if fs.linesets else fs.linesets.new("Lines")
ls.select_by_visibility = True
ls.select_by_edge_types = True
ls.select_silhouette = True
ls.select_border = True
ls.select_crease = False
ls.select_by_collection = True
ls.collection = noline
ls.collection_negation = "EXCLUSIVE"
ls.linestyle.color = F["line"]

# Nur der direkte Aufruf rendert. Wer die Datei mit `runpy.run_path` lädt, bekommt die Szene und
# die Helfer, auch wenn sein eigener Aufruf Argumente nach „--“ trägt
if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    if argv:
        r.filepath = argv[0]
        r.image_settings.file_format = "PNG"
        bpy.ops.render.render(write_still=True, scene=sc.name)
