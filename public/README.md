# public – statische Dateien

Wird unverändert ausgeliefert: Manifest, Icons, `robots.txt` (M0.4), `figuren/` (Figuren im Ebenen-Format: bis M3.6 die Platzhalter aus `blender/durchstich.sh`).

- `manifest.webmanifest` (M2.9): Name, Farben, Hochformat, Icons. `index.html` bindet es mit `crossorigin="use-credentials"` ein, damit die Challenge der Vercel-Firewall es nicht abfängt.
- `icons/` (M2.9, neu am 2026-12-18 auf Philipps Wunsch): erzeugt mit `sh blender/icon.sh` aus `blender/icon.py`. Mochipo groß, deckendes Gelee, weißer Saum wie bei einem Sticker, damit er auf hellem und dunklem Grund lesbar ist. Durchsichtig: Favicon (`favicon-32.png`, `favicon-48.png`) und die App-Icons „any“ (192 und 512 px). Auf dem Hintergrund der Szene (`#fbe9d2`): `apple-touch-icon.png` (180 px, iOS füllt Durchsichtiges schwarz) und `maskable-512.png` (Mochipo in der sicheren Zone). Jede Datei hier wird Teil der App, die offline da ist (`vite.config.ts`).
