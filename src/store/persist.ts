/**
 * Bittet den Browser, die Daten dauerhaft zu behalten (M2.2). Ohne diese Zusage darf er
 * sie bei knappem Platz löschen.
 *
 * Gefragt wird erst, wenn das erste Ei geschlüpft ist (Philipp, 2026-12-17, W6), dann bei
 * jedem Start, solange die Zusage fehlt: Chrome entscheidet still und
 * sagt oft erst zu, wenn die App installiert ist oder häufig genutzt wird. Firefox
 * fragt den Spieler in einem eigenen Fenster.
 */
type PersistentStorage = Partial<Pick<StorageManager, "persist" | "persisted">>;

export type Persistence = "granted" | "denied" | "unsupported";

export async function requestPersistence(
	storage: PersistentStorage | undefined = globalThis.navigator?.storage,
): Promise<Persistence> {
	if (!storage?.persist || !storage.persisted) return "unsupported";
	try {
		if (await storage.persisted()) return "granted";
		return (await storage.persist()) ? "granted" : "denied";
	} catch {
		// Etwa in einem privaten Fenster
		return "unsupported";
	}
}
