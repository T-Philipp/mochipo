import { describe, expect, it } from "vitest";
import { EFFECTS, type EffectDef, noise, sampleEffect } from "./effects";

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

	it("lässt ein Teilchen genau am Ende seiner Lebensdauer verschwinden", () => {
		const single: EffectDef = { ...simple, every: 100 };
		expect(sampleEffect(single, 1.999)).toHaveLength(1);
		expect(sampleEffect(single, 2)).toHaveLength(0);
	});

	it("übersteht unsinnige Daten ohne Endlosschleife und ohne ungültige Zahlen", () => {
		expect(sampleEffect({ ...simple, every: 0 }, 3)).toEqual([]);
		expect(sampleEffect({ ...simple, life: 0 }, 3)).toEqual([]);
		const hard: EffectDef = { ...simple, fade: { in: 0, out: 0 } };
		for (const time of [0, 1, 1.5]) {
			for (const particle of sampleEffect(hard, time))
				expect(Number.isFinite(particle.alpha)).toBe(true);
		}
	});

	it("reicht den benannten Ankerpunkt eines Effekts an seine Teilchen weiter", () => {
		expect(sampleEffect(EFFECTS.tear, 1)[0]?.anchorName).toBe("tear");
		expect(sampleEffect(EFFECTS.hearts, 1)[0]?.anchorName).toBe("crown");
		expect(sampleEffect(EFFECTS.sparkles, 1)[0]?.anchorName).toBeUndefined();
	});

	it("wechselt mehrere benannte Ankerpunkte reihum und spiegelt den Versatz (M3.17)", () => {
		// Tränen: abwechselnd am linken und am rechten Auge
		const tears = [1, 3, 5, 7].map(
			(time) => sampleEffect(EFFECTS.tear, time).at(-1)?.anchorName,
		);
		expect(tears).toEqual(["tear", "tear-right", "tear", "tear-right"]);
		const sided: EffectDef = {
			...simple,
			anchorName: "crown",
			offset: { x: 0.3, y: -0.1 },
			mirror: true,
		};
		const [first, second] = sampleEffect(sided, 1.5);
		expect(first?.offsetX).toBeCloseTo(0.3);
		expect(second?.offsetX).toBeCloseTo(-0.3);
		expect(first?.offsetY).toBeCloseTo(-0.1);
		expect(sampleEffect(simple, 1)[0]?.offsetX).toBe(0);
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

	it("liefert für alle Effekte gültige, sichtbare Werte", () => {
		for (const effect of Object.values(EFFECTS)) {
			for (const time of [0, 0.2, 3.7, 12.1]) {
				for (const particle of sampleEffect(effect, time)) {
					expect(Number.isFinite(particle.alpha)).toBe(true);
					expect(Number.isFinite(particle.x + particle.y)).toBe(true);
					expect(particle.size).toBeGreaterThanOrEqual(0);
				}
			}
		}
	});
});
