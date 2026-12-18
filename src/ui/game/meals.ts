/**
 * Füttern mit Abwechslung und Vorliebe (M2.15 f, Philipp 2026-12-17): In der Küche steht
 * nach jeder Mahlzeit ein anderes Essen bereit; jedes Mochipo hat ein Lieblingsessen, das
 * es bei der Geburt mitbekommt. Isst es das, freut es sich. Für den Kern ist jedes Essen
 * dieselbe Mahlzeit – das Balancing bleibt, wie es ist. Bilder aus Blender.
 */

/** Die Speisen, je ein Bild im Gegenstandsbild. */
export const MEALS = ["meal", "meal-soup", "meal-fruit"] as const;
export type Meal = (typeof MEALS)[number];

/** Was gerade bereitsteht: nach jeder Mahlzeit das nächste. */
export const mealOf = (eaten: number): Meal =>
	MEALS[((eaten % MEALS.length) + MEALS.length) % MEALS.length] ?? "meal";

/**
 * Zwei Gerichte zur Wahl (M3.13, AX3): rechts das, was bereitsteht, links das nächste. Was
 * gewählt wird, zählt im Kern (`dishes`); später daraus eigene Lieblingsgerichte.
 */
export const dishesOf = (eaten: number): readonly [Meal, Meal] => [
	mealOf(eaten),
	mealOf(eaten + 1),
];

/** Das Lieblingsessen eines Mochipo, aus seinem Startwert. */
export const favoriteOf = (seed: number): Meal =>
	MEALS[Math.abs(seed) % MEALS.length] ?? "meal";
