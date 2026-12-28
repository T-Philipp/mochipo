import { describe, expect, it } from "vitest";
import { PLACES, type PlaceName } from "./places";
import { fulfills, gameAt, pickWish, WISHES } from "./wishes";

describe("Kleine Wünsche", () => {
	it("hat für jeden Ort mindestens einen Wunsch, jeder mit Handlung oder Spiel", () => {
		for (const place of Object.keys(PLACES) as PlaceName[])
			expect(pickWish(place, 0)).toBeDefined();
		for (const wish of WISHES)
			expect(Boolean(wish.act) !== Boolean(wish.game)).toBe(true);
	});

	it("wünscht nur, was an diesem Ort geht, und nie zweimal hintereinander dasselbe", () => {
		for (let i = 0; i < 50; i++) {
			const roll = (i * 0.37) % 1;
			const meadow = pickWish("meadow", roll, "hide");
			expect(meadow?.places).toContain("meadow");
			expect(meadow?.id).not.toBe("hide");
			expect(pickWish("kitchen", roll)?.places).toContain("kitchen");
		}
	});

	it("erkennt die Handlung, die einen Wunsch erfüllt", () => {
		const pet = WISHES.find((wish) => wish.id === "pet");
		if (!pet) throw new Error("kein Wunsch zum Kraulen");
		expect(fulfills(pet, "stroke")).toBe(true);
		expect(fulfills(pet, "toy")).toBe(false);
	});
});

describe("Wunsch „üben?“", () => {
	it("kommt nur im Zimmer und startet das Üben auf der Matte", () => {
		const practice = WISHES.find((wish) => wish.id === "practice");
		expect(practice?.places).toEqual(["room"]);
		expect(practice?.game).toBe("tricks");
		expect(pickWish("kitchen", 0.99, undefined)?.id).not.toBe("practice");
	});

	it("wünscht sich rundlich nichts zum Naschen, aber öfter Bewegung", () => {
		const rolls = Array.from({ length: 200 }, (_, i) => i / 200);
		const kitchen = rolls.map((roll) =>
			pickWish("kitchen", roll, undefined, WISHES, true),
		);
		expect(kitchen.every((wish) => wish && !wish.treat)).toBe(true);
		const share = (round: boolean) =>
			rolls.filter(
				(roll) => pickWish("room", roll, undefined, WISHES, round)?.moves,
			).length / rolls.length;
		expect(share(true)).toBeGreaterThan(share(false));
		// Nicht rundlich gehört der Snack wieder dazu
		expect(
			rolls.some(
				(roll) =>
					pickWish("kitchen", roll, undefined, WISHES, false)?.id === "snack",
			),
		).toBe(true);
	});

	it("bietet das Küchenspiel ab der Jugend an, den Spiegel ab erwachsen, die anderen immer", () => {
		expect(gameAt("recipe", "child")).toBe(false);
		expect(gameAt("recipe", "teen")).toBe(true);
		expect(gameAt("recipe", "senior")).toBe(true);
		expect(gameAt("mirror", "teen")).toBe(false);
		expect(gameAt("mirror", "adult")).toBe(true);
		expect(gameAt("mirror", "senior")).toBe(true);
		for (const game of ["hide", "blossoms", "bubbles", "tricks"] as const)
			expect(gameAt(game, "baby"), game).toBe(true);
	});
});
