/**
 * Eins aus einer Liste nach einer Zufallszahl `roll` von 0 bis unter 1. Rein; die Zahl kommt
 * herein, damit es sich prüfen lässt.
 */

/** Stelle in einer Liste von `count` Einträgen; bei leerer Liste −1. */
export const indexAt = (count: number, roll: number): number =>
	Math.min(count - 1, Math.floor(roll * count));

/** Der Eintrag zu `roll`; bei leerer Liste `undefined`. */
export function pickAt<T>(list: readonly [T, ...T[]], roll: number): T;
export function pickAt<T>(list: readonly T[], roll: number): T | undefined;
export function pickAt<T>(list: readonly T[], roll: number): T | undefined {
	return list[indexAt(list.length, roll)];
}
