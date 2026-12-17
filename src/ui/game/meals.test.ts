import { describe, expect, it } from "vitest";
import { favoriteOf, MEALS, mealOf } from "./meals";

describe("Füttern mit Abwechslung (M2.15 f)", () => {
	it("stellt nach jeder Mahlzeit ein anderes Essen bereit, im Kreis", () => {
		expect([0, 1, 2, 3].map(mealOf)).toEqual([
			"meal",
			"meal-soup",
			"meal-fruit",
			"meal",
		]);
	});

	it("gibt jedem Mochipo ein festes Lieblingsessen, verteilt über alle", () => {
		expect(favoriteOf(42)).toBe(favoriteOf(42));
		const all = new Set(
			Array.from({ length: 30 }, (_, seed) => favoriteOf(seed)),
		);
		expect(all.size).toBe(MEALS.length);
	});
});
