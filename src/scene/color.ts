/**
 * Farben der Darstellung: Farbmatrizen zum Umfärben und kleine Rechnungen mit Farben. Reine
 * Funktionen, ohne Browser.
 *
 * Zwei Maßstäbe kommen vor: Die Konturfarbe aus `figur.json` und alles, was `Painter.fill`
 * zeichnet, rechnen in 0..255; Färbungen der Bühne (Licht, Boden, Bissen) in 0..1.
 */

/** Rot, Grün, Blau. */
export type Color = readonly [number, number, number];

/** Farbmatrix, zeilenweise (3 × 3). */
export type Tint = readonly number[];

/** Farbmatrix, die nichts ändert. */
export const NO_TINT: Tint = [1, 0, 0, 0, 1, 0, 0, 0, 1];

/** Zwei Farbmatrizen nacheinander: erst `second`, dann `first`. */
export const combined = (first: Tint, second: Tint): number[] =>
	Array.from({ length: 9 }, (_, i) => {
		const row = Math.floor(i / 3) * 3;
		const column = i % 3;
		return [0, 1, 2].reduce(
			(sum, k) => sum + (first[row + k] ?? 0) * (second[k * 3 + column] ?? 0),
			0,
		);
	});

/** Farbmatrix, die jeden Kanal mit einem Faktor malnimmt. */
export const diagonal = (color: Color): number[] => [
	color[0],
	0,
	0,
	0,
	color[1],
	0,
	0,
	0,
	color[2],
];

/** Je Kanal zwischen Weiß (`amount` 0) und `color` (`amount` 1), in 0..1. */
export const shaded = (color: Color, amount: number): Color => [
	1 + (color[0] - 1) * amount,
	1 + (color[1] - 1) * amount,
	1 + (color[2] - 1) * amount,
];

/** Kanalweise malgenommen. */
export const times = (color: Color, factors: Color): Color => [
	color[0] * factors[0],
	color[1] * factors[1],
	color[2] * factors[2],
];

/** Eine Farbe in 0..255, um den Anteil `amount` zu Weiß aufgehellt, als 0..1. */
export const lightened = (color: Color, amount: number): Color => [
	(color[0] + (255 - color[0]) * amount) / 255,
	(color[1] + (255 - color[1]) * amount) / 255,
	(color[2] + (255 - color[2]) * amount) / 255,
];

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
export function tintColor(matrix: Tint, color: Color): Color {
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
