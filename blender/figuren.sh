#!/bin/sh
# Rendert die Figuren aller Formen samt Ei, die Effekte und die Gegenstände und legt sie im
# Ebenen-Format nach public/figuren/.
# Jede Ebene wird auf den Ausschnitt zugeschnitten, der etwas zeigt; jedes Bild trägt seine
# Prüfsumme im Namen, damit Bild und Beschreibung nach einem Update zusammenpassen.
# Aufruf aus dem Projektordner:
#   sh blender/figuren.sh                      alles
#   sh blender/figuren.sh baby egg             nur diese Figuren neu; Effekte und Gegenstände immer
#   sh blender/figuren.sh --nur-gegenstaende   keine Figur, nur Effekte und Gegenstände
set -eu

. "$(dirname "$0")/gemeinsam.sh"
need blender ffmpeg cwebp node npx

work=$(mktemp -d)
out="$repo/public/figuren"
# So viele Spalten haben die Bilder der Gegenstände und Symbole (ITEM_COLUMNS in gegenstaende.py)
columns=4
# Heller Grund hinter der Übersicht des Eis
overview_background=0xF6EEE4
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

# Bilder in Namensreihenfolge zu einem Raster mit $columns Spalten setzen: grid ziel.png bild...
# Blender füllt die letzte Zeile mit leeren Feldern auf
grid() {
	grid_target=$1
	shift
	[ $(($# % columns)) -eq 0 ] || {
		echo "$grid_target: $# Bilder, erwartet ist ein Vielfaches von $columns"
		exit 1
	}
	grid_rows=""
	grid_row=0
	while [ $# -gt 0 ]; do
		grid_cells=""
		grid_cell=0
		while [ "$grid_cell" -lt "$columns" ]; do
			grid_cells="$grid_cells $1"
			grid_cell=$((grid_cell + 1))
			shift
		done
		# shellcheck disable=SC2086 # Die Zwischenpfade aus mktemp enthalten keine Leerzeichen
		stack hstack "${grid_target%.png}-zeile$grid_row.png" $grid_cells
		grid_rows="$grid_rows ${grid_target%.png}-zeile$grid_row.png"
		grid_row=$((grid_row + 1))
	done
	# Eine einzelne Zeile ist schon das Raster: vstack braucht mindestens zwei Bilder
	if [ "$grid_row" -eq 1 ]; then
		cp "${grid_target%.png}-zeile0.png" "$grid_target"
	else
		# shellcheck disable=SC2086 # Die Zwischenpfade aus mktemp enthalten keine Leerzeichen
		stack vstack "$grid_target" $grid_rows
	fi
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

run_blender figuren.py "$work" "$@"

# Figuren: jeder Ordner, für den Blender eine Beschreibung geschrieben hat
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
		# Die Vorschau für die Galerie wird klein
		if [ "$layer" = vorschau ]; then
			webp -crop "$x" "$y" "$width" "$height" -resize 0 200 "${form}$layer.png" -o "$dest/$layer.webp"
		else
			webp -crop "$x" "$y" "$width" "$height" "${form}$layer.png" -o "$dest/$layer.webp"
		fi
		stamp "$dest" "$layer.webp" "$dest/figur.json"
	done <"${form}zuschnitt.tsv"
	# Augen und Glanzpunkte: je Zustand eine Zeile, beide mit denselben Ausschnitten (das Ei hat keine)
	for strip in eyes glints; do
		[ -d "${form}$strip" ] || continue
		stack vstack "${form}$strip.png" "${form}$strip"/*.png
		webp "${form}$strip.png" -o "$dest/$strip.webp"
		stamp "$dest" "$strip.webp" "$dest/figur.json"
	done
done

# Übersicht des Eis zum Ansehen, nicht fürs Repo: die ganzen Bilder aus `render_egg`, zugeschnitten,
# nebeneinander auf hellem Grund – schläft, schaut beim ersten Riss, drückt, Licht in den Rissen
overview=""
if [ -d "$work/egg-uebersicht" ]; then
	# Außerhalb von $work, das am Ende gelöscht wird
	overview="${TMPDIR:-/tmp}/mochipo-ei-uebersicht.png"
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
	ffmpeg -loglevel error -y $inputs -f lavfi -i "color=c=$overview_background:s=$((width * count))x$height" \
		-filter_complex "$crops${labels}hstack=$count[row];[$count:v][row]overlay" -frames:v 1 "$overview"
fi

# Effekt-Elemente: eine Spalte je Bild, für alle Formen
rm -f "$out"/effekte.*
stack hstack "$work/effekte.png" "$work"/effekte/*.png
webp "$work/effekte.png" -o "$out/effekte.webp"
cp "$work/effekte.json" "$out/"
stamp "$out" effekte.webp "$out/effekte.json"

# Gegenstände: vier Bilder nach Anlass, je ein Raster in der Reihenfolge von gegenstaende.json
rm -f "$out"/gegenstaende.* "$out"/gegenstaende-*
cp "$work/gegenstaende.json" "$out/"
for sheet in "$work"/gegenstaende-*/; do
	name=$(basename "$sheet")
	grid "$work/$name.png" "$sheet"*.png
	webp "$work/$name.png" -o "$out/$name.webp"
	stamp "$out" "$name.webp" "$out/gegenstaende.json"
done

# Symbole für die Oberfläche: dieselben Bilder auf 160 px verkleinert, als ein Raster
mkdir "$work/symbole-klein"
for image in "$work"/symbole/*.png; do
	ffmpeg -loglevel error -y -i "$image" -vf scale=160:160:flags=lanczos "$work/symbole-klein/$(basename "$image")"
done
grid "$work/gegenstaende-symbole.png" "$work"/symbole-klein/*.png
webp "$work/gegenstaende-symbole.png" -o "$out/gegenstaende-symbole.webp"
stamp "$out" gegenstaende-symbole.webp "$out/gegenstaende.json"

(cd "$repo" && npx biome check --write public/figuren >/dev/null)
rm -rf "$work"
echo "Fertig: $out"
[ -z "$overview" ] || echo "Übersicht des Eis: $overview"
