/**
 * Format von `gegenstaende.json` aus Blender: die Bilder der Gegenstände, wo jeder Gegenstand
 * darin liegt und die kleinen Symbole für die Oberfläche. Reine Funktionen, ohne Browser. Wie
 * sich die Gegenstände bewegen, steht in `props.ts`.
 */

/** Ein Gegenstand in einem der Bilder der Gegenstände (`gegenstaende.json` aus Blender). */
export interface PropSprite {
	readonly id: string;
	/** In welchem Bild er liegt (`PropSheet.id`) und in welchem Feld, zeilenweise ab 0. */
	readonly sheet: string;
	readonly cell: number;
	/** Kantenlänge des quadratischen Bildes in der Welt. */
	readonly size: number;
	/** Standpunkt im Bild (Mitte der Standfläche, bei Bällen die Mitte), 0..1, Ursprung unten links. */
	readonly anchor: readonly [number, number];
	/** Was der Gegenstand im Bild einnimmt: links, unten, rechts, oben, 0..1. */
	readonly box: readonly [number, number, number, number];
	/** Nur Bälle: Radius in der Welt. */
	readonly radius?: number | undefined;
	/**
	 * In echter Größe zeigen, nicht vergrößert wie die übrigen Gegenstände (Schalenhälften,
	 * die genau zum Ei passen müssen).
	 */
	readonly trueSize?: boolean | undefined;
	/** Höhe über dem Boden, auf der das Teil im Ganzen sitzt (obere Schalenhälfte). */
	readonly seat?: number | undefined;
}

/** Derselbe Gegenstand, um `size` vergrößert (die große Seifenblase). */
export const scaledSprite = (
	sprite: PropSprite,
	size: number | undefined,
): PropSprite =>
	size === undefined
		? sprite
		: {
				...sprite,
				size: sprite.size * size,
				radius: sprite.radius && sprite.radius * size,
			};

/**
 * Ein Bild der Gegenstände, je eines nach Anlass: `basic` ist immer da, die übrigen kommen
 * erst in den Grafikspeicher, wenn etwas darauf gezeigt wird.
 */
export interface PropSheet {
	readonly id: string;
	readonly image: string;
	readonly rows: number;
}

/** Das Bild, das immer gebraucht wird. */
export const BASIC_SHEET = "basic";

/**
 * Kleine Bilder einiger Gegenstände für die Oberfläche: Gedankenblasen, Wünsche und Zähler. Ein eigenes Bild mit 160 px je Feld, zeilenweise in der Reihenfolge von `ids`.
 */
export interface PropSymbols {
	readonly image: string;
	readonly columns: number;
	readonly rows: number;
	readonly ids: readonly string[];
}

export interface PropAtlas {
	readonly columns: number;
	readonly sheets: readonly PropSheet[];
	readonly symbols?: PropSymbols | undefined;
	readonly sprites: readonly PropSprite[];
}

/** Liest die Symbole aus `gegenstaende.json`; fehlen sie oder sind kaputt, `undefined`. */
export function parseSymbols(input: unknown): PropSymbols | undefined {
	if (typeof input !== "object" || input === null) return undefined;
	const { image, columns, rows, ids } = input as Record<string, unknown>;
	if (
		typeof image !== "string" ||
		!isNumber(columns) ||
		!isNumber(rows) ||
		columns < 1 ||
		!Array.isArray(ids) ||
		!ids.every((id) => typeof id === "string") ||
		ids.length > columns * rows
	)
		return undefined;
	return { image, columns, rows, ids: ids as string[] };
}

/** Ausschnitt eines Symbols als CSS-Hintergrund: Größe und Lage in Prozent, oder `undefined`. */
export function symbolBackground(
	symbols: PropSymbols,
	id: string,
): { readonly size: string; readonly position: string } | undefined {
	const cell = symbols.ids.indexOf(id);
	if (cell < 0) return undefined;
	const column = cell % symbols.columns;
	const row = Math.floor(cell / symbols.columns);
	// Bei `background-position` in Prozent liegt 0 % am Anfang und 100 % am Ende
	const at = (index: number, count: number) =>
		count > 1 ? `${(index / (count - 1)) * 100}%` : "0%";
	return {
		size: `${symbols.columns * 100}% ${symbols.rows * 100}%`,
		position: `${at(column, symbols.columns)} ${at(row, symbols.rows)}`,
	};
}

