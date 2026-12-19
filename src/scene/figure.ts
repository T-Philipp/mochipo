/**
 * Format der Ebenen (festgelegt in M2.3): beschreibt eine Figur als Liste von Ebenen
 * plus Ankerpunkten. Reine Funktionen, ohne Browser. Ausführlich in docs/konzept.md,
 * „Format der Ebenen“.
 *
 * Das Format ist auf Erweiterung angelegt (docs/konzept.md, „Erweiterbarkeit“).
 * Regel für die Versionsnummer: Ergänzungen, die eine ältere App gefahrlos übergehen
 * kann (neue Arten von Ebenen, neue Ankerpunkte, neue Felder), erhöhen sie nicht –
 * unbekannte Arten werden übersprungen, unbekannte Felder überlesen. Nur was ältere
 * Apps falsch zeichnen ließe, bekommt eine neue Nummer.
 *
 * Alle Koordinaten sind Bildkoordinaten der Figur: 0..1, Ursprung unten links.
 */

export const FIGURE_VERSION = 1;

/** Umriss im Bild: links, unten, rechts, oben. */
export type Box = readonly [number, number, number, number];
export type Point = readonly [number, number];
export type Color = readonly [number, number, number];

interface LayerBase {
	/** Stabiler Name der Ebene, etwa „body“. Ein Skin tauscht ihr Bild, die ID bleibt. */
	readonly id: string;
}

/** Ein Bild, das mit dem Körper verformt wird. Das Gitter liegt über dem Ausschnitt `box`. */
export interface GridLayer extends LayerBase {
	readonly kind: "grid";
	/** Dateiname neben der Beschreibung, mit Prüfsumme im Namen. */
	readonly image: string;
	/** Der Ausschnitt der Figur, den das Bild zeigt. */
	readonly box: Box;
}

/** Ein Bild, das seine Form behält und an einem Ankerpunkt hängt (etwa ein Hut). */
export interface RigidLayer extends LayerBase {
	readonly kind: "rigid";
	readonly image: string;
	readonly box: Box;
	/** Name des Ankerpunkts: Mit ihm wandert und neigt sich das Bild. */
	readonly anchor: string;
}

export interface EyeStateInfo {
	readonly id: string;
	/** Dieser Zustand hat Lider: Er blinzelt und fällt zu, wenn die Haltung es verlangt. */
	readonly blinks: boolean;
	/**
	 * Je Auge der Umriss des Auges in diesem Zustand (M3.17): Über ihn fällt das Lid. Fehlt er,
	 * gilt der Ausschnitt des Auges.
	 */
	readonly outlines?: readonly Box[];
}

/**
 * Glanzpunkte als eigenes Bild (M3.17): dieselben Ausschnitte wie die Augen, eine Zeile je
 * genanntem Zustand mit Lid. Sie liegen über den Augen, werden weder gestaucht noch mitverzerrt.
 */
export interface EyeGlints {
	readonly image: string;
	/** Augenzustände mit Glanz, in der Reihenfolge der Zeilen. */
	readonly states: readonly string[];
}

/** Die Augen: ein Bild mit einer Zeile je Zustand, gezeichnet je Auge um seine Mitte. */
export interface EyesLayer extends LayerBase {
	readonly kind: "eyes";
	readonly image: string;
	/** Zustände in der Reihenfolge der Zeilen im Bild. */
	readonly states: readonly EyeStateInfo[];
	/** Ausschnitt der Figur, den jede Zeile des Bildes zeigt. */
	readonly region: Box;
	/** Je Auge sein Teil des Ausschnitts. */
	readonly boxes: readonly Box[];
	/** Je Auge seine Mitte: Um sie herum blinzelt es. */
	readonly centers: readonly Point[];
	/** Glanzpunkte als eigenes Bild; fehlen sie, sind sie Teil der Augenbilder. */
	readonly glints?: EyeGlints;
}

/** Der Mund: wird im Browser in der Konturfarbe gezeichnet. */
export interface MouthLayer extends LayerBase {
	readonly kind: "mouth";
	/** Umriss des Ruhemundes. */
	readonly box: Box;
}

/** Eine Fassung einer Auswahl-Ebene: ein Bild, verformt wie ein Gitter. */
export interface ChoiceOption {
	readonly id: string;
	readonly image: string;
	readonly box: Box;
}

/**
 * Mehrere Fassungen einer Ebene, von denen die Szene genau eine zeigt – etwa das Blättchen:
 * Knospe, Blüte, Pusteblume (seit M3.12). Welche, sagt das Aussehen (`Look.choices`); ohne
 * Angabe oder bei einer unbekannten Fassung gilt die erste.
 */
export interface ChoiceLayer extends LayerBase {
	readonly kind: "choice";
	readonly options: readonly ChoiceOption[];
}

export type FigureLayer =
	GridLayer | RigidLayer | EyesLayer | MouthLayer | ChoiceLayer;

/** Arten von Ebenen, die diese Version zeichnen kann. */
export const LAYER_KINDS = [
	"grid",
	"rigid",
	"eyes",
	"mouth",
	"choice",
] as const;
export type LayerKind = (typeof LAYER_KINDS)[number];

