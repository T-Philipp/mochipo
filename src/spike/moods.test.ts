import { describe, expect, it } from "vitest";
import { CHARACTERS, fingerprint, pickIdleAct } from "./character";
import { CLIPS } from "./clips";
import { EFFECTS } from "./effects";
import { EYE_STATES, MOUTHS } from "./face";
import { MOODS, randomMood } from "./moods";

describe("MOODS", () => {
	it("bestehen nur aus Teilen des Baukastens", () => {
		for (const [name, mood] of Object.entries(MOODS)) {
			expect(CLIPS[mood.clip].loop, name).toBe(true);
			expect(EYE_STATES, name).toContain(mood.eyes);
			expect(Object.keys(MOUTHS), name).toContain(mood.mouth);
			for (const effect of mood.effects)
				expect(Object.keys(EFFECTS), name).toContain(effect);
		}
	});
});

describe("randomMood", () => {
	it("würfelt gültige Kombinationen, auch an den Rändern des Zufalls", () => {
		for (const value of [0, 0.3, 0.999999]) {
			const mood = randomMood(() => value);
			expect(CLIPS[mood.clip].loop).toBe(true);
			expect(EYE_STATES).toContain(mood.eyes);
			expect(MOUTHS[mood.mouth]).toBeDefined();
			expect(mood.effects.length).toBeLessThanOrEqual(1);
		}
	});

	it("erzeugt viele verschiedene Ausdrücke", () => {
		let seed = 1;
		const random = () => {
			seed = (seed * 16807) % 2147483647;
			return seed / 2147483647;
		};
		const seen = new Set<string>();
		for (let i = 0; i < 300; i++) seen.add(JSON.stringify(randomMood(random)));
		expect(seen.size).toBeGreaterThan(100);
	});
});

describe("fingerprint", () => {
	it("ist für denselben Startwert gleich und bleibt in engen Grenzen", () => {
		for (const seed of [1, 11, 23, 37, 99999]) {
			const print = fingerprint(seed);
			expect(print).toEqual(fingerprint(seed));
			expect(print.blinkEvery).toBeGreaterThanOrEqual(2.4);
			expect(print.blinkEvery).toBeLessThanOrEqual(5.2);
			expect(print.tempo).toBeGreaterThanOrEqual(0.93);
			expect(print.tempo).toBeLessThanOrEqual(1.07);
			expect(Math.abs(print.tilt)).toBeLessThanOrEqual(0.008);
		}
	});

	it("unterscheidet verschiedene Startwerte", () => {
		expect(fingerprint(11)).not.toEqual(fingerprint(23));
	});
});

describe("pickIdleAct", () => {
	it("folgt den Gewichten des Charakters", () => {
		expect(pickIdleAct(CHARACTERS.calm, 0)).toBe("wiggle");
		expect(pickIdleAct(CHARACTERS.calm, 0.99)).toBe("look");
		expect(pickIdleAct(CHARACTERS.playful, 0.1)).toBe("hop");
	});

	it("wählt nie einen Einfall mit Gewicht null", () => {
		for (let i = 0; i < 100; i++)
			expect(pickIdleAct(CHARACTERS.calm, i / 100)).not.toBe("hop");
	});

	it("nutzt für Reaktionen nur einmalige Animationen", () => {
		for (const character of Object.values(CHARACTERS)) {
			const clip = "clip" in character.onPet ? character.onPet.clip : undefined;
			if (clip) expect(CLIPS[clip].loop).toBe(false);
		}
	});
});
