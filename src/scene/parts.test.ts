import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { EFFECT_SPRITES } from "./effects";
import { imagesOf, parseFigure } from "./figure";
import type { Mesh } from "./gl";
import { buildParts, EFFECT_UVS, FULL, quadUvs, tileGrid } from "./parts";

/** Ein Maler ohne Grafikspeicher: merkt sich nur, was angelegt wurde. */
function painter() {
	const created = { meshes: 0, textures: [] as unknown[] };
	return {
		created,
		createMesh: (uvs: Float32Array, indices: Uint16Array) => {
			created.meshes++;
			return { uvs, indices, count: indices.length } as unknown as Mesh;
		},
		createTexture: (source: TexImageSource) => {
			created.textures.push(source);
			return { source } as unknown as WebGLTexture;
		},
	};
}

const figureOf = (name: string) => {
	const figure = parseFigure(
		JSON.parse(
			readFileSync(
				join(import.meta.dirname, `../../public/figuren/${name}/figur.json`),
				"utf8",
			),
		),
	);
	const images = new Map(
		imagesOf(figure).map((image) => [
			image,
			{ image } as unknown as HTMLImageElement,
		]),
	);
	return { figure, images };
};

describe("Teile einer Figur", () => {
	it("baut je Ebene ein Teil und jede Textur nur einmal", () => {
		const baby = figureOf("baby");
		const paint = painter();
		const textures = new Map<string, WebGLTexture>();
		const meshes: Mesh[] = [];
		const parts = buildParts(paint, baby, textures, meshes);
		expect(parts.map((part) => part.kind)).toEqual(
			baby.figure.layers.map((layer) => layer.kind),
		);
		expect(textures.size).toBe(imagesOf(baby.figure).length);
		expect(paint.created.textures).toHaveLength(textures.size);
		expect(meshes).toHaveLength(paint.created.meshes);
	});

	it("legt das Gitter über den Ausschnitt der Ebene, mit genug Zellen für den Körper", () => {
		const baby = figureOf("baby");
		const parts = buildParts(painter(), baby, new Map(), []);
		const body = parts.find(
			(part) => part.kind === "grid" && part.id === "body",
		);
		const layer = baby.figure.layers.find((each) => each.id === "body");
		if (body?.kind !== "grid" || layer?.kind !== "grid")
			throw new Error("Körper fehlt");
		const xs = body.rest.filter((_, i) => i % 2 === 0);
		expect(Math.min(...xs)).toBeCloseTo(layer.box[0]);
		expect(Math.max(...xs)).toBeCloseTo(layer.box[2]);
		// Der Körper des Babys ist rund 0,43 breit: rund 15 Zellen quer
		expect(body.mesh.count / 6).toBeGreaterThan(100);
	});

	it("gibt jeder Auswahl-Ebene ihre Fassungen und den Augen ihre Zustände", () => {
		const egg = figureOf("egg");
		const parts = buildParts(painter(), egg, new Map(), []);
		const cracks = parts.find(
			(part) => part.kind === "choice" && part.id === "cracks",
		);
		expect(cracks?.kind === "choice" && cracks.options.size).toBeGreaterThan(1);
		const baby = figureOf("baby");
		const eyes = buildParts(painter(), baby, new Map(), []).find(
			(part) => part.kind === "eyes",
		);
		if (eyes?.kind !== "eyes") throw new Error("Augen fehlen");
		expect(eyes.eyes).toHaveLength(2);
		for (const eye of eyes.eyes)
			expect(eye.uvs).toHaveLength(eyes.layer.states.length);
	});
});

describe("Bildausschnitte", () => {
	it("legen die Ecken wie die Dreiecke eines Vierecks", () => {
		expect([...quadUvs([0.25, 0, 0.5, 1])]).toEqual([
			0.25, 0, 0.5, 0, 0.25, 1, 0.5, 1,
		]);
		expect([...FULL]).toEqual([0, 0, 1, 0, 0, 1, 1, 1]);
	});

	it("finden jedes Effekt-Bild in seiner Spalte", () => {
		const last = EFFECT_SPRITES.length - 1;
		expect([...EFFECT_UVS.heart].slice(0, 2)).toEqual([0, 0]);
		expect(EFFECT_UVS[EFFECT_SPRITES[last] ?? "heart"][2]).toBeCloseTo(1);
		expect(EFFECT_UVS.drop[0]).toBeCloseTo(1 / EFFECT_SPRITES.length);
	});

	it("legen das Gitter der Decke über ihren Ausschnitt im Feld", () => {
		const mesh = tileGrid(painter(), [0.5, 0.5, 1, 1], [0, 0.2, 1, 0.6], 2, 1);
		const { uvs, count } = mesh as unknown as {
			uvs: Float32Array;
			count: number;
		};
		expect(count).toBe(2 * 6);
		expect(uvs[0]).toBeCloseTo(0.5);
		expect(uvs[1]).toBeCloseTo(0.6);
		expect(uvs.at(-2)).toBeCloseTo(1);
		expect(uvs.at(-1)).toBeCloseTo(0.8);
	});
});
