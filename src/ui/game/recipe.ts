/**
 * Küchenspiel „Rezept“ (M3.23, BO, BP): reine Planung, damit sich der Ablauf prüfen lässt;
 * Zufall kommt als Funktion herein. Ablauf und Bühne: `RecipeField.tsx`.
 *
 * Eine Runde: Mochipo denkt nacheinander an zwei bis vier Zutaten (Gedankenblase). Dann
 * wirft man sie in derselben Reihenfolge in den Topf. Eine falsche Zutat beendet die Runde;
 * ist das Rezept vollständig, kostet Mochipo. Wer gewinnt, bekommt längere Rezepte. Merken
 * statt Schnelligkeit. Ab der Jugend (Katalog des Kerns, `recipe`), zahlt auf „Genießer“ ein,
 * macht nicht satt und ändert das Gewicht nicht.
 */
import { BALANCE, type Balance } from "../../core/balance";
import type { Skill } from "./hide";

/** Die Zutaten, in der Reihenfolge, in der sie vorn stehen; Bild `ing-<id>` aus Blender. */
export const INGREDIENTS = [
	"carrot",
	"mushroom",
	"tomato",
	"broccoli",
] as const;
export type Ingredient = (typeof INGREDIENTS)[number];

/** So viele Zutaten hat ein Rezept bei diesem Können. */
export const recipeLength = (skill: Skill, balance: Balance = BALANCE) =>
	Math.min(INGREDIENTS.length, balance.recipe.length[skill]);

/** Ein Rezept: verschiedene Zutaten in zufälliger Reihenfolge. */
export function planRecipe(
	random: () => number,
	skill: Skill = 0,
	balance: Balance = BALANCE,
): Ingredient[] {
	const left: Ingredient[] = [...INGREDIENTS];
	const recipe: Ingredient[] = [];
	const length = recipeLength(skill, balance);
	while (recipe.length < length && left.length > 0) {
		const index = Math.min(left.length - 1, Math.floor(random() * left.length));
		recipe.push(...left.splice(index, 1));
	}
	return recipe;
}

/**
 * Nach dieser Zutat: weiter (`undefined`), gewonnen oder verloren. `picked`: was schon im
 * Topf ist, in dieser Reihenfolge, ohne die neue.
 */
export function afterPick(
	recipe: readonly Ingredient[],
	picked: readonly Ingredient[],
	next: Ingredient,
): "won" | "lost" | undefined {
	if (recipe[picked.length] !== next) return "lost";
	return picked.length + 1 >= recipe.length ? "won" : undefined;
}

/** Wann Mochipo an welche Zutat denkt, ms nach dem Start, und wann man selbst dran ist. */
export function showTimes(
	recipe: readonly Ingredient[],
	balance: Balance = BALANCE,
): { readonly at: readonly number[]; readonly cookAt: number } {
	const { showMs, gapMs } = balance.recipe;
	const step = showMs + gapMs;
	// Kurz Luft holen, bevor das Rezept beginnt
	const first = 600;
	return {
		at: recipe.map((_, index) => first + index * step),
		cookAt: first + recipe.length * step,
	};
}

/**
 * Wo die Zutaten vorn stehen (Anteil der halben Bühnenbreite), in der Reihenfolge von
 * `INGREDIENTS`: links und rechts, nie vor Mochipo. Platzhalter.
 */
const ROW = [-0.86, -0.58, 0.58, 0.86] as const;
export const ROW_Z = 0.34;

export const ingredientSpot = (ingredient: Ingredient, reach: number) => ({
	x: (ROW[INGREDIENTS.indexOf(ingredient)] ?? 0) * reach,
	z: ROW_Z,
});

/** Der Topf steht links neben Mochipo auf dem Tisch, wo sonst die zweite Schale steht. */
export const POT = { x: -0.36, z: 0.04 } as const;
