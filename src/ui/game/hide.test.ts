import { describe, expect, it } from "vitest";
import { BALANCE } from "../../core/balance";
import {
	bushAt,
	FIRST_ORDER,
	firstSeek,
	guess,
	nextHide,
	planSwaps,
	resultOf,
	swapped,
	swapSeconds,
} from "./hide";
import { nextSkill } from "./rounds";

const dice = (seed: number) => () => {
	seed = (seed * 16807) % 2147483647;
	return (seed - 1) / 2147483646;
};

describe("Welcher Busch gemeint ist", () => {
	const centers = [66, 195, 324];

	it("ist der mit der nächsten Mitte, auch unter dem Knopf des Nachbarn", () => {
		expect(bushAt(2, 240, centers)).toBe(1);
		expect(bushAt(1, 100, centers)).toBe(0);
		expect(bushAt(2, 300, centers)).toBe(2);
	});

	it("bleibt der gedrückte bei der Tastatur und ohne Mitten", () => {
		expect(bushAt(2, undefined, centers)).toBe(2);
		expect(bushAt(1, 10, [undefined, undefined, undefined])).toBe(1);
	});
});

describe("Verstecken", () => {
	const { hides, spots, swaps, toWin } = BALANCE.hideAndSeek;
	const skills = [0, 1, 2] as const;

	it("tauscht immer zwei verschiedene Plätze, nie zweimal hintereinander dieselben", () => {
		for (const skill of skills) {
			const plan = planSwaps(skill, 1, dice(skill + 3));
			expect(plan).toHaveLength(swaps[skill] + 1);
			plan.forEach(([a, b], i) => {
				expect(a).not.toBe(b);
				expect(Math.max(a, b)).toBeLessThan(spots);
				expect([a, b]).not.toEqual(plan[i - 1]);
			});
		}
	});

	it("behält beim Tauschen jeden Busch genau einmal", () => {
		let order = FIRST_ORDER;
		for (const swap of planSwaps(2, 2, dice(11))) {
			const before = order;
			order = swapped(order, swap);
			expect(order[swap[0]]).toBe(before[swap[1]]);
			expect(order[swap[1]]).toBe(before[swap[0]]);
			expect([...order].sort()).toEqual([...FIRST_ORDER]);
		}
	});

	it("führt Mochipo an jeden Platz, nicht nur an einen", () => {
		const ends = new Set<number>();
		for (let seed = 1; seed < 40; seed++)
			ends.add(
				planSwaps(0, 0, dice(seed)).reduce(swapped, FIRST_ORDER).indexOf(1),
			);
		expect(ends.size).toBe(spots);
	});

	it("gibt je Versteck einen Versuch und ist ab zwei gefundenen gewonnen", () => {
		let seek = guess(firstSeek(0), 0);
		expect(seek.found).toEqual([true]);
		seek = guess(nextHide(seek, 1) ?? seek, 2);
		expect(seek.found).toEqual([true, false]);
		const third = nextHide(seek, 2);
		expect(third?.hide).toBe(hides - 1);
		seek = guess(third ?? seek, 2);
		expect(nextHide(seek, 0)).toBeUndefined();
		expect(seek.found.filter(Boolean)).toHaveLength(toWin);
		expect(resultOf(seek)).toBe("won");
		expect(resultOf({ ...seek, found: [true, false, false] })).toBe("lost");
	});

	it("wird mit dem Können schwerer: mehr und schnellere Tausche", () => {
		for (const [a, b] of [
			[0, 1],
			[1, 2],
		] as const) {
			expect(swaps[b]).toBeGreaterThan(swaps[a]);
			expect(swapSeconds(b)).toBeLessThan(swapSeconds(a));
		}
		expect(nextSkill(0, "won")).toBe(1);
		expect(nextSkill(2, "won")).toBe(2);
		expect(nextSkill(1, "lost")).toBe(0);
		expect(nextSkill(0, "lost")).toBe(0);
	});
});
