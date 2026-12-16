import { describe, expect, it } from "vitest";
import { BALANCE, RULES_VERSION } from "./balance";
import { CATALOG } from "./forms";
import { affectionDays, careMistakes, initialState, tallyOf } from "./state";
import type {
	Catalog,
	Companion,
	LogEntry,
	Pet,
	PetState,
	Snapshot,
} from "./types";

describe("Startzustand", () => {
	it("ist ein gesundes Ei in Minute 0", () => {
		const state = initialState(60, null);
		expect(state).toMatchObject({
			minute: 0,
			livedMinutes: 0,
			utcOffsetMinutes: 60,
			stage: "egg",
			form: "egg",
			growths: [],
			stageEnteredAt: 0,
			poops: 0,
			health: "healthy",
			asleep: false,
			lightOn: true,
			whining: null,
			proudUntil: null,
			vacation: null,
			death: null,
			illness: null,
		});
	});

	it("nimmt die Startwerte aus der Balancing-Konfiguration", () => {
		const state = initialState(0, null);
		expect(state.fullness).toBe(BALANCE.start.fullness);
		expect(state.mood).toBe(BALANCE.start.mood);
		expect(state.discipline).toBe(BALANCE.start.discipline);
		expect(state.weight).toBe(BALANCE.stages.egg.normalWeight);
	});

	it("beginnt mit leeren Zählern", () => {
		const state = initialState(0, null);
		for (const value of Object.values(state.timers)) expect(value).toBe(0);
		for (const value of Object.values(state.style)) expect(value).toBe(0);
		expect(state.tallies).toEqual({});
		expect(state.mistakeDays).toEqual({});
		expect(state.recentSnacks).toEqual([]);
		expect(state.digestion).toEqual([]);
	});

	it("richtet sich nach dem Katalog, nicht nach festen Namen", () => {
		const catalog: Catalog = {
			...CATALOG,
			start: "seed",
			stages: [
				{
					...BALANCE.stages.egg,
					id: "seed",
					next: "egg",
					keepsForm: false,
					normalWeight: 2,
				},
				...CATALOG.stages,
			],
			forms: [
				{ id: "seed-round", stage: "seed", fallback: true },
				...CATALOG.forms,
			],
		};
		const state = initialState(0, null, catalog);
		expect(state.stage).toBe("seed");
		expect(state.form).toBe("seed-round");
		expect(state.weight).toBe(2);
	});

	it("besteht nur aus Daten und übersteht Speichern und Laden", () => {
		const state = initialState(-300, null);
		expect(JSON.parse(JSON.stringify(state))).toEqual(state);
	});
});

describe("Zähler je Stufe", () => {
	const state: PetState = {
		...initialState(60, null),
		tallies: {
			baby: { careMistakes: 1, affectionDays: 1, strokes: 0 },
			child: { careMistakes: 0, affectionDays: 3, strokes: 0 },
			teen: { careMistakes: 2, affectionDays: 6, strokes: 0 },
		},
	};

	it("zählen Pflegefehler je Stufe und gesamt", () => {
		expect(tallyOf(state, "teen").careMistakes).toBe(2);
		expect(careMistakes(state)).toBe(3);
		expect(careMistakes(state, ["child", "teen"])).toBe(2);
	});

	it("zählen Tage mit Zuwendung je Stufe und gesamt", () => {
		expect(affectionDays(state)).toBe(10);
		expect(affectionDays(state, ["teen"])).toBe(6);
	});

	it("liefern für eine Stufe ohne Eintrag lauter Nullen", () => {
		expect(tallyOf(state, "adult")).toEqual({
			careMistakes: 0,
			affectionDays: 0,
			strokes: 0,
		});
		expect(careMistakes(state, ["adult", "elder"])).toBe(0);
		expect(careMistakes(initialState(0, null))).toBe(0);
	});

	it("verwechseln keine Stufe mit eingebauten Namen von Objekten", () => {
		expect(tallyOf(state, "constructor")).toEqual({
			careMistakes: 0,
			affectionDays: 0,
			strokes: 0,
		});
		expect(careMistakes(state, ["constructor", "toString"])).toBe(0);
	});
});

describe("Datensätze", () => {
	it("passen zusammen: Tier, Log, Snapshot mit Regelversion, Erinnerung", () => {
		const pet: Pet = {
			schema: 1,
			id: "6b0f6f0e-6f0b-4c6e-9d57-0d5f0b7b1c11",
			seed: 123456789,
			createdAt: 1_797_000_000_000,
			name: null,
		};
		const log: LogEntry[] = [
			{ at: pet.createdAt, kind: "utc-offset", minutes: 60 },
			{ at: pet.createdAt + 60_000, kind: "visit" },
			{ at: pet.createdAt + 120_000, kind: "meal" },
			{ at: pet.createdAt + 180_000, kind: "play", result: "won" },
			{ at: pet.createdAt + 240_000, kind: "vacation-start" },
			{ at: pet.createdAt + 300_000, kind: "vacation-end" },
		];
		const snapshot: Snapshot = {
			schema: 1,
			rules: RULES_VERSION,
			petId: pet.id,
			state: initialState(60, null),
			appliedEntries: log.length,
		};
		const companion: Companion = {
			schema: 1,
			petId: pet.id,
			name: "Mochi",
			stage: "senior",
			form: "adult-cuddly",
			growths: ["bloom"],
			livedMinutes: 50 * 24 * 60,
			cause: "old-age",
			diedAt: pet.createdAt + 50 * 24 * 60 * 60_000,
		};
		expect(snapshot.rules).toBe(RULES_VERSION);
		expect(snapshot.appliedEntries).toBe(6);
		expect(
			JSON.parse(JSON.stringify({ pet, log, snapshot, companion })),
		).toEqual({ pet, log, snapshot, companion });
	});
});