const isNumber = (value: unknown): value is number =>
	typeof value === "number" && Number.isFinite(value);
const numbers = (value: unknown, length: number): number[] | undefined =>
	Array.isArray(value) && value.length === length && value.every(isNumber)
		? (value as number[])
		: undefined;

/** Liest `gegenstaende.json`; unbekannte Felder stören nicht, kaputte Bilder fallen weg. */
export function parseProps(input: unknown): PropAtlas {
	if (typeof input !== "object" || input === null)
		throw new Error("Gegenstände: keine Beschreibung");
	const raw = input as Record<string, unknown>;
	if (raw.version !== 2) throw new Error("Gegenstände: unbekannte Version");
	const { columns } = raw;
	if (!isNumber(columns) || columns < 1)
		throw new Error("Gegenstände: Raster fehlt");
	const sheets: PropSheet[] = [];
	for (const entry of Array.isArray(raw.sheets) ? raw.sheets : []) {
		if (typeof entry !== "object" || entry === null) continue;
		const { id, image, rows } = entry as Record<string, unknown>;
		if (typeof id !== "string" || typeof image !== "string" || !isNumber(rows))
			continue;
		sheets.push({ id, image, rows });
	}
	if (sheets.length === 0) throw new Error("Gegenstände: Bilder fehlen");
	const rowsOf = new Map(sheets.map((sheet) => [sheet.id, sheet.rows]));
	const sprites: PropSprite[] = [];
	for (const entry of Array.isArray(raw.sprites) ? raw.sprites : []) {
		if (typeof entry !== "object" || entry === null) continue;
		const sprite = entry as Record<string, unknown>;
		const anchor = numbers(sprite.anchor, 2);
		const box = numbers(sprite.box, 4);
		const rows =
			typeof sprite.sheet === "string" ? rowsOf.get(sprite.sheet) : undefined;
		if (
			typeof sprite.id !== "string" ||
			rows === undefined ||
			!isNumber(sprite.cell) ||
			sprite.cell < 0 ||
			sprite.cell >= rows * columns ||
			!isNumber(sprite.size) ||
			!anchor ||
			!box
		)
			continue;
		sprites.push({
			id: sprite.id,
			sheet: sprite.sheet as string,
			cell: sprite.cell,
			size: sprite.size,
			anchor: anchor as [number, number],
			box: box as [number, number, number, number],
			radius: isNumber(sprite.radius) ? sprite.radius : undefined,
			trueSize: sprite.trueSize === true ? true : undefined,
			seat: isNumber(sprite.seat) ? sprite.seat : undefined,
		});
	}
	return { columns, sheets, symbols: parseSymbols(raw.symbols), sprites };
}

/** Bildausschnitt eines Felds im Raster eines Bilds: links, unten, rechts, oben (Ursprung unten links). */
export function spriteUvs(
	atlas: { readonly columns: number; readonly rows: number },
	index: number,
): [number, number, number, number] {
	const column = index % atlas.columns;
	const row = Math.floor(index / atlas.columns);
	return [
		column / atlas.columns,
		1 - (row + 1) / atlas.rows,
		(column + 1) / atlas.columns,
		1 - row / atlas.rows,
	];
}

/**
 * Die Gegenstände in der Größe der Bühne: um `scale` größer als in Blender, damit sie neben
 * Mochipo nicht zu klein wirken. Was in echter Größe gilt (`trueSize`, die Schalenhälften),
 * passt so genau zur Figur. `extra`: je Kennung noch einmal größer.
 */
export function atStageSize(
	atlas: PropAtlas,
	scale: number,
	extra: Readonly<Record<string, number>> = {},
): PropAtlas {
	return {
		...atlas,
		sprites: atlas.sprites.map((sprite) => {
			const grow = sprite.trueSize ? 1 : scale * (extra[sprite.id] ?? 1);
			return {
				...sprite,
				size: sprite.size * grow,
				radius: sprite.radius && sprite.radius * grow,
				seat: sprite.seat && sprite.seat * grow,
			};
		}),
	};
}
