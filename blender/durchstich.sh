#!/bin/sh
# Rendert die Figuren der Werkbank und legt sie als WebP nach public/durchstich/ (M0.8, M0.6).
# Braucht blender, ffmpeg und cwebp. Aufruf aus dem Projektordner: sh blender/durchstich.sh
set -eu

repo=$(cd "$(dirname "$0")/.." && pwd)
work=$(mktemp -d)
out="$repo/public/durchstich"
webp() { cwebp -quiet -q 88 -alpha_q 95 -m 6 "$1" -o "$2"; }

blender -b -P "$repo/blender/durchstich.py" -- "$work" >"$work/blender.log" 2>&1 || {
	tail -30 "$work/blender.log"
	exit 1
}

for form in "$work"/*/; do
	name=$(basename "$form")
	[ -f "$form/figur.json" ] || continue
	mkdir -p "$out/figuren/$name"
	ffmpeg -loglevel error -y -i "$form/augen/0-open.png" -i "$form/augen/1-happy.png" \
		-i "$form/augen/2-closed.png" -i "$form/augen/3-spiral.png" -filter_complex vstack=4 "$form/augen.png"
	for image in "$form"/*.png; do
		webp "$image" "$out/figuren/$name/$(basename "$image" .png).webp"
	done
	cp "$form/figur.json" "$out/figuren/$name/"
done

ffmpeg -loglevel error -y -i "$work/effekte/0-heart.png" -i "$work/effekte/1-drop.png" \
	-i "$work/effekte/2-sparkle.png" -i "$work/effekte/3-bubble.png" -i "$work/effekte/4-puff.png" \
	-filter_complex hstack=5 "$work/effekte.png"
webp "$work/effekte.png" "$out/effekte.webp"
cp "$work/effekte.json" "$out/"

(cd "$repo" && npx biome check --write public/durchstich >/dev/null)
echo "Fertig: $out (Zwischenstände in $work)"
