"""Figuren (M0.8, M0.6, M2.3, seit M3.12 alle Formen): rendert Figuren in Ebenen für den Browser.

Je Form aus `formen.py` (Silhouette, Farbe, Merkmale, Blättchen):
- Ebenen aus einem Bild mit 1024 px: Körper (mit den Merkmalen darauf), Gesicht (Bäckchen),
  bei Bedarf eine Brille, dazu das Blättchen in jeder Fassung seiner Stufe (Erwachsene: Knospe,
  Blüte, Pusteblume). `zuschnitt.tsv` nennt je Ebene den Ausschnitt, der etwas zeigt
- Augen je Zustand (offen, Lachen, zu, Spirale), zugeschnitten auf den Augenbereich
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
EYE_STATE_NAMES = ["open", "happy", "closed", "spiral"]
# Helfer und Maße der Ebenen: `ebenen.py`
ebenen = runpy.run_path(os.path.join(here, "ebenen.py"))
SIZE, PAD = ebenen["SIZE"], ebenen["PAD"]
srgb, meshes, render = ebenen["srgb"], ebenen["meshes"], ebenen["render"]
visible_pixels, image_box = ebenen["visible_pixels"], ebenen["image_box"]
thick_curve = ebenen["thick_curve"]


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
