"""Figuren (M0.8, M0.6, M2.3, seit M3.12 alle Formen): rendert Figuren in Ebenen für den Browser.

Je Form aus `formen.py` (Silhouette, Farbe, Merkmale, Blättchen):
- Ebenen aus einem Bild mit 1024 px: Körper (mit den Merkmalen darauf), Gesicht (Bäckchen),
  bei Bedarf eine Brille, dazu das Blättchen in jeder Fassung seiner Stufe (Erwachsene: Knospe,
  Blüte, Pusteblume). `zuschnitt.tsv` nennt je Ebene den Ausschnitt, der etwas zeigt
- Augen je Zustand (offen, Lachen, zu, Spirale, seit M3.17 auch groß-feucht und
  zusammengekniffen), zugeschnitten auf den Augenbereich; die Glanzpunkte als eigenes Bild
  (seit M3.17), damit sie beim Verformen und unter dem Lid nicht mitverzerren
- `figur.json`: Beschreibung im Ebenen-Format (siehe `src/scene/figure.ts` und
  `docs/konzept.md`, „Format der Ebenen“)

Dazu das Ei (`render_egg`, seit M2.7) und einmal für alle Formen die Effekt-Elemente und
Gegenstände (`gegenstaende.py`).

Aufbau seit M3.1 (2026-12-18, AV): Look in `base.py`, Formen in `formen.py`, Helfer für die
Ebenen in `ebenen.py`, Effekte und Gegenstände in `gegenstaende.py`. Diese Datei ist der Einstieg.

Der Mund wird nicht gerendert: Der Browser zeichnet ihn als Kurve.

Aufruf über `blender/durchstich.sh` oder direkt:
    blender -b -P blender/durchstich.py -- /pfad/ausgabeordner
"""

import json
import math
import os
import runpy
import sys

import bpy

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
EYE_STATE_NAMES = ["open", "happy", "closed", "spiral", "wet", "squint"]
# Zustände mit Lid: Sie blinzeln, und das Lid fällt über ihren Umriss (M3.17, BT)
LIDDED = ("open", "wet")
# Zustände mit Glanzpunkten, je eine Zeile im Bild der Glanzpunkte
GLINT_STATES = ["open", "wet"]
# Helfer und Maße der Ebenen: `ebenen.py`
ebenen = runpy.run_path(os.path.join(here, "ebenen.py"))
SIZE, PAD = ebenen["SIZE"], ebenen["PAD"]
srgb, meshes, render = ebenen["srgb"], ebenen["meshes"], ebenen["render"]
visible_pixels, image_box = ebenen["visible_pixels"], ebenen["image_box"]
thick_curve = ebenen["thick_curve"]


def solid_union(name, curves):
    """Verschmilzt Kurven mit Dicke (und Körper) zu einem Körper (Boolean): Die Kontur zeigt nur den Umriss."""
    deps = bpy.context.evaluated_depsgraph_get()
    parts = []
    for o in curves:
        if o.type == "MESH":
            parts.append(o)
            continue
        mesh = bpy.data.meshes.new_from_object(o.evaluated_get(deps))
        part = bpy.data.objects.new(f"Part{o.name}", mesh)
        for collection in o.users_collection:
            collection.objects.link(part)
        part.matrix_world = o.matrix_world
        bpy.data.objects.remove(o)
        parts.append(part)
    target = parts[0]
    target.name = name
    for other in parts[1:]:
        union = target.modifiers.new("Union", "BOOLEAN")
        union.operation = "UNION"
        union.object = other
        # Der zweite Strich zählt nur als Form; gerendert wird er nie
        other.hide_render = True
        other.name = f"Cut{name}"
    return target


def on_surface(look, points, thickness):
    """Punkte (x, z) auf die Vorderseite des Körpers, um eine halbe Strichdicke nach außen."""
    world = []
    for x, z in points:
        loc, n = look["surf"](x, z)
        world.append(loc + n * (thickness * 0.6))
    return world


def closed_eye(look, sx):
    """Auge „zu“: Bogen nach unten (`Closed<sx>`). Auch das Baby im Ei schläft so (M3.19)."""
    F, S, E = look["F"], look["S"], look["E"]
    eye_z, arc, cx = F["eye_z"] * S, 0.125 * E, F["eye_x"] * S * sx
    steps = [i / 6 * 2 - 1 for i in range(7)]
    closed = [(cx + t * arc, eye_z + (0.02 - 0.07 * (1 - t * t)) * E) for t in steps]
    return thick_curve(f"Closed{sx}", on_surface(look, closed, 0.04 * E), 0.04 * E, look["eye_m"], look["link"])


