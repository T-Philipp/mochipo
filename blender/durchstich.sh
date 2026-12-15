#!/bin/sh
# Rendert die Figuren der Werkbank und legt sie als WebP nach public/durchstich/ (M0.8, M0.6).
# Aufruf aus dem Projektordner: sh blender/durchstich.sh
set -eu

for tool in blender ffmpeg cwebp; do
	command -v "$tool" >/dev/null 2>&1 || {
		echo "Es fehlt: $tool"
		exit 1
	}
done

repo=$(cd "$(dirname "$0")/.." && pwd)
work=$(mktemp -d)
out="$repo/public/durchstich"
webp() { cwebp -quiet -q 88 -alpha_q 95 -m 6 "$1" -o "$2"; }

# Bilder in Namensreihenfolge neben- oder untereinander setzen: stack vstack ziel bild...
stack() {
	filter=$1
	target=$2
	shift 2
	count=$#
	inputs=""
	for image in "$@"; do inputs="$inputs -i $image"; done
	# shellcheck disable=SC2086 # Die Zwischenpfade aus mktemp enthalten keine Leerzeichen
	ffmpeg -loglevel error -y $inputs -filter_complex "$filter=$count" "$target"
}

# Ohne --python-exit-code endet Blender auch bei einem Fehler im Skript mit Erfolg
blender -b --python-exit-code 1 -P "$repo/blender/durchstich.py" -- "$work" >"$work/blender.log" 2>&1 || {
	tail -30 "$work/blender.log"
	echo "Blender ist gescheitert. Nichts wurde ersetzt. Protokoll: $work/blender.log"
	exit 1
}

for form in "$work"/*/; do
	[ -f "${form}figur.json" ] || continue
	name=$(basename "$form")
	stack vstack "${form}augen.png" "${form}"augen/*.png
	# Zielordner leeren, damit keine Bilder früherer Ebenen liegen bleiben
	rm -rf "$out/figuren/$name"
	mkdir -p "$out/figuren/$name"
	for image in "${form}"*.png; do
		webp "$image" "$out/figuren/$name/$(basename "$image" .png).webp"
	done
	cp "${form}figur.json" "$out/figuren/$name/"
done

stack hstack "$work/effekte.png" "$work"/effekte/*.png
webp "$work/effekte.png" "$out/effekte.webp"
cp "$work/effekte.json" "$out/"

(cd "$repo" && npx biome check --write public/durchstich >/dev/null)
rm -rf "$work"
echo "Fertig: $out"
