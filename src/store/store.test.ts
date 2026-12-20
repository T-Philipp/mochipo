import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import { openDB } from "idb";
import { beforeEach, describe, expect, it } from "vitest";
import { RULES_VERSION } from "../core/balance";
import { fallbackForm, formOf } from "../core/forms";
import { firstSnapshot, simulate } from "../core/simulate";
import type { Companion, LogEntry, Pet, Snapshot } from "../core/types";
import { requestPersistence } from "./persist";
import { DB_NAME, MIGRATIONS, type Migration } from "./schema";
import {
	DEFAULT_SETTINGS,
	openStore,
	type SavedGame,
	type Store,
} from "./store";

const MINUTE = 60_000;
const T0 = Date.UTC(2026, 11, 16, 9, 0);

const PET: Pet = {
	schema: 1,
	id: "pet-1",
	seed: 12345,
	createdAt: T0,
	name: null,
};

const fresh = (pet: Pet = PET): SavedGame => ({
	pet,
	log: [{ at: pet.createdAt, kind: "utc-offset", minutes: 60 }],
	snapshot: firstSnapshot(pet, 60),
});

const entry = (
	minute: number,
	kind: "stroke" | "visit" = "stroke",
): LogEntry => ({
	at: T0 + minute * MINUTE,
	kind,
});

async function open(
	options: Parameters<typeof openStore>[0] = {},
): Promise<Store> {
	const result = await openStore(options);
	if (!result.ok) throw new Error(`Speicher öffnet nicht: ${result.reason}`);
	return result.store;
}

/** Lädt den Spielstand und besteht darauf, dass es einen gibt. */
async function game(store: Store): Promise<SavedGame> {
	const loaded = await store.loadGame();
	if (loaded.kind !== "game")
		throw new Error(`kein Spielstand: ${loaded.kind}`);
	return loaded.game;
}

beforeEach(() => {
	// Jeder Test beginnt mit einem leeren Browser-Speicher
	globalThis.indexedDB = new IDBFactory();
});

/** Wie viele Datensätze in jedem Bereich liegen, an der Datenbank selbst gezählt. */
async function counts(): Promise<Record<string, number>> {
	const raw = await openDB(DB_NAME);
	const result: Record<string, number> = {};
	for (const name of ["pet", "log", "snapshot", "companions"]) {
		result[name] = await raw.count(name);
	}
	raw.close();
	return result;
}

/** Lässt sich nicht speichern: Der Browser wirft beim Schreiben sofort. */
const unstorable = (snapshot: Snapshot): Snapshot =>
	({
		...snapshot,
		state: { ...snapshot.state, broken: () => {} },
	}) as unknown as Snapshot;

const PET_2: Pet = { ...PET, id: "pet-2", seed: 7, createdAt: T0 + 1 };

describe("Spielstand", () => {
	it("ist am Anfang leer", async () => {
		const store = await open();
		expect(await store.loadGame()).toEqual({ kind: "none" });
		expect(await store.companions()).toEqual([]);
		expect(await store.unlocks()).toEqual([]);
	});

	it("kommt so zurück, wie er gespeichert wurde – auch nach dem Schließen", async () => {
		const first = await open();
		expect(await first.startGame(fresh(), null)).toBe("saved");
		first.close();

		const second = await open();
		expect(await game(second)).toEqual(fresh());
		expect((await game(second)).snapshot.rules).toBe(RULES_VERSION);
	});

	it("hängt Einträge in ihrer Reihenfolge an und ersetzt den Snapshot", async () => {
		const store = await open();
		const start = fresh();
		await store.startGame(start, null);
		const snapshot: Snapshot = { ...start.snapshot, appliedEntries: 3 };

		expect(
			await store.saveProgress({
				petId: PET.id,
				knownEntries: 1,
				append: [entry(1, "visit"), entry(2)],
				snapshot,
			}),
		).toBe("saved");
		expect(
			await store.saveProgress({
				petId: PET.id,
				knownEntries: 3,
				append: [entry(3)],
				snapshot,
			}),
		).toBe("saved");

		const loaded = await game(store);
		expect(loaded.log).toEqual([
			...start.log,
			entry(1, "visit"),
			entry(2),
			entry(3),
		]);
		expect(loaded.snapshot).toEqual(snapshot);
	});

	it("speichert den Namen zusammen mit dem Fortschritt", async () => {
		const store = await open();
		const start = fresh();
		await store.startGame(start, null);
		await store.saveProgress({
			petId: PET.id,
			knownEntries: 1,
			append: [],
			snapshot: start.snapshot,
			pet: { ...PET, name: "Mochi" },
		});
		expect((await game(store)).pet.name).toBe("Mochi");
	});

	it("lehnt Fortschritt ab, der nicht zusammenpasst", async () => {
		const store = await open();
		const start = fresh();
		await store.startGame(start, null);
		const base = { petId: PET.id, knownEntries: 1, append: [] };

		await expect(
			store.saveProgress({
				...base,
				snapshot: { ...start.snapshot, petId: "anderes" },
			}),
		).rejects.toThrow();
		await expect(
			store.saveProgress({
				...base,
				snapshot: { ...start.snapshot, appliedEntries: 2 },
			}),
		).rejects.toThrow();
		await expect(
			store.startGame(
				{ ...start, snapshot: { ...start.snapshot, petId: "anderes" } },
				PET.id,
			),
		).rejects.toThrow();
		expect(await game(store)).toEqual(start);
	});

	it("ersetzt ein lebendes Tier samt Log durch ein neues Ei", async () => {
		const store = await open();
		await store.startGame(fresh(), null);
		await store.saveProgress({
			petId: PET.id,
			knownEntries: 1,
			append: [entry(1), entry(2)],
			snapshot: fresh().snapshot,
		});

		const next = fresh(PET_2);
		expect(await store.startGame(next, PET.id)).toBe("saved");
		expect(await game(store)).toEqual(next);
		// Vom alten Tier liegt nichts mehr in der Datenbank
		expect(await counts()).toEqual({
			pet: 1,
			log: 1,
			snapshot: 1,
			companions: 0,
		});
	});
});

