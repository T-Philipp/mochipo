/**
 * Sammeln, bewusst leicht (M2.15 e, Philipp 2026-12-17: „sonst wird das noch zu einem
 * Rollenspiel“): Nach einer gewonnenen Runde findet Mochipo manchmal ein Fundstück, das es
 * noch nicht hat. Es liegt danach im Zimmer an der Wand. Keine Währung, kein Tausch, nichts
 * zu kaufen; die Funde gehören zum jeweiligen Mochipo (`Pet.finds`). Reine Daten und
 * Funktionen; Bilder aus Blender.
 */

/** Alle Fundstücke, in der Reihenfolge, in der sie an der Wand liegen. */
export const FINDS = [
	"find-shell",
	"find-pebble",
	"find-feather",
	"find-clover",
	"find-marble",
	"find-star",
] as const;
export type Find = (typeof FINDS)[number];

/** So wahrscheinlich findet Mochipo nach einer gewonnenen Runde etwas (Platzhalter). */
export const FIND_CHANCE = 0.4;

/** Ein neuer Fund oder keiner; `roll` und `pick` von 0 bis unter 1. */
export function pickFind(
	found: readonly string[],
	roll: number,
	pick: number,
	chance = FIND_CHANCE,
): Find | undefined {
	if (roll >= chance) return undefined;
	const left = FINDS.filter((find) => !found.includes(find));
	return left[Math.min(left.length - 1, Math.floor(pick * left.length))];
}

/** Plätze vorn am Boden, Anteil der halben Bühnenbreite: links und rechts, nie vor Mochipo. */
const SPOTS = [-0.9, -0.74, -0.58, 0.58, 0.74, 0.9] as const;

/**
 * Wo die Funde im Zimmer liegen, in der Reihenfolge von `FINDS` (Szenen-Einheiten von der
 * Mitte; `reach`: halbe Breite der Bühne). Vorn am Boden, damit man sie auf jedem Gerät sieht.
 */
export function findSpot(
	find: Find,
	reach: number,
): { readonly x: number; readonly z: number } {
	return { x: (SPOTS[FINDS.indexOf(find)] ?? 0) * reach, z: 0.34 };
}
