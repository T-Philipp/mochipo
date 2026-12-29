import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import { openDB } from "idb";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DB_NAME } from "../../store/schema";
import { type OpenResult, openStore } from "../../store/store";
import { skillOf } from "./rounds";
import {
	createSession,
	IDLE_SAVE_MS,
	RETRY_SAVE_MS,
	type Session,
} from "./session";
import { daysToLearnAt } from "./tricks";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const T0 = Date.UTC(2026, 11, 17, 9, 0);
const DAY_MS = 24 * HOUR;

let now = T0;
let reloads = 0;
let ids = 0;

beforeEach(() => {
	globalThis.indexedDB = new IDBFactory();
	now = T0;
	reloads = 0;
	ids = 0;
});

function start(
	open: () => Promise<OpenResult> = () => openStore({ name: DB_NAME }),
): Session {
	return createSession({
		open,
		now: () => now,
		offsetAt: () => 60,
		seed: () => 4242,
		newId: () => `pet-${++ids}`,
		reload: () => {
			reloads++;
		},
		pause: async () => {},
	});
}

/** Ein Speicher, dessen Verbindung beim ersten Öffnen nach Belieben ausfällt. */
function flaky(
	fails: (method: "startGame" | "saveProgress" | "endGame") => boolean,
) {
	return async (): Promise<OpenResult> => {
		const opened = await openStore({ name: DB_NAME });
		if (!opened.ok) return opened;
		const { store } = opened;
		const lost = () => Promise.reject(new Error("Connection lost"));
		return {
			ok: true,
			store: {
				...store,
				startGame: (...args) =>
					fails("startGame") ? lost() : store.startGame(...args),
				saveProgress: (...args) =>
					fails("saveProgress") ? lost() : store.saveProgress(...args),
				endGame: (...args) =>
					fails("endGame") ? lost() : store.endGame(...args),
			},
		};
	};
}
/** Ein Speicher, dessen Verbindung `cut` beendet; neu geöffnet geht er wieder. */
function cuttable() {
	let cut = () => {};
	return {
		cut: () => cut(),
		open: async (): Promise<OpenResult> => {
			const opened = await openStore({ name: DB_NAME });
			if (opened.ok) cut = opened.store.close;
			return opened;
		},
	};
}
const failed = async (): Promise<OpenResult> => ({
	ok: false,
	reason: "failed",
});

/** Wartet, bis alles gespeichert ist. */
async function settled(session: Session) {
	await session.ready;
	await session.persist();
}

/** Bringt ein frisches Ei zum Schlüpfen: Antippen hilft, die Zeit tut den Rest. */
async function hatched(session: Session) {
	await session.ready;
	for (let i = 0; i < 400 && session.state.value?.stage === "egg"; i++) {
		now += 5 * MINUTE;
		session.write({ kind: "stroke" });
	}
	expect(session.state.value?.stage).toBe("baby");
}

