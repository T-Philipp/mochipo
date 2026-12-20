/**
 * Kleine Rechen-Helfer. Reine Funktionen; auch Szene und Oberfläche nutzen sie.
 */

/** Begrenzt einen Wert auf die Spanne von `min` bis `max`. */
export const clamp = (value: number, min: number, max: number): number =>
	Math.max(min, Math.min(max, value));

/** Auf 0 bis 1 begrenzt; was sich nicht rechnen lässt (Teiler 0), zählt als 0. */
export const unit = (value: number): number =>
	Number.isFinite(value) ? clamp(value, 0, 1) : 0;
