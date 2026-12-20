import { describe, expect, it } from "vitest";
import {
	AWAY,
	awayBright,
	CHANGES,
	changeEnds,
	changeFrame,
	GLOW,
	glowShine,
	lightShine,
	moteAt,
	SCATTER_SECONDS,
	swapAt,
	wobblePush,
} from "./moments";
import { GROWN } from "./reactions";

describe("Große Momente", () => {
	const evolve = CHANGES.evolve;

	it("dauert eine Entwicklung rund 12 bis 15 Sekunden samt Freudenhüpfer", () => {
		// Die Bühne braucht bis zur Farbe, dann kommt der Freudenhüpfer
		const total = changeEnds(evolve) + GROWN.seconds;
		expect(total).toBeGreaterThanOrEqual(12);
		expect(total).toBeLessThanOrEqual(15);
	});

	it("bleibt das Altwerden kurz und ruhig", () => {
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

describe("Schein, Wabbeln und Abschied", () => {
	it("lässt den Schein wachsen und verblassen, bis er vorbei ist", () => {
		const glow = { x: 0.1, y: 0.2, size: 0.3, age: 0 };
		const start = glowShine(glow);
		expect(start).toMatchObject({ x: 0.1, y: 0.2, alpha: 1 });
		glow.age = GLOW.seconds / 2;
		const middle = glowShine(glow);
		expect(middle?.half).toBeGreaterThan(start?.half ?? 0);
		expect(middle?.alpha).toBeLessThan(1);
		glow.age = GLOW.seconds;
		expect(glowShine(glow)).toBeUndefined();
	});

	it("wabbelt ohne Aufbau nicht", () => {
		expect(Math.abs(wobblePush(2, 0))).toBe(0);
		expect(Math.abs(wobblePush(0.05, 1))).toBeGreaterThan(0);
	});

	it("hellt Mochipo auf und lässt das Licht steigen, schrumpfen und verblassen", () => {
		expect(awayBright(0)).toBe(0);
		expect(awayBright(AWAY.rise)).toBe(1);
		const light = { x: 0, y: 0.2, size: 0.1, age: 0 };
		const start = lightShine(light, 1);
		light.age = AWAY.float;
		const end = lightShine(light, 1);
		expect(end.y).toBeGreaterThan(start.y);
		expect(end.half).toBeLessThan(start.half);
		expect(start.alpha).toBe(1);
		expect(end.alpha).toBe(0);
		// Ruhig schwankt es nicht
		expect(lightShine({ ...light, age: 0.5 }, 0).x).toBe(0);
	});
});
