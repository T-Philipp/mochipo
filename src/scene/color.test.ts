import { describe, expect, it } from "vitest";
import {
	combined,
	diagonal,
	lightened,
	NO_TINT,
	shaded,
	times,
	tintColor,
	tintMatrix,
} from "./color";

describe("diagonal", () => {
	it("nimmt jeden Kanal mit seinem Faktor mal und lässt die Kanäle getrennt", () => {
		expect(diagonal([1, 1, 1])).toEqual([...NO_TINT]);
		expect(tintColor(diagonal([0.5, 1, 0]), [200, 100, 50])).toEqual([
			100, 100, 0,
		]);
	});
});

describe("shaded", () => {
	it("geht von Weiß zur Farbe", () => {
		expect(shaded([0.5, 0.55, 0.8], 0)).toEqual([1, 1, 1]);
		expect(shaded([0.5, 0.55, 0.8], 1)).toEqual([0.5, 0.55, 0.8]);
		expect(shaded([0.5, 0, 1], 0.5)).toEqual([0.75, 0.5, 1]);
	});
});

describe("times und lightened", () => {
	it("rechnen kanalweise", () => {
		expect(times([2, 3, 4], [0.5, 1, 0])).toEqual([1, 3, 0]);
		expect(lightened([0, 255, 51], 0)).toEqual([0, 1, 0.2]);
		expect(lightened([0, 255, 51], 1)).toEqual([1, 1, 1]);
	});
});

describe("tintMatrix", () => {
	const apply = (
		hue: number,
		saturation: number,
		color: [number, number, number],
	) => tintColor(tintMatrix(hue, saturation), color);

	it("lässt ohne Drehung alles, wie es ist", () => {
		const [r, g, b] = apply(0, 1, [120, 180, 240]);
		expect(r).toBeCloseTo(120);
		expect(g).toBeCloseTo(180);
		expect(b).toBeCloseTo(240);
	});

	it("lässt Grau bei jeder Drehung Grau", () => {
		for (const hue of [-175, -45, 65, 125]) {
			const [r, g, b] = apply(hue, 1, [128, 128, 128]);
			expect(r).toBeCloseTo(128, 0);
			expect(g).toBeCloseTo(128, 0);
			expect(b).toBeCloseTo(128, 0);
		}
	});

	it("macht aus Blau mit einer Drittel-Drehung eine andere Grundfarbe", () => {
		const [r, g, b] = apply(120, 1, [40, 60, 220]);
		expect(r).toBeGreaterThan(b);
		expect(r).toBeGreaterThan(g);
	});

	it("nimmt ohne Sättigung alle Farbe", () => {
		const [r, g, b] = apply(0, 0, [40, 60, 220]);
		expect(r).toBeCloseTo(g);
		expect(g).toBeCloseTo(b);
	});

	it("bleibt im gültigen Bereich", () => {
		for (const channel of apply(125, 1, [255, 0, 255])) {
			expect(channel).toBeGreaterThanOrEqual(0);
			expect(channel).toBeLessThanOrEqual(255);
		}
	});
});

describe("Zwei Farbmatrizen", () => {
	it("wirken zusammen wie nacheinander", () => {
		const gold = tintMatrix(68, 1.9);
		const dim = diagonal([0.5, 0.6, 0.7]);
		const pink = [180, 130, 150] as const;
		const both = tintColor(combined(dim, gold), pink);
		const after = tintColor(dim, tintColor(gold, pink));
		both.forEach((value, i) => {
			expect(value).toBeCloseTo(after[i] ?? 0);
		});
	});
});
