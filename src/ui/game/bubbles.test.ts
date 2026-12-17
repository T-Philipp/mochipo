import { describe, expect, it } from "vitest";
import { BALANCE } from "../../core/balance";
import { planBubbles, resultOf, riseSeconds } from "./bubbles";

const dice = (seed: number) => () => {
	seed = (seed * 16807) % 2147483647;
	return (seed - 1) / 2147483646;
};

describe("Seifenblasen (M2.15 a3)", () => {
	it("plant zwölf Blasen über die Runde verteilt, alle auf der Bühne", () => {
		const bubbles = planBubbles(1, dice(7));
		expect(bubbles).toHaveLength(BALANCE.bubbles.bubbles);
		expect(new Set(bubbles.map((b) => b.name)).size).toBe(bubbles.length);
		for (const bubble of bubbles) {
			expect(Math.abs(bubble.x)).toBeLessThanOrEqual(1);
			expect(bubble.at).toBeGreaterThan(0);
			expect(bubble.at).toBeLessThan(BALANCE.bubbles.seconds * 1000);
		}
	});

	it("ist ab acht geplatzten gewonnen und steht fest, sobald es nicht mehr kippen kann", () => {
		expect(resultOf(7, 4)).toBeUndefined();
		expect(resultOf(8, 4)).toBe("won");
		expect(resultOf(8, 2)).toBeUndefined();
		expect(resultOf(3, 5)).toBe("lost");
		expect(resultOf(0, 0)).toBeUndefined();
	});

	it("wird mit dem Können schneller", () => {
		expect(riseSeconds(0)).toBeGreaterThan(riseSeconds(1));
		expect(riseSeconds(1)).toBeGreaterThan(riseSeconds(2));
	});
	it("startet die letzte Blase so früh, dass sie auch langsam steigend in die Runde passt", () => {
		const { seconds, riseSeconds: rise } = BALANCE.bubbles;
		const last = Math.max(
			...planBubbles(1, () => 0.999).map((bubble) => bubble.at),
		);
		expect(last + Math.max(...rise) * 1000).toBeLessThanOrEqual(seconds * 1000);
	});
});
