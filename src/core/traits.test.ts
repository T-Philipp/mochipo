import { describe, expect, it } from "vitest";
import { BALANCE } from "./balance";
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
	const { prior, shareForFull } = BALANCE.likes;

	it("sind beim frischen Ei leer – nur frech, weil noch nichts erzogen ist", () => {
		expect(traitsOf(state())).toEqual({
			nimble: 0,
			curious: 0,
			waterbaby: 0,
			diligent: 0,
			cuddly: 0,
			gourmet: 0,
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
			{ careTotal: 3, careEvening: 300 },
			{
				discipline: 180,
				livedMinutes: 10,
				likes: { nimble: 500, cuddly: 500, gourmet: -3 },
			},
		);
		for (const value of Object.values(traitsOf(wild))) {
			expect(value).toBeGreaterThanOrEqual(0);
			expect(value).toBeLessThanOrEqual(1);
		}
	});

	it("messen Vorlieben am Anteil, nicht an der Menge", () => {
		// Viel und wenig gespielt, aber derselbe Geschmack: dieselben Züge (bis auf die Dämpfung)
		const taste = (scale: number) =>
			traitsOf(
				state(
					{},
					{
						likes: {
							nimble: 3 * scale,
							curious: 2 * scale,
							cuddly: 3 * scale,
							waterbaby: 2 * scale,
						},
					},
				),
			);
		const few = taste(40);
		const many = taste(1000);
		expect(many.nimble).toBeCloseTo(0.3 / shareForFull, 2);
		expect(few.nimble).toBeCloseTo(many.nimble, 1);
		expect(few.curious / few.nimble).toBeCloseTo(many.curious / many.nimble, 5);
	});

	it("rechnen den Anteil mit der Dämpfung, solange wenig geschah", () => {
		const one = traitsOf(state({}, { likes: { waterbaby: 1 } }));
		expect(one.waterbaby).toBeCloseTo(1 / (1 + prior) / shareForFull);
		expect(one.waterbaby).toBeLessThan(1);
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
			likes: { ...BALANCE.likes, prior: 0, shareForFull: 0 },
		};
		const traits = traitsOf(state(), undefined, broken);
		expect(traits.nimble).toBe(0);
		expect(traits.gourmet).toBe(0);
	});

	it("rechnen mit anderen Zahlen, wenn man sie hereingibt", () => {
		const eager = {
			...BALANCE,
			likes: { ...BALANCE.likes, prior: 0, shareForFull: 0.5 },
		};
		const half = state({}, { likes: { nimble: 1, cuddly: 3 } });
		expect(traitsOf(half, undefined, eager).nimble).toBe(0.5);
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
