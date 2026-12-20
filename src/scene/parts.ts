/**
 * Teile einer Figur, fertig zum Zeichnen: je Ebene Gitter und Texturen im Grafikspeicher. Sie
 * hängen am Grafik-Kontext und entstehen nach einem Verlust aus der geladenen Figur neu.
 */
import { EFFECT_SPRITES, type EffectSprite } from "./effects";
import type { EyeRest, Outline } from "./eyes";
import { type MouthAnchor, mouthAnchorFromBox } from "./face";
import {
	type Box,
	type EyesLayer,
	eyeUvs,
	type FigureLayer,
	optionOf,
	type Point,
} from "./figure";
import { gridGeometry, type Mesh, type Painter, QUAD_INDICES } from "./gl";
import type { Loaded } from "./load";
import { spriteUvs } from "./prop-atlas";

/** Zellen des Gitters je Bildbreite der Figur; der Körper bekommt damit rund 24. */
const CELLS_PER_UNIT = 34;
/** So viele Zellen hat ein Gitter je Richtung mindestens und höchstens. */
const CELLS = [2, 40] as const;

/** Bildausschnitt eines Vierecks aus [links, unten, rechts, oben], Ecken wie `QUAD_INDICES`. */
export const quadUvs = (box: readonly number[]) => {
	const [left = 0, bottom = 0, right = 1, top = 1] = box;
	return new Float32Array([left, bottom, right, bottom, left, top, right, top]);
};
/** Das ganze Bild. */
export const FULL = quadUvs([0, 0, 1, 1]);

/** Ausschnitt jedes Bilds im Effekt-Bild: eine Zeile, je Bild eine Spalte. */
export const EFFECT_UVS: Readonly<Record<EffectSprite, Float32Array>> =
	Object.fromEntries(
		EFFECT_SPRITES.map((sprite, column) => [
			sprite,
			quadUvs(spriteUvs({ columns: EFFECT_SPRITES.length, rows: 1 }, column)),
		]),
	) as Record<EffectSprite, Float32Array>;

/** Ein verformtes Bild, fertig zum Zeichnen. */
export interface GridPart {
	readonly kind: "grid";
	/** Name der Ebene, etwa „face“ (Bäckchen). */
	readonly id?: string;
	readonly mesh: Mesh;
	readonly texture: WebGLTexture;
	/** Ecken des Gitters in Ruhe. */
	readonly rest: Float32Array;
	readonly positions: Float32Array;
}

/** Ein Auge, fertig zum Zeichnen: Lage in Ruhe, Bildausschnitte je Zustand, Glanzpunkte. */
export interface EyePart extends EyeRest {
	readonly mesh: Mesh;
	/** Bildausschnitt je Zustand. */
	readonly uvs: readonly Float32Array[];
	/** Umriss je Zustand, über den das Lid fällt (nur Zustände mit Lid). */
	readonly outlines: readonly (Outline | undefined)[];
	readonly glintMesh: Mesh;
	/** Bildausschnitt der Glanzpunkte je Zeile ihres Bildes. */
	readonly glintUvs: readonly Float32Array[];
}

/** Die Augen, fertig zum Zeichnen. */
export interface EyesPart {
	readonly kind: "eyes";
	readonly layer: EyesLayer;
	readonly texture: WebGLTexture;
	/** Glanzpunkte als eigenes Bild, sonst sind sie Teil der Augenbilder. */
	readonly glints: WebGLTexture | undefined;
	readonly eyes: readonly EyePart[];
}

/** Eine Ebene, fertig zum Zeichnen. */
export type Part =
	| GridPart
	| {
			readonly kind: "choice";
			readonly id: string;
			/** Je Fassung ein Gitter; gezeigt wird eine. */
			readonly options: ReadonlyMap<string, GridPart>;
			readonly first: GridPart;
	  }
	| {
			readonly kind: "rigid";
			readonly mesh: Mesh;
			readonly texture: WebGLTexture;
			readonly anchor: Point;
			readonly box: Box;
	  }
	| EyesPart
	| { readonly kind: "mouth"; readonly anchor: MouthAnchor };

/**
 * Baut die Teile einer Figur. Jede Textur und jedes Gitter, das dabei entsteht, landet in
 * `textures` und `meshes`, damit sich die Figur später freigeben lässt.
 */