describe("alles oder nichts", () => {
	it("behält den alten Spielstand, wenn sich das neue Ei nicht speichern lässt", async () => {
		const store = await open();
		const start = fresh();
		await store.startGame(start, null);

		const next = fresh(PET_2);
		await expect(
			store.startGame({ ...next, snapshot: unstorable(next.snapshot) }, PET.id),
		).rejects.toThrow();
		expect(await game(store)).toEqual(start);
	});

	it("schreibt keine Einträge, wenn sich der Snapshot nicht speichern lässt", async () => {
		const store = await open();
		const start = fresh();
		await store.startGame(start, null);

		await expect(
			store.saveProgress({
				petId: PET.id,
				knownEntries: 1,
				append: [entry(1), entry(2)],
				snapshot: unstorable({ ...start.snapshot, appliedEntries: 3 }),
			}),
		).rejects.toThrow();
		expect(await game(store)).toEqual(start);
		// Der Adapter bleibt danach benutzbar
		expect(
			await store.saveProgress({
				petId: PET.id,
				knownEntries: 1,
				append: [entry(1)],
				snapshot: start.snapshot,
			}),
		).toBe("saved");
	});

	it("behält das Tier, wenn sich die Erinnerung nicht speichern lässt", async () => {
		const store = await open();
		const start = fresh();
		await store.startGame(start, null);
		const broken = {
			...companion(PET.id, T0),
			extra: () => {},
		} as unknown as Companion;

		await expect(store.endGame(broken, 1)).rejects.toThrow();
		expect(await game(store)).toEqual(start);
		expect(await store.companions()).toEqual([]);
	});
});

