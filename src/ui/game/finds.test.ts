import { describe, expect, it } from "vitest";
import { BALANCE } from "../../core/balance";
import { FINDS, findSpot, pickFind } from "./finds";

describe("Fundstücke (M2.15 e)", () => {
	it("findet manchmal etwas, nur Neues, und nichts mehr, wenn alles da ist", () => {
		expect(pickFind([], BALANCE.finds.chance, 0)).toBeUndefined();
		expect(pickFind([], 0, 0)).toBe(FINDS[0]);
		expect(pickFind([FINDS[0]], 0, 0)).toBe(FINDS[1]);
		expect(pickFind([...FINDS], 0, 0.5)).toBeUndefined();
	});

	it("legt jedes Fundstück an einen eigenen Platz auf der Bühne, nie in die Mitte", () => {
		const spots = FINDS.map((find) => findSpot(find, 1));
		expect(new Set(spots.map((spot) => spot.x)).size).toBe(FINDS.length);
		for (const spot of spots) {
			expect(Math.abs(spot.x)).toBeLessThanOrEqual(1);
			expect(Math.abs(spot.x)).toBeGreaterThan(0.5);
		}
	});
});
