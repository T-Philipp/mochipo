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
}

/** Farbton je Form des Kerns. Fehlt eine Form, gilt der Ersatz ihrer Stufe. */
const HUES: Readonly<Record<string, number>> = {
	baby: 0,
	"child-lively": -115,
	"child-gentle": -45,
	"teen-wild": -175,
	"teen-gentle": 55,
	"teen-round": 170,
	"adult-playful": -155,
	"adult-gourmand": -185,
	"adult-cuddly": 125,
	"adult-dutiful": 0,
	"adult-rascal": -85,
	"adult-balanced": -25,
	"secret-star": -160,
	"secret-heart": 115,
	"secret-moon": 65,
};

/** Stufen, die die kleine Figur zeigen; alle anderen zeigen die große. */
const SMALL_STAGES: readonly string[] = ["baby"];
/** Stufen ohne Figur: Das Ei bekommt seine Ebenen erst in M3.11. */
const NO_FIGURE: readonly string[] = ["egg"];
/** Stufen, in denen die Farbe verblasst. */
const FADED_STAGES: readonly string[] = ["senior"];
const FADED = 0.55;

/**
 * Aussehen für eine Form in einer Stufe. `undefined`: Es gibt (noch) keine Figur.
 * Unbekannte Formen und Stufen bekommen die große Figur in ihrer Grundfarbe.
 */
export function lookFor(form: string, stage: string): Look | undefined {
	if (NO_FIGURE.includes(stage)) return undefined;
	return {
		figure: SMALL_STAGES.includes(stage) ? "baby" : "adult",
		hue: HUES[form] ?? 0,
		saturation: FADED_STAGES.includes(stage) ? FADED : 1,
	};
}

/** Die Figur, wie sie gerendert wurde. */
export const plainLook = (figure: FigureName): Look => ({
	figure,
	hue: 0,
	saturation: 1,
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
