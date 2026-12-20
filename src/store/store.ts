/**
 * Speicher-Adapter: legt Tier, Log, Snapshot, Gefährten, gesehene Formen und
 * Einstellungen in IndexedDB ab. Kennt keine Spielregeln – gerechnet wird im Kern.
 *
 * Grundsätze:
 * - Der Snapshot ist die Wahrheit, das Log wird nur angehängt. Beides wird zusammen
 *   geschrieben: Entweder steht alles in der Datenbank oder nichts.
 * - Datensätze werden so gespeichert, wie sie kommen. Felder und IDs, die diese Version
 *   nicht kennt, bleiben erhalten; den Ersatz für unbekannte IDs wählt der Kern.
 * - Zwei offene Fenster überschreiben sich nicht: Wer mit einem veralteten Stand
 *   speichert, ein Ei legt oder verabschiedet, bekommt `stale` und lädt neu.
 * - Jedes Schreiben läuft über `write()`: Scheitert ein Teil, wird nichts geschrieben.
 */
import {
	type IDBPDatabase,
	type IDBPTransaction,
	openDB,
	type StoreNames,
} from "idb";
import type { Companion, FormId, LogEntry, Pet, Snapshot } from "../core/types";
import {
	DB_NAME,
	MIGRATIONS,
	type Migration,
	type MochipoDB,
	RECORD_SCHEMA,
	runMigrations,
	type Unlock,
} from "./schema";

/** Ein Spielstand, wie ihn `simulate` braucht. */
export interface SavedGame {
	readonly pet: Pet;
	readonly log: readonly LogEntry[];
	readonly snapshot: Snapshot;
}

export type LoadResult =
	/** Es lebt kein Tier: Ein neues Ei kann kommen. */
	| { readonly kind: "none" }
	| { readonly kind: "game"; readonly game: SavedGame }
	/** Die Daten stammen von einer neueren App: Die Oberfläche lädt sich neu. */
	| { readonly kind: "newer" }
	/** Die Daten passen nicht zusammen. Nichts wird gelöscht; die Oberfläche entscheidet. */
	| { readonly kind: "broken"; readonly reason: string };

/** Was sich seit dem letzten Speichern getan hat. */
export interface Progress {
	readonly petId: string;
	/** So viele Einträge des Logs kennt der Schreiber schon aus der Datenbank. */
	readonly knownEntries: number;
	/** Neue Einträge, in ihrer Reihenfolge. */
	readonly append: readonly LogEntry[];
	readonly snapshot: Snapshot;
	/** Nur, wenn sich das Tier selbst geändert hat (etwa `shown`, `seen`, `finds`, `bestBlossoms`). */
	readonly pet?: Pet;
}

/**
 * `stale`: Die Datenbank ist inzwischen weiter (zweites Fenster, neuere App). Nichts
 * wurde geschrieben; die Oberfläche lädt neu.
 */
export type Saved = "saved" | "stale";

/** Einstellungen mit ihren Vorgaben. */
export interface Settings {
	/** Ton an oder aus (stumm schalten, die Lautstärke bleibt gemerkt). */
	readonly sound: boolean;
	/** Lautstärke 0..1. */
	readonly volume: number;
	/** Kurze Vibration, wenn Mochipo ruft (Android). */
	readonly vibration: boolean;
	/** Der einmalige Hinweis aufs Installieren ist beantwortet. */
	readonly installHinted: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
	sound: true,
	volume: 1,
	vibration: true,
	installHinted: false,
};

