import { describe, expect, it } from "vitest";
import { TOUCHES, touchZone } from "./character";

describe("Stellen zum Antippen", () => {
	it("unterscheidet Kopf, Bauch und Seite", () => {
		expect(touchZone(0, 0.8)).toBe("head");
		expect(touchZone(0.3, 0.55)).toBe("head");
		expect(touchZone(0, 0.3)).toBe("belly");
		expect(touchZone(-0.2, 0.1)).toBe("belly");
		expect(touchZone(0.8, 0.5)).toBe("side");
		expect(touchZone(-0.9, 0.9)).toBe("side");
	});

	it("hat für jede Stelle außer dem Kopf eine eigene Reaktion", () => {
		// Den Kopf beantwortet der Charakter selbst (`onPet`)
		expect(Object.keys(TOUCHES).sort()).toEqual(["belly", "side"]);
		expect(TOUCHES.belly).not.toEqual(TOUCHES.side);
	});
});
