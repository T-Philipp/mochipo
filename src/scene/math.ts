/**
 * Rechen-Helfer der Darstellung. Reine Funktionen; Begrenzen (`clamp`, `unit`) liegt im Kern
 * (`src/core/math.ts`).
 */
import { clamp } from "../core/math";

/** Weiche Stufe von 0 nach 1: flach an beiden Enden, außerhalb von 0..1 begrenzt. */
export const smoothstep = (t: number): number => {
	const x = clamp(t, 0, 1);
	return x * x * (3 - 2 * x);
};

/** Nähert `from` um den Anteil `amount` an `to` an. */
export const mix = (from: number, to: number, amount: number): number =>
	from + (to - from) * amount;

/**
 * Anteil, den ein sanftes Nachlaufen in `seconds` aufholt: `rate` je Sekunde, unabhängig
 * davon, wie lang ein Bild dauert.
 */
export const catchUp = (rate: number, seconds: number): number =>
	1 - Math.exp(-rate * seconds);

/** Läuft von `from` sanft auf `to` zu, mit `rate` je Sekunde (siehe `catchUp`). */
export const smooth = (
	from: number,
	to: number,
	rate: number,
	seconds: number,
): number => mix(from, to, catchUp(rate, seconds));

/**
 * Wählt eine Stelle aus `count`: zufällig, aber nie zweimal hintereinander dieselbe.
 * `previous`: die zuletzt gewählte Stelle, `roll`: eine Zahl von 0 bis unter 1.
 */
export function pickOther(
	count: number,
	previous: number | undefined,
	roll: number,
): number {
	if (count <= 1) return 0;
	if (previous === undefined)
		return Math.min(count - 1, Math.floor(roll * count));
	// Unter den übrigen wählen und die zuletzt gewählte überspringen
	const pick = Math.min(count - 2, Math.floor(roll * (count - 1)));
	return pick >= previous ? pick + 1 : pick;
}
