# src/spike – Grafik-Durchstich (M0.8)

Prototyp, erreichbar über `/?durchstich`. Vergleicht zwei Grafikwege an der Figur aus Testrender 04:

- **Ebenen, verformt:** Blender liefert Standbilder (Körper, Gesicht, Augen), der Browser verformt sie mit WebGL. Animationen sind Daten (`clips.ts`) und gelten für jede Form.
- **Bildfolge, vorgerendert:** bisheriger Plan, ein Sprite-Sheet je Form und Animation.

Die Bilder liegen in `public/durchstich/` und entstehen mit `blender/durchstich.py`. Nach der Entscheidung über den Grafikweg wird der Ordner aufgelöst: Brauchbares wandert nach `src/scene/`, der Rest entfällt.