export interface Store {
	loadGame(): Promise<LoadResult>;
	/**
	 * Beginnt ein neues Leben. `replaces` nennt das Tier, das der Schreiber für das
	 * lebende hält (`null`: keines); es wird samt Log ersetzt. Lebt inzwischen ein
	 * anderes, kommt `stale`.
	 */
	startGame(game: SavedGame, replaces: string | null): Promise<Saved>;
	/** Hängt neue Einträge an und ersetzt den Snapshot. */
	saveProgress(progress: Progress): Promise<Saved>;
	/**
	 * Abschied: Die Erinnerung bleibt, Tier, Log und Snapshot gehen. `knownEntries` wie
	 * bei `saveProgress` – wurde das Tier im anderen Fenster weitergepflegt, kommt `stale`.
	 */
	endGame(companion: Companion, knownEntries: number): Promise<Saved>;
	/** Erinnerungen, die jüngste zuerst. */
	companions(): Promise<Companion[]>;
	/** Merkt sich eine gesehene Form. Der erste Zeitpunkt bleibt. */
	unlock(form: FormId, at: number): Promise<void>;
	unlocks(): Promise<Unlock[]>;
	settings(): Promise<Settings>;
	saveSettings(changes: Partial<Settings>): Promise<void>;
	/**
	 * Verwirft das laufende Spiel (Tier, Log, Snapshot), etwa wenn es sich nicht lesen
	 * lässt. Erinnerungen, entdeckte Formen und Einstellungen bleiben.
	 */
	discardGame(): Promise<void>;
	close(): void;
}

export type OpenResult =
	| { readonly ok: true; readonly store: Store }
	/**
	 * `newer`: Die Datenbank stammt von einer neueren App. `failed`: Der Browser gibt
	 * keinen Speicher her, oder eine Migration ist gescheitert. Wirft ein Schritt, bleiben
	 * die Daten, wie sie waren.
	 */
	| { readonly ok: false; readonly reason: "newer" | "failed" };

export interface OpenOptions {
	readonly name?: string;
	/** Nur für Tests: eigene Migrationen. */
	readonly migrations?: readonly Migration[];
	/**
	 * Die Verbindung ist weg: Ein anderes Fenster hat eine neuere App geladen
	 * (`outdated`), oder der Browser hat sie beendet (`terminated`). Neu laden.
	 */
	readonly onLost?: (reason: "outdated" | "terminated") => void;
}

export async function openStore(
	options: OpenOptions = {},
): Promise<OpenResult> {
	const migrations = options.migrations ?? MIGRATIONS;
	let db: IDBPDatabase<MochipoDB>;
	/** `false`, solange ein Schritt läuft. Bleibt es dabei, hat er auf etwas Fremdes gewartet. */
	let migrated = true;
	try {
		db = await openDB<MochipoDB>(options.name ?? DB_NAME, migrations.length, {
			upgrade(database, oldVersion, _newVersion, tx) {
				migrated = false;
				// Scheitert ein Schritt, wird nichts davon geschrieben. Den Fehler meldet dann
				// das Öffnen selbst; das Ende der Transaktion braucht keinen zweiten Empfänger
				fire(tx.done);
				runMigrations(database, tx, oldVersion, migrations).then(
					() => {
						migrated = true;
					},
					() => abort(tx),
				);
			},
			blocking() {
				// Ein anderes Fenster will die Datenbank anheben: nicht im Weg stehen
				db.close();
				options.onLost?.("outdated");
			},
			terminated() {
				options.onLost?.("terminated");
			},
		});
	} catch (error) {
		const newer = error instanceof Error && error.name === "VersionError";
		return { ok: false, reason: newer ? "newer" : "failed" };
	}
	if (!migrated) {
		// Ein Schritt hat auf etwas anderes als die Datenbank gewartet; der Browser hat die
		// Transaktion ohne ihn beendet. Die Version ist trotzdem angehoben – das lässt sich
		// hier nur melden. Darum braucht jeder Schritt einen Test (README).
		db.close();
		return { ok: false, reason: "failed" };
	}
	return { ok: true, store: createStore(db) };
}

function abort(tx: { abort(): void }): void {
	try {
		tx.abort();
	} catch {
		// Die Transaktion ist schon beendet
	}
}

type Names = StoreNames<MochipoDB>;

/**
 * Eine Schreib-Transaktion: alles oder nichts. Wirft `work` – auch sofort, etwa weil
 * sich ein Wert nicht speichern lässt –, wird abgebrochen und nichts davon bleibt.
 *
 * In `work` nur auf Anfragen an diese Transaktion warten. Schreibaufrufe, auf deren
 * Antwort niemand wartet, gehen über `fire`: Ihr Scheitern bricht die Transaktion ab
 * und kommt über deren Ende zurück.
 */
