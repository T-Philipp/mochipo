/**
 * Regel des Doku-Wächters (M0.5): Wer Code ändert, muss im selben Commit-Bereich
 * auch docs/stand.md aktualisieren. So bleibt der Projektstand für die nächste
 * Sitzung – auf welchem Gerät auch immer – automatisch aktuell.
 */

/** Ordner, deren Änderung eine Aktualisierung von docs/stand.md verlangt. */
export const CODE_PATHS = ["src/", "blender/", "tools/"] as const;

export const STATUS_FILE = "docs/stand.md";

export type GuardResult =
	| { ok: true; reason: string }
	| { ok: false; reason: string; codeFiles: string[] };

export function checkDocsUpdated(changedFiles: readonly string[]): GuardResult {
	const files = changedFiles
		.map((f) => f.trim().replaceAll("\\", "/"))
		.filter(Boolean);
	const codeFiles = files.filter((f) =>
		CODE_PATHS.some((p) => f.startsWith(p)),
	);

	if (codeFiles.length === 0) {
		return { ok: true, reason: "Keine Code-Änderungen – keine Doku-Pflicht." };
	}
	if (files.includes(STATUS_FILE)) {
		return {
			ok: true,
			reason: `Code geändert und ${STATUS_FILE} aktualisiert.`,
		};
	}
	return {
		ok: false,
		reason: `Code geändert, aber ${STATUS_FILE} nicht aktualisiert. Bitte Stand, nächste Schritte und Sitzungsprotokoll nachtragen (siehe CLAUDE.md).`,
		codeFiles,
	};
}
