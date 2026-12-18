import { describe, expect, it } from "vitest";
import { BALANCE, DAY } from "./balance";
import { TRAIT_IDS } from "./forms";
import { initialState } from "./state";
import { isEvening, traitsOf } from "./traits";
import type { PetState, StyleCounters } from "./types";

const state = (
	style: Partial<StyleCounters> = {},
	rest: Partial<PetState> = {},
): PetState => {
	const start = initialState(60, null);
	return { ...start, ...rest, style: { ...start.style, ...style } };
};

describe("Charakterzüge", () => {
	it("sind beim frischen Ei leer – nur frech, weil noch nichts erzogen ist", () => {
		expect(traitsOf(state())).toEqual({
			playful: 0,
			gourmand: 0,
			cuddly: 0,
			obedient: 0,
			cheeky: 1,
			"night-owl": 0,
			round: 0,
		});
	});

	it("nennen genau die Züge, die der Katalog kennt", () => {
		expect(Object.keys(traitsOf(state())).sort()).toEqual(
			[...TRAIT_IDS].sort(),
		);
	});

	it("bleiben immer zwischen 0 und 1", () => {
		const wild = state(
			{
				plays: 500,
				snacks: 500,
				strokes: 500,
				careTotal: 3,
				careEvening: 300,
			},
			{ discipline: 180, livedMinutes: 10 },
		);
		for (const value of Object.values(traitsOf(wild))) {
			expect(value).toBeGreaterThanOrEqual(0);
			expect(value).toBeLessThanOrEqual(1);
		}
	});

	it("messen verspielt an den Spielen je gelebtem Tag", () => {
		const full = BALANCE.traits.playsPerDayForFull;
		expect(
			traitsOf(state({ plays: full }, { livedMinutes: DAY })).playful,
		).toBe(1);
		expect(
			traitsOf(state({ plays: full }, { livedMinutes: 2 * DAY })).playful,
		).toBe(0.5);
		expect(
			traitsOf(state({ plays: 3 * full }, { livedMinutes: 6 * DAY })).playful,
		).toBe(0.5);
	});

	it("zählen den ersten Tag als ganzen Tag", () => {
		const early = state({ plays: 1, strokes: 1 }, { livedMinutes: 30 });
		expect(traitsOf(early).playful).toBe(1 / BALANCE.traits.playsPerDayForFull);
		expect(traitsOf(early).cuddly).toBe(
			1 / BALANCE.traits.strokesPerDayForFull,
		);
	});

	it("messen verschmust am Streicheln je gelebtem Tag", () => {
		const full = BALANCE.traits.strokesPerDayForFull;
		expect(
			traitsOf(state({ strokes: 2 * full }, { livedMinutes: 4 * DAY })).cuddly,
		).toBe(0.5);
	});

	it("messen verfressen am Anteil der Snacks und dämpfen den Anfang", () => {
		// Ein einzelner Snack macht noch nicht verfressen.
		expect(traitsOf(state({ snacks: 1 })).gourmand).toBeLessThan(0.5);
		// Nur Mahlzeiten: gar nicht verfressen.
		expect(traitsOf(state({ meals: 40 })).gourmand).toBe(0);
		// Die Hälfte Snacks: voll verfressen (bis auf die Dämpfung).
		expect(traitsOf(state({ meals: 48, snacks: 52 })).gourmand).toBe(1);
		expect(traitsOf(state({ meals: 60, snacks: 20 })).gourmand).toBeGreaterThan(
			0.4,
		);
		expect(traitsOf(state({ meals: 60, snacks: 20 })).gourmand).toBeLessThan(
			0.5,
		);
	});

	it("leiten brav und frech aus der Erziehung ab", () => {
		for (const discipline of [0, 25, 50, 75, 100]) {
			const traits = traitsOf(state({}, { discipline }));
			expect(traits.obedient).toBe(discipline / 100);
			expect(traits.obedient + traits.cheeky).toBe(1);
		}
	});

	it("messen Nachteule am Anteil der Pflege am Abend", () => {
		const day = traitsOf(state({ careTotal: 90, careEvening: 0 }));
		const mixed = traitsOf(state({ careTotal: 90, careEvening: 30 }));
		const night = traitsOf(state({ careTotal: 90, careEvening: 90 }));
		expect(day["night-owl"]).toBe(0);
		expect(mixed["night-owl"]).toBe(0.3);
		expect(night["night-owl"]).toBe(0.9);
		expect(night["night-owl"]).toBeGreaterThanOrEqual(
			BALANCE.secrets.moonMinNightOwl,
		);
		// Wenige Aktionen am Abend reichen noch nicht.
		expect(
			traitsOf(state({ careTotal: 5, careEvening: 5 }))["night-owl"],
		).toBeLessThan(BALANCE.secrets.moonMinNightOwl);
	});

	it("werden bei unsinnigen Zahlen 0 statt unbrauchbar", () => {
		const broken = {
			...BALANCE,
			traits: { ...BALANCE.traits, playsPerDayForFull: 0, priorFeedings: 0 },
		};
		const traits = traitsOf(state({ plays: 0 }), broken);
		expect(traits.playful).toBe(0);
		expect(traits.gourmand).toBe(0);
	});

	it("rechnen mit anderen Zahlen, wenn man sie hereingibt", () => {
		const eager = {
			...BALANCE,
			traits: { ...BALANCE.traits, playsPerDayForFull: 2 },
		};
		expect(traitsOf(state({ plays: 1 }), eager).playful).toBe(0.5);
	});
});

describe("Abend", () => {
	it("reicht von 18 Uhr über Mitternacht bis 4 Uhr", () => {
		expect(isEvening(17 * 60 + 59)).toBe(false);
		expect(isEvening(18 * 60)).toBe(true);
		expect(isEvening(23 * 60 + 59)).toBe(true);
		expect(isEvening(0)).toBe(true);
		expect(isEvening(3 * 60 + 59)).toBe(true);
		expect(isEvening(4 * 60)).toBe(false);
		expect(isEvening(12 * 60)).toBe(false);
	});

	it("kommt auch mit einem Fenster ohne Mitternacht zurecht", () => {
		const early = {
			...BALANCE,
			traits: { ...BALANCE.traits, eveningFrom: 17 * 60, eveningTo: 22 * 60 },
		};
		expect(isEvening(16 * 60, early)).toBe(false);
		expect(isEvening(17 * 60, early)).toBe(true);
		expect(isEvening(22 * 60, early)).toBe(false);
		expect(isEvening(1 * 60, early)).toBe(false);
	});
});
