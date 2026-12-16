import { describe, expect, it } from "vitest";
import { CLIPS, REST_TARGETS, sampleClip } from "./clips";
import { type Spring, stepSpring } from "./deform";
import { EFFECTS } from "./effects";
import { calm, dampingFor, MOTIONS } from "./motion";

describe("calm", () => {
	it("lässt bei voller Bewegung alles, wie es ist", () => {
		const targets = sampleClip(CLIPS.hop, 0.58);
		expect(calm(targets, MOTIONS.full)).toBe(targets);
	});

	it("nimmt in der ruhigen Fassung jeden Sprung und halbiert Stauchen und Neigen", () => {
		for (const clip of Object.values(CLIPS)) {
			for (let time = 0; time <= clip.duration; time += 0.05) {
				const full = sampleClip(clip, time);
				const quiet = calm(full, MOTIONS.reduced);
				expect(quiet.jump).toBe(0);
				expect(quiet.squash - 1).toBeCloseTo((full.squash - 1) / 2);
				expect(quiet.lean).toBeCloseTo(full.lean / 2);
				// Zerfließen, Aufplustern und Augen tragen den Ausdruck und bleiben
				expect(quiet.melt).toBe(full.melt);
				expect(quiet.puff).toBe(full.puff);
				expect(quiet.eyes).toBe(full.eyes);
			}
		}
	});

	it("lässt die Ruhe in Ruhe", () => {
		expect(calm(REST_TARGETS, MOTIONS.reduced)).toEqual(REST_TARGETS);
	});
});

describe("dampingFor", () => {
	it("lässt die Feder mit Nachwabbeln, wie sie ist", () => {
		expect(dampingFor(MOTIONS.full, 520, 17)).toBe(17);
	});

	it("verhindert in der ruhigen Fassung jedes Überschwingen", () => {
		for (const [stiffness, damping] of [
			[520, 17],
			[300, 10],
			[380, 8],
		] as const) {
			const spring: Spring = { value: 0, velocity: 0 };
			let highest = 0;
			for (let i = 0; i < 600; i++) {
				stepSpring(
					spring,
					1,
					stiffness,
					dampingFor(MOTIONS.reduced, stiffness, damping),
					1 / 120,
				);
				highest = Math.max(highest, spring.value);
			}
			expect(highest).toBeLessThanOrEqual(1.001);
			expect(spring.value).toBeCloseTo(1, 2);
		}
	});

	it("macht eine ohnehin träge Feder nicht schneller", () => {
		expect(dampingFor(MOTIONS.reduced, 900, 80)).toBe(80);
	});
});

describe("MOTIONS", () => {
	it("nennt nur Effekte, die es gibt, und ersetzt Einfälle nur durch ruhige", () => {
		for (const motion of Object.values(MOTIONS)) {
			for (const name of motion.skips) expect(EFFECTS[name]).toBeDefined();
			for (const act of Object.values(motion.instead)) expect(act).toBe("look");
		}
	});
});
