/**
 * Aussehen je Form (M2.3) – Platzhalter, bis die echten Formen da sind (M3.6, M3.8):
 * Es gibt nur die zwei Figuren aus dem Durchstich, jede Form färbt eine davon um.
 * Reine Daten und Funktionen.
 *
 * Mit den echten Formen wird aus dem Eintrag je Form der Name ihrer eigenen Figur;
 * die Färbung entfällt oder dient dann Skins.
 */
import type { FigureName } from "./figure";

export interface Look {
	/** Ordner der Figur unter `public/figuren/`. */
	readonly figure: FigureName;
	/** Drehung des Farbtons in Grad, 0 = wie gerendert. */
	readonly hue: number;
	/** Sättigung, 1 = wie gerendert. */
	readonly saturation: number;
	/** Größe, 1 = wie gerendert. Lässt Mochipo von Stufe zu Stufe sichtbar wachsen. */
	readonly scale: number;
}

/**
 * Farbton je Form des Kerns, als Drehung gegenüber dem gerenderten Blau. Fehlt eine
 * Form, gilt 0. Fortschritt soll erkennbar sein (Philipp, 2026-12-16): Die Formen einer
 * Stufe liegen weit auseinander – bei den Erwachsenen 40 Grad, das unterscheidet man
 * noch gut –, und zwei aufeinanderfolgende Stufen trennen zusätzlich Größe und Farbkraft.
 */
const HUES: Readonly<Record<string, number>> = {
	baby: 0,
	"child-lively": 160,
	"child-gentle": -80,
	"teen-wild": 130,
	"teen-gentle": -30,
	"teen-round": -150,
	"adult-gourmand": -180,
	"secret-star": -140,
	"adult-rascal": -100,
	"adult-balanced": -60,
	"adult-dutiful": -20,
	"secret-moon": 20,
	"adult-playful": 60,
	"adult-cuddly": 100,
	"secret-heart": 140,
};

/**
 * Größe der großen Figur je Stufe; fehlt eine Stufe, gilt 1. Das Baby ist als eigene
 * Figur 0,62 so breit wie die große – so wächst Mochipo in gleichmäßigen Schritten.
 */
const STAGE_SCALE: Readonly<Record<string, number>> = {
	child: 0.75,
	teen: 0.87,
};
/** Farbkraft je Stufe; fehlt eine Stufe, gilt 1. Mit dem Alter kräftiger, als Senior verblasst. */
const STAGE_SATURATION: Readonly<Record<string, number>> = {
	child: 0.75,
	adult: 1.4,
	senior: 0.6,
};
/**
 * Reifungen, solange ihre eigene Ebene fehlt (M3.9): Die Reifeform ist der Höhepunkt
 * und soll sich abheben – etwas größer, kräftiger. Faktoren auf Größe und Farbkraft.
 */
const GROWTH_BOOST: Readonly<
	Record<string, { readonly scale: number; readonly saturation: number }>
> = { bloom: { scale: 1.08, saturation: 1.3 } };
/** Stufen, die die kleine Figur zeigen; alle anderen zeigen die große. */
const SMALL_STAGES: readonly string[] = ["baby"];
/** Stufen ohne Figur: Das Ei bekommt seine Ebenen erst in M3.11. */
const NO_FIGURE: readonly string[] = ["egg"];

/**
 * Aussehen für eine Form in einer Stufe, mit den erreichten Reifungen. `undefined`: Es
 * gibt (noch) keine Figur. Unbekannte Formen und Stufen bekommen die große Figur in
 * ihrer Grundfarbe.
 */
export function lookFor(
	form: string,
	stage: string,
	growths: readonly string[] = [],
): Look | undefined {
	if (NO_FIGURE.includes(stage)) return undefined;
	let scale = STAGE_SCALE[stage] ?? 1;
	let saturation = STAGE_SATURATION[stage] ?? 1;
	for (const growth of growths) {
		const boost = GROWTH_BOOST[growth];
		if (!boost) continue;
		scale *= boost.scale;
		saturation *= boost.saturation;
	}
	return {
		figure: SMALL_STAGES.includes(stage) ? "baby" : "adult",
		hue: HUES[form] ?? 0,
		saturation,
		scale,
	};
}

/** Die Figur, wie sie gerendert wurde. */
export const plainLook = (figure: FigureName): Look => ({
	figure,
	hue: 0,
	saturation: 1,
	scale: 1,
});

/** Anteile von Rot, Grün und Blau an der Helligkeit, wie in den Farbfiltern von SVG und CSS. */
const LUMA = [0.213, 0.715, 0.072] as const;

/**
 * Farbmatrix für eine Drehung des Farbtons und eine Sättigung, zeilenweise (3 × 3) –
 * dieselbe Rechnung wie `hue-rotate()` und `saturate()` in CSS. Grau bleibt Grau, die
 * Helligkeit bleibt erhalten. Sie wirkt auch auf Farben mit vormultipliziertem Alpha,
 * weil sie linear ist.
 */
export function tintMatrix(hue: number, saturation: number): number[] {
	const angle = (hue * Math.PI) / 180;
	const cos = Math.cos(angle) * saturation;
	const sin = Math.sin(angle) * saturation;
	const [r, g, b] = LUMA;
	return [
		r + cos * (1 - r) + sin * -r,
		g + cos * -g + sin * -g,
		b + cos * -b + sin * (1 - b),
		r + cos * -r + sin * 0.143,
		g + cos * (1 - g) + sin * 0.14,
		b + cos * -b + sin * -0.283,
		r + cos * -r + sin * -(1 - r),
		g + cos * -g + sin * g,
		b + cos * (1 - b) + sin * b,
	];
}

/** Wendet eine Farbmatrix auf eine Farbe an (0..255), begrenzt auf den gültigen Bereich. */
export function tintColor(
	matrix: readonly number[],
	color: readonly [number, number, number],
): [number, number, number] {
	const row = (i: number) =>
		Math.min(
			255,
			Math.max(
				0,
				(matrix[i] ?? 0) * color[0] +
					(matrix[i + 1] ?? 0) * color[1] +
					(matrix[i + 2] ?? 0) * color[2],
			),
		);
	return [row(0), row(3), row(6)];
}
