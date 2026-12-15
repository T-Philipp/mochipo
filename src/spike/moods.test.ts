import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CHARACTERS, fingerprint, pickIdleAct } from "./character";
import { CLIPS } from "./clips";
import { EFFECT_SPRITES } from "./effects";
import { EYE_STATES, MOUTHS } from "./face";
import { MOODS, randomMood } from "./moods";

describe("Bilder aus Blender", () => {
	it("liegen in der Reihenfolge vor, die der Code erwartet", () => {
		const meta = JSON.parse(
			readFileSync(
				join(import.meta.dirname, "../../public/durchstich/ebenen.json"),
				"utf8",
			),
		) as { eyeStates: string[]; effects: string[] };
		expect(meta.eyeStates).toEqual([...EYE_STATES]);
		expect(meta.effects).toEqual([...EFFECT_SPRITES]);
	});
});

describe("MOODS", () => {
	it("nutzen als Haltung nur Schleifen", () => {
		for (const [name, mood] of Object.entries(MOODS))
			expect(CLIPS[mood.clip].loop, name).toBe(true);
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

	it("gibt den Beispiel-Charakteren spürbar verschiedene Eigenheiten", () => {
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

	it("nutzt für Reaktionen nur einmalige Animationen", () => {
		for (const character of Object.values(CHARACTERS)) {
			const clip = "clip" in character.onPet ? character.onPet.clip : undefined;
			if (clip) expect(CLIPS[clip].loop).toBe(false);
		}
	});
});
