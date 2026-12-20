import { describe, expect, it } from "vitest";
import {
	CHARACTERS,
	fingerprint,
	pickIdleAct,
	TOUCHES,
	touchZone,
} from "./character";
import { CLIPS } from "./clips";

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

describe("fingerprint", () => {
	it("bleibt in engen Grenzen", () => {
		for (const seed of [1, 3, 9, 45, 99999]) {
			const print = fingerprint(seed);
			expect(print.blinkEvery).toBeGreaterThanOrEqual(2.4);
			expect(print.blinkEvery).toBeLessThanOrEqual(5.2);
			expect(print.tempo).toBeGreaterThanOrEqual(0.93);
			expect(print.tempo).toBeLessThanOrEqual(1.07);
			expect(Math.abs(print.tilt)).toBeLessThanOrEqual(0.008);
		}
	});

	it("gibt den Bewegungs-Charakteren spürbar verschiedene Eigenheiten", () => {
		const calm = fingerprint(CHARACTERS.calm.seed);
		const playful = fingerprint(CHARACTERS.playful.seed);
		const cuddly = fingerprint(CHARACTERS.cuddly.seed);
		// Feste Werte: Ändert sich die Ableitung, soll der Test es melden
		expect(calm.blinkEvery).toBeCloseTo(4.65, 1);
		expect(playful.blinkEvery).toBeCloseTo(2.75, 1);
		expect(cuddly.blinkEvery).toBeCloseTo(3.88, 1);
		expect(playful.tempo).toBeGreaterThan(calm.tempo + 0.05);
		expect(playful.tilt - cuddly.tilt).toBeGreaterThan(0.01);
	});
});

describe("pickIdleAct", () => {
	it("folgt den Gewichten des Charakters", () => {
		expect(pickIdleAct(CHARACTERS.calm, 0)).toBe("wiggle");
		expect(pickIdleAct(CHARACTERS.calm, 0.99)).toBe("look");
		expect(pickIdleAct(CHARACTERS.playful, 0.1)).toBe("hop");
	});

	it("wählt nie einen Einfall mit Gewicht null, auch nicht am oberen Rand", () => {
		for (let i = 0; i <= 100; i++)
			expect(pickIdleAct(CHARACTERS.calm, i / 100)).not.toBe("hop");
		const onlyHops = {
			...CHARACTERS.playful,
			idle: { hop: 1, wiggle: 0, look: 0 },
		};
		expect(pickIdleAct(onlyHops, 1)).toBe("hop");
	});
});

describe("CHARACTERS", () => {
	it("nutzen für die Antwort aufs Streicheln nur einmalige Animationen", () => {
		for (const character of Object.values(CHARACTERS)) {
			const clip = "clip" in character.onPet ? character.onPet.clip : undefined;
			if (clip) expect(CLIPS[clip].loop).toBe(false);
		}
	});
});
