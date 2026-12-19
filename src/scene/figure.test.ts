import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Inside } from "./egg";
import { EYE_STATES } from "./face";
import {
	type ChoiceLayer,
	type EyesLayer,
	eyeRow,
	eyeUvs,
	FIGURES,
	type Figure,
	type GridLayer,
	glintRow,
	imagesOf,
	type MouthLayer,
	optionOf,
	parseFigure,
	releasable,
} from "./figure";
import { MOODS } from "./moods";

const folder = (name: string) =>
	join(import.meta.dirname, `../../public/figuren/${name}`);
const read = (name: string): unknown =>
	JSON.parse(readFileSync(join(folder(name), "figur.json"), "utf8"));

const sample = () =>
	structuredClone(read("adult-dutiful")) as Record<string, unknown>;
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
/** Figuren mit Gesicht: alle außer dem Ei (seit M2.7). */
const FACED: readonly string[] = FIGURES.filter((name) => name !== "egg");

describe("Figuren aus Blender", () => {
	it("lassen sich alle lesen und liegen ganz im Bild", () => {
		for (const name of FIGURES) {
			const figure = parseFigure(read(name));
			expect(figure.id).toBe(name);
			expect(figure.skipped).toEqual([]);
			const faced = FACED.includes(name);
			for (const value of [
				...figure.body,
				...(faced ? mouthOf(figure).box : []),
				...(faced ? eyesOf(figure).region : []),
				...figure.layers.flatMap((layer) =>
					layer.kind === "grid" ? [...layer.box] : [],
				),
			]) {
				expect(value).toBeGreaterThanOrEqual(0);
				expect(value).toBeLessThanOrEqual(1);
			}
			if (faced) expect(eyesOf(figure).centers).toHaveLength(2);
		}
	});

	it("bringen ein Vorschaubild für die Galerie mit, außer dem Ei", () => {
		for (const name of FACED) {
			const { preview } = read(name) as { preview?: string };
			expect(preview, name).toMatch(/^vorschau\.[0-9a-f]{8}\.webp$/);
			expect(existsSync(join(folder(name), preview ?? "")), name).toBe(true);
		}
	});

	it("zeigen das Ei mit Baby, Schale und Rissen in drei Stufen, ohne Gesicht", () => {
		const egg = parseFigure(read("egg"));
		expect(egg.layers.map((layer) => layer.id)).toEqual([
			"inside",
			"shell",
			"cracks",
			"light",
		]);
		// Das Baby schläft, schaut und drückt (M3.19); die Bühne wählt die Namen aus `egg.ts`
		const inside = egg.layers[0] as ChoiceLayer;
		expect(inside.options.map((option) => option.id)).toEqual([
			"asleep",
			"awake",
			"push",
		] satisfies Inside[]);
		const cracks = egg.layers[2] as ChoiceLayer;
		expect(cracks.options.map((option) => option.id)).toEqual(["1", "2", "3"]);
		// Risse liegen oben auf der Schale; die Bruchlinie (Stufe 3) reicht bis knapp zur Mitte
		const shell = egg.layers[1] as GridLayer;
		const [, bottom, , top] = shell.box;
		for (const option of cracks.options) {
			expect(option.box[3]).toBeLessThanOrEqual(top);
			expect(option.box[1]).toBeGreaterThan(bottom + (top - bottom) * 0.45);
		}
		// Das Licht liegt in allen Rissen, die Splitter springen an ihnen ab (M3.19)
		const light = egg.layers[3] as ChoiceLayer;
		expect(light.options.map((option) => option.id)).toEqual(["on"]);
		const crack = egg.anchors.crack;
		expect(crack).toBeDefined();
		expect(crack?.[1]).toBeGreaterThan(bottom + (top - bottom) * 0.5);
	});

	it("kennen jeden Augenzustand, den eine Stimmung braucht", () => {
		for (const name of FACED) {
			const states = eyesOf(parseFigure(read(name))).states.map((s) => s.id);
			for (const state of EYE_STATES) expect(states).toContain(state);
			for (const mood of Object.values(MOODS))
				expect(states).toContain(mood.eyes);
		}
	});

	it("lassen nur Augen mit Lid blinzeln: offen und groß-feucht, je mit Umriss im Auge", () => {
		for (const name of FACED) {
			const eyes = eyesOf(parseFigure(read(name)));
			const blinking = eyes.states.filter((state) => state.blinks);
			expect(blinking.map((state) => state.id)).toEqual(["open", "wet"]);
			for (const state of blinking)
				for (const [index, outline] of (state.outlines ?? []).entries()) {
					const [left = 0, bottom = 0, right = 0, top = 0] =
						eyes.boxes[index] ?? [];
					expect(outline[0], name).toBeGreaterThanOrEqual(left);
					expect(outline[1], name).toBeGreaterThanOrEqual(bottom);
					expect(outline[2], name).toBeLessThanOrEqual(right);
					expect(outline[3], name).toBeLessThanOrEqual(top);
				}
		}
	});

	it("haben die Glanzpunkte als eigenes Bild für offene und feuchte Augen (M3.17)", () => {
		for (const name of FACED) {
			const eyes = eyesOf(parseFigure(read(name)));
			expect(eyes.glints?.states, name).toEqual(["open", "wet"]);
			expect(glintRow(eyes, "wet"), name).toBe(1);
			expect(glintRow(eyes, "happy"), name).toBe(-1);
		}
	});

	it("nennen die Ankerpunkte, die Effekte brauchen", () => {
		for (const name of FACED) {
			const figure = parseFigure(read(name));
			const [tearX = 0, tearY = 0] = figure.anchors.tear ?? [];
			const [eyeX = 0, eyeY = 0] = eyesOf(figure).centers[0] ?? [];
			// Die Träne beginnt bei jeder Form unter dem linken Auge, auf dem Körper
			expect(tearY, name).toBeLessThan(eyeY);
			expect(tearY, name).toBeGreaterThan(eyeY - 0.1);
			expect(Math.abs(tearX - eyeX), name).toBeLessThan(0.05);
			expect(tearY, name).toBeGreaterThan(figure.body[1]);
			expect(figure.anchors.top?.[1]).toBeCloseTo(figure.body[3]);

			// Seit M3.17: rechter Augenwinkel spiegelbildlich, Stirn über dem rechten Auge,
			// Bäckchen unter den Augen, `crown` über Körper und Blättchen
			const [rightX = 0, rightY = 0] = figure.anchors["tear-right"] ?? [];
			const [eye2X = 0, eye2Y = 0] = eyesOf(figure).centers[1] ?? [];
			expect(rightY, name).toBeCloseTo(tearY, 3);
			expect(Math.abs(rightX - eye2X), name).toBeLessThan(0.05);
			expect(rightY, name).toBeLessThan(eye2Y);
			const [browX = 0, browY = 0] = figure.anchors.brow ?? [];
			expect(browY, name).toBeGreaterThan(eye2Y);
			expect(browY, name).toBeLessThan(figure.body[3]);
			expect(browX, name).toBeGreaterThan(eye2X);
			const [cheekLX = 0, cheekLY = 0] = figure.anchors["cheek-left"] ?? [];
			const [cheekRX = 0] = figure.anchors["cheek-right"] ?? [];
			expect(cheekLX, name).toBeLessThan(eyeX);
			expect(cheekRX, name).toBeGreaterThan(eye2X);
			expect(cheekLY, name).toBeLessThan(eyeY);
			const crownY = figure.anchors.crown?.[1] ?? 0;
			const sprout = figure.layers.find((layer) => layer.kind === "choice");
			const sproutTop = Math.max(
				...(sprout?.kind === "choice"
					? sprout.options.map((option) => option.box[3])
					: [0]),
			);
			expect(crownY, name).toBeGreaterThan(figure.body[3]);
			expect(crownY, name).toBeGreaterThanOrEqual(sproutTop);
		}
	});

	it("geben jeder Ebene eine eigene, stabile ID in Zeichenreihenfolge", () => {
		expect(parseFigure(read("adult-cuddly")).layers.map((l) => l.id)).toEqual([
			"body",
			"face",
			"mouth",
			"eyes",
			"sprout",
		]);
		// Die Brille liegt vor dem Gesicht, das Blättchen zuoberst
		expect(parseFigure(read("adult-dutiful")).layers.map((l) => l.id)).toEqual([
			"body",
			"face",
			"mouth",
			"eyes",
			"glasses",
			"sprout",
		]);
	});

	it("tragen das Blättchen ihrer Stufe, Erwachsene in drei Fassungen", () => {
		const options = (name: string) => {
			const sprout = parseFigure(read(name)).layers.find(
				(layer) => layer.id === "sprout",
			);
			return sprout?.kind === "choice"
				? sprout.options.map((option) => option.id)
				: [];
		};
		expect(options("baby")).toEqual(["keim"]);
		expect(options("child-gentle")).toEqual(["leaves"]);
		expect(options("teen-round")).toEqual(["bud"]);
		for (const name of FIGURES.filter((n) => /^(adult|secret)-/.test(n)))
			expect(options(name), name).toEqual(["bud", "bloom", "seed"]);
	});

	it("halten den roten Faden: Formen einer Vorliebe tragen dieselbe Kontur (M3.18, BV)", () => {
		// Leitfarbe je Vorliebe über die Stufen; die Kontur ist ihr dunkles Gegenstück
		const lines: readonly (readonly string[])[] = [
			["child-balanced", "teen-balanced", "adult-balanced"],
			["teen-wild", "adult-playful"],
			["teen-gentle", "adult-cuddly"],
			["teen-round", "adult-gourmand"],
			["teen-explorer", "adult-explorer"],
			["child-splashy", "teen-splashy", "adult-swimmer"],
		];
		for (const family of lines) {
			const colors = family.map((name) => parseFigure(read(name)).line.join());
			expect(new Set(colors).size, family.join(" → ")).toBe(1);
		}
		// Und die Familien unterscheiden sich untereinander
		const firsts = lines.map((family) =>
			parseFigure(read(family[0] ?? "")).line.join(),
		);
		expect(new Set(firsts).size).toBe(lines.length);
	});

	it("wachsen von Stufe zu Stufe sichtbar", () => {
		const width = (name: string) => {
			const [left, , right] = parseFigure(read(name)).body;
			return right - left;
		};
		const widest = (prefix: string) =>
			Math.max(...FIGURES.filter((name) => name.startsWith(prefix)).map(width));
		const narrowest = (prefix: string) =>
			Math.min(...FIGURES.filter((name) => name.startsWith(prefix)).map(width));
		// Jede Form ist breiter als jede der Stufe davor, mit Abstand
		expect(narrowest("child-")).toBeGreaterThan(widest("baby") * 1.1);
		expect(narrowest("teen-")).toBeGreaterThan(widest("child-") * 1.05);
		expect(narrowest("adult-")).toBeGreaterThan(widest("teen-"));
	});

	it("schneiden jede Ebene zu: Der Körper liegt ganz im Bild seiner Ebene", () => {
		for (const name of FIGURES) {
			const figure = parseFigure(read(name));
			// Beim Ei ist die Schale der Körper
			const body = figure.layers.find(
				(l) => l.id === "body" || l.id === "shell",
			) as GridLayer;
			expect(body.box[0]).toBeLessThan(figure.body[0]);
			expect(body.box[1]).toBeLessThan(figure.body[1]);
			expect(body.box[2]).toBeGreaterThan(figure.body[2]);
			expect(body.box[3]).toBeGreaterThan(figure.body[3]);
			// Nichts stößt an den Bildrand: Sonst ist etwas abgeschnitten (Flossen, M3.18)
			expect(body.box[0], name).toBeGreaterThan(0.005);
			expect(body.box[2], name).toBeLessThan(0.995);
			expect(body.box[3], name).toBeLessThan(0.995);
		}
	});

	it("nennen nur Bilder, die es gibt, mit Prüfsumme im Namen", () => {
		for (const name of FIGURES) {
			const images = imagesOf(parseFigure(read(name)));
			expect(images.length).toBeGreaterThanOrEqual(3);
			for (const image of images) {
				expect(image).toMatch(/^[a-z]+(-[a-z0-9]+)?\.[0-9a-f]{8}\.webp$/);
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
		expect(figure.layers).toHaveLength(layersOf(sample()).length);
	});

	it("kommt ohne Augen und Mund aus (Ei)", () => {
		const data = sample();
		const figure = parseFigure({
			...data,
			layers: layersOf(data).filter((layer) => layer.kind === "grid"),
		});
		expect(figure.layers.map((layer) => layer.kind)).toEqual([
			"grid",
			"grid",
			"grid",
		]);
	});

	it("liest eine Auswahl-Ebene und zeigt ohne Wahl die erste Fassung", () => {
		const sprout = parseFigure(sample()).layers.at(-1) as ChoiceLayer;
		expect(sprout.kind).toBe("choice");
		expect(optionOf(sprout, "bloom").id).toBe("bloom");
		expect(optionOf(sprout, undefined).id).toBe("bud");
		expect(optionOf(sprout, "gibt-es-nicht").id).toBe("bud");
		// Jede Fassung bringt ihr Bild mit
		const images = imagesOf(parseFigure(sample()));
		for (const option of sprout.options) expect(images).toContain(option.image);
	});

	it("meldet kaputte Auswahl-Ebenen", () => {
		const option = { id: "a", image: "a.12345678.webp", box: [0, 0, 1, 1] };
		const broken = (change: Record<string, unknown>) => () =>
			parseFigure(withLayer("choice", change));
		expect(broken({ options: [] })).toThrow(/keine Fassung/);
		expect(broken({ options: undefined })).toThrow(/Fassungen/);
		expect(broken({ options: ["a"] })).toThrow(/Fassung/);
		expect(broken({ options: [option, option] })).toThrow(/doppelt/);
		expect(broken({ options: [{ ...option, box: [0, 0, 0, 0] }] })).toThrow(
			/Ausschnitt/,
		);
		expect(broken({ options: [{ ...option, image: "../a.webp" }] })).toThrow(
			/Bild/,
		);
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

	it("liest Umrisse und Glanzpunkte der Augen und meldet, was nicht passt (M3.17)", () => {
		const eyes = layersOf(sample()).find((layer) => layer.kind === "eyes") as {
			boxes: number[][];
		};
		const outline = eyes.boxes[0] ?? [];
		const figure = parseFigure(
			withLayer("eyes", {
				states: [
					{ id: "open", blinks: true, outlines: [outline, eyes.boxes[1]] },
					{ id: "happy" },
				],
				glints: { image: "glanz.webp", states: ["open"] },
			}),
		);
		expect(eyesOf(figure).states[0]?.outlines?.[0]).toEqual(outline);
		expect(eyesOf(figure).glints).toEqual({
			image: "glanz.webp",
			states: ["open"],
		});
		expect(imagesOf(figure)).toContain("glanz.webp");
		for (const change of [
			{ states: [{ id: "open", outlines: [outline] }] },
			{ states: [{ id: "open", outlines: "kaputt" }] },
			{ glints: { image: "glanz.webp", states: ["gibt-es-nicht"] } },
			{ glints: { image: "glanz.webp", states: [] } },
			{ glints: { image: "../glanz.webp", states: ["open"] } },
			{ glints: { image: "glanz.webp", states: ["open", "open"] } },
			{ glints: { image: "glanz.webp", states: ["happy"] } },
			{ glints: "kaputt" },
		])
			expect(() => parseFigure(withLayer("eyes", change))).toThrow(/Figur/);
	});

	it("behandelt einen Augenzustand ohne Angabe als einen ohne Lider", () => {
		const figure = parseFigure(
			withLayer("eyes", {
				states: [{ id: "open" }, { id: "happy" }],
				glints: undefined,
			}),
		);
		expect(eyesOf(figure).states).toEqual([
			{ id: "open", blinks: false },
			{ id: "happy", blinks: false },
		]);
	});
});

describe("eyeRow und eyeUvs", () => {
	const eyes = eyesOf(parseFigure(read("adult-balanced")));

	it("finden die Zeile eines Zustands und fallen bei unbekannten auf die erste zurück", () => {
		expect(eyeRow(eyes, "open")).toBe(0);
		expect(eyeRow(eyes, "spiral")).toBe(3);
		expect(eyeRow(eyes, "squint")).toBe(5);
		expect(eyeRow(eyes, "gibt-es-nicht")).toBe(0);
	});

	it("legen Zeile 0 nach oben und teilen die Breite auf beide Augen", () => {
		const [left, bottom, right, top] = eyeUvs(eyes, 0, 0);
		expect(left).toBeCloseTo(0);
		expect(right).toBeCloseTo(0.5);
		expect(top).toBeCloseTo(1);
		expect(bottom).toBeCloseTo(5 / 6);
		const second = eyeUvs(eyes, 1, 5);
		expect(second[0]).toBeCloseTo(0.5);
		expect(second[2]).toBeCloseTo(1);
		expect(second[1]).toBeCloseTo(0);
		expect(second[3]).toBeCloseTo(1 / 6);
		// Die Glanzpunkte haben nur zwei Zeilen
		const glint = eyeUvs(eyes, 0, 1, 2);
		expect(glint[1]).toBeCloseTo(0);
		expect(glint[3]).toBeCloseTo(0.5);
	});
});

describe("releasable", () => {
	it("gibt frei, was weder behalten noch gezeigt wird – auch das Ei", () => {
		expect(
			releasable(["egg", "baby", "child-lively"], ["child-lively", undefined]),
		).toEqual(["egg", "baby"]);
	});

	it("behält die gewünschte und die gezeigte Figur", () => {
		expect(
			releasable(
				["baby", "child-lively", "child-gentle"],
				["child-gentle", "baby"],
			),
		).toEqual(["child-lively"]);
	});
});
