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

	it("nennen die Ankerpunkte, die Effekte brauchen", () => {
		for (const form of FORMS) {
			const figure = parseFigure(read(form));
			const tear = figure.anchors.tear;
			const [, eyeY] = figure.eyes.centers[0] ?? [0, 0];
			// Die Träne beginnt bei jeder Form knapp unter der Augenmitte
			expect(tear?.[1]).toBeLessThan(eyeY);
			expect(tear?.[1]).toBeGreaterThan(figure.mouth[1]);
			expect(figure.anchors.top?.[1]).toBeCloseTo(figure.body[3]);
		}
	});

	it("geben jeder Ebene eine eigene, stabile ID", () => {
		expect(parseFigure(read("erwachsen")).layers.map((l) => l.id)).toEqual([
			"body",
			"face",
		]);
		expect(parseFigure(read("baby")).layers.map((l) => l.id)).toEqual([
			"body",
			"face",
			"sprout",
		]);
	});
});

describe("parseFigure", () => {
	it("lehnt eine fremde Version ab", () => {
		expect(() => parseFigure({ ...sample(), version: 2 })).toThrow(/Version 2/);
		expect(() => parseFigure(null)).toThrow();
	});

	it("überspringt Ebenen unbekannter Art und meldet sie, statt zu scheitern", () => {
		const data = sample();
		const layers = data.layers as unknown[];
		const figure = parseFigure({
			...data,
			layers: [...layers, { id: "hut", image: "hut.webp", kind: "starr" }],
		});
		expect(figure.layers).toHaveLength(layers.length);
		expect(figure.skipped).toEqual(["hut"]);
	});

	it("meldet fehlende oder kaputte Angaben", () => {
		const broken = (change: Record<string, unknown>) => () =>
			parseFigure({ ...sample(), ...change });
		const eyes = sample().eyes as Record<string, unknown>;
		expect(broken({ body: [0, 0, 1] })).toThrow(/Körper/);
		expect(broken({ body: [0.5, 0.2, 0.5, 0.8] })).toThrow(/keine Fläche/);
		expect(broken({ layers: [] })).toThrow(/Ebene/);
		expect(broken({ layers: ["koerper.webp"] })).toThrow(/Ebene/);
		expect(
			broken({
				layers: [
					{ id: "body", image: "a.webp", kind: "grid" },
					{ id: "body", image: "b.webp", kind: "grid" },
				],
			}),
		).toThrow(/doppelt/);
		expect(broken({ line: [300, 0, 0] })).toThrow(/Konturfarbe/);
		expect(broken({ eyes: undefined })).toThrow(/Augen/);
		expect(broken({ eyes: { ...eyes, states: [] } })).toThrow(/Augenzustände/);
		expect(broken({ eyes: { ...eyes, states: ["open", "open"] } })).toThrow(
			/doppelt/,
		);
		expect(broken({ eyes: { ...eyes, centers: [[0.4, 0.5]] } })).toThrow(
			/passen nicht/,
		);
		expect(
			broken({
				eyes: {
					...eyes,
					boxes: [
						[0, 0, 1, 1],
						[0, 0, 1, 1],
					],
				},
			}),
		).toThrow(/außerhalb/);
		expect(broken({ anchors: { top: [1] } })).toThrow(/Ankerpunkt/);
	});

	it("kommt ohne Ankerpunkte aus", () => {
		const { anchors: _, ...rest } = sample();
		expect(parseFigure(rest).anchors).toEqual({});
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