describe("zwei Fenster", () => {
	it("überschreiben sich nicht: Wer veraltet ist, bekommt stale und nichts wird geschrieben", async () => {
		const a = await open();
		const b = await open();
		const start = fresh();
		await a.startGame(start, null);

		expect(
			await b.saveProgress({
				petId: PET.id,
				knownEntries: 1,
				append: [entry(1)],
				snapshot: { ...start.snapshot, appliedEntries: 2 },
			}),
		).toBe("saved");
		// Fenster A weiß nichts vom Eintrag aus Fenster B
		expect(
			await a.saveProgress({
				petId: PET.id,
				knownEntries: 1,
				append: [entry(5)],
				snapshot: { ...start.snapshot, appliedEntries: 2 },
			}),
		).toBe("stale");

		expect((await game(a)).log).toEqual([...start.log, entry(1)]);
	});

	it("melden stale, wenn das Tier inzwischen ersetzt wurde", async () => {
		const a = await open();
		const b = await open();
		const start = fresh();
		await a.startGame(start, null);
		await b.startGame(fresh(PET_2), PET.id);

		expect(
			await a.saveProgress({
				petId: PET.id,
				knownEntries: 1,
				append: [entry(1)],
				snapshot: start.snapshot,
			}),
		).toBe("stale");
		expect((await game(a)).pet.id).toBe("pet-2");
		expect((await game(a)).log).toHaveLength(1);
	});

	it("melden stale, wenn das Tier inzwischen verabschiedet wurde – auch bei leerem Log", async () => {
		const a = await open();
		const b = await open();
		const start = { ...fresh(), log: [] };
		await a.startGame(start, null);
		expect(await b.endGame(companion(PET.id, T0), 0)).toBe("saved");

		expect(
			await a.saveProgress({
				petId: PET.id,
				knownEntries: 0,
				append: [entry(1)],
				snapshot: start.snapshot,
			}),
		).toBe("stale");
		expect(await counts()).toEqual({
			pet: 0,
			log: 0,
			snapshot: 0,
			companions: 1,
		});
	});

	it("legen kein Ei über ein Tier, von dem das Fenster nichts weiß", async () => {
		const a = await open();
		const b = await open();
		// Fenster A zeigt noch „kein Tier“, während in B schon eines lebt
		await b.startGame(fresh(), null);

		expect(await a.startGame(fresh(PET_2), null)).toBe("stale");
		expect(await game(a)).toEqual(fresh());
	});

	it("verabschieden kein Tier, das im anderen Fenster weitergepflegt wurde", async () => {
		const a = await open();
		const b = await open();
		const start = fresh();
		await a.startGame(start, null);
		await b.saveProgress({
			petId: PET.id,
			knownEntries: 1,
			append: [entry(1)],
			snapshot: start.snapshot,
		});

		expect(await a.endGame(companion(PET.id, T0), 1)).toBe("stale");
		expect((await game(a)).log).toHaveLength(2);
		expect(await a.companions()).toEqual([]);
	});

	it("überschreiben keinen Snapshot neuerer Regeln", async () => {
		const store = await open();
		const start = fresh();
		const newer = { ...start.snapshot, rules: RULES_VERSION + 1 };
		// Eine neuere App hat im anderen Fenster gespeichert, ohne neue Einträge
		await store.startGame({ ...start, snapshot: newer }, null);

		expect(
			await store.saveProgress({
				petId: PET.id,
				knownEntries: 1,
				append: [],
				snapshot: start.snapshot,
			}),
		).toBe("stale");
		expect((await game(store)).snapshot).toEqual(newer);
	});

	it("geben die Verbindung frei, wenn ein Fenster eine neuere App lädt", async () => {
		const lost: string[] = [];
		const old = await open({ onLost: (reason) => lost.push(reason) });
		await old.startGame(fresh(), null);

		const newer = await open({ migrations: [...MIGRATIONS, () => {}] });
		expect(lost).toEqual(["outdated"]);
		expect(await game(newer)).toEqual(fresh());
	});
});

function companion(petId: string, diedAt: number): Companion {
	return {
		schema: 1,
		petId,
		name: "Mochi",
		stage: "senior",
		form: "adult-playful",
		growths: [],
		livedMinutes: 50 * 24 * 60,
		cause: "old-age",
		diedAt,
	};
}

describe("Abschied und Galerie", () => {
	it("behält die Erinnerung und entfernt Tier, Log und Snapshot", async () => {
		const store = await open();
		await store.startGame(fresh(), null);
		expect(await store.endGame(companion(PET.id, T0 + 5), 1)).toBe("saved");

		expect(await store.loadGame()).toEqual({ kind: "none" });
		expect(await store.companions()).toEqual([companion(PET.id, T0 + 5)]);
		expect(await counts()).toEqual({
			pet: 0,
			log: 0,
			snapshot: 0,
			companions: 1,
		});
	});

	it("listet Erinnerungen, die jüngste zuerst", async () => {
		const store = await open();
		let alive: string | null = null;
		for (const [id, diedAt] of [
			["a", 100],
			["c", 300],
			["b", 200],
		] as const) {
			await store.startGame(fresh({ ...PET, id }), alive);
			await store.endGame(companion(id, diedAt), 1);
			alive = null;
		}
		expect((await store.companions()).map((c) => c.petId)).toEqual([
			"c",
			"b",
			"a",
		]);
	});

	it("merkt sich gesehene Formen mit dem ersten Zeitpunkt", async () => {
		const store = await open();
		await store.unlock("child-lively", 200);
		await store.unlock("baby", 100);
		await store.unlock("child-lively", 900);
		expect(await store.unlocks()).toEqual([
			{ schema: 1, form: "baby", firstSeenAt: 100 },
			{ schema: 1, form: "child-lively", firstSeenAt: 200 },
		]);
	});
});

