import { describe, expect, it } from "vitest";
import {
	EFFECT_SPRITES,
	EFFECTS,
	type EffectDef,
	noise,
	sampleEffect,
} from "./effects";

const simple: EffectDef = {
	sprite: "bubble",
	anchor: { x: 0.2, y: 1 },
	every: 1,
	life: 2,
	size: [0.1, 0.2],
	velocity: { x: 0, y: 0.5 },
	fade: { in: 0.25, out: 0.25 },
};

describe("noise", () => {
	it("ist fest und liegt in 0..1", () => {
		for (let i = 0; i < 200; i++) {
			const value = noise(i, 1);
			expect(value).toBe(noise(i, 1));
			expect(value).toBeGreaterThanOrEqual(0);
			expect(value).toBeLessThan(1);
		}
	});

	it("streut grob gleichmäßig", () => {
		let sum = 0;
		for (let i = 0; i < 2000; i++) sum += noise(i, 0);
		expect(sum / 2000).toBeGreaterThan(0.45);
		expect(sum / 2000).toBeLessThan(0.55);
	});
});

describe("sampleEffect", () => {
	it("zeigt so viele Teilchen, wie gleichzeitig leben", () => {
		expect(sampleEffect(simple, 0.5)).toHaveLength(1);
		expect(sampleEffect(simple, 1.5)).toHaveLength(2);
		expect(sampleEffect(simple, 10.5)).toHaveLength(2);
	});

	it("bewegt, vergrößert und blendet ein Teilchen über seine Lebensdauer", () => {
		const [young] = sampleEffect(simple, 0.1);
		const [old] = sampleEffect(simple, 1.9);
		expect(young?.y).toBeCloseTo(0.05);
		expect(old?.y).toBeCloseTo(0.95);
		expect(old?.size).toBeGreaterThan(young?.size ?? 1);
		expect(young?.alpha).toBeLessThan(1);
		expect(old?.alpha).toBeLessThan(1);
		expect(sampleEffect(simple, 1)[0]?.alpha).toBeCloseTo(1);
	});

	it("ist allein durch die Zeit bestimmt", () => {
		expect(sampleEffect(EFFECTS.hearts, 7.3)).toEqual(
			sampleEffect(EFFECTS.hearts, 7.3),
		);
	});

	it("wechselt bei gespiegelten Effekten die Seite", () => {
		const sides = [0.1, 0.5, 0.9, 1.3].map(
			(time) => sampleEffect(EFFECTS.steam, time).at(-1)?.anchorX ?? 0,
		);
		expect(sides.map(Math.sign)).toEqual([1, -1, 1, -1]);
	});

	it("lässt Funkeln aufblitzen und wieder verschwinden", () => {
		const pop: EffectDef = { ...simple, pop: true, size: [0, 0.2] };
		expect(sampleEffect(pop, 1)[0]?.size).toBeCloseTo(0.2);
		expect(sampleEffect(pop, 0.02)[0]?.size).toBeLessThan(0.02);
	});

	it("nutzt nur Bilder, die es gibt, und sichtbare Werte", () => {
		for (const effect of Object.values(EFFECTS)) {
			expect(EFFECT_SPRITES).toContain(effect.sprite);
			for (const time of [0.2, 3.7, 12.1]) {
				for (const particle of sampleEffect(effect, time)) {
					expect(particle.alpha).toBeGreaterThanOrEqual(0);
					expect(particle.alpha).toBeLessThanOrEqual(1);
					expect(particle.size).toBeGreaterThanOrEqual(0);
				}
			}
		}
	});
});
