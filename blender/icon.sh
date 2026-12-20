#!/bin/sh
# Favicon und App-Icons aus `blender/icon.py` nach public/icons/.
# Durchsichtig mit weißem Saum: Favicon (32, 48 px) und die App-Icons „any“ (192, 512 px).
# Mit dem Hintergrund der Szene (#fbe9d2), weil dort Durchsichtiges nicht geht: Apple (180 px,
# iOS füllt es sonst schwarz) und „maskable“ (512 px, Mochipo in der sicheren Zone der Maske).
# Aufruf aus dem Projektordner: sh blender/icon.sh
set -eu

. "$(dirname "$0")/gemeinsam.sh"
need blender ffmpeg

work=$(mktemp -d)
out="$repo/public/icons"
background=0xfbe9d2

run_blender icon.py "$work/icon.png"

# Durchsichtig, nur verkleinert: plain <größe> <ziel>
plain() {
	ffmpeg -loglevel error -y -i "$work/icon.png" -vf "scale=$1:$1:flags=lanczos,format=rgba" "$out/$2"
}
# Auf dem Hintergrund der Szene, Mochipo auf <anteil> der Kantenlänge: framed <größe> <anteil> <ziel>
framed() {
	inner=$(awk "BEGIN { printf \"%d\", $1 * $2 }")
	ffmpeg -loglevel error -y -f lavfi -i "color=c=$background:s=$1x$1" -i "$work/icon.png" \
		-filter_complex "[1]scale=$inner:$inner:flags=lanczos[m];[0][m]overlay=(W-w)/2:(H-h)/2:format=auto,format=rgb24" \
		-frames:v 1 "$out/$3"
}

plain 32 favicon-32.png
plain 48 favicon-48.png
plain 192 icon-192.png
plain 512 icon-512.png
framed 180 0.86 apple-touch-icon.png
# Die sichere Zone der Maske ist ein Kreis mit 80 % Durchmesser; Mochipo ist breiter als hoch
framed 512 0.7 maskable-512.png

rm -rf "$work"
echo "Fertig: $out"