describe("Einstellungen", () => {
	it("haben Vorgaben und behalten Änderungen", async () => {
		const store = await open();
		expect(await store.settings()).toEqual(DEFAULT_SETTINGS);
		await store.saveSettings({ sound: false });
		store.close();
		expect(await (await open()).settings()).toEqual({
			...DEFAULT_SETTINGS,
			sound: false,
		});
	});

	it("merken sich, dass der Hinweis aufs Installieren beantwortet ist (CO)", async () => {
		const store = await open();
		expect((await store.settings()).installHinted).toBe(false);
		await store.saveSettings({ installHinted: true });
		store.close();
		expect((await (await open()).settings()).installHinted).toBe(true);
	});

	it("halten die Lautstärke zwischen 0 und 1 (M2.10)", async () => {
		const store = await open();
		await store.saveSettings({ volume: 3 });
		expect((await store.settings()).volume).toBe(1);
		await store.saveSettings({ volume: -1 });
		expect((await store.settings()).volume).toBe(0);
		await store.saveSettings({ volume: 0.35 });
		expect((await store.settings()).volume).toBe(0.35);
	});

	it("nehmen die Vorgabe, wenn ein gespeicherter Wert nicht passt, und lassen Unbekanntes liegen", async () => {
		const store = await open();
		await store.saveSettings({
			sound: "laut",
			future: 42,
		} as unknown as { sound: boolean });
		expect(await store.settings()).toEqual(DEFAULT_SETTINGS);

		await store.saveSettings({ sound: false });
		store.close();
		const raw = await openDB(DB_NAME);
		expect(await raw.get("settings", "future")).toEqual({
			schema: 1,
			key: "future",
			value: 42,
		});
		raw.close();
	});
});

describe("Daten einer anderen Version", () => {
	it("lädt unbekannte Form- und Accessoire-IDs; der Kern nimmt einen Ersatz, die IDs bleiben erhalten", async () => {
		const store = await open();
		const start = fresh();
		// Ein Stand, wie ihn eine spätere Version schreiben könnte
		const future = {
			...start,
			snapshot: {
				...start.snapshot,
				state: {
					...start.snapshot.state,
					stage: "child",
					form: "child-from-the-future",
					accessory: "bow-from-the-future",
				},
			},
		} as SavedGame;
		await store.startGame(future, null);

		const loaded = await game(store);
		expect(loaded).toEqual(future);

		// Der Kern rechnet damit weiter und greift auf den Ersatz der Stufe zurück
		const { state } = loaded.snapshot;
		expect(formOf(state.form, state.stage)).toBe(fallbackForm("child"));
		const result = simulate(
			loaded.pet,
			loaded.log,
			loaded.snapshot,
			T0 + 30 * MINUTE,
		);
		if (result.kind !== "ok") throw new Error("simulate rechnet nicht");

		// Nach dem Speichern stehen die fremden IDs noch da. Accessoires kennt der Kern
		// noch nicht: Das fremde Feld reist unverändert mit
		await store.saveProgress({
			petId: PET.id,
			knownEntries: loaded.log.length,
			append: [],
			snapshot: result.snapshot,
		});
		const again = (await game(store)).snapshot.state;
		expect(again.form).toBe("child-from-the-future");
		expect((again as unknown as { accessory: string }).accessory).toBe(
			"bow-from-the-future",
		);
		expect(again.minute).toBe(30);
	});

	it("lädt Log-Einträge unbekannter Art unverändert", async () => {
		const store = await open();
		const start = fresh();
		const strange = { at: T0 + MINUTE, kind: "dance" } as unknown as LogEntry;
		await store.startGame({ ...start, log: [...start.log, strange] }, null);
		expect((await game(store)).log[1]).toEqual(strange);
	});

	it("meldet Datensätze einer neueren App, statt mit ihnen zu rechnen", async () => {
		const store = await open();
		const start = fresh();
		await store.startGame(
			{
				...start,
				snapshot: { ...start.snapshot, schema: 2 } as unknown as Snapshot,
			},
			null,
		);
		expect(await store.loadGame()).toEqual({ kind: "newer" });

		await store.startGame(
			{ ...start, pet: { ...PET, schema: 2 } as unknown as Pet },
			PET.id,
		);
		expect(await store.loadGame()).toEqual({ kind: "newer" });
	});

	it("öffnet eine Datenbank nicht, die eine neuere App angelegt hat", async () => {
		const newer = await open({ migrations: [...MIGRATIONS, () => {}] });
		await newer.startGame(fresh(), null);
		newer.close();

		expect(await openStore()).toEqual({ ok: false, reason: "newer" });
	});

	it("meldet Daten, die nicht zusammenpassen, und löscht nichts", async () => {
		const store = await open();
		const start = fresh();
		await store.startGame(start, null);
		store.close();

		const raw = await openDB(DB_NAME);
		await raw.delete("snapshot", PET.id);
		raw.close();
		const without = await open();
		expect(await without.loadGame()).toEqual({
			kind: "broken",
			reason: "snapshot-missing",
		});
		without.close();

		// Der Snapshot zählt mehr Einträge, als das Log hat
		const again = await openDB(DB_NAME);
		await again.put("snapshot", { ...start.snapshot, appliedEntries: 9 });
		again.close();
		expect(await (await open()).loadGame()).toEqual({
			kind: "broken",
			reason: "log-too-short",
		});
		expect(await counts()).toEqual({
			pet: 1,
			log: 1,
			snapshot: 1,
			companions: 0,
		});
	});
});

