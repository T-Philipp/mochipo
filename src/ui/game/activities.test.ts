/**
 * Wächter für die Eigenart (M3.13, AX7): Was die Oberfläche anbietet, steht im Katalog der
 * Beschäftigungen des Kerns – mit genau dieser ID und der richtigen Art. Kommt ein Spiel,
 * Gericht oder Spielzeug dazu, schlägt dieser Test an, bis es im Katalog steht und sagt,
 * worauf es einzahlt. Dann wirkt es wie alles andere, ohne Änderung an den Regeln.
 */
import { describe, expect, it } from "vitest";
import { checkCatalog } from "../../core/catalog-check";
import { activityOf, CATALOG } from "../../core/forms";
import type { CareKind } from "../../core/types";
import { MEALS } from "./meals";
import { ITEMS, PLACES } from "./places";
import { TRICKS } from "./tricks";
import { WISHES } from "./wishes";

/** Steht genau diese ID für diese Art im Katalog (nicht nur die allgemeine)? */
const listed = (kind: CareKind, id: string) =>
	activityOf(kind, id, CATALOG)?.id === id;

/** Zahlt sie auf mindestens eine Vorliebe ein? */
const feeds = (kind: CareKind, id: string) =>
	Object.values(activityOf(kind, id, CATALOG)?.feeds ?? {}).some(
		(weight) => (weight ?? 0) > 0,
	);

describe("Katalog der Beschäftigungen (M3.13)", () => {
	it("ist in sich stimmig", () => {
		expect(checkCatalog()).toEqual([]);
	});

	it("kennt jedes Spiel, das man spielen kann, und jedes zahlt auf eine Vorliebe ein", () => {
		const games = WISHES.flatMap((wish) =>
			wish.game && wish.game !== "tricks" ? [wish.game] : [],
		);
		expect(games.length).toBeGreaterThan(0);
		for (const game of games) {
			expect(listed("play", game), game).toBe(true);
			expect(feeds("play", game), game).toBe(true);
		}
	});

	it("kennt jedes Kunststück", () => {
		for (const { id } of TRICKS) {
			expect(listed("exercise", id), id).toBe(true);
			expect(feeds("exercise", id), id).toBe(true);
		}
	});

	it("kennt jedes Spielzeug an jedem Ort", () => {
		const toys = Object.values(PLACES).flatMap((place) =>
			place.items.filter((name) => ITEMS[name].care === "toy"),
		);
		expect(toys.length).toBeGreaterThan(0);
		for (const toy of toys) {
			expect(listed("toy", toy), toy).toBe(true);
			expect(feeds("toy", toy), toy).toBe(true);
		}
	});

	it("kennt jeden Gegenstand, der eine Freude ist (Spielzeug, Naschzeug), unter seinem Namen", () => {
		const joys = new Set<CareKind>(["toy", "snack"]);
		for (const [name, item] of Object.entries(ITEMS)) {
			const care = item.care;
			if (care === undefined || care === "light" || !joys.has(care)) continue;
			expect(listed(care, name), name).toBe(true);
		}
	});

	it("kennt jedes Gericht, und jedes prägt die Form ein wenig (AZ1)", () => {
		for (const dish of MEALS) {
			expect(listed("meal", dish), dish).toBe(true);
			expect(feeds("meal", dish), dish).toBe(true);
		}
	});
});
