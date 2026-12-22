/**
 * Laden der Szene aus `public/figuren/`: Beschreibungen holen und prüfen, Bilder dekodieren,
 * die Bilder der Gegenstände nach Bedarf. Was hier geladen wird, hängt nicht am Grafik-Kontext:
 * Geht er verloren, baut die Bühne daraus Gitter und Texturen neu auf.
 */
import { REFERENCE_WIDTH, type Rig, rigFromBox } from "./deform";
import { mouthAnchorFromBox } from "./face";
import { type Figure, imagesOf, parseFigure } from "./figure";
import { PROP_EXTRA, PROP_SCALE } from "./layout";
import {
	atStageSize,
	type PropAtlas,
	type PropSheet,
	parseProps,
} from "./prop-atlas";

/** Ordner der Figuren, der Effekt-Bilder und der Gegenstände, mit „/“ am Ende. */
export const FIGURES_BASE = `${import.meta.env.BASE_URL}figuren/`;

/** Holt eine Beschreibung als JSON. `missing`: Meldung, wenn die Datei fehlt. */
async function fetchJson(url: string, missing: string): Promise<unknown> {
	const response = await fetch(url);
	if (!response.ok) throw new Error(missing);
	return response.json() as Promise<unknown>;
}

/** Lädt ein Bild. Es bleibt im Speicher, damit die Textur nach einem verlorenen Kontext neu entstehen kann. */
export async function loadImage(url: string): Promise<HTMLImageElement> {
	const image = new Image();
	image.src = url;
	await image.decode();
	return image;
}

/** Eine geladene Figur: Beschreibung und Bilder. */
export interface Loaded {
	readonly figure: Figure;
	readonly images: ReadonlyMap<string, HTMLImageElement>;
	readonly rig: Rig;
	/** Größe im Verhältnis zur ausgeglichenen Erwachsenen (`REFERENCE_WIDTH`). */
	readonly unit: number;
	/** Mitte des Mundes in Ruhe, in Bildkoordinaten. */
	readonly mouth: { readonly x: number; readonly y: number };
}

/** Mund in Ruhe; ohne Mund-Ebene etwas über der Körpermitte. */
function restingMouth(figure: Figure, rig: Rig): { x: number; y: number } {
	const layer = figure.layers.find((each) => each.kind === "mouth");
	if (layer?.kind === "mouth") {
		const { x, y } = mouthAnchorFromBox(layer.box);
		return { x, y };
	}
	return { x: rig.groundX, y: rig.groundY + rig.height * 0.45 };
}

/** Lädt eine Figur aus ihrem Ordner unter `base`: Beschreibung und alle Bilder. */
export async function loadFigure(base: string, name: string): Promise<Loaded> {
	const folder = `${base}${name}/`;
	const figure = parseFigure(
		await fetchJson(`${folder}figur.json`, `Figur „${name}“ fehlt`),
	);
	for (const skipped of figure.skipped)
		console.warn(`Figur ${figure.id}: Ebene „${skipped}“ übersprungen`);
	const names = imagesOf(figure);
	const images = await Promise.all(
		names.map((image) => loadImage(folder + image)),
	);
	const rig = rigFromBox(figure.body);
	return {
		figure,
		images: new Map(
			names.map((image, i) => [image, images[i] as HTMLImageElement]),
		),
		rig,
		unit: rig.width / REFERENCE_WIDTH,
		mouth: restingMouth(figure, rig),
	};
}

/** Lädt das Bild der Effekte, wie es `effekte.json` nennt. */
export async function loadEffects(base: string): Promise<HTMLImageElement> {
	const meta = (await fetchJson(
		`${base}effekte.json`,
		"Effekt-Beschreibung fehlt",
	)) as { image?: unknown };
	if (typeof meta.image !== "string") throw new Error("Effekt-Bilder fehlen");
	return loadImage(base + meta.image);
}

/** Lädt `gegenstaende.json`, die Gegenstände schon in der Größe der Bühne. */
export async function loadPropAtlas(base: string): Promise<PropAtlas> {
	const atlas = parseProps(
		await fetchJson(`${base}gegenstaende.json`, "Gegenstände fehlen"),
	);
	return atStageSize(atlas, PROP_SCALE, PROP_EXTRA);
}

/** Fehlt ein Bild der Gegenstände, versucht der Lader es frühestens so viel später neu (ms). */
export const SHEET_RETRY_MS = 30_000;

/** Lädt die Bilder der Gegenstände, jedes einmal und erst, wenn es gebraucht wird. */
export interface SheetLoader<Image> {
	/** Lädt ein Bild; scheitert es, scheitert auch das Versprechen. */
	load(id: string): Promise<void>;
	/**
	 * Lädt ein Bild, ohne auf die Antwort zu warten (jedes Bild der Bühne darf fragen). Scheitert
	 * es, meldet der Lader das einmal, nicht je Frage.
	 */
	request(id: string): void;
	/** Lädt das Bild gerade, oder ist es schon da? */
	started(id: string): boolean;
	/** Die geladenen Bilder je Bild der Gegenstände. */
	readonly images: ReadonlyMap<string, Image>;
}

export function createSheetLoader<Image>(options: {
	/** Das Bild der Gegenstände zu einer Kennung, solange die Beschreibung fehlt `undefined`. */
	readonly sheet: (id: string) => PropSheet | undefined;
	/** Lädt die Datei eines Bilds. */
	readonly decode: (sheet: PropSheet) => Promise<Image>;
	/** Ein Bild ist da. */
	readonly onImage: (id: string) => void;
	/** Uhr in ms; sie zählt nur, wann ein Versuch gescheitert ist. */
	readonly now: () => number;
	readonly report: (error: unknown) => void;
}): SheetLoader<Image> {
	const images = new Map<string, Image>();
	const pending = new Map<string, Promise<void>>();
	/** Wann ein Bild zuletzt gescheitert ist: nicht in jedem Bild der Bühne neu fragen. */
	const failed = new Map<string, number>();

	function load(id: string): Promise<void> {
		const running = pending.get(id);
		if (running) return running;
		const sheet = options.sheet(id);
		if (!sheet) return Promise.resolve();
		const lastFailed = failed.get(id);
		if (lastFailed !== undefined && options.now() - lastFailed < SHEET_RETRY_MS)
			return Promise.resolve();
		const next = options.decode(sheet).then(
			(image) => {
				failed.delete(id);
				images.set(id, image);
				options.onImage(id);
			},
			(error: unknown) => {
				pending.delete(id);
				failed.set(id, options.now());
				throw error;
			},
		);
		pending.set(id, next);
		return next;
	}

	return {
		load,
		request(id) {
			if (!pending.has(id)) load(id).catch(options.report);
		},
		started: (id) => pending.has(id),
		images,
	};
}
