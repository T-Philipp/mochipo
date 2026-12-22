import { describe, expect, it } from "vitest";
import { BALANCE } from "../../core/balance";
import { pickOther } from "../../scene/math";
import {
	bushAt,
	firstSeek,
	guess,
	nextHide,
	resultOf,
	rustleSeconds,
	switches,
} from "./hide";
import { nextSkill } from "./rounds";

describe("Welcher Busch gemeint ist", () => {
	const centers = [66, 195, 324];

	it("ist der mit der nächsten Mitte, auch unter dem Knopf des Nachbarn", () => {
		expect(bushAt(2, 240, centers)).toBe(1);
		expect(bushAt(1, 100, centers)).toBe(0);
		expect(bushAt(2, 300, centers)).toBe(2);
	});

	it("bleibt der gedrückte bei der Tastatur und ohne Mitten", () => {
		expect(bushAt(2, undefined, centers)).toBe(2);
		expect(bushAt(1, 10, [undefined, undefined, undefined])).toBe(1);
	});
});

describe("Verstecken", () => {
	it("wählt nie zweimal hintereinander denselben Busch und erreicht jeden", () => {
		const seen = new Set<number>();
		let previous: number | undefined;
		for (let i = 0; i < 100; i++) {
			const spot = pickOther(
				BALANCE.hideAndSeek.spots,
				previous,
				(i * 0.41) % 1,
			);
			expect(spot).not.toBe(previous);
			expect(spot).toBeGreaterThanOrEqual(0);
			expect(spot).toBeLessThan(3);
			seen.add(spot);
			previous = spot;
		}
		expect(seen.size).toBe(3);
	});

	it("findet, verfehlt und zeigt sich nach drei Fehlversuchen von selbst", () => {
		let seek = firstSeek(1);
		const miss = guess(seek, 0);
		expect(miss.kind).toBe("miss");
		seek = miss.seek;
		expect(guess(seek, 2).kind).toBe("miss");
		seek = guess(seek, 2).seek;
		const reveal = guess(seek, 0);
		expect(reveal.kind).toBe("reveal");
		expect(reveal.seek.found).toEqual([false]);

		const found = guess(firstSeek(2), 2);
		expect(found.kind).toBe("found");
		expect(found.seek.found).toEqual([true]);
	});

	it("dauert drei Verstecke und ist ab zwei gefundenen gewonnen", () => {
		let seek = guess(firstSeek(0), 0).seek;
		const second = nextHide(seek, 1);
		expect(second?.hide).toBe(1);
		expect(second?.misses).toBe(0);
		seek = guess(second ?? seek, 1).seek;
		const third = nextHide(seek, 2) ?? seek;
		seek = guess(guess(guess(third, 0).seek, 1).seek, 0).seek;
		expect(seek.found).toEqual([true, true, false]);
		expect(nextHide(seek, 0)).toBeUndefined();
		expect(resultOf(seek)).toBe("won");
		expect(resultOf({ ...seek, found: [true, false, false] })).toBe("lost");
	});

	it("wird mit dem Können schwerer: weniger Rascheln, öfter heimlich wechseln", () => {
		expect(rustleSeconds(0)).toBeLessThan(rustleSeconds(1) ?? 0);
		expect(rustleSeconds(2)).toBeUndefined();
		expect(switches(0, 0)).toBe(false);
		expect(switches(2, 0.1)).toBe(true);
		expect(nextSkill(0, "won")).toBe(1);
		expect(nextSkill(2, "won")).toBe(2);
		expect(nextSkill(1, "lost")).toBe(0);
		expect(nextSkill(0, "lost")).toBe(0);
	});
});
