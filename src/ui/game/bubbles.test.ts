import { describe, expect, it } from "vitest";
import { BALANCE } from "../../core/balance";
import {
	type Chain,
	chained,
	goalOf,
	nearBig,
	planBubbles,
	resultOf,
	riseSeconds,
} from "./bubbles";

const dice = (seed: number) => () => {
	seed = (seed * 16807) % 2147483647;
	return (seed - 1) / 2147483646;
};

describe("Seifenblasen", () => {
	it("plant die Blasen über die Runde verteilt, alle auf der Bühne", () => {
		const bubbles = planBubbles(1, dice(7));
		expect(bubbles).toHaveLength(BALANCE.bubbles.bubbles);
		expect(new Set(bubbles.map((b) => b.name)).size).toBe(bubbles.length);
		for (const bubble of bubbles) {
			expect(Math.abs(bubble.x)).toBeLessThanOrEqual(1);
			expect(bubble.at).toBeGreaterThan(0);
			expect(bubble.at).toBeLessThan(BALANCE.bubbles.seconds * 1000);
		}
	});

	it("ist ab dem Ziel gewonnen und steht fest, sobald es nicht mehr kippen kann", () => {
		const goal = goalOf(0);
		const spare = BALANCE.bubbles.bubbles - goal;
		expect(resultOf(goal - 1, spare, goal)).toBeUndefined();
		expect(resultOf(goal, spare, goal)).toBe("won");
		expect(resultOf(goal, spare - 1, goal)).toBeUndefined();
		expect(resultOf(3, spare + 1, goal)).toBe("lost");
		expect(resultOf(0, 0, goal)).toBeUndefined();
	});

	it("macht aus Treffern kurz nacheinander eine Kette, die danach neu beginnt", () => {
		const { pops, seconds } = BALANCE.bubbles.chain;
		const gap = seconds * 1000;
		let chain: Chain = [];
		for (let i = 1; i < pops; i++) {
			const link = chained(chain, i * gap);
			expect(link.full).toBe(false);
			chain = link.chain;
		}
		expect(chained(chain, pops * gap)).toEqual({ chain: [], full: true });
		// Zu lange gewartet: Die Kette reißt
		expect(chained(chain, (pops + 1) * gap)).toEqual({
			chain: [(pops + 1) * gap],
			full: false,
		});
	});

	it("nimmt mit der großen nur mit, was in der Nähe ist", () => {
		const { radius } = BALANCE.bubbles.chain;
		const big = { x: 0, h: 0.5 };
		expect(nearBig(big, { x: radius * 0.7, h: 0.5 + radius * 0.7 })).toBe(true);
		expect(nearBig(big, { x: radius * 1.1, h: 0.5 })).toBe(false);
	});

	it("wird mit dem Können schneller", () => {
		expect(riseSeconds(0)).toBeGreaterThan(riseSeconds(1));
		expect(riseSeconds(1)).toBeGreaterThan(riseSeconds(2));
		expect(goalOf(2)).toBeGreaterThan(goalOf(0));
	});
	it("startet die letzte Blase so früh, dass sie auch langsam steigend in die Runde passt", () => {
		const { seconds, riseSeconds: rise } = BALANCE.bubbles;
		const last = Math.max(
			...planBubbles(1, () => 0.999).map((bubble) => bubble.at),
		);
		expect(last + Math.max(...rise) * 1000).toBeLessThanOrEqual(seconds * 1000);
	});
});
