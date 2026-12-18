import { describe, expect, it } from "vitest";
import { BALANCE } from "../../core/balance";
import {
	afterPick,
	INGREDIENTS,
	ingredientSpot,
	planRecipe,
	recipeLength,
	showTimes,
} from "./recipe";

/** Zufall, der der Reihe nach diese Werte liefert. */
const sequence = (...values: number[]) => {
	let index = 0;
	return () => values[index++ % values.length] ?? 0;
};

describe("Küchenspiel „Rezept“ (M3.23)", () => {
	it("wird länger, wer gewinnt: zwei, drei, vier Zutaten", () => {
		expect([0, 1, 2].map((skill) => recipeLength(skill as 0 | 1 | 2))).toEqual(
			BALANCE.recipe.length,
		);
	});

	it("plant verschiedene Zutaten in zufälliger Reihenfolge", () => {
		const recipe = planRecipe(sequence(0.99, 0, 0.5), 2);
		expect(recipe).toHaveLength(4);
		expect(new Set(recipe).size).toBe(4);
		expect(recipe[0]).toBe(INGREDIENTS[3]);
		expect(recipe[1]).toBe(INGREDIENTS[0]);
		for (let i = 0; i < 50; i++) {
			const random = planRecipe(Math.random, 1);
			expect(random).toHaveLength(3);
			expect(new Set(random).size).toBe(3);
		}
	});

	it("gewinnt in der richtigen Reihenfolge, eine falsche Zutat verliert", () => {
		const recipe = ["tomato", "carrot", "broccoli"] as const;
		expect(afterPick(recipe, [], "tomato")).toBeUndefined();
		expect(afterPick(recipe, ["tomato"], "carrot")).toBeUndefined();
		expect(afterPick(recipe, ["tomato", "carrot"], "broccoli")).toBe("won");
		expect(afterPick(recipe, [], "carrot")).toBe("lost");
		expect(afterPick(recipe, ["tomato"], "mushroom")).toBe("lost");
	});

	it("zeigt jede Zutat nacheinander, dann ist man dran", () => {
		const { at, cookAt } = showTimes(["tomato", "carrot"]);
		const { showMs, gapMs } = BALANCE.recipe;
		expect(at).toHaveLength(2);
		expect((at[1] ?? 0) - (at[0] ?? 0)).toBe(showMs + gapMs);
		expect(cookAt).toBeGreaterThan((at[1] ?? 0) + showMs);
	});

	it("stellt die Zutaten links und rechts auf, nie vor Mochipo", () => {
		const spots = INGREDIENTS.map((ingredient) =>
			ingredientSpot(ingredient, 1),
		);
		expect(new Set(spots.map((spot) => spot.x)).size).toBe(INGREDIENTS.length);
		for (const spot of spots) expect(Math.abs(spot.x)).toBeGreaterThan(0.5);
	});
});