async function write<N extends Names[], T>(
	db: IDBPDatabase<MochipoDB>,
	names: N,
	work: (tx: IDBPTransaction<MochipoDB, N, "readwrite">) => Promise<T>,
): Promise<T> {
	const tx = db.transaction(names, "readwrite");
	const done = tx.done;
	// Auf das Ende warten wir unten selbst; bei einem Abbruch davor gäbe es sonst eine
	// zweite, unbehandelte Absage
	fire(done);
	try {
		const result = await work(tx);
		await done;
		return result;
	} catch (error) {
		abort(tx);
		throw error;
	}
}

/** Auf diese Antwort wartet niemand: Eine Absage braucht keinen eigenen Empfänger. */
const fire = (request: Promise<unknown>): void => {
	request.catch(() => {});
};

type GameTransaction = IDBPTransaction<
	MochipoDB,
	("pet" | "log" | "snapshot")[],
	"readwrite"
>;

/** Leert das laufende Spiel: Tier, Log und Snapshot. */
function clearGame(tx: GameTransaction): void {
	fire(tx.objectStore("pet").clear());
	fire(tx.objectStore("log").clear());
	fire(tx.objectStore("snapshot").clear());
}

const schemaOf = (record: unknown): number => {
	const schema = (record as { schema?: unknown } | undefined)?.schema;
	return typeof schema === "number" ? schema : 0;
};

const isWhole = (value: unknown): value is number =>
	typeof value === "number" && Number.isInteger(value) && value >= 0;

/**
 * Prüft nur, was der Kern zum Rechnen braucht. Alles andere bleibt, wie es ist. Nennt, was
 * nicht stimmt, sonst den geprüften Snapshot.
 */
function check(
	pet: Pet,
	snapshot: Snapshot | undefined,
	entries: number,
): { readonly reason: string } | { readonly snapshot: Snapshot } {
	if (
		typeof pet.id !== "string" ||
		!isWhole(pet.seed) ||
		typeof pet.createdAt !== "number"
	) {
		return { reason: "pet" };
	}
	if (!snapshot) return { reason: "snapshot-missing" };
	if (typeof snapshot.state !== "object" || snapshot.state === null) {
		return { reason: "snapshot" };
	}
	if (!isWhole(snapshot.appliedEntries) || !isWhole(snapshot.rules)) {
		return { reason: "snapshot" };
	}
	// Der Snapshot kann nicht mehr Einträge eingerechnet haben, als es gibt
	if (snapshot.appliedEntries > entries) return { reason: "log-too-short" };
	return { snapshot };
}

/** Das lebende Tier. Es lebt immer nur eines; liegen doch mehrere da, gilt das jüngste. */
const newest = (pets: Pet[]): Pet | undefined =>
	pets.sort((a, b) => b.createdAt - a.createdAt)[0];

