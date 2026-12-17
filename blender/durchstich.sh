#!/bin/sh
# Rendert die Platzhalter-Figuren und legt sie im Ebenen-Format nach public/figuren/ (M0.8, M0.6, M2.3).
# Jede Ebene wird auf den Ausschnitt zugeschnitten, der etwas zeigt; jedes Bild trägt seine
# Prüfsumme im Namen, damit Bild und Beschreibung nach einem Update zusammenpassen.
# Aufruf aus dem Projektordner: sh blender/durchstich.sh [form ...]
# Mit Formen (etwa „baby“) werden nur diese neu gerendert; Effekte und Gegenstände immer.
set -eu

for tool in blender ffmpeg cwebp node; do
	command -v "$tool" >/dev/null 2>&1 || {
		echo "Es fehlt: $tool"
		exit 1
	}
done

repo=$(cd "$(dirname "$0")/.." && pwd)
work=$(mktemp -d)
out="$repo/public/figuren"
webp() { cwebp -quiet -q 88 -alpha_q 95 -m 6 "$@"; }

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

# Hängt die Prüfsumme an den Namen eines Bildes und trägt den neuen Namen in die Beschreibung ein:
# stamp ordner bild.webp beschreibung.json
stamp() {
	sum=$(node -e 'const { createHash } = require("node:crypto"); const { readFileSync } = require("node:fs"); process.stdout.write(createHash("sha256").update(readFileSync(process.argv[1])).digest("hex").slice(0, 8));' "$1/$2")
	named="${2%.webp}.$sum.webp"
	mv "$1/$2" "$1/$named"
	sed "s/\"$2\"/\"$named\"/" "$3" >"$3.neu"
	mv "$3.neu" "$3"
}

# Ohne --python-exit-code endet Blender auch bei einem Fehler im Skript mit Erfolg
blender -b --python-exit-code 1 -P "$repo/blender/durchstich.py" -- "$work" "$@" >"$work/blender.log" 2>&1 || {
	tail -30 "$work/blender.log"
	echo "Blender ist gescheitert. Nichts wurde ersetzt. Protokoll: $work/blender.log"
	exit 1
}

for form in "$work"/*/; do
	[ -f "${form}figur.json" ] || continue
	name=$(basename "$form")
	dest="$out/$name"
	# Zielordner leeren, damit keine Bilder früherer Ebenen liegen bleiben
	rm -rf "$dest"
	mkdir -p "$dest"
	cp "${form}figur.json" "$dest/"
	# Ebenen: jede auf ihren Ausschnitt zugeschnitten (zuschnitt.tsv aus Blender)
	while IFS="$(printf '\t')" read -r layer x y width height; do
		webp -crop "$x" "$y" "$width" "$height" "${form}$layer.png" -o "$dest/$layer.webp"
		stamp "$dest" "$layer.webp" "$dest/figur.json"
	done <"${form}zuschnitt.tsv"
	# Augen: je Zustand eine Zeile
	stack vstack "${form}eyes.png" "${form}"eyes/*.png
	webp "${form}eyes.png" -o "$dest/eyes.webp"
	stamp "$dest" eyes.webp "$dest/figur.json"
done

# Effekt-Elemente: eine Spalte je Bild, für alle Formen
rm -f "$out"/effekte.*
stack hstack "$work/effekte.png" "$work"/effekte/*.png
webp "$work/effekte.png" -o "$out/effekte.webp"
cp "$work/effekte.json" "$out/"
stamp "$out" effekte.webp "$out/effekte.json"

# Gegenstände (M2.4): vier Spalten, zwei Zeilen, in der Reihenfolge von gegenstaende.json
rm -f "$out"/gegenstaende.*
set -- "$work"/gegenstaende/*.png
[ $# -eq 8 ] || {
	echo "Es müssen acht Gegenstände sein, gerendert sind $#"
	exit 1
}
stack hstack "$work/gegenstaende-oben.png" "$1" "$2" "$3" "$4"
stack hstack "$work/gegenstaende-unten.png" "$5" "$6" "$7" "$8"
stack vstack "$work/gegenstaende.png" "$work/gegenstaende-oben.png" "$work/gegenstaende-unten.png"
webp "$work/gegenstaende.png" -o "$out/gegenstaende.webp"
cp "$work/gegenstaende.json" "$out/"
stamp "$out" gegenstaende.webp "$out/gegenstaende.json"

(cd "$repo" && npx biome check --write public/figuren >/dev/null)
rm -rf "$work"
echo "Fertig: $out"
