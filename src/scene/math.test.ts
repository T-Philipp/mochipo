import { describe, expect, it } from "vitest";
import { catchUp, mix, pickOther, smooth, smoothstep } from "./math";

describe("smoothstep", () => {
	it("geht weich von 0 nach 1 und bleibt außerhalb begrenzt", () => {
		expect(smoothstep(-1)).toBe(0);
		expect(smoothstep(0)).toBe(0);
		expect(smoothstep(0.5)).toBe(0.5);
		expect(smoothstep(1)).toBe(1);
		expect(smoothstep(2)).toBe(1);
		expect(smoothstep(0.1)).toBeLessThan(0.1);
	});
});

describe("mix", () => {
	it("nähert den ersten Wert um den Anteil an den zweiten an", () => {
		expect(mix(2, 4, 0)).toBe(2);
		expect(mix(2, 4, 0.25)).toBe(2.5);
		expect(mix(2, 4, 1)).toBe(4);
	});
});

describe("smooth", () => {
	it("holt je Sekunde denselben Anteil auf, wie lang die Bilder auch sind", () => {
		expect(smooth(0, 1, 3, 0)).toBe(0);
		expect(catchUp(3, 1)).toBeCloseTo(1 - Math.exp(-3));
		// Zwei halbe Sekunden ergeben dasselbe wie eine ganze
		const halves = smooth(smooth(0, 1, 3, 0.5), 1, 3, 0.5);
		expect(halves).toBeCloseTo(smooth(0, 1, 3, 1));
		expect(smooth(2, 4, 100, 10)).toBeCloseTo(4);
	});
});

describe("pickOther", () => {
	it("wählt zufällig, aber nie zweimal hintereinander dieselbe Stelle", () => {
		expect(pickOther(1, undefined, 0.7)).toBe(0);
		expect(pickOther(1, 0, 0.7)).toBe(0);
		expect([0, 0.5, 0.99].map((r) => pickOther(3, undefined, r))).toEqual([
			0, 1, 2,
		]);
		for (const previous of [0, 1, 2])
			for (const roll of [0, 0.25, 0.5, 0.75, 0.999]) {
				const next = pickOther(3, previous, roll);
				expect(next).not.toBe(previous);
				expect(next).toBeGreaterThanOrEqual(0);
				expect(next).toBeLessThan(3);
			}
		// Jede andere Stelle ist erreichbar
		expect(new Set([0, 0.999].map((r) => pickOther(3, 1, r)))).toEqual(
			new Set([0, 2]),
		);
	});
});
