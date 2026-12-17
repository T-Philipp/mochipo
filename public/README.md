# public – statische Dateien

Wird unverändert ausgeliefert: Manifest, Icons, `robots.txt` (M0.4), `figuren/` (Figuren im Ebenen-Format: bis M3.6 die Platzhalter aus `blender/durchstich.sh`).

- `manifest.webmanifest` (M2.9): Name, Farben, Hochformat, Icons. `index.html` bindet es mit `crossorigin="use-credentials"` ein, damit die Challenge der Vercel-Firewall es nicht abfängt.
- `icons/` (M2.9): **vorläufig** aus `docs/bilder/testrender-04-transparent.png`, einmalig mit Python (Pillow) auf den Hintergrund der Szene (`#fbe9d2`) gesetzt: 192 und 512 px, „maskable“ mit der Figur in der sicheren Zone, 180 px für Apple. Ersetzt, sobald die Grundfigur aus M3.1 steht. Jede Datei hier wird Teil der App, die offline da ist (`vite.config.ts`).