export interface Figure {
	readonly id: string;
	/** Umriss des Körpers in Ruhe: Auf ihn beziehen sich Verformung und Größe. */
	readonly body: Box;
	/** Farbe der Kontur, 0..255 – in ihr wird der Mund gezeichnet. */
	readonly line: Color;
	/** Ebenen in Zeichenreihenfolge. Augen und Mund sind Einträge wie jede andere; beide dürfen fehlen. */
	readonly layers: readonly FigureLayer[];
	/** IDs von Ebenen, deren Art diese Version nicht kennt und deshalb auslässt. */
	readonly skipped: readonly string[];
	/** Benannte Punkte im Bild, an die Effekte, starre Ebenen und Accessoires gehängt werden. */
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

/** Ein Dateiname neben der Beschreibung – kein Pfad, der woandershin führt. */
function image(value: unknown, what: string): string {
	const name = text(value, what);
	if (!/^[\w.-]+$/.test(name) || name.startsWith("."))
		fail(`${what} ist kein Dateiname`);
	return name;
}

function list(value: unknown, what: string): unknown[] {
	if (!Array.isArray(value)) return fail(`${what} fehlt`);
	return value;
}

function eyes(id: string, entry: Record<string, unknown>): EyesLayer {
	const states = list(entry.states, "Augenzustände").map(
		(state): EyeStateInfo => {
			if (!isRecord(state)) return fail("Augenzustand ist keine Beschreibung");
			const name = text(state.id, "ID eines Augenzustands");
			const blinks = state.blinks === true;
			if (state.outlines === undefined) return { id: name, blinks };
			const outlines = list(
				state.outlines,
				`Umrisse des Zustands „${name}“`,
			).map((b) => box(b, `Umriss im Zustand „${name}“`));
			return { id: name, blinks, outlines };
		},
	);
	if (states.length === 0) fail("Augenzustände fehlen");
	if (new Set(states.map((state) => state.id)).size !== states.length)
		fail("Augenzustand kommt doppelt vor");

	const region = box(entry.region, "Augenbereich");
	const boxes = list(entry.boxes, "Augen").map((b) => box(b, "Auge"));
	const centers = list(entry.centers, "Augenmitten").map((c) =>
		point(c, "Augenmitte"),
	);
	if (boxes.length !== centers.length)
		fail("Augen und Augenmitten passen nicht zusammen");
	for (const state of states)
		if (state.outlines && state.outlines.length !== boxes.length)
			fail(`Umrisse im Zustand „${state.id}“ passen nicht zu den Augen`);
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
	const layer: EyesLayer = {
		id,
		kind: "eyes",
		image: image(entry.image, "Bild der Augen"),
		states,
		region,
		boxes,
		centers,
	};
	if (entry.glints === undefined) return layer;
	if (!isRecord(entry.glints)) return fail("Glanzpunkte sind ungültig");
	const glintStates = list(entry.glints.states, "Zustände der Glanzpunkte").map(
		(state) => text(state, "Zustand der Glanzpunkte"),
	);
	if (glintStates.length === 0) fail("Zustände der Glanzpunkte fehlen");
	for (const state of glintStates) {
		const known = states.find((each) => each.id === state);
		if (!known) fail(`Glanzpunkte für unbekannten Augenzustand „${state}“`);
		// Die Bühne schneidet Glanz am Lid; ohne Lid würde er beim Wechsel nicht mitgestaucht
		else if (!known.blinks)
			fail(`Glanzpunkte nur für Augenzustände mit Lid, nicht für „${state}“`);
	}
	if (new Set(glintStates).size !== glintStates.length)
		fail("Glanzpunkte nennen einen Zustand doppelt");
	return {
		...layer,
		glints: {
			image: image(entry.glints.image, "Bild der Glanzpunkte"),
			states: glintStates,
		},
	};
}

function choice(id: string, entry: Record<string, unknown>): ChoiceLayer {
	const options = list(entry.options, `Fassungen der Ebene „${id}“`).map(
		(option) => {
			if (!isRecord(option)) return fail("Fassung ist keine Beschreibung");
			const name = text(option.id, `ID einer Fassung der Ebene „${id}“`);
			return {
				id: name,
				image: image(option.image, `Bild der Fassung „${name}“`),
				box: box(option.box, `Ausschnitt der Fassung „${name}“`),
			};
		},
	);
	if (options.length === 0) fail(`Ebene „${id}“ hat keine Fassung`);
	if (new Set(options.map((option) => option.id)).size !== options.length)
		fail(`Ebene „${id}“ nennt eine Fassung doppelt`);
	return { id, kind: "choice", options };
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

	const anchors: Record<string, Point> = {};
	if (data.anchors !== undefined) {
		if (!isRecord(data.anchors)) return fail("Ankerpunkte sind ungültig");
		for (const [name, value] of Object.entries(data.anchors))
			anchors[name] = point(value, `Ankerpunkt „${name}“`);
	}

	const layers: FigureLayer[] = [];
	const skipped: string[] = [];
	for (const entry of list(data.layers, "Ebenen")) {
		if (!isRecord(entry)) return fail("Ebene ist keine Beschreibung");
		const id = text(entry.id, "ID einer Ebene");
		if ([...layers.map((layer) => layer.id), ...skipped].includes(id))
			fail(`Ebene „${id}“ kommt doppelt vor`);
		switch (entry.kind) {
			case "grid":
				layers.push({
					id,
					kind: "grid",
					image: image(entry.image, `Bild der Ebene „${id}“`),
					box: box(entry.box, `Ausschnitt der Ebene „${id}“`),
				});
				break;
			case "rigid": {
				const anchor = text(entry.anchor, `Ankerpunkt der Ebene „${id}“`);
				if (!(anchor in anchors))
					fail(`Ebene „${id}“ hängt am unbekannten Ankerpunkt „${anchor}“`);
				layers.push({
					id,
					kind: "rigid",
					image: image(entry.image, `Bild der Ebene „${id}“`),
					box: box(entry.box, `Ausschnitt der Ebene „${id}“`),
					anchor,
				});
				break;
			}
			case "eyes":
				layers.push(eyes(id, entry));
				break;
			case "mouth":
				layers.push({ id, kind: "mouth", box: box(entry.box, "Mund") });
				break;
			case "choice":
				layers.push(choice(id, entry));
				break;
			default:
				skipped.push(id);
		}
	}
	if (layers.length === 0) fail("keine Ebene, die gezeichnet werden kann");

	const line = numbers(data.line, 3, "Konturfarbe");
	if (!line.every((channel) => channel >= 0 && channel <= 255))
		fail("Konturfarbe liegt außerhalb von 0..255");

	return {
		id: text(data.id, "ID"),
		body: box(data.body, "Körper"),
		line: [line[0] ?? 0, line[1] ?? 0, line[2] ?? 0],
		layers,
		skipped,
		anchors,
	};
}

/** Alle Bilder einer Figur, jedes einmal – zum Vorausladen. */
export function imagesOf(figure: Figure): string[] {
	const names = new Set<string>();
	for (const layer of figure.layers) {
		if (layer.kind === "choice")
			for (const option of layer.options) names.add(option.image);
		else if (layer.kind !== "mouth") names.add(layer.image);
		if (layer.kind === "eyes" && layer.glints) names.add(layer.glints.image);
	}
	return [...names];
}

/** Die gezeigte Fassung einer Auswahl-Ebene: die gewünschte, sonst die erste. */
export function optionOf(
	layer: ChoiceLayer,
	wanted: string | undefined,
): ChoiceOption {
	const first = layer.options[0] as ChoiceOption;
	return layer.options.find((option) => option.id === wanted) ?? first;
}

/**
 * Zeile des gewünschten Augenzustands im Bild. Kennt die Figur ihn nicht,
 * gilt der erste Zustand als Ersatz.
 */
export function eyeRow(eyes: EyesLayer, state: string): number {
	return Math.max(
		0,
		eyes.states.findIndex((known) => known.id === state),
	);
}

/**
 * UV-Ausschnitt eines Auges in einem Zustand (Bild: Ursprung unten links, Zeile 0 oben).
 * `rows`: Zeilen im Bild – die Augen haben eine je Zustand, die Glanzpunkte weniger.
 */
export function eyeUvs(
	eyes: EyesLayer,
	eye: number,
	row: number,
	rows = eyes.states.length,
): Box {
	const [left, bottom, right, top] = eyes.region;
	const [l, b, r, t] = eyes.boxes[eye] ?? eyes.region;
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

/** Zeile der Glanzpunkte zu einem Augenzustand, oder -1, wenn er keine hat. */
export function glintRow(eyes: EyesLayer, state: string): number {
	return eyes.glints ? eyes.glints.states.indexOf(state) : -1;
}

/**
 * Figuren unter `public/figuren/`: je Form des Kerns eine (seit M3.12), erzeugt mit
 * `sh blender/durchstich.sh`. Der Ordner heißt wie die Form; seit M2.7 auch das Ei.
 */
export const FIGURES = [
	"egg",
	"baby",
	"child-balanced",
	"child-lively",
	"child-gentle",
	"child-splashy",
	"teen-balanced",
	"teen-wild",
	"teen-gentle",
	"teen-round",
	"teen-explorer",
	"teen-splashy",
	"adult-playful",
	"adult-explorer",
	"adult-swimmer",
	"adult-acrobat",
	"adult-gourmand",
	"adult-cuddly",
	"adult-dutiful",
	"adult-rascal",
	"adult-balanced",
	"secret-star",
	"secret-heart",
	"secret-moon",
] as const;
export type FigureName = (typeof FIGURES)[number];

/**
 * Welche geladenen Figuren die Bühne freigeben darf (M3.21, CM2): alle außer den behaltenen,
 * der gewünschten und der gezeigten. Das Ei bleibt nicht eigens: Das Schlüpfen lädt es ohnehin
 * zusammen mit dem Baby.
 */
export function releasable(
	loaded: Iterable<string>,
	keep: readonly (string | undefined)[],
): string[] {
	const kept = new Set(keep);
	return [...loaded].filter((name) => !kept.has(name));
}
