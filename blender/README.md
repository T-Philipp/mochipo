# blender – Grafik-Pipeline

Python-Skripte für Blender 5.3. `entwurf_testrender04.py` baut den festgelegten Look nach und ist Ausgangspunkt für `base.py` (M3.1). Ablauf siehe `docs/konzept.md`, Abschnitt Look und Blender-Pipeline.

## Werkbank für Grafik und Ausdruck (M0.8, M0.6)

`durchstich.py` rendert alle Formen aus seiner Liste `FORMS` in Ebenen. Jede Form ist der Entwurf aus `entwurf_testrender04.py`, abgewandelt über Stellgrößen (Größe, Höhe, Farbe, Kontur, Augen, Bäckchen, Mund). Je Form entstehen:

- Ebenen mit 1.024 px: Körper, Gesicht (Bäckchen), bei Bedarf weitere (beim Baby ein Blättchen)
- die Augen je Zustand (offen, Lachen, zu, Spirale), zugeschnitten auf den Augenbereich
- `figur.json`: Entwurf des Ebenen-Formats mit Versionsnummer, gelesen von `src/spike/figure.ts`

Dazu einmal für alle Formen fünf Effekt-Bilder mit 256 px (Herz, Tropfen, Funkeln, Bläschen, Wölkchen) und `effekte.json`. Der Mund wird nicht gerendert, der Browser zeichnet ihn.

```bash
sh blender/durchstich.sh    # rendert, fügt zusammen, wandelt nach WebP, legt alles nach public/durchstich/
```

Das Skript braucht `blender`, `ffmpeg` und `cwebp`. Die Augenzustände findet der Browser über ihren Namen in `figur.json`; jede Figur muss die Zustände aus `EYE_STATES` in `src/spike/face.ts` kennen. Die Reihenfolge der Effekt-Bilder muss zu `EFFECT_SPRITES` in `src/spike/effects.ts` passen. Tests prüfen beides.

Scheitert Blender, bricht das Skript ab und ersetzt nichts.

Wichtig für alle Skripte:

- Knoten nie nach Namen suchen, sondern nach Typ (`bl_idname`). Blender übersetzt Namen je nach Sprache der Oberfläche.
- Beim Durchlaufen von `all_objects` keine Eigenschaften setzen, sondern erst eine Liste bilden. Sonst bricht der Durchlauf stillschweigend ab.
