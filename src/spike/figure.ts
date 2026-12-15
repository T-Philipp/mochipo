/**
 * Entwurf des Ebenen-Formats (M0.6): beschreibt eine Figur als Liste von Bildern
 * plus Ankerpunkten. Reine Funktionen, ohne Browser.
 *
 * Das Format trägt eine Versionsnummer und ist auf Erweiterung angelegt (siehe
 * docs/konzept.md, „Erweiterbarkeit“): beliebig viele Ebenen, unbekannte Arten werden
 * übersprungen. Endgültig festgelegt wird es in M2.3.
 */

export const FIGURE_VERSION = 1;

/** Umriss im Bild: links, unten, rechts, oben – 0..1, Ursprung unten links. */
export type Box = readonly [number, number, number, number];
export type Point = readonly [number, number];
export type Color = readonly [number, number, number];

/** Arten von Ebenen, die diese Version zeichnen kann. */
export const LAYER_KINDS = ["grid"] as const;
export type LayerKind = (typeof LAYER_KINDS)[number];

export interface FigureLayer {
	readonly image: string;
	/** „grid“: wird mit dem Körper verformt. */
	readonly kind: LayerKind;
}

export interface Figure {
	readonly id: string;
	/** Umriss des Körpers in Ruhe. */
	readonly body: Box;
	/** Farbe der Kontur, 0..255 – in ihr wird der Mund gezeichnet. */
	readonly line: Color;
	/** Ebenen in Zeichenreihenfolge. */
	readonly layers: readonly FigureLayer[];
	readonly eyes: {
		readonly image: string;
		/** Zustände in der Reihenfolge der Zeilen im Bild. */
		readonly states: readonly string[];
		/** Ausschnitt der Figur, den jede Zeile des Bildes zeigt. */
		readonly region: Box;
		/** Je Auge sein Teil des Ausschnitts. */
		readonly boxes: readonly Box[];
		/** Je Auge seine Mitte: Um sie herum blinzelt es. */
		readonly centers: readonly Point[];
	};
	/** Umriss des Ruhemundes. */
	readonly mouth: Box;
}

class FigureError extends Error {}

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null;

function numbers<N extends number>(
	value: unknown,
	length: N,
	what: string,
): number[] & { length: N } {
	if (
		!Array.isArray(value) ||
		value.length !== length ||
		!value.every((n) => typeof n === "number" && Number.isFinite(n))
	)
		throw new FigureError(`Figur: ${what} fehlt oder ist ungültig`);
	return value as number[] & { length: N };
}

const box = (value: unknown, what: string) =>
	numbers(value, 4, what) as unknown as Box;

function text(value: unknown, what: string): string {
	if (typeof value !== "string" || value === "")
		throw new FigureError(`Figur: ${what} fehlt`);
	return value;
}

function list(value: unknown, what: string): unknown[] {
	if (!Array.isArray(value)) throw new FigureError(`Figur: ${what} fehlt`);
	return value;
}

/**
 * Prüft die Beschreibung einer Figur. Wirft bei einer fremden Version oder fehlenden
 * Angaben; Ebenen unbekannter Art werden übersprungen, damit ältere Versionen der App
 * neuere Figuren noch zeigen können.
 */
export function parseFigure(data: unknown): Figure {
	if (!isRecord(data)) throw new FigureError("Figur: keine Beschreibung");
	if (data.version !== FIGURE_VERSION)
		throw new FigureError(
			`Figur: Version ${String(data.version)} wird nicht unterstützt`,
		);
	const eyes = data.eyes;
	if (!isRecord(eyes)) throw new FigureError("Figur: Augen fehlen");

	const layers = list(data.layers, "Ebenen")
		.filter(isRecord)
		.filter((layer) => (LAYER_KINDS as readonly unknown[]).includes(layer.kind))
		.map((layer) => ({
			image: text(layer.image, "Bild einer Ebene"),
			kind: layer.kind as LayerKind,
		}));
	if (layers.length === 0)
		throw new FigureError("Figur: keine Ebene, die gezeichnet werden kann");

	const boxes = list(eyes.boxes, "Augen").map((b) => box(b, "Auge"));
	const centers = list(eyes.centers, "Augenmitten").map(
		(c) => numbers(c, 2, "Augenmitte") as unknown as Point,
	);
	if (boxes.length !== centers.length)
		throw new FigureError("Figur: Augen und Augenmitten passen nicht zusammen");

	return {
		id: text(data.id, "ID"),
		body: box(data.body, "Körper"),
		line: numbers(data.line, 3, "Konturfarbe") as unknown as Color,
		layers,
		eyes: {
			image: text(eyes.image, "Bild der Augen"),
			states: list(eyes.states, "Augenzustände").map((s) =>
				text(s, "Augenzustand"),
			),
			region: box(eyes.region, "Augenbereich"),
			boxes,
			centers,
		},
		mouth: box(data.mouth, "Mund"),
	};
}

/**
 * Zeile des gewünschten Augenzustands im Bild. Kennt die Figur ihn nicht,
 * gilt der erste Zustand als Ersatz.
 */
export function eyeRow(figure: Figure, state: string): number {
	return Math.max(0, figure.eyes.states.indexOf(state));
}

/** UV-Ausschnitt eines Auges in einem Zustand (Bild: Ursprung unten links, Zeile 0 oben). */
export function eyeUvs(figure: Figure, eye: number, row: number): Box {
	const [left, bottom, right, top] = figure.eyes.region;
	const [l, b, r, t] = figure.eyes.boxes[eye] ?? figure.eyes.region;
	const rows = Math.max(1, figure.eyes.states.length);
	const width = right - left;
	const height = top - bottom;
	const base = 1 - (row + 1) / rows;
	return [
		(l - left) / width,
		base + (b - bottom) / height / rows,
		(r - left) / width,
		base + (t - bottom) / height / rows,
	];
}

/** Formen, die die Werkbank zeigen kann: Ordner unter `public/durchstich/figuren/`. */
export const FORMS = ["erwachsen", "baby"] as const;
export type FormName = (typeof FORMS)[number];
