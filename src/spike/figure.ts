/**
 * Entwurf des Ebenen-Formats (M0.6): beschreibt eine Figur als Liste von Bildern
 * plus Ankerpunkten. Reine Funktionen, ohne Browser.
 *
 * Das Format ist auf Erweiterung angelegt (siehe docs/konzept.md, „Erweiterbarkeit“).
 * Regel für die Versionsnummer: Ergänzungen, die eine ältere App gefahrlos übergehen
 * kann (neue Arten von Ebenen, neue Ankerpunkte, neue Felder), erhöhen sie nicht –
 * unbekannte Arten werden übersprungen. Nur was ältere Apps falsch zeichnen ließe,
 * bekommt eine neue Nummer. Endgültig festgelegt wird das Format in M2.3.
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
	/** Stabiler Name der Ebene, etwa „body“. Ein Skin tauscht ihr Bild, die ID bleibt. */
	readonly id: string;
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
	/** IDs von Ebenen, deren Art diese Version nicht kennt und deshalb auslässt. */
	readonly skipped: readonly string[];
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
	/** Benannte Punkte im Bild, an die Effekte und Accessoires gehängt werden. */
	readonly anchors: Readonly<Record<string, Point>>;
}

class FigureError extends Error {}
const fail = (what: string): never => {
	throw new FigureError(`Figur: ${what}`);
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);

function numbers(value: unknown, length: number, what: string): number[] {
	if (
		!Array.isArray(value) ||
		value.length !== length ||
		!value.every((n) => typeof n === "number" && Number.isFinite(n))
	)
		return fail(`${what} fehlt oder ist ungültig`);
	return value as number[];
}

function box(value: unknown, what: string): Box {
	const [left = 0, bottom = 0, right = 0, top = 0] = numbers(value, 4, what);
	if (!(right > left) || !(top > bottom)) fail(`${what} hat keine Fläche`);
	return [left, bottom, right, top];
}

function point(value: unknown, what: string): Point {
	const [x = 0, y = 0] = numbers(value, 2, what);
	return [x, y];
}

function text(value: unknown, what: string): string {
	if (typeof value !== "string" || value === "") return fail(`${what} fehlt`);
	return value;
}

function list(value: unknown, what: string): unknown[] {
	if (!Array.isArray(value)) return fail(`${what} fehlt`);
	return value;
}

/**
 * Prüft die Beschreibung einer Figur. Wirft bei einer fremden Version sowie bei
 * fehlenden oder unsinnigen Angaben. Ebenen unbekannter Art werden übersprungen und
 * in `skipped` gemeldet, damit ältere Versionen der App neuere Figuren noch zeigen.
 */
export function parseFigure(data: unknown): Figure {
	if (!isRecord(data)) return fail("keine Beschreibung");
	if (data.version !== FIGURE_VERSION)
		fail(`Version ${String(data.version)} wird nicht unterstützt`);
	const eyes = data.eyes;
	if (!isRecord(eyes)) return fail("Augen fehlen");

	const layers: FigureLayer[] = [];
	const skipped: string[] = [];
	for (const entry of list(data.layers, "Ebenen")) {
		if (!isRecord(entry)) return fail("Ebene ist keine Beschreibung");
		const id = text(entry.id, "ID einer Ebene");
		if ([...layers.map((layer) => layer.id), ...skipped].includes(id))
			fail(`Ebene „${id}“ kommt doppelt vor`);
		if (!(LAYER_KINDS as readonly unknown[]).includes(entry.kind)) {
			skipped.push(id);
			continue;
		}
		layers.push({
			id,
			image: text(entry.image, "Bild einer Ebene"),
			kind: entry.kind as LayerKind,
		});
	}
	if (layers.length === 0) fail("keine Ebene, die gezeichnet werden kann");

	const states = list(eyes.states, "Augenzustände").map((state) =>
		text(state, "Augenzustand"),
	);
	if (states.length === 0) fail("Augenzustände fehlen");
	if (new Set(states).size !== states.length)
		fail("Augenzustand kommt doppelt vor");

	const region = box(eyes.region, "Augenbereich");
	const boxes = list(eyes.boxes, "Augen").map((b) => box(b, "Auge"));
	const centers = list(eyes.centers, "Augenmitten").map((c) =>
		point(c, "Augenmitte"),
	);
	if (boxes.length !== centers.length)
		fail("Augen und Augenmitten passen nicht zusammen");
	const slack = 1e-6;
	for (const [left, bottom, right, top] of boxes) {
		if (
			left < region[0] - slack ||
			bottom < region[1] - slack ||
			right > region[2] + slack ||
			top > region[3] + slack
		)
			fail("Auge liegt außerhalb des Augenbereichs");
	}

	const line = numbers(data.line, 3, "Konturfarbe");
	if (!line.every((channel) => channel >= 0 && channel <= 255))
		fail("Konturfarbe liegt außerhalb von 0..255");

	const anchors: Record<string, Point> = {};
	if (data.anchors !== undefined) {
		if (!isRecord(data.anchors)) return fail("Ankerpunkte sind ungültig");
		for (const [name, value] of Object.entries(data.anchors))
			anchors[name] = point(value, `Ankerpunkt „${name}“`);
	}

	return {
		id: text(data.id, "ID"),
		body: box(data.body, "Körper"),
		line: [line[0] ?? 0, line[1] ?? 0, line[2] ?? 0],
		layers,
		skipped,
		eyes: {
			image: text(eyes.image, "Bild der Augen"),
			states,
			region,
			boxes,
			centers,
		},
		mouth: box(data.mouth, "Mund"),
		anchors,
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
	const rows = figure.eyes.states.length;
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
