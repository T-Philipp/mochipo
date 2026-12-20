# Gemeinsames für figuren.sh und icon.sh. Wird mit „.“ geladen, nicht aufgerufen.
# Setzt $repo (Projektordner). Das ladende Skript legt danach $work an (Zwischenordner).

repo=$(cd "$(dirname "$0")/.." && pwd)

# Bricht ab, wenn ein Werkzeug fehlt: need werkzeug...
need() {
	for tool in "$@"; do
		command -v "$tool" >/dev/null 2>&1 || {
			echo "Es fehlt: $tool"
			exit 1
		}
	done
}

# Startet ein Skript aus blender/ ohne Fenster, das Protokoll geht nach $work/blender.log:
# run_blender skript.py argumente...
run_blender() {
	script=$1
	shift
	# Ohne --python-exit-code endet Blender auch bei einem Fehler im Skript mit Erfolg
	blender -b --python-exit-code 1 -P "$repo/blender/$script" -- "$@" >"$work/blender.log" 2>&1 || {
		tail -30 "$work/blender.log"
		echo "Blender ist gescheitert. Nichts wurde ersetzt. Protokoll: $work/blender.log"
		exit 1
	}
}
