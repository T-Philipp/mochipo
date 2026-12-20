#!/bin/sh
# Rendert die Figuren aller Formen samt Ei, die Effekte und die Gegenstände und legt sie im
# Ebenen-Format nach public/figuren/ (M0.8, M0.6, M2.3, seit M3.12 alle Formen).
# Jede Ebene wird auf den Ausschnitt zugeschnitten, der etwas zeigt; jedes Bild trägt seine
# Prüfsumme im Namen, damit Bild und Beschreibung nach einem Update zusammenpassen.
# Aufruf aus dem Projektordner: sh blender/durchstich.sh [form ...]
# Mit Formen (etwa „baby“ oder „egg“) werden nur diese neu gerendert; Effekte und Gegenstände immer.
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
		# Die Vorschau für die Galerie wird klein (M2.7 c)
		if [ "$layer" = vorschau ]; then
			webp -crop "$x" "$y" "$width" "$height" -resize 0 200 "${form}$layer.png" -o "$dest/$layer.webp"
		else
			webp -crop "$x" "$y" "$width" "$height" "${form}$layer.png" -o "$dest/$layer.webp"
		fi
		stamp "$dest" "$layer.webp" "$dest/figur.json"
	done <"${form}zuschnitt.tsv"
	# Augen: je Zustand eine Zeile (das Ei hat keine)
	if [ -d "${form}eyes" ]; then
		stack vstack "${form}eyes.png" "${form}"eyes/*.png
		webp "${form}eyes.png" -o "$dest/eyes.webp"
		stamp "$dest" eyes.webp "$dest/figur.json"
	fi
	# Glanzpunkte (M3.17): je Zustand mit Glanz eine Zeile, dieselben Ausschnitte wie die Augen
	if [ -d "${form}glints" ]; then
		stack vstack "${form}glints.png" "${form}"glints/*.png
		webp "${form}glints.png" -o "$dest/glints.webp"
		stamp "$dest" glints.webp "$dest/figur.json"
	fi
done

# Übersicht des Eis (M3.19, CA5): die ganzen Bilder aus `render_egg`, zugeschnitten, nebeneinander
# auf dem Grund der Entwürfe – schläft, schaut beim ersten Riss, drückt, Licht in den Rissen
if [ -d "$work/egg-uebersicht" ]; then
	read -r x y width height <"$work/egg-uebersicht/zuschnitt.txt"
	inputs=""
	crops=""
	labels=""
	count=0
	for image in "$work"/egg-uebersicht/*.png; do
		inputs="$inputs -i $image"
		crops="$crops[$count:v]crop=$width:$height:$x:$y[c$count];"
		labels="$labels[c$count]"
		count=$((count + 1))
	done
	# shellcheck disable=SC2086 # Die Zwischenpfade aus mktemp enthalten keine Leerzeichen
	ffmpeg -loglevel error -y $inputs -f lavfi -i "color=c=0xF6EEE4:s=$((width * count))x$height" \
		-filter_complex "$crops${labels}hstack=$count[row];[$count:v][row]overlay" -frames:v 1 "$repo/docs/bilder/ei-m3.19.png"
fi

# Effekt-Elemente: eine Spalte je Bild, für alle Formen
rm -f "$out"/effekte.*
stack hstack "$work/effekte.png" "$work"/effekte/*.png
webp "$work/effekte.png" -o "$out/effekte.webp"
cp "$work/effekte.json" "$out/"
stamp "$out" effekte.webp "$out/effekte.json"

# Gegenstände (M2.4, M2.6; seit M3.21 in vier Bildern nach Anlass, CM4): je Bild vier Spalten,
# so viele Zeilen wie nötig, in der Reihenfolge von gegenstaende.json; Blender füllt die letzte
# Zeile mit leeren Feldern auf
rm -f "$out"/gegenstaende.* "$out"/gegenstaende-*
cp "$work/gegenstaende.json" "$out/"
for sheet in "$work"/gegenstaende-*/; do
	name=$(basename "$sheet")
	set -- "$sheet"*.png
	[ $(($# % 4)) -eq 0 ] || {
		echo "$name: $# Bilder, erwartet ist ein Vielfaches von vier"
		exit 1
	}
	rows=""
	row=0
	while [ $# -gt 0 ]; do
		stack hstack "$work/$name-zeile$row.png" "$1" "$2" "$3" "$4"
		rows="$rows $work/$name-zeile$row.png"
		row=$((row + 1))
		shift 4
	done
	if [ "$row" -eq 1 ]; then
		cp "$work/$name-zeile0.png" "$work/$name.png"
	else
		# shellcheck disable=SC2086 # Die Zwischenpfade aus mktemp enthalten keine Leerzeichen
		stack vstack "$work/$name.png" $rows
	fi
	webp "$work/$name.png" -o "$out/$name.webp"
	stamp "$out" "$name.webp" "$out/gegenstaende.json"
done

# Symbole für die Oberfläche (M3.21): dieselben Bilder auf 160 px verkleinert, vier je Zeile
set -- "$work"/symbole/*.png
rows=""
row=0
while [ $# -gt 0 ]; do
	for cell in 1 2 3 4; do
		eval "image=\${$cell}"
		ffmpeg -loglevel error -y -i "$image" -vf scale=160:160:flags=lanczos "$work/symbol-$row-$cell.png"
	done
	stack hstack "$work/symbole-zeile$row.png" "$work/symbol-$row-1.png" "$work/symbol-$row-2.png" "$work/symbol-$row-3.png" "$work/symbol-$row-4.png"
	rows="$rows $work/symbole-zeile$row.png"
	row=$((row + 1))
	shift 4
done
# shellcheck disable=SC2086 # Die Zwischenpfade aus mktemp enthalten keine Leerzeichen
stack vstack "$work/gegenstaende-symbole.png" $rows
webp "$work/gegenstaende-symbole.png" -o "$out/gegenstaende-symbole.webp"
stamp "$out" gegenstaende-symbole.webp "$out/gegenstaende.json"

(cd "$repo" && npx biome check --write public/figuren >/dev/null)
rm -rf "$work"
echo "Fertig: $out"
