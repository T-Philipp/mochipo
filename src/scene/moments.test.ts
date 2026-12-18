import { describe, expect, it } from "vitest";
import { GROWN } from "./expression";
import {
	CHANGES,
	changeEnds,
	changeFrame,
	moteAt,
	SCATTER_SECONDS,
	swapAt,
} from "./moments";

describe("Große Momente (M3.19, CC2)", () => {
	const evolve = CHANGES.evolve;

	it("dauert eine Entwicklung rund 12 bis 15 Sekunden samt Freudenhüpfer", () => {
		// Die Bühne braucht bis zur Farbe, dann kommt der Freudenhüpfer
		const total = changeEnds(evolve) + GROWN.seconds;
		expect(total).toBeGreaterThanOrEqual(12);
		expect(total).toBeLessThanOrEqual(15);
	});

	it("bleibt das Altwerden kurz und ruhig (CC5)", () => {
		expect(changeEnds(CHANGES.age)).toBeLessThan(2);
		expect(CHANGES.age.motes).toBe(0);
		for (let age = 0; age < changeEnds(CHANGES.age); age += 0.05)
			expect(changeFrame(CHANGES.age, age).wobble).toBe(0);
	});

	it("kündigt an, baut auf und wird auf dem Höhepunkt hell", () => {
		const announce = changeFrame(evolve, evolve.announce * 0.8);
		expect(announce.wobble).toBe(0);
		expect(announce.gazeUp).toBeGreaterThan(0.9);
		expect(announce.bright).toBeLessThan(0.2);
		const build = changeFrame(evolve, swapAt(evolve) - 0.05);
		expect(build.wobble).toBeGreaterThan(0.9);
		expect(build.bright).toBeGreaterThan(0.95);
		expect(changeFrame(evolve, changeEnds(evolve)).bright).toBe(0);
	});

	it("lässt die Pünktchen heranziehen, immer enger kreisen und am Höhepunkt stieben", () => {
		const count = evolve.motes;
		// Abstand auf der flachen Kreisbahn (die Höhe ist gestaucht, `moteAt`)
		const orbit = (age: number, index = 3) => {
			const mote = moteAt(evolve, index, count, age);
			return mote ? Math.hypot(mote.x, mote.y * 2.4) : Number.NaN;
		};
		// Das letzte Pünktchen kommt erst später
		expect(moteAt(evolve, count - 1, count, 0.1)).toBeUndefined();
		expect(orbit(1)).toBeGreaterThan(orbit(evolve.announce));
		expect(orbit(swapAt(evolve) - 0.01)).toBeLessThan(orbit(evolve.announce));
		// Nach dem Höhepunkt weit draußen
		const scattered = moteAt(evolve, 3, count, swapAt(evolve) + 0.8);
		expect(
			Math.abs(scattered?.x ?? 0) + Math.abs(scattered?.y ?? 0),
		).toBeGreaterThan(orbit(swapAt(evolve) - 0.01));
		expect(moteAt(evolve, 3, count, swapAt(evolve) + SCATTER_SECONDS)).toBe(
			undefined,
		);
	});

	it("sieht bei jedem Ablauf gleich aus", () => {
		expect(moteAt(evolve, 5, 18, 4.2)).toEqual(moteAt(evolve, 5, 18, 4.2));
	});
});