describe("Spielsitzung", () => {
	it("legt beim ersten Öffnen ein Ei und speichert es", async () => {
		const session = start();
		await settled(session);
		expect(session.phase.value).toBe("ready");
		expect(session.state.value?.stage).toBe("egg");
		expect(session.pet.value?.id).toBe("pet-1");

		// Beim nächsten Öffnen ist dasselbe Ei da, kein neues
		const again = start();
		await again.ready;
		expect(again.pet.value?.id).toBe("pet-1");
		expect(ids).toBe(1);
	});

	it("merkt sich, was zu sehen war: zuerst das Ei, dann was die Regie meldet", async () => {
		const session = start();
		await settled(session);
		const egg = { form: "egg", stage: "egg", growths: [] };
		expect(session.pet.value?.shown).toEqual(egg);

		// Schlüpft es, ohne dass jemand hinsieht, bleibt „gesehen“ beim Ei
		await hatched(session);
		await settled(session);
		const closed = start();
		await closed.ready;
		expect(closed.state.value?.form).toBe("baby");
		expect(closed.pet.value?.shown).toEqual(egg);

		// Hat die Regie das Schlüpfen gezeigt, gilt das Baby als gesehen – auch nach dem Neuladen
		closed.markShown({ form: "baby", stage: "baby", growths: [] });
		await settled(closed);
		const again = start();
		await again.ready;
		expect(again.pet.value?.shown).toEqual({
			form: "baby",
			stage: "baby",
			growths: [],
		});
		expect(again.state.value).toEqual(closed.state.value);
	});

	it("vermerkt einen Besuch, solange jemand hinsieht, alle zwei Minuten", async () => {
		const session = start();
		await settled(session);
		const visits = async () => {
			const raw = await openDB(DB_NAME);
			const log = await raw.getAll("log");
			raw.close();
			return log.filter((record) => record.entry.kind === "visit").length;
		};
		session.refresh(true);
		await settled(session);
		expect(await visits()).toBe(1);
		// Eine Minute später noch kein neuer, nach zwei Minuten schon
		now += MINUTE;
		session.refresh(true);
		await settled(session);
		expect(await visits()).toBe(1);
		now += MINUTE;
		session.refresh(true);
		await settled(session);
		expect(await visits()).toBe(2);
		// Wer nicht hinsieht, ist nicht da
		now += 10 * MINUTE;
		session.refresh(false);
		await settled(session);
		expect(await visits()).toBe(2);
		expect(session.state.value?.presentUntil).toBeGreaterThan(0);
	});

	it("merkt sich die Fundstücke beim Mochipo, jedes nur einmal", async () => {
		const session = start();
		await settled(session);
		session.addFind("find-shell");
		session.addFind("find-shell");
		session.addFind("find-star");
		await settled(session);
		const again = start();
		await again.ready;
		expect(again.pet.value?.finds).toEqual(["find-shell", "find-star"]);
	});

	it("zählt eine Übung je Tag am Ort und merkt sich gelernte Kunststücke", async () => {
		const session = start();
		await settled(session);
		expect(session.practise("roll")).toBe("counted");
		expect(session.practise("roll")).toBeUndefined();
		now += DAY_MS;
		session.refresh(true);
		// Wie viele Tage es braucht, hängt an der Erziehung
		const need = daysToLearnAt(session.state.value?.discipline ?? 0);
		for (let day = 2; day < need; day++) {
			expect(session.practise("roll")).toBe("counted");
			now += DAY_MS;
			session.refresh(true);
		}
		expect(session.practise("roll")).toBe("learned");
		await settled(session);
		const again = start();
		await again.ready;
		expect(again.pet.value?.tricks?.roll).toMatchObject({
			days: need,
			learned: true,
		});
	});

	it("merkt sich den Rekord in „Blüten fangen“ beim Mochipo, nur wenn er steigt", async () => {
		const session = start();
		await settled(session);
		expect(session.pet.value?.bestBlossoms).toBeUndefined();
		session.noteBlossoms(0);
		expect(session.pet.value?.bestBlossoms).toBe(0);
		session.noteBlossoms(6);
		session.noteBlossoms(4);
		await settled(session);
		const again = start();
		await again.ready;
		expect(again.pet.value?.bestBlossoms).toBe(6);
	});

	it("merkt sich die Stufe des Könnens je Spiel über das Neuladen hinweg", async () => {
		const session = start();
		await settled(session);
		expect(skillOf(session.pet.value, "hide")).toBe(0);
		session.noteSkill("hide", 1);
		session.noteSkill("blossoms", 2);
		session.noteSkill("hide", 2);
		await settled(session);
		const again = start();
		await again.ready;
		expect(skillOf(again.pet.value, "hide")).toBe(2);
		expect(skillOf(again.pet.value, "blossoms")).toBe(2);
		expect(skillOf(again.pet.value, "bubbles")).toBe(0);
	});

	it("verbindet nach einem gescheiterten Speichern gleich neu und verliert nichts", async () => {
		let failures = 0;
		const session = start(flaky(() => failures-- > 0));
		await settled(session);
		failures = 1;
		session.addFind("find-shell");
		await settled(session);
		expect(session.phase.value).toBe("ready");
		const again = start();
		await again.ready;
		expect(again.pet.value?.finds).toEqual(["find-shell"]);
		expect(reloads).toBe(0);
	});

	it("versucht es weiter, solange das Speichern nicht klappt, und holt alles nach", async () => {
		let down = false;
		const session = start(flaky(() => down));
		await settled(session);
		expect(session.mayReload()).toBe(true);
		down = true;
		now += MINUTE;
		session.write({ kind: "stroke" });
		await session.persist();
		expect(session.phase.value).toBe("unsaved");
		// Jetzt neu zu laden, würfe das Ungespeicherte weg
		expect(session.mayReload()).toBe(false);
		now += MINUTE;
		session.write({ kind: "stroke" });
		down = false;
		now += RETRY_SAVE_MS;
		session.refresh(true);
		await settled(session);
		expect(session.phase.value).toBe("ready");
		const again = start();
		await again.ready;
		expect(again.state.value).toEqual(session.state.value);
		expect(reloads).toBe(0);
	});

	it("zählt nichts doppelt, wenn ein vermeintlich gescheitertes Schreiben doch ankam", async () => {
		let arrives = false;
		const session = start(async () => {
			const opened = await openStore({ name: DB_NAME });
			if (!opened.ok) return opened;
			const { store } = opened;
			return {
				ok: true,
				store: {
					...store,
					saveProgress: async (progress) => {
						const saved = await store.saveProgress(progress);
						if (!arrives) return saved;
						arrives = false;
						throw new Error("Connection lost");
					},
				},
			};
		});
		await settled(session);
		arrives = true;
		now += MINUTE;
		session.write({ kind: "stroke" });
		await settled(session);
		expect(session.phase.value).toBe("ready");
		expect(reloads).toBe(0);
		const opened = await openStore({ name: DB_NAME });
		const loaded = opened.ok ? await opened.store.loadGame() : undefined;
		const log = loaded?.kind === "game" ? loaded.game.log : [];
		expect(log.filter((entry) => entry.kind === "stroke")).toHaveLength(1);
	});

	it("legt ein Spiel neu ab, wenn der Browser den Speicher geleert hat", async () => {
		const session = start();
		await hatched(session);
		await session.persist();
		globalThis.indexedDB = new IDBFactory();
		session.connectionLost();
		await session.persist();
		expect(session.phase.value).toBe("ready");
		const again = start();
		await again.ready;
		expect(again.pet.value?.id).toBe(session.pet.value?.id);
		expect(again.state.value?.stage).toBe("baby");
	});

	it("überschreibt beim Neuverbinden nie, was ein anderes Fenster geschrieben hat", async () => {
		const one = start();
		await settled(one);
		const two = start();
		await two.ready;
		now += MINUTE;
		one.write({ kind: "stroke" });
		await one.persist();
		two.connectionLost();
		await two.persist();
		expect(reloads).toBe(1);
	});

	it("lädt nicht neu, solange etwas noch nicht gespeichert ist, auch vor einem bemerkten Ausfall", async () => {
		const { open, cut } = cuttable();
		const session = start(open);
		await settled(session);
		expect(session.mayReload()).toBe(true);
		cut();
		now += MINUTE;
		session.write({ kind: "stroke" });
		expect(session.phase.value).toBe("ready");
		expect(session.mayReload()).toBe(false);
		await session.persist();
		expect(session.mayReload()).toBe(true);
	});

	it("trägt Einstellungen und gesehene Formen nach, wenn die Verbindung weg war", async () => {
		const { open, cut } = cuttable();
		const session = start(open);
		await hatched(session);
		await settled(session);
		cut();
		await session.saveSettings({ sound: false });
		await session.saveSettings({ volume: 0.2 });
		session.markShown({ form: "baby", stage: "baby", growths: [] });
		session.refresh(true);
		await session.leave();
		expect(session.mayReload()).toBe(true);
		const again = start();
		expect(await again.settings()).toMatchObject({ sound: false, volume: 0.2 });
		expect((await again.memories()).seen).toEqual(
			expect.arrayContaining(["egg", "baby"]),
		);
	});

	it("zeigt die Erinnerungen auch nach einer verlorenen Verbindung", async () => {
		const { open, cut } = cuttable();
		const session = start(open);
		await settled(session);
		cut();
		expect((await session.memories()).seen).toEqual(["egg"]);
	});

	it("holt ein verabschiedetes Mochipo beim Neuverbinden nicht zurück", async () => {
		const session = start();
		await settled(session);
		const opened = await openStore({ name: DB_NAME });
		if (!opened.ok) throw new Error("kein Speicher");
		const loaded = await opened.store.loadGame();
		if (loaded.kind !== "game") throw new Error("kein Spiel");
		// Ein anderes Fenster hat verabschiedet, sein neues Ei liegt noch nicht
		await opened.store.endGame(
			{
				schema: 1,
				petId: "pet-1",
				name: null,
				stage: "baby",
				form: "baby",
				growths: [],
				livedMinutes: 60,
				cause: "hunger",
				diedAt: now,
			},
			loaded.game.log.length,
		);
		session.connectionLost();
		await session.persist();
		expect(reloads).toBe(1);
		expect((await opened.store.loadGame()).kind).toBe("none");
		opened.store.close();
	});

	it("versucht es auch weiter, wenn die Uhr zurückgestellt wurde", async () => {
		let down = false;
		const session = start(flaky(() => down));
		await settled(session);
		down = true;
		await session.persist();
		expect(session.phase.value).toBe("unsaved");
		down = false;
		now -= HOUR;
		session.refresh(false);
		// Nur warten, was der Takt selbst angestoßen hat
		await vi.waitFor(() => expect(session.phase.value).toBe("ready"));
	});

	it("staut kein Speichern an, solange der Speicher nicht antwortet", async () => {
		let release = () => {};
		let calls = 0;
		const session = start(async () => {
			const opened = await openStore({ name: DB_NAME });
			if (!opened.ok) return opened;
			const { store } = opened;
			return {
				ok: true,
				store: {
					...store,
					saveProgress: async (progress) => {
						calls++;
						if (calls === 1)
							await new Promise<void>((done) => {
								release = done;
							});
						return store.saveProgress(progress);
					},
				},
			};
		});
		await session.ready;
		const first = session.persist();
		await vi.waitFor(() => expect(calls).toBe(1));
		for (let i = 0; i < 20; i++) {
			now += 1_000;
			session.write({ kind: "stroke" });
		}
		const last = session.persist();
		release();
		await Promise.all([first, last]);
		expect(calls).toBe(2);
		expect(session.mayReload()).toBe(true);
	});

	it("legt das erste Ei nach, wenn es sich zuerst nicht speichern ließ", async () => {
		let failures = 1;
		const session = start(
			flaky((method) => method === "startGame" && failures-- > 0),
		);
		await session.ready;
		expect(session.phase.value).toBe("unsaved");
		await session.persist();
		expect(session.phase.value).toBe("ready");
		const again = start();
		await again.ready;
		expect(again.pet.value?.id).toBe(session.pet.value?.id);
	});

	it("merkt sich die Einstellungen, ohne Speicher gelten die Vorgaben", async () => {
		const session = start();
		const defaults = {
			sound: true,
			volume: 1,
			vibration: true,
			installHinted: false,
		};
		expect(await session.settings()).toEqual(defaults);
		await session.saveSettings({ sound: false, volume: 0.4 });
		const again = start();
		expect(await again.settings()).toEqual({
			...defaults,
			sound: false,
			volume: 0.4,
		});

		const without = start(failed);
		expect(await without.settings()).toEqual(defaults);
		await without.saveSettings({ sound: false });
	});

	it("merkt sich, wann der Spieler zuletzt hingesehen hat", async () => {
		const session = start();
		await settled(session);
		// Ein frisches Ei: noch nie weggesehen, also keine Begrüßung
		expect(session.pet.value?.seen).toBeUndefined();
		now += 3 * HOUR;
		await session.leave();
		expect(session.pet.value?.seen).toEqual({ at: now, asleep: false });

		now += 5 * HOUR;
		const again = start();
		await again.ready;
		expect(again.pet.value?.seen).toEqual({ at: T0 + 3 * HOUR, asleep: false });
	});

	it("schreibt „zuletzt gesehen“ mit, solange der Spieler hinsieht, auch ohne Wegsehen", async () => {
		const session = start();
		await hatched(session);
		session.leave();
		await settled(session);
		const left = session.pet.value?.seen?.at;
		// Zurück nach drei Stunden: Das erste Rechnen lässt den alten Wert für die Begrüßung stehen
		now += 3 * HOUR;
		session.refresh(true);
		expect(session.pet.value?.seen?.at).toBe(left);
		// Danach wird mitgeschrieben und mit dem nächsten Speichern festgehalten
		now += 2 * MINUTE;
		session.refresh(true);
		now += IDLE_SAVE_MS;
		session.refresh(true);
		await settled(session);
		const watched = now;
		// Hart geschlossen, ohne Wegsehen: Das nächste Öffnen kennt fast die echte Zeit
		now += 5 * HOUR;
		const again = start();
		await again.ready;
		const seen = again.pet.value?.seen?.at ?? 0;
		expect(watched - seen).toBeLessThanOrEqual(IDLE_SAVE_MS);
		expect(seen).toBeGreaterThan(left ?? 0);
	});

	it("schreibt „zuletzt gesehen“ nicht mit, solange niemand hinsieht", async () => {
		const session = start();
		await hatched(session);
		session.leave();
		await settled(session);
		const left = session.pet.value?.seen?.at;
		for (let i = 0; i < 5; i++) {
			now += IDLE_SAVE_MS;
			session.refresh(false);
		}
		await settled(session);
		const again = start();
		await again.ready;
		expect(again.pet.value?.seen?.at).toBe(left);
	});

	it("schreibt jede Aktion ins Log und rechnet nach dem Neuladen gleich weiter", async () => {
		const session = start();
		await hatched(session);
		now += 2 * HOUR;
		expect(session.write({ kind: "meal" })).toBeUndefined();
		expect(session.write({ kind: "medicine" })).toBe("not-sick");
		await settled(session);
		const before = session.state.value;

		const again = start();
		await again.ready;
		expect(again.state.value).toEqual(before);
	});

	it("rechnet nach einer langen Pause aus dem Log nach", async () => {
		const session = start();
		await hatched(session);
		await settled(session);
		now += 3 * HOUR;
		const again = start();
		await again.ready;
		session.refresh(false);
		expect(again.state.value).toEqual(session.state.value);
		expect(again.state.value?.fullness).toBeLessThan(4);
	});

	it("speichert ohne neue Einträge nur selten", async () => {
		const session = start();
		await settled(session);
		const writes = async () => {
			const db = await openDB(DB_NAME);
			const snapshot = await db.get("snapshot", "pet-1");
			db.close();
			return snapshot.state.minute as number;
		};
		now += 10 * MINUTE;
		session.refresh(false);
		await session.persist();
		const first = await writes();
		now += 40_000;
		session.refresh(false);
		await new Promise((resolve) => setTimeout(resolve, 0));
		// Noch keine Minute ohne Speichern vergangen: Der gespeicherte Snapshot bleibt
		expect(await writes()).toBe(first);
		now += IDLE_SAVE_MS;
		session.refresh(false);
		await new Promise((resolve) => setTimeout(resolve, 20));
		expect(await writes()).toBeGreaterThan(first);
	});

	it("meldet ein Quengeln erst als gesehen, wenn jemand hinsieht", async () => {
		const session = start();
		await hatched(session);
		// Bis Mochipo quengelt: satt und froh halten, damit es keinen Grund hat
		for (let i = 0; i < 2000; i++) {
			now += 10 * MINUTE;
			session.refresh(false);
			const state = session.state.value;
			// Sofort aufhören, sonst sähe die Mahlzeit das Quengeln (wer füttert, ist da)
			if (state?.whining) break;
			if (state && !state.asleep && state.fullness < 3)
				session.write({ kind: "meal" });
		}
		const whining = session.state.value?.whining;
		expect(whining?.seenAt).toBeNull();
		session.refresh(true);
		expect(session.state.value?.whining?.seenAt).not.toBeNull();
	});

	it("versucht beim Start mehrmals zu öffnen und findet das Mochipo wieder", async () => {
		const before = start();
		await hatched(before);
		await before.persist();
		let failures = 2;
		const session = start(() =>
			failures-- > 0 ? failed() : openStore({ name: DB_NAME }),
		);
		await session.ready;
		expect(session.phase.value).toBe("ready");
		expect(session.pet.value?.id).toBe(before.pet.value?.id);
	});

	it("versucht es noch einmal, wenn die App beim Öffnen eingefroren war", async () => {
		const before = start();
		await settled(before);
		const real = Date.now;
		let tries = 0;
		const session = start(() => {
			if (++tries > 1) return openStore({ name: DB_NAME });
			// Beim ersten Versuch vergeht eine Stunde im Hintergrund
			vi.spyOn(Date, "now").mockImplementation(() => real() + HOUR);
			return failed();
		});
		await session.ready;
		vi.restoreAllMocks();
		expect(session.phase.value).toBe("ready");
	});

	it("darf nach dem Wegsehen neu laden, wenn alles gespeichert ist", async () => {
		const session = start();
		await hatched(session);
		session.refresh(true);
		now += MINUTE;
		session.refresh(true);
		await session.leave();
		expect(session.mayReload()).toBe(true);
	});

	it("legt kein neues Ei, wenn sich der Speicher nicht öffnen lässt", async () => {
		const before = start();
		await hatched(before);
		await before.persist();
		const session = start(failed);
		await session.ready;
		expect(session.phase.value).toBe("unreachable");
		expect(session.pet.value).toBeUndefined();
		// Der Takt der Oberfläche darf dabei nichts anstellen
		session.refresh(true);
		await session.leave();
		session.tryAgain();
		expect(reloads).toBe(1);
		const again = start();
		await again.ready;
		expect(again.pet.value?.id).toBe(before.pet.value?.id);
	});

	it("spielt nur auf Wunsch ohne Speicher", async () => {
		const session = start(failed);
		await session.ready;
		await session.playUnstored();
		expect(session.phase.value).toBe("unstored");
		expect(session.mayReload()).toBe(false);
		expect(session.state.value?.stage).toBe("egg");
		await hatched(session);
	});

	it("lädt neu, wenn die Daten von einer neueren App stammen", async () => {
		const session = start(async () => ({ ok: false, reason: "newer" }));
		await session.ready;
		expect(reloads).toBe(1);
		expect(session.state.value).toBeUndefined();
	});

	it("lädt neu, wenn ein anderes Fenster weiter ist", async () => {
		const one = start();
		await settled(one);
		const two = start();
		await two.ready;
		now += MINUTE;
		one.write({ kind: "stroke" });
		await one.persist();
		two.write({ kind: "stroke" });
		await two.persist();
		expect(reloads).toBe(1);
	});

	it("spielt kaputte Daten nicht und löscht nichts", async () => {
		const session = start();
		await settled(session);
		const raw = await openDB(DB_NAME);
		await raw.delete("snapshot", "pet-1");
		raw.close();

		const again = start();
		await again.ready;
		expect(again.phase.value).toBe("broken");
		expect(again.state.value).toBeUndefined();
		const check = await openDB(DB_NAME);
		expect(await check.count("pet")).toBe(1);
		check.close();
	});

	it("fängt nach einem unlesbaren Stand nur auf Wunsch neu an, Erinnerungen bleiben", async () => {
		const session = start();
		await settled(session);
		await session.saveSettings({ volume: 0.3 });
		const raw = await openDB(DB_NAME);
		await raw.put("companions", {
			schema: 1,
			petId: "alt",
			name: null,
			stage: "adult",
			form: "adult-balanced",
			growths: [],
			livedMinutes: 60_000,
			cause: "old-age",
			diedAt: T0 - DAY_MS,
		});
		await raw.delete("snapshot", "pet-1");
		raw.close();

		const broken = start();
		await broken.ready;
		expect(broken.phase.value).toBe("broken");

		await broken.startOver();
		await settled(broken);
		expect(broken.phase.value).toBe("ready");
		expect(broken.pet.value?.id).toBe("pet-2");
		expect(broken.state.value?.stage).toBe("egg");
		expect((await broken.memories()).companions.map((c) => c.petId)).toEqual([
			"alt",
		]);
		expect((await broken.settings()).volume).toBe(0.3);

		// Beim nächsten Öffnen ist das neue Ei da
		const again = start();
		await again.ready;
		expect(again.phase.value).toBe("ready");
		expect(again.pet.value?.id).toBe("pet-2");
	});

	it("lädt neu, wenn bei unlesbarem Stand die Verbindung weg ist", async () => {
		const session = start();
		await settled(session);
		const raw = await openDB(DB_NAME);
		await raw.delete("snapshot", "pet-1");
		raw.close();
		const { open, cut } = cuttable();
		const pressed = start(open);
		await pressed.ready;
		cut();
		await pressed.startOver();
		expect(reloads).toBe(1);
		const told = start();
		await told.ready;
		told.connectionLost();
		expect(reloads).toBe(2);
	});

	it("fängt nur bei unlesbarem Stand neu an", async () => {
		const session = start();
		await settled(session);
		await session.startOver();
		expect(session.pet.value?.id).toBe("pet-1");
	});

	it("legt nach dem Abschied ein neues Ei und behält die Erinnerung", async () => {
		const session = start();
		await hatched(session);
		// Ganz ohne Pflege verhungert das Baby nach rund zwei Tagen
		for (let i = 0; i < 30 && !session.state.value?.death; i++) {
			now += 6 * HOUR;
			session.refresh(false);
		}
		const death = session.state.value?.death;
		expect(death?.cause).toBe("hunger");
		await session.newEgg();
		await settled(session);
		expect(session.pet.value?.id).toBe("pet-2");
		expect(session.state.value?.stage).toBe("egg");

		const store = await openStore({ name: DB_NAME });
		if (!store.ok) throw new Error("kein Speicher");
		const [companion] = await store.store.companions();
		expect(companion).toMatchObject({ petId: "pet-1", cause: "hunger" });
		expect(companion?.diedAt).toBeLessThanOrEqual(now);
		expect(await store.store.loadGame()).toMatchObject({
			kind: "game",
			game: { pet: { id: "pet-2" } },
		});
		store.store.close();
	});

	it("behält den Abschied, wenn er sich nicht speichern lässt, und holt ihn nach", async () => {
		let down = false;
		const session = start(flaky((method) => method === "endGame" && down));
		await hatched(session);
		for (let i = 0; i < 30 && !session.state.value?.death; i++) {
			now += 6 * HOUR;
			session.refresh(false);
		}
		down = true;
		await session.newEgg();
		expect(session.pet.value?.id).toBe("pet-1");
		expect(session.phase.value).toBe("unsaved");
		down = false;
		// Zweimal getippt: trotzdem nur ein neues Ei
		await Promise.all([session.newEgg(), session.newEgg()]);
		expect(session.pet.value?.id).toBe("pet-2");
		expect((await session.memories()).companions).toHaveLength(1);
		expect(ids).toBe(2);
		expect(reloads).toBe(0);
	});

	it("schaltet eine Form erst frei, wenn ihr Moment gespielt ist", async () => {
		const session = start();
		await hatched(session);
		await settled(session);
		const unlocked = async () => {
			const store = await openStore({ name: DB_NAME });
			if (!store.ok) throw new Error("kein Speicher");
			const forms = (await store.store.unlocks()).map((unlock) => unlock.form);
			store.store.close();
			return forms;
		};
		// Geschlüpft im Kern, aber noch nicht gezeigt (etwa offline): nur das Ei
		expect(await unlocked()).toEqual(["egg"]);

		session.markShown({ form: "baby", stage: "baby", growths: [] });
		session.refresh(true);
		await settled(session);
		expect(await unlocked()).toEqual(expect.arrayContaining(["egg", "baby"]));
	});
});
