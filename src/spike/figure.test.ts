import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { EYE_STATES } from "./face";
import { eyeRow, eyeUvs, FORMS, parseFigure } from "./figure";
import { MOODS } from "./moods";

const read = (form: string): unknown =>
	JSON.parse(
		readFileSync(
			join(
				import.meta.dirname,
				`../../public/durchstich/figuren/${form}/figur.json`,
			),
			"utf8",
		),
	);

const sample = () =>
	structuredClone(read("erwachsen")) as Record<string, unknown>;

describe("Figuren aus Blender", () => {
	it("lassen sich alle lesen und liegen ganz im Bild", () => {
		for (const form of FORMS) {
			const figure = parseFigure(read(form));
			expect(figure.id).toBe(form);
			for (const value of [
				...figure.body,
				...figure.mouth,
				...figure.eyes.region,
			]) {
				expect(value).toBeGreaterThanOrEqual(0);
				expect(value).toBeLessThanOrEqual(1);
			}
			expect(figure.eyes.centers).toHaveLength(2);
		}
	});

	it("kennen jeden Augenzustand, den eine Stimmung braucht", () => {
		for (const form of FORMS) {
			const figure = parseFigure(read(form));
			for (const state of EYE_STATES)
				expect(figure.eyes.states).toContain(state);
			for (const mood of Object.values(MOODS))
				expect(figure.eyes.states).toContain(mood.eyes);
		}
	});

	it("unterscheiden sich in Größe und Zahl der Ebenen – ohne Sonderfall im Code", () => {
		const adult = parseFigure(read("erwachsen"));
		const baby = parseFigure(read("baby"));
		expect(baby.body[2] - baby.body[0]).toBeLessThan(
			(adult.body[2] - adult.body[0]) * 0.75,
		);
		expect(baby.layers.length).toBeGreaterThan(adult.layers.length);
		expect(baby.line).not.toEqual(adult.line);
	});
});

describe("parseFigure", () => {
	it("lehnt eine fremde Version ab", () => {
		expect(() => parseFigure({ ...sample(), version: 2 })).toThrow(/Version 2/);
		expect(() => parseFigure(null)).toThrow();
	});

	it("überspringt Ebenen unbekannter Art, statt zu scheitern", () => {
		const data = sample();
		const layers = data.layers as unknown[];
		const figure = parseFigure({
			...data,
			layers: [...layers, { image: "hut.webp", kind: "starr-am-anker" }],
		});
		expect(figure.layers).toHaveLength(layers.length);
	});

	it("meldet fehlende oder kaputte Angaben", () => {
		expect(() => parseFigure({ ...sample(), body: [0, 0, 1] })).toThrow(
			/Körper/,
		);
		expect(() => parseFigure({ ...sample(), layers: [] })).toThrow(/Ebene/);
		expect(() => parseFigure({ ...sample(), eyes: undefined })).toThrow(
			/Augen/,
		);
	});
});

describe("eyeRow und eyeUvs", () => {
	const figure = parseFigure(read("erwachsen"));

	it("finden die Zeile eines Zustands und fallen bei unbekannten auf die erste zurück", () => {
		expect(eyeRow(figure, "open")).toBe(0);
		expect(eyeRow(figure, "spiral")).toBe(3);
		expect(eyeRow(figure, "gibt-es-nicht")).toBe(0);
	});

	it("legen Zeile 0 nach oben und teilen die Breite auf beide Augen", () => {
		const [left, bottom, right, top] = eyeUvs(figure, 0, 0);
		expect(left).toBeCloseTo(0);
		expect(right).toBeCloseTo(0.5);
		expect(top).toBeCloseTo(1);
		expect(bottom).toBeCloseTo(0.75);
		const second = eyeUvs(figure, 1, 3);
		expect(second[0]).toBeCloseTo(0.5);
		expect(second[2]).toBeCloseTo(1);
		expect(second[1]).toBeCloseTo(0);
		expect(second[3]).toBeCloseTo(0.25);
	});
});
