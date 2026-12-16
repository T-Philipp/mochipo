import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { EYE_STATES } from "./face";
import {
	type EyesLayer,
	eyeRow,
	eyeUvs,
	FIGURES,
	type Figure,
	type GridLayer,
	imagesOf,
	type MouthLayer,
	parseFigure,
} from "./figure";
import { MOODS } from "./moods";

const folder = (name: string) =>
	join(import.meta.dirname, `../../public/figuren/${name}`);
const read = (name: string): unknown =>
	JSON.parse(readFileSync(join(folder(name), "figur.json"), "utf8"));

const sample = () => structuredClone(read("adult")) as Record<string, unknown>;
const layersOf = (data: Record<string, unknown>) =>
	data.layers as Record<string, unknown>[];
/** Die Beispiel-Figur mit einer veränderten Ebene. */
const withLayer = (kind: string, change: Record<string, unknown>) => {
	const data = sample();
	return {
		...data,
		layers: layersOf(data).map((layer) =>
			layer.kind === kind ? { ...layer, ...change } : layer,
		),
	};
};

const eyesOf = (figure: Figure) =>
	figure.layers.find((layer) => layer.kind === "eyes") as EyesLayer;
const mouthOf = (figure: Figure) =>
	figure.layers.find((layer) => layer.kind === "mouth") as MouthLayer;

describe("Figuren aus Blender", () => {
	it("lassen sich alle lesen und liegen ganz im Bild", () => {
		for (const name of FIGURES) {
			const figure = parseFigure(read(name));
			expect(figure.id).toBe(name);
			expect(figure.skipped).toEqual([]);
			for (const value of [
				...figure.body,
				...mouthOf(figure).box,
				...eyesOf(figure).region,
				...figure.layers.flatMap((layer) =>
					layer.kind === "grid" ? [...layer.box] : [],
				),
			]) {
				expect(value).toBeGreaterThanOrEqual(0);
				expect(value).toBeLessThanOrEqual(1);
			}
			expect(eyesOf(figure).centers).toHaveLength(2);
		}
	});

	it("kennen jeden Augenzustand, den eine Stimmung braucht", () => {
		for (const name of FIGURES) {
			const states = eyesOf(parseFigure(read(name))).states.map((s) => s.id);
			for (const state of EYE_STATES) expect(states).toContain(state);
			for (const mood of Object.values(MOODS))
				expect(states).toContain(mood.eyes);
		}
	});

	it("lassen nur offene Augen blinzeln", () => {
		for (const name of FIGURES) {
			const blinking = eyesOf(parseFigure(read(name)))
				.states.filter((state) => state.blinks)
				.map((state) => state.id);
			expect(blinking).toEqual(["open"]);
		}
	});

	it("nennen die Ankerpunkte, die Effekte brauchen", () => {
		for (const name of FIGURES) {
			const figure = parseFigure(read(name));
			const tear = figure.anchors.tear;
			const [, eyeY] = eyesOf(figure).centers[0] ?? [0, 0];
			// Die Träne beginnt bei jeder Form knapp unter der Augenmitte
			expect(tear?.[1]).toBeLessThan(eyeY);
			expect(tear?.[1]).toBeGreaterThan(mouthOf(figure).box[1]);
			expect(figure.anchors.top?.[1]).toBeCloseTo(figure.body[3]);
		}
	});

	it("geben jeder Ebene eine eigene, stabile ID in Zeichenreihenfolge", () => {
		expect(parseFigure(read("adult")).layers.map((l) => l.id)).toEqual([
			"body",
			"face",
			"mouth",
			"eyes",
		]);
		expect(parseFigure(read("baby")).layers.map((l) => l.id)).toEqual([
			"body",
			"face",
			"mouth",
			"eyes",
			"sprout",
		]);
	});

	it("schneiden jede Ebene zu: Der Körper liegt ganz im Bild seiner Ebene", () => {
		for (const name of FIGURES) {
			const figure = parseFigure(read(name));
			const body = figure.layers.find((l) => l.id === "body") as GridLayer;
			expect(body.box[0]).toBeLessThan(figure.body[0]);
			expect(body.box[1]).toBeLessThan(figure.body[1]);
			expect(body.box[2]).toBeGreaterThan(figure.body[2]);
			expect(body.box[3]).toBeGreaterThan(figure.body[3]);
			// Zugeschnitten, nicht das ganze Bild
			expect(body.box[2] - body.box[0]).toBeLessThan(0.85);
		}
	});

	it("nennen nur Bilder, die es gibt, mit Prüfsumme im Namen", () => {
		for (const name of FIGURES) {
			const images = imagesOf(parseFigure(read(name)));
			expect(images.length).toBeGreaterThanOrEqual(3);
			for (const image of images) {
				expect(image).toMatch(/^[a-z]+\.[0-9a-f]{8}\.webp$/);
				expect(existsSync(join(folder(name), image)), image).toBe(true);
			}
		}
	});
});

