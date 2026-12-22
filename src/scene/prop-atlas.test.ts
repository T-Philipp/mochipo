import { describe, expect, it } from "vitest";
import {
	atStageSize,
	type PropSprite,
	parseProps,
	parseSymbols,
	spriteUvs,
	symbolBackground,
} from "./prop-atlas";

describe("Beschreibung aus Blender", () => {
	it("liest Bilder und Gegenstände und lässt kaputte weg", () => {
		const atlas = parseProps({
			version: 2,
			columns: 4,
			sheets: [
				{ id: "basic", image: "gegenstaende-grund.abc.webp", rows: 2 },
				{ id: "events", image: "gegenstaende-ereignisse.def.webp", rows: 1 },
				{ id: "kaputt", rows: 1 },
			],
			sprites: [
				{
					id: "meal",
					sheet: "basic",
					cell: 0,
					size: 0.25,
					anchor: [0.5, 0.3],
					box: [0.1, 0.2, 0.9, 0.7],
				},
				{
					id: "ball",
					sheet: "basic",
					cell: 5,
					size: 0.16,
					anchor: [0.5, 0.5],
					box: [0, 0, 1, 1],
					radius: 0.07,
				},
				{
					id: "bird",
					sheet: "events",
					cell: 3,
					size: 0.2,
					anchor: [0.5, 0.5],
					box: [0, 0, 1, 1],
				},
				{ id: "kaputt", size: "groß" },
				// Feld außerhalb des Bildes, Bild unbekannt
				{
					id: "zu-weit",
					sheet: "events",
					cell: 4,
					size: 0.2,
					anchor: [0.5, 0.5],
					box: [0, 0, 1, 1],
				},
				{
					id: "ohne-bild",
					sheet: "fehlt",
					cell: 0,
					size: 0.2,
					anchor: [0.5, 0.5],
					box: [0, 0, 1, 1],
				},
			],
		});
		expect(atlas.sheets.map((sheet) => sheet.id)).toEqual(["basic", "events"]);
		expect(atlas.sprites.map((sprite) => sprite.id)).toEqual([
			"meal",
			"ball",
			"bird",
		]);
		expect(atlas.sprites[1]).toMatchObject({
			sheet: "basic",
			cell: 5,
			radius: 0.07,
		});
		expect(() => parseProps({ version: 1, columns: 4, sheets: [] })).toThrow();
		expect(() => parseProps({ version: 2, columns: 4, sheets: [] })).toThrow();
	});

	it("liest die Symbole und findet ihren Ausschnitt als CSS-Hintergrund", () => {
		const symbols = parseSymbols({
			image: "gegenstaende-symbole.abc.webp",
			columns: 4,
			rows: 3,
			ids: ["ball", "snack", "petal", "bush", "bubble"],
		});
		expect(symbols?.ids).toHaveLength(5);
		if (!symbols) return;
		expect(symbolBackground(symbols, "ball")).toEqual({
			size: "400% 300%",
			position: "0% 0%",
		});
		expect(symbolBackground(symbols, "bush")).toEqual({
			size: "400% 300%",
			position: "100% 0%",
		});
		expect(symbolBackground(symbols, "bubble")?.position).toBe("0% 50%");
		expect(symbolBackground(symbols, "unbekannt")).toBeUndefined();
		expect(
			parseSymbols({
				image: "x.webp",
				columns: 4,
				rows: 1,
				ids: ["a", "b", "c", "d", "e"],
			}),
		).toBeUndefined();
	});

	it("findet jedes Bild im Raster, die erste Zeile oben", () => {
		expect(spriteUvs({ columns: 4, rows: 2 }, 0)).toEqual([0, 0.5, 0.25, 1]);
		expect(spriteUvs({ columns: 4, rows: 2 }, 5)).toEqual([0.25, 0, 0.5, 0.5]);
	});

	it("zeigt Gegenstände größer, die in echter Größe nicht", () => {
		const sprite: PropSprite = {
			id: "ball",
			sheet: "basic",
			cell: 0,
			size: 0.1,
			anchor: [0.5, 0.5],
			box: [0, 0, 1, 1],
			radius: 0.04,
			seat: undefined,
		};
		const shell: PropSprite = {
			...sprite,
			id: "shell",
			trueSize: true,
			seat: 0.2,
		};
		const atlas = atStageSize(
			{
				columns: 1,
				sheets: [],
				sprites: [sprite, shell, { ...sprite, id: "bush" }],
			},
			2,
			{ bush: 1.5, shell: 3 },
		);
		expect(atlas.sprites[0]).toMatchObject({ size: 0.2, radius: 0.08 });
		expect(atlas.sprites[0]?.seat).toBeUndefined();
		// Echte Größe geht vor
		expect(atlas.sprites[1]).toMatchObject({ size: 0.1, seat: 0.2 });
		expect(atlas.sprites[2]?.size).toBeCloseTo(0.3);
	});
});
