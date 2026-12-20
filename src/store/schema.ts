/**
 * Aufbau der Datenbank: Bereiche laut Konzept, Schema-Version und Migrationen.
 *
 * Zwei Versionen schützen die Daten:
 * - die Version der Datenbank: Sie ist die Zahl der Migrationen. Eine neue Migration
 *   hebt jede ältere Datenbank beim Öffnen an
 * - `schema` in jedem Datensatz: Kennt die App eine höhere Zahl nicht, rechnet sie
 *   nicht damit, sondern meldet „neuer“ – wie der Kern bei der Regelversion
 */
import type { DBSchema, IDBPDatabase, IDBPTransaction, StoreNames } from "idb";
import type { Companion, FormId, LogEntry, Pet, Snapshot } from "../core/types";

export const DB_NAME = "mochipo";

/**
 * Schema-Version, mit der diese App Datensätze schreibt, und zugleich die höchste, die sie
 * versteht. Die Typen der Datensätze nennen dieselbe Zahl.
 */
export const RECORD_SCHEMA = 1;

/** Ein Eintrag des Logs. Der Schlüssel zählt von selbst hoch: Das ist die Reihenfolge. */
export interface LogRecord {
	readonly schema: 1;
	readonly petId: string;
	readonly entry: LogEntry;
}

/** Eine Form, die der Spieler schon gesehen hat (Galerie). */
export interface Unlock {
	readonly schema: 1;
	readonly form: FormId;
	/** Unix-Zeit in ms. */
	readonly firstSeenAt: number;
}

export interface SettingRecord {
	readonly schema: 1;
	readonly key: string;
	readonly value: unknown;
}

/**
 * Die Bereiche. Tier, Log und Snapshot hängen an der ID des Tiers, obwohl immer nur
 * eines lebt: So braucht es keinen Umbau der Daten, falls das einmal anders wird.
 *
 * Beschrieben ist der heutige Aufbau. Fällt später ein Bereich weg, bleibt er hier
 * stehen (als „früher“ markiert), damit alte Schritte in `MIGRATIONS` weiter übersetzen.
 */
export interface MochipoDB extends DBSchema {
	pet: { key: string; value: Pet };
	log: { key: number; value: LogRecord; indexes: { petId: string } };
	snapshot: { key: string; value: Snapshot };
	companions: { key: string; value: Companion };
	unlocks: { key: string; value: Unlock };
	settings: { key: string; value: SettingRecord };
}

export type UpgradeTransaction = IDBPTransaction<
	MochipoDB,
	StoreNames<MochipoDB>[],
	"versionchange"
>;

/**
 * Ein Schritt von einer Version zur nächsten. Darf Daten umschreiben; dabei nur auf
 * Anfragen an diese Transaktion warten, sonst schließt der Browser sie.
 */
export type Migration = (
	db: IDBPDatabase<MochipoDB>,
	tx: UpgradeTransaction,
) => void | Promise<void>;

/**
 * Eintrag n hebt die Datenbank von Version n auf n + 1. Nur anhängen: Ein Schritt, der
 * einmal ausgeliefert ist, wird nie geändert – irgendwo liegt eine Datenbank, die ihn
 * schon hinter sich hat.
 */
export const MIGRATIONS: readonly Migration[] = [
	// 1: die sechs Bereiche aus dem Konzept
	(db) => {
		db.createObjectStore("pet", { keyPath: "id" });
		db.createObjectStore("log", { autoIncrement: true }).createIndex(
			"petId",
			"petId",
		);
		db.createObjectStore("snapshot", { keyPath: "petId" });
		db.createObjectStore("companions", { keyPath: "petId" });
		db.createObjectStore("unlocks", { keyPath: "form" });
		db.createObjectStore("settings", { keyPath: "key" });
	},
];

/** Führt die fehlenden Schritte der Reihe nach aus. */
export async function runMigrations(
	db: IDBPDatabase<MochipoDB>,
	tx: UpgradeTransaction,
	oldVersion: number,
	migrations: readonly Migration[],
): Promise<void> {
	for (const migration of migrations.slice(oldVersion)) {
		await migration(db, tx);
	}
}
