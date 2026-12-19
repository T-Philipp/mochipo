/**
 * Regeln des Service Workers (M2.9), rein und ohne Browser: welche Anfrage wie behandelt
 * wird und welche gespeicherten Bilder veraltet sind. Der Worker selbst steht in
 * `worker.ts`.
 *
 * Grundsätze (Philipp, 2026-12-17, T3): Nichts vorab außer der App selbst. Bilder werden
 * erst gespeichert, wenn sie gebraucht werden, und fliegen raus, sobald sie niemand mehr
 * braucht. Ausnahme seit M3.21 (CM4): Die Bilder der Gegenstände lädt die Bühne kurz nach
 * dem Start still vor, damit ein Vogel oder die Eierschale nicht auf ihr Bild warten. Gespeichert wird nur eine echte Antwort (Status 200, passender Inhaltstyp),
 * nie eine Challenge der Firewall.
 *
 * Challenge (M2.17): Die Seite kommt aus dem Speicher, eine Challenge der Firewall würde
 * dort nie gelöst, und alles Nachladen prallte ab. Sieht der Worker eine, merkt er sie sich
 * und holt den nächsten Seitenaufruf übers Netz; die App lädt dafür beim nächsten Wegsehen
 * neu. Ist die Seite übers Netz wieder da, gilt wieder die gespeicherte.
 */

/** Wie eine Anfrage behandelt wird. */
export type Strategy =
	/** Seitenaufruf: die gespeicherte App, sonst übers Netz. */
	| "page"
	/** Teil der App (Skripte, Stile, Manifest, Icons): aus dem Speicher der Version. */
	| "shell"
	/** Bild mit Prüfsumme im Namen: einmal geladen, für immer gültig. */
	| "image"
	/** Beschreibung der Bilder (`figur.json` und Co.): erst übers Netz, sonst gespeichert. */
	| "json"
	/** Alles andere geht am Worker vorbei. */
	| "pass";

/** Hier liegen die Bilder der Figuren, Gegenstände und Effekte. */
export const IMAGES_PREFIX = "/figuren/";
const IMAGE_FILE = /\.(webp|png)$/;

export function strategyFor(
	path: string,
	navigate: boolean,
	shell: ReadonlySet<string>,
): Strategy {
	if (navigate) return "page";
	if (shell.has(path)) return "shell";
	if (path.startsWith(IMAGES_PREFIX)) {
		if (path.endsWith(".json")) return "json";
		if (IMAGE_FILE.test(path)) return "image";
	}
	return "pass";
}

/** Taugt die Antwort zum Speichern? Nur echte Inhalte, keine Challenge, keine Umleitung. */
export function storable(
	status: number,
	redirected: boolean,
	contentType: string | null,
	strategy: Strategy,
): boolean {
	if (status !== 200 || redirected) return false;
	const type = (contentType ?? "").toLowerCase();
	if (strategy === "image") return type.startsWith("image/");
	if (strategy === "json") return type.includes("json");
	if (strategy === "page") return type.startsWith("text/html");
	// Ein Teil der App ist nie eine HTML-Seite: Das wäre eine Challenge oder eine Fehlerseite
	return strategy === "shell" && !type.startsWith("text/html");
}

/**
 * Ist das eine Challenge der Firewall (Vercel: Status 429 oder 403, `x-vercel-mitigated:
 * challenge`)? Gelöst wird sie nur auf einer Seite, die übers Netz kommt (M2.17).
 */
export function isChallenge(status: number, mitigated: string | null): boolean {
	return (
		(status === 429 || status === 403) &&
		(mitigated ?? "").toLowerCase().includes("challenge")
	);
}

/** Alle Dateinamen von Bildern, die eine Beschreibung nennt, gleich wo im JSON. */
export function referencedImages(json: unknown): Set<string> {
	const found = new Set<string>();
	const visit = (value: unknown) => {
		if (typeof value === "string") {
			if (IMAGE_FILE.test(value)) found.add(value.split("/").pop() ?? value);
		} else if (Array.isArray(value)) value.forEach(visit);
		else if (value && typeof value === "object")
			Object.values(value).forEach(visit);
	};
	visit(json);
	return found;
}

/** Ordner einer Datei, mit Schrägstrich am Ende. */
export const folderOf = (path: string) =>
	path.slice(0, path.lastIndexOf("/") + 1);

/** Name ohne Prüfsumme und Endung: `body.1a2b3c4d.webp` → `body`. */
export function stemOf(file: string): string {
	return file
		.replace(/\.[0-9a-f]{6,}\.(webp|png)$/, "")
		.replace(IMAGE_FILE, "");
}

/**
 * Gespeicherte Bilder im Ordner `folder`, die ältere Fassungen eines Bilds der frischen
 * Beschreibung sind: gleicher Name, andere Prüfsumme. Dazu gehören der Beschreibung alle
 * Bilder, die nach ihr heißen (`owner`, etwa „gegenstaende“ für `gegenstaende.webp` und
 * `gegenstaende-grund.webp`): So fällt auch ein Bild weg, das es nicht mehr gibt (seit M3.21
 * ist das eine Bild der Gegenstände in vier geteilt). Bilder anderer Beschreibungen im selben
 * Ordner (Effekte und Gegenstände liegen beide unter `/figuren/`) und Unterordner bleiben
 * unberührt.
 */
export function staleImages(
	cached: readonly string[],
	folder: string,
	referenced: ReadonlySet<string>,
	owner?: string,
): string[] {
	const stems = new Set([...referenced].map(stemOf));
	const owned = (stem: string) =>
		owner !== undefined && (stem === owner || stem.startsWith(`${owner}-`));
	return cached.filter((path) => {
		if (folderOf(path) !== folder || !IMAGE_FILE.test(path)) return false;
		const file = path.slice(folder.length);
		const stem = stemOf(file);
		return !referenced.has(file) && (stems.has(stem) || owned(stem));
	});
}

/** Name einer Beschreibung ohne Ordner und Endung: `/figuren/gegenstaende.json` → `gegenstaende`. */
export const ownerOf = (path: string) =>
	path.slice(path.lastIndexOf("/") + 1).replace(/\.json$/, "");

/**
 * Gespeicherte Dateien von Figuren, die gerade niemand braucht (T3): alles unter
 * `/figuren/<name>/` außer den Figuren in `keep`. Gemeinsame Bilder direkt unter
 * `/figuren/` (Gegenstände, Effekte) bleiben.
 */
export function unusedFigures(
	cached: readonly string[],
	keep: readonly string[],
): string[] {
	const kept = new Set(keep.map((name) => `${IMAGES_PREFIX}${name}/`));
	return cached.filter((path) => {
		if (!path.startsWith(IMAGES_PREFIX)) return false;
		const folder = folderOf(path);
		return folder !== IMAGES_PREFIX && !kept.has(folder);
	});
}