def squint_eye(look, sx):
    """Auge zusammengekniffen (> <, `Squint<sx>`): die Spitze zeigt zur Nase. Zwei gerade Striche,
    zu einem Körper verschmolzen – ein gebogener Strich schneidet sich an der Spitze selbst, die
    Kontur zeigt das. Auch das Baby, das im Ei gegen die Schale drückt (M3.19)."""
    F, S, E = look["F"], look["S"], look["E"]
    eye_z, cx = F["eye_z"] * S, F["eye_x"] * S * sx
    w, h, t = 0.1 * E, 0.085 * E, 0.044 * E
    tip = (cx - sx * 0.85 * w, eye_z)
    legs = []
    for side in (1, -1):
        end = (cx + sx * w, eye_z + side * h)
        middle = ((end[0] + tip[0]) / 2, (end[1] + tip[1]) / 2)
        legs.append(thick_curve(f"Leg{sx}{side}", on_surface(look, [end, middle, tip], t), t, look["eye_m"], look["link"]))
    # Eine Kugel an der Spitze rundet sie ab, wo sich die flachen Enden der Striche kreuzen
    knuckle = look["place"](f"Knuckle{sx}", tip[0], tip[1], (t, t, t), look["eye_m"], t * 0.6)
    return solid_union(f"Squint{sx}", [*legs, knuckle])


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
    link, mat = entwurf["link"], entwurf["mat"]
    eye_m, F, S, E = entwurf["eye_m"], entwurf["F"], entwurf["S"], entwurf["E"]
    place, noline, glint_m, mat = entwurf["place"], entwurf["noline"], entwurf["glint_m"], entwurf["mat"]
    # Feuchter Rand unten im Auge: hell und durchscheinend, ohne Kontur
    wet_m = mat("WetRim", (0.55, 0.8, 1.0), rough=0.05, emit=0.5, alpha=0.5, method="BLENDED")

    # Weitere Augenzustände: Lachen (Bogen nach oben), zu (Bogen nach unten), Spirale
    eye_z, arc = F["eye_z"] * S, 0.125 * E
    for sx in (-1, 1):
        cx = F["eye_x"] * S * sx
        steps = [i / 6 * 2 - 1 for i in range(7)]
        happy = [(cx + t * arc, eye_z + (-0.05 + 0.1 * (1 - t * t)) * E) for t in steps]
        spiral = []
        for i in range(25):
            angle = i * math.radians(30)
            radius = (0.015 + 0.105 * i / 24) * E
            spiral.append((cx + sx * radius * math.cos(angle), eye_z + radius * math.sin(angle)))
        thick_curve(f"Happy{sx}", on_surface(entwurf, happy, 0.044 * E), 0.044 * E, eye_m, link)
        closed_eye(entwurf, sx)
        thick_curve(f"Spiral{sx}", on_surface(entwurf, spiral, 0.03 * E), 0.03 * E, eye_m, link)

        # Groß-feucht (M3.17, BT): etwas größer, mehr Glanzpunkte, feuchter Rand unten
        ew, eh = F["eye_shape"]
        wide, rx, rz = 1.12, 0.165 * E * ew, 0.185 * E * eh
        place(f"WetEye{sx}", cx, eye_z, (rx * wide, rz * wide, 0.07 * E), eye_m, 0.01 * S)
        for dx, dz, rr in ((0.055, 0.07, 0.062), (-0.05, -0.06, 0.03), (0.085, -0.035, 0.02), (-0.075, 0.05, 0.016)):
            place(f"WetGlint{sx}", cx + dx * E * wide, eye_z + dz * E * wide, (rr * E, rr * E, rr * 0.4 * E), glint_m, 0.085 * E, noline)
        rim = []
        for i in range(9):
            a = math.radians(222 + i * 96 / 8)
            rim.append((cx + 0.84 * rx * wide * math.cos(a), eye_z + 0.84 * rz * wide * math.sin(a)))
        thick_curve(f"WetRim{sx}", on_surface(entwurf, rim, 0.09 * E), 0.01 * E, wet_m, lambda o: link(o, noline))

        # Zusammengekniffen (> <)
        squint_eye(entwurf, sx)

    layer.update()
    figure = meshes(sc)

    def group(*prefixes):
        return [o for o in figure if o.name.startswith(prefixes)]

    r.resolution_x = r.resolution_y = SIZE
    r.line_thickness = 3.0 * SIZE / 768
    layer.update()

    states = {
        "open": group("Eye"),
        "happy": group("Happy"),
        "closed": group("Closed"),
        "spiral": group("Spiral"),
        "wet": group("WetEye"),
        "squint": group("Squint"),
    }
    assert list(states) == EYE_STATE_NAMES
    glints = {"open": group("Glint"), "wet": group("WetGlint", "WetRim")}
    assert list(glints) == GLINT_STATES
    # Augenbereich: umschließt alle Zustände, auf ganze Pixel gerundet; je Auge eine Hälfte
    everything = image_box(sc, [o for objects in [*states.values(), *glints.values()] for o in objects], PAD)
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
    # Umriss je Auge in den Zuständen mit Lid: Über ihm fällt das Lid (M3.17)
    prefix = {"open": "Eye", "wet": "WetEye"}
    outlines = {state: [image_box(sc, group(f"{prefix[state]}{sx}")) for sx in (-1, 1)] for state in LIDDED}

    # (stabile ID, Bildname, Objekte) – die ID bleibt, auch wenn ein Skin das Bild tauscht
    layers = [("body", group("Body", "Bubble", *FEATURES_ON_BODY)), ("face", group("Blush"))]
    if group("Glasses"):
        layers.append(("glasses", group("Glasses")))
    for option in sprouts:
        layers.append((f"sprout-{option}", group(f"Sprout-{option}-")))
    # Vorschaubild für die Galerie (M2.7 c): die ganze Figur mit offenen Augen, Mund und dem
    # gewöhnlichen Blättchen; durchstich.sh verkleinert es
    preview = layers[0][1] + layers[1][1] + group("Glasses", "Mouth") + states["open"] + glints["open"] + group(f"Sprout-{sprouts[0]}-")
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
        # Bögen, Spirale und Winkel sind schmal: dünnere Kontur, damit der dunkle Kern sichtbar bleibt
        r.line_thickness = (3.0 if state in LIDDED else 1.5) * SIZE / 768
        render(sc, os.path.join(target, "eyes", f"{i}-{state}.png"), objects)
    # Glanzpunkte: dieselben Ausschnitte, eine Zeile je Zustand mit Glanz
    os.makedirs(os.path.join(target, "glints"), exist_ok=True)
    for i, (state, objects) in enumerate(glints.items()):
        render(sc, os.path.join(target, "glints", f"{i}-{state}.png"), objects)
    r.use_border = False
    r.use_crop_to_border = False

    body_box = image_box(sc, group("Body"))
    left_eye = image_box(sc, group("Eye-1"))
    right_eye = image_box(sc, group("Eye1"))
    # Über dem Blättchen: dort steigen Herzchen und Sterne auf, ohne Knospe oder Blüte zu verdecken
    crown_y = max([body_box[3], *(boxes[f"sprout-{option}"][3] for option in sprouts)]) + 0.01

    def middle_of(box):
        return [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2]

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
                # Nur Zustände mit Lid blinzeln und fallen zu; `outlines`: je Auge der Umriss unter dem Lid
                "states": [
                    {"id": state, "blinks": True, "outlines": outlines[state]} if state in LIDDED else {"id": state, "blinks": False}
                    for state in EYE_STATE_NAMES
                ],
                "region": region,
                "boxes": [
                    [region[0], region[1], middle, region[3]],
                    [middle, region[1], region[2], region[3]],
                ],
                "centers": centers,
                # Glanzpunkte (M3.17): dieselben Ausschnitte, eine Zeile je genanntem Zustand
                "glints": {"image": "glints.webp", "states": GLINT_STATES},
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
            # Unter der tiefsten Unterkante: Feuchte Augen sind größer, und dort laufen die Tränen
            "tear": [left_eye[0] + 0.2 * (left_eye[2] - left_eye[0]), min(box[0][1] for box in outlines.values())],
            # Seit M3.17 (BT): rechter Augenwinkel, Stirn über dem rechten Auge, Bäckchen, über dem Blättchen
            "tear-right": [right_eye[0] + 0.8 * (right_eye[2] - right_eye[0]), min(box[1][1] for box in outlines.values())],
            "brow": [right_eye[0] + 0.85 * (right_eye[2] - right_eye[0]), right_eye[3] + 0.4 * (body_box[3] - right_eye[3])],
            "cheek-left": middle_of(image_box(sc, group("Blush-1"))),
            "cheek-right": middle_of(image_box(sc, group("Blush1"))),
            "crown": [(body_box[0] + body_box[2]) / 2, crown_y],
        },
    }
    with open(os.path.join(target, "figur.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, indent="\t")
        f.write("\n")
    return entwurf


def load_ei():
    """`ei.py` als Bibliothek (bis M3.19 `entwurf_ei.py`)."""
    saved = sys.argv
    sys.argv = [sys.argv[0]]
    try:
        return runpy.run_path(os.path.join(here, "ei.py"))
    finally:
        sys.argv = saved


ei = load_ei()
# Gewählt in M3.10: das durchscheinende Gelee-Ei mit Tupfen und Baby darin
EGG = {**ei["DEFAULTS"], **ei["CHOSEN"], "cracks": 3}
EGG_STAGES = 3


# Das Baby im Ei (M3.19, CA1): schläft, schaut beim Antippen kurz heraus, drückt ab dem zweiten Riss
# gegen die Schale. Je Fassung eine Auswahl der Ebene `inside`; die Szene wählt
INSIDE = ("asleep", "awake", "push")
# Drücken: so gestreckt und angehoben (in Metern) sitzt das Baby oben an der Schale
PUSH = {"scale": (0.9, 0.9, 1.16), "lift": 0.035}
# Licht in den Rissen kurz vor dem Schlüpfen (CC3): so viel dicker als der Riss, warmes Weiß
CRACK_LIGHT = {"thicker": 2.4, "color": (1.0, 0.93, 0.68), "emit": 4.0}


def render_egg():
    """Das Ei als Figur (M2.7, ausgestaltet in M3.19): das Baby darin in drei Fassungen, die Schale
    mit Tupfen darüber, Risse als Auswahl-Ebene in Stufen und das Licht in den Rissen. Ohne Augen und
    Mund; das Format erlaubt das. Dazu ganze Bilder für die Übersicht `docs/bilder/ei-m3.19.png`."""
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
    # Augen zu und zusammengekniffen entstehen am Körper, solange er noch an seinem Platz sitzt
    for sx in (-1, 1):
        closed_eye(look, sx)
        squint_eye(look, sx)
    layer.update()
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

    def named(*prefixes):
        return [o for o in baby if o.name.startswith(prefixes)]

    # Was jede Fassung zeigt: der Körper samt Bäckchen, Mund und Bläschen, dazu ihre Augen
    plain = [o for o in baby if not o.name.startswith(("Eye", "Glint", "Closed", "Squint", "Leg", "Knuckle", "Cut"))]
    faces = {
        "asleep": named("Closed"),
        "awake": named("Eye", "Glint"),
        # Die übrigen Teile der verschmolzenen Striche heißen `Cut…` und werden nie gerendert
        "push": named("Squint"),
    }

    def cracks(stage):
        prefixes = tuple(f"Crack{k}-" for k in range(1, stage + 1))
        return [o for o in figure if o.name.startswith(prefixes)]

    shell_objects = [o for o in figure if o.name == "Egg" or o.name.startswith("Dot")]
    boxes, crops = {}, []

    def shoot(layer_id, objects):
        path = os.path.join(target, f"{layer_id}.png")
        render(sc, path, objects)
        left, bottom, right, top = visible_pixels(path)
        boxes[layer_id] = [left / SIZE, bottom / SIZE, right / SIZE, top / SIZE]
        crops.append(f"{layer_id}\t{left}\t{SIZE - top}\t{right - left}\t{top - bottom}")

    for state in ("asleep", "awake"):
        shoot(f"inside-{state}", plain + faces[state])
    shoot("shell", shell_objects)
    for k in range(1, EGG_STAGES + 1):
        shoot(f"crack-{k}", cracks(k))

    # Übersicht (CA5): ganze Bilder, wie sie im Spiel nacheinander zu sehen sind
    views = os.path.join(out_dir, "egg-uebersicht")
    os.makedirs(views, exist_ok=True)
    # Ausschnitt für durchstich.sh: das Ei mit etwas Rand, in Pixeln von oben links (x, y, Breite, Höhe)
    seen = image_box(sc, [shell], 0.03)
    left, right = math.floor(seen[0] * SIZE), math.ceil(seen[2] * SIZE)
    bottom, top = math.floor(seen[1] * SIZE), math.ceil(seen[3] * SIZE)
    with open(os.path.join(views, "zuschnitt.txt"), "w", encoding="utf-8") as f:
        f.write(f"{left} {SIZE - top} {right - left} {top - bottom}\n")
    render(sc, os.path.join(views, "1-schlaeft.png"), plain + faces["asleep"] + shell_objects)
    render(sc, os.path.join(views, "2-schaut.png"), plain + faces["awake"] + shell_objects + cracks(1))

    # Drücken: das Baby gestreckt und angehoben, gemessen an seiner Unterkante
    pivot = bpy.data.objects.new("PushPivot", None)
    sc.collection.objects.link(pivot)
    pivot.location = (0, 0, ei["GROUND"] + 0.07)
    layer.update()
    for o in baby:
        world = o.matrix_world.copy()
        o.parent = pivot
        o.matrix_parent_inverse = pivot.matrix_world.inverted()
        o.matrix_world = world
    pivot.scale = PUSH["scale"]
    pivot.location.z += PUSH["lift"]
    layer.update()
    shoot("inside-push", plain + faces["push"])
    render(sc, os.path.join(views, "3-drueckt.png"), plain + faces["push"] + shell_objects + cracks(2))

    # Licht in den Rissen: alle Risse dicker, warm und leuchtend, ohne Kontur
    light_m = look["mat"]("CrackLight", CRACK_LIGHT["color"], rough=0.3, emit=CRACK_LIGHT["emit"])
    for o in cracks(EGG_STAGES):
        o.data.bevel_depth *= CRACK_LIGHT["thicker"]
        o.data.materials[0] = light_m
    layer.update()
    shoot("crack-light", cracks(EGG_STAGES))
    render(sc, os.path.join(views, "4-leuchtet.png"), plain + faces["push"] + shell_objects + cracks(EGG_STAGES))

    with open(os.path.join(target, "zuschnitt.tsv"), "w", encoding="utf-8") as f:
        f.write("\n".join(crops) + "\n")

    def option(option_id, layer_id):
        return {"id": option_id, "image": f"{layer_id}.webp", "box": boxes[layer_id]}

    body_box = image_box(sc, [shell])
    meta = {
        "version": 1,
        "id": "egg",
        "body": body_box,
        "line": srgb(EGG["line"]),
        "layers": [
            # Das Baby: schläft, schaut, drückt (M3.19); die erste Fassung ist die gewöhnliche
            {"id": "inside", "kind": "choice", "options": [option(state, f"inside-{state}") for state in INSIDE]},
            {"id": "shell", "kind": "grid", "image": "shell.webp", "box": boxes["shell"]},
            # Risse je Stufe; die Szene wählt „none“ für ein Ei ohne Risse
            {
                "id": "cracks",
                "kind": "choice",
                "options": [option(str(k), f"crack-{k}") for k in range(1, EGG_STAGES + 1)],
            },
            # Licht in allen Rissen (M3.19, CC3): die Szene blendet es kurz vor dem Schlüpfen ein
            {"id": "light", "kind": "choice", "options": [option("on", "crack-light")]},
        ],
        "anchors": {
            "top": [(body_box[0] + body_box[2]) / 2, body_box[3]],
            # Wo die Risse beginnen: dort springen die Splitter ab (M3.19, CA3)
            "crack": [(boxes["crack-1"][0] + boxes["crack-1"][2]) / 2, (boxes["crack-1"][1] + boxes["crack-1"][3]) / 2],
        },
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

# --- Effekt-Elemente und Gegenstände im selben Look, einmal für alle Formen (`gegenstaende.py`)
runpy.run_path(
    os.path.join(here, "gegenstaende.py"),
    init_globals={
        "out_dir": out_dir,
        "entwurf": entwurf,
        "ei": ei,
        "EGG": EGG,
        "render": render,
        "image_box": image_box,
        "thick_curve": thick_curve,
    },
)

print("Durchstich: fertig ->", out_dir)