export function buildParts(
	painter: Pick<Painter, "createMesh" | "createTexture">,
	{ figure, images }: Pick<Loaded, "figure" | "images">,
	textures: Map<string, WebGLTexture>,
	meshes: Mesh[],
): Part[] {
	const textureOf = (image: string) => {
		let texture = textures.get(image);
		if (!texture) {
			texture = painter.createTexture(images.get(image) as HTMLImageElement);
			textures.set(image, texture);
		}
		return texture;
	};
	const meshOf = (uvs: Float32Array, indices: Uint16Array) => {
		const mesh = painter.createMesh(uvs, indices);
		meshes.push(mesh);
		return mesh;
	};
	function gridPart(image: string, box: Box): GridPart {
		// Das Gitter liegt über dem Ausschnitt der Ebene, nicht über dem ganzen Bild
		const [left, bottom, right, top] = box;
		const cells = (size: number) =>
			Math.max(CELLS[0], Math.min(CELLS[1], Math.ceil(size * CELLS_PER_UNIT)));
		const grid = gridGeometry(cells(right - left), cells(top - bottom));
		const rest = new Float32Array(grid.uvs.length);
		for (let i = 0; i < grid.uvs.length; i += 2) {
			rest[i] = left + (grid.uvs[i] ?? 0) * (right - left);
			rest[i + 1] = bottom + (grid.uvs[i + 1] ?? 0) * (top - bottom);
		}
		return {
			kind: "grid",
			mesh: meshOf(grid.uvs, grid.indices),
			texture: textureOf(image),
			rest,
			positions: new Float32Array(rest.length),
		};
	}
	function eyesPart(layer: EyesLayer): EyesPart {
		const glints = layer.glints;
		return {
			kind: "eyes",
			layer,
			texture: textureOf(layer.image),
			glints: glints && textureOf(glints.image),
			// Das Bild zeigt je Zeile einen Zustand; welcher Teil zu welchem Auge gehört, sagt die Figur
			eyes: layer.centers.map(([x, y], index) => {
				const [left, bottom, right, top] = layer.boxes[index] ?? layer.region;
				const relative = (box: Box): Outline => ({
					left: box[0] - x,
					bottom: box[1] - y,
					right: box[2] - x,
					top: box[3] - y,
				});
				return {
					x,
					y,
					left: left - x,
					right: right - x,
					bottom: bottom - y,
					top: top - y,
					mesh: meshOf(FULL, QUAD_INDICES),
					uvs: layer.states.map((_, row) => quadUvs(eyeUvs(layer, index, row))),
					// Ohne Umriss fällt das Lid über den ganzen Ausschnitt des Auges
					outlines: layer.states.map((state) => {
						if (!state.blinks) return undefined;
						const box = state.outlines?.[index] ?? layer.boxes[index];
						return box && relative(box);
					}),
					glintMesh: meshOf(FULL, QUAD_INDICES),
					glintUvs: (glints?.states ?? []).map((_, row) =>
						quadUvs(eyeUvs(layer, index, row, glints?.states.length ?? 1)),
					),
				};
			}),
		};
	}
	function partOf(layer: FigureLayer): Part {
		switch (layer.kind) {
			case "grid":
				return { ...gridPart(layer.image, layer.box), id: layer.id };
			case "choice": {
				const options = new Map(
					layer.options.map((option) => [
						option.id,
						gridPart(option.image, option.box),
					]),
				);
				const first = optionOf(layer, undefined);
				return {
					kind: "choice",
					id: layer.id,
					options,
					first: options.get(first.id) as GridPart,
				};
			}
			case "rigid":
				return {
					kind: "rigid",
					mesh: meshOf(FULL, QUAD_INDICES),
					texture: textureOf(layer.image),
					anchor: figure.anchors[layer.anchor] ?? [0.5, 0.5],
					box: layer.box,
				};
			case "eyes":
				return eyesPart(layer);
			case "mouth":
				return { kind: "mouth", anchor: mouthAnchorFromBox(layer.box) };
		}
	}
	return figure.layers.map(partOf);
}

/**
 * Gitter über einen Ausschnitt (`box`, 0..1) eines Felds (`tile`) im Bild der Gegenstände:
 * Die Decke legt sich damit um den Körper.
 */
export function tileGrid(
	painter: Pick<Painter, "createMesh">,
	tile: readonly [number, number, number, number],
	box: readonly number[],
	columns: number,
	rows: number,
): Mesh {
	const [tileLeft, tileBottom, tileRight, tileTop] = tile;
	const [left = 0, bottom = 0, right = 1, top = 1] = box;
	const grid = gridGeometry(columns, rows);
	const uvs = new Float32Array(grid.uvs.length);
	for (let i = 0; i < grid.uvs.length; i += 2) {
		const u = left + (right - left) * (grid.uvs[i] ?? 0);
		const v = bottom + (top - bottom) * (grid.uvs[i + 1] ?? 0);
		uvs[i] = tileLeft + u * (tileRight - tileLeft);
		uvs[i + 1] = tileBottom + v * (tileTop - tileBottom);
	}
	return painter.createMesh(uvs, grid.indices);
}