describe("parseFigure", () => {
	it("lehnt eine fremde Version ab", () => {
		expect(() => parseFigure({ ...sample(), version: 2 })).toThrow(/Version 2/);
		expect(() => parseFigure(null)).toThrow();
	});

	it("überspringt Ebenen unbekannter Art und meldet sie, statt zu scheitern", () => {
		const data = sample();
		const layers = layersOf(data);
		const figure = parseFigure({
			...data,
			layers: [...layers, { id: "aura", image: "aura.webp", kind: "glow" }],
		});
		expect(figure.layers).toHaveLength(layers.length);
		expect(figure.skipped).toEqual(["aura"]);
	});

	it("überliest Felder, die es nicht kennt", () => {
		const figure = parseFigure({
			...withLayer("grid", { blend: "add" }),
			zukunft: true,
		});
		expect(figure.layers).toHaveLength(4);
	});

	it("kommt ohne Augen und Mund aus (Ei)", () => {
		const data = sample();
		const figure = parseFigure({
			...data,
			layers: layersOf(data).filter((layer) => layer.kind === "grid"),
		});
		expect(figure.layers.map((layer) => layer.kind)).toEqual(["grid", "grid"]);
	});

	it("liest eine starre Ebene an einem Ankerpunkt", () => {
		const data = sample();
		const hat = {
			id: "hat",
			kind: "rigid",
			image: "hat.12345678.webp",
			box: [0.4, 0.7, 0.6, 0.8],
			anchor: "top",
		};
		const figure = parseFigure({ ...data, layers: [...layersOf(data), hat] });
		expect(figure.layers.at(-1)).toEqual(hat);
		expect(() =>
			parseFigure({
				...data,
				layers: [...layersOf(data), { ...hat, anchor: "nirgends" }],
			}),
		).toThrow(/unbekannten Ankerpunkt/);
		expect(() =>
			parseFigure({
				...data,
				layers: [...layersOf(data), { ...hat, anchor: undefined }],
			}),
		).toThrow(/Ankerpunkt/);
	});

	it("meldet fehlende oder kaputte Angaben", () => {
		const broken = (change: Record<string, unknown>) => () =>
			parseFigure({ ...sample(), ...change });
		const brokenEyes = (change: Record<string, unknown>) => () =>
			parseFigure(withLayer("eyes", change));
		expect(broken({ body: [0, 0, 1] })).toThrow(/Körper/);
		expect(broken({ body: [0.5, 0.2, 0.5, 0.8] })).toThrow(/keine Fläche/);
		expect(broken({ layers: [] })).toThrow(/Ebene/);
		expect(broken({ layers: ["body.webp"] })).toThrow(/Ebene/);
		expect(
			broken({
				layers: [
					{ id: "body", image: "a.webp", kind: "grid", box: [0, 0, 1, 1] },
					{ id: "body", image: "b.webp", kind: "grid", box: [0, 0, 1, 1] },
				],
			}),
		).toThrow(/doppelt/);
		expect(broken({ line: [300, 0, 0] })).toThrow(/Konturfarbe/);
		expect(broken({ anchors: { top: [1] } })).toThrow(/Ankerpunkt/);
		expect(() => parseFigure(withLayer("grid", { box: undefined }))).toThrow(
			/Ausschnitt/,
		);
		expect(() =>
			parseFigure(withLayer("mouth", { box: [0, 0, 0, 0] })),
		).toThrow(/Mund/);
		expect(brokenEyes({ states: [] })).toThrow(/Augenzustände/);
		expect(brokenEyes({ states: ["open"] })).toThrow(/Augenzustand/);
		expect(brokenEyes({ states: [{ id: "open" }, { id: "open" }] })).toThrow(
			/doppelt/,
		);
		expect(brokenEyes({ centers: [[0.4, 0.5]] })).toThrow(/passen nicht/);
		expect(
			brokenEyes({
				boxes: [
					[0, 0, 1, 1],
					[0, 0, 1, 1],
				],
			}),
		).toThrow(/außerhalb/);
	});

	it("nimmt als Bild nur einen Dateinamen, keinen Pfad", () => {
		for (const name of ["../geheim.webp", "a/b.webp", ".versteckt", ""])
			expect(() => parseFigure(withLayer("eyes", { image: name }))).toThrow(
				/Bild/,
			);
	});

	it("kommt ohne Ankerpunkte aus", () => {
		const { anchors: _, ...rest } = sample();
		expect(parseFigure(rest).anchors).toEqual({});
	});

	it("behandelt einen Augenzustand ohne Angabe als einen ohne Lider", () => {
		const figure = parseFigure(
			withLayer("eyes", { states: [{ id: "open" }, { id: "happy" }] }),
		);
		expect(eyesOf(figure).states).toEqual([
			{ id: "open", blinks: false },
			{ id: "happy", blinks: false },
		]);
	});
});

describe("eyeRow und eyeUvs", () => {
	const eyes = eyesOf(parseFigure(read("adult")));

	it("finden die Zeile eines Zustands und fallen bei unbekannten auf die erste zurück", () => {
		expect(eyeRow(eyes, "open")).toBe(0);
		expect(eyeRow(eyes, "spiral")).toBe(3);
		expect(eyeRow(eyes, "gibt-es-nicht")).toBe(0);
	});

	it("legen Zeile 0 nach oben und teilen die Breite auf beide Augen", () => {
		const [left, bottom, right, top] = eyeUvs(eyes, 0, 0);
		expect(left).toBeCloseTo(0);
		expect(right).toBeCloseTo(0.5);
		expect(top).toBeCloseTo(1);
		expect(bottom).toBeCloseTo(0.75);
		const second = eyeUvs(eyes, 1, 3);
		expect(second[0]).toBeCloseTo(0.5);
		expect(second[2]).toBeCloseTo(1);
		expect(second[1]).toBeCloseTo(0);
		expect(second[3]).toBeCloseTo(0.25);
	});
});