function createStore(db: IDBPDatabase<MochipoDB>): Store {
	return {
		async loadGame() {
			const tx = db.transaction(["pet", "log", "snapshot"]);
			fire(tx.done);
			const pet = newest(await tx.objectStore("pet").getAll());
			if (!pet) return { kind: "none" };
			const snapshot = await tx.objectStore("snapshot").get(pet.id);
			const records = await tx.objectStore("log").index("petId").getAll(pet.id);

			if (
				schemaOf(pet) > RECORD_SCHEMA ||
				schemaOf(snapshot) > RECORD_SCHEMA ||
				records.some((record) => schemaOf(record) > RECORD_SCHEMA)
			) {
				return { kind: "newer" };
			}
			const checked = check(pet, snapshot, records.length);
			if ("reason" in checked) {
				return { kind: "broken", reason: checked.reason };
			}
			return {
				kind: "game",
				game: {
					pet,
					log: records.map((record) => record.entry),
					snapshot: checked.snapshot,
				},
			};
		},

		async startGame({ pet, log, snapshot }, replaces) {
			if (snapshot.petId !== pet.id) {
				throw new Error("Snapshot gehört zu einem anderen Tier");
			}
			return write(db, ["pet", "log", "snapshot"], async (tx) => {
				const pets = tx.objectStore("pet");
				const logStore = tx.objectStore("log");
				const snapshots = tx.objectStore("snapshot");
				// Lebt inzwischen ein anderes Tier, als der Schreiber denkt, bleibt es
				const alive = newest(await pets.getAll());
				if ((alive?.id ?? null) !== replaces) return "stale";

				clearGame(tx);
				fire(pets.put(pet));
				for (const entry of log) {
					fire(logStore.add({ schema: RECORD_SCHEMA, petId: pet.id, entry }));
				}
				fire(snapshots.put(snapshot));
				return "saved";
			});
		},

		async saveProgress({ petId, knownEntries, append, snapshot, pet }) {
			if (snapshot.petId !== petId || (pet && pet.id !== petId)) {
				throw new Error("Fortschritt gehört zu einem anderen Tier");
			}
			if (snapshot.appliedEntries > knownEntries + append.length) {
				throw new Error("Snapshot rechnet mit Einträgen, die es nicht gibt");
			}
			return write(db, ["pet", "log", "snapshot"], async (tx) => {
				const logStore = tx.objectStore("log");
				const snapshots = tx.objectStore("snapshot");
				const [alive, stored, before] = await Promise.all([
					tx.objectStore("pet").getKey(petId),
					logStore.index("petId").count(petId),
					snapshots.get(petId),
				]);
				// Das Tier ist weg oder das Log länger als gedacht: Ein anderes Fenster war schneller
				if (alive === undefined || stored !== knownEntries) return "stale";
				// Ein Snapshot neuerer Regeln oder Bauart wird nie von einer älteren App überschrieben
				if (
					before &&
					(before.rules > snapshot.rules || schemaOf(before) > RECORD_SCHEMA)
				) {
					return "stale";
				}

				for (const entry of append) {
					fire(logStore.add({ schema: RECORD_SCHEMA, petId, entry }));
				}
				fire(snapshots.put(snapshot));
				if (pet) fire(tx.objectStore("pet").put(pet));
				return "saved";
			});
		},

		endGame(companion, knownEntries) {
			const petId = companion.petId;
			return write(db, ["pet", "log", "snapshot", "companions"], async (tx) => {
				const logStore = tx.objectStore("log");
				const [alive, keys] = await Promise.all([
					tx.objectStore("pet").getKey(petId),
					logStore.index("petId").getAllKeys(petId),
				]);
				if (alive === undefined || keys.length !== knownEntries) {
					return "stale";
				}

				fire(tx.objectStore("companions").put(companion));
				fire(tx.objectStore("pet").delete(petId));
				fire(tx.objectStore("snapshot").delete(petId));
				for (const key of keys) fire(logStore.delete(key));
				return "saved";
			});
		},

		async companions() {
			const all = await db.getAll("companions");
			return all.sort((a, b) => b.diedAt - a.diedAt);
		},

		unlock(form, at) {
			return write(db, ["unlocks"], async (tx) => {
				const unlocks = tx.objectStore("unlocks");
				if ((await unlocks.getKey(form)) === undefined) {
					fire(unlocks.put({ schema: RECORD_SCHEMA, form, firstSeenAt: at }));
				}
			});
		},

		async unlocks() {
			const all = await db.getAll("unlocks");
			return all.sort((a, b) => a.firstSeenAt - b.firstSeenAt);
		},

		async settings() {
			const stored = new Map(
				(await db.getAll("settings")).map((record) => [
					record.key,
					record.value,
				]),
			);
			// Je Einstellung: gespeicherter Wert, wenn er die richtige Art hat, sonst die Vorgabe
			const pick = <K extends keyof Settings>(key: K): Settings[K] => {
				const value = stored.get(key);
				return typeof value === typeof DEFAULT_SETTINGS[key]
					? (value as Settings[K])
					: DEFAULT_SETTINGS[key];
			};
			const volume = pick("volume");
			return {
				sound: pick("sound"),
				volume: Number.isFinite(volume)
					? Math.min(1, Math.max(0, volume))
					: DEFAULT_SETTINGS.volume,
				vibration: pick("vibration"),
				installHinted: pick("installHinted"),
			};
		},

		saveSettings(changes) {
			return write(db, ["settings"], async (tx) => {
				for (const [key, value] of Object.entries(changes)) {
					fire(
						tx
							.objectStore("settings")
							.put({ schema: RECORD_SCHEMA, key, value }),
					);
				}
			});
		},

		discardGame() {
			return write(db, ["pet", "log", "snapshot"], async (tx) => clearGame(tx));
		},

		close() {
			db.close();
		},
	};
}