describe("Migrationen", () => {
	/** Beispiel für später: ein Feld dazu, alle vorhandenen Tiere umschreiben. */
	const addNickname: Migration = async (_db, tx) => {
		const pets = tx.objectStore("pet");
		for (const pet of await pets.getAll()) {
			await pets.put({ ...pet, nickname: `${pet.name ?? "Ei"}!` } as Pet);
		}
	};

	it("heben eine ältere Datenbank an und schreiben ihre Daten um", async () => {
		const old = await open();
		await old.startGame(fresh({ ...PET, name: "Mochi" }), null);
		old.close();

		const upgraded = await open({ migrations: [...MIGRATIONS, addNickname] });
		const loaded = await game(upgraded);
		expect(loaded.pet).toEqual({ ...PET, name: "Mochi", nickname: "Mochi!" });
		expect(loaded.log).toEqual(fresh().log);
	});

	it("laufen der Reihe nach, jede nur einmal", async () => {
		const ran: number[] = [];
		const step =
			(n: number): Migration =>
			() =>
				void ran.push(n);
		const three = [...MIGRATIONS, step(2), step(3), step(4)];

		(await open({ migrations: [...MIGRATIONS, step(2)] })).close();
		(await open({ migrations: three })).close();
		(await open({ migrations: three })).close();
		expect(ran).toEqual([2, 3, 4]);
	});

	it("lassen die Daten unberührt, wenn ein Schritt scheitert", async () => {
		const old = await open();
		await old.startGame(fresh(), null);
		old.close();

		const failing: Migration = async (db, tx) => {
			await addNickname(db, tx);
			throw new Error("kaputt");
		};
		expect(await openStore({ migrations: [...MIGRATIONS, failing] })).toEqual({
			ok: false,
			reason: "failed",
		});

		// Die alte App öffnet weiter, nichts ist halb umgeschrieben
		expect(await game(await open())).toEqual(fresh());
	});

	it("melden einen Schritt, der auf etwas anderes als die Datenbank wartet", async () => {
		const waiting: Migration = async (db, tx) => {
			await new Promise((resolve) => setTimeout(resolve, 5));
			await addNickname(db, tx);
		};
		expect(await openStore({ migrations: [...MIGRATIONS, waiting] })).toEqual({
			ok: false,
			reason: "failed",
		});
	});
});

describe("requestPersistence", () => {
	const storage = (persisted: boolean, grants: boolean) => {
		const calls: string[] = [];
		return {
			calls,
			persisted: async () => {
				calls.push("persisted");
				return persisted;
			},
			persist: async () => {
				calls.push("persist");
				return grants;
			},
		};
	};

	it("fragt nicht noch einmal, wenn die Zusage schon da ist", async () => {
		const fake = storage(true, true);
		expect(await requestPersistence(fake)).toBe("granted");
		expect(fake.calls).toEqual(["persisted"]);
	});

	it("meldet Zusage und Absage", async () => {
		expect(await requestPersistence(storage(false, true))).toBe("granted");
		expect(await requestPersistence(storage(false, false))).toBe("denied");
	});

	it("kommt ohne die Schnittstelle und mit Fehlern zurecht", async () => {
		expect(await requestPersistence(undefined)).toBe("unsupported");
		expect(await requestPersistence({})).toBe("unsupported");
		const broken = {
			persisted: async () => false,
			persist: async () => {
				throw new Error("privates Fenster");
			},
		};
		expect(await requestPersistence(broken)).toBe("unsupported");
	});
});
