/**
 * Sammeln, bewusst leicht, damit es kein Rollenspiel wird: Nach einer gewonnenen Runde findet Mochipo manchmal ein Fundstück, das es
 * noch nicht hat. Es liegt danach im Zimmer vorn am Boden. Keine Währung, kein Tausch, nichts
 * zu kaufen; die Funde gehören zum jeweiligen Mochipo (`Pet.finds`). Reine Daten und
 * Funktionen; Bilder aus Blender.
 */
import { BALANCE } from "../../core/balance";
import { offeredAt } from "../../core/forms";
import type { StageId } from "../../core/types";
import { pickAt } from "./pick";
import { FRONT_Z } from "./places";

/** Die frühen Funde, in der Reihenfolge ihrer Plätze vorn am Boden des Zimmers (`findSpot`). */
export const EARLY_FINDS = [
	"find-shell",
	"find-pebble",
	"find-feather",
	"find-clover",
	"find-marble",
	"find-star",
] as const;

/**
 * Späte Funde: nur Erwachsene finden sie, höchstens alle `lateEveryDays` Tage
 * einen. Sie stehen auf dem Wandbrett im Zimmer (`shelfSpot`), in dieser Reihenfolge.
 */
export const LATE_FINDS = [
	"find-acorn",
	"find-button",
	"find-key",
	"find-seaglass",
] as const;

/** Ab dieser Stufe gibt es die späten Funde und das Wandbrett. */
const LATE_FROM: StageId = "adult";

export const FINDS = [...EARLY_FINDS, ...LATE_FINDS] as const;
export type Find = (typeof FINDS)[number];
export type LateFind = (typeof LATE_FINDS)[number];

export const isLate = (find: string): find is LateFind =>
	(LATE_FINDS as readonly string[]).includes(find);

/** Hängt im Zimmer das Wandbrett? Ab der Erwachsenenzeit, auch noch leer: Da kommt noch was. */
export const shelfHere = (stage: StageId): boolean =>
	offeredAt({ from: LATE_FROM }, stage);

/** Wonach sich die späten Funde richten. */
export interface FindTime {
	readonly stage: StageId;
	/** Heutiger Ortstag. */
	readonly day: number;
	/** Ortstag des letzten späten Funds, falls es einen gab. */
	readonly lateFindDay?: number | undefined;
}

/**
 * Ein neuer Fund oder keiner; `roll` und `pick` von 0 bis unter 1. Die frühen gibt es immer,
 * die späten erst als Erwachsener und höchstens alle `lateEveryDays` Tage einen.
 */
export function pickFind(
	found: readonly string[],
	roll: number,
	pick: number,
	time?: FindTime,
): Find | undefined {
	const { finds } = BALANCE;
	if (roll >= finds.chance) return undefined;
	const lateOpen =
		time !== undefined &&
		shelfHere(time.stage) &&
		(time.lateFindDay === undefined ||
			time.day - time.lateFindDay >= finds.lateEveryDays);
	const left = FINDS.filter(
		(find) => !found.includes(find) && (!isLate(find) || lateOpen),
	);
	return pickAt(left, pick);
}

/** Plätze vorn am Boden, Anteil der halben Bühnenbreite: links und rechts, nie vor Mochipo. */
const SPOTS = [-0.9, -0.74, -0.58, 0.58, 0.74, 0.9] as const;

/**
 * Wo die frühen Funde im Zimmer liegen, in der Reihenfolge von `EARLY_FINDS` (Szenen-Einheiten
 * von der Mitte; `reach`: halbe Breite der Bühne). Vorn am Boden, damit man sie auf jedem
 * Gerät sieht.
 */
export function findSpot(
	find: Find,
	reach: number,
): { readonly x: number; readonly z: number } {
	const index = (EARLY_FINDS as readonly string[]).indexOf(find);
	return { x: (SPOTS[index] ?? 0) * reach, z: FRONT_Z };
}

/** Die späten Funde stehen so weit über dem Brett. */
const ON_SHELF = 0.03;

/**
 * Das Wandbrett im Zimmer: links an der Wand, Szenen-Einheiten von der Mitte, `h` über dem
 * Boden. Es hängt unter dem Bild und links neben den Blasen über Mochipo (im niedrigen Querformat verdecken sie es zum Teil), auf breiten
 * Bildschirmen rechts vom Fenster; darum hängt es nicht an der Breite der Bühne. Die späten
 * Funde stehen nebeneinander darauf.
 */
export const SHELF = { x: -0.31, z: -0.3, h: 0.26, width: 0.27 } as const;

export function shelfSpot(find: LateFind): {
	readonly x: number;
	readonly z: number;
	readonly h: number;
} {
	const index = LATE_FINDS.indexOf(find);
	const step = SHELF.width / (LATE_FINDS.length - 1);
	return {
		x: SHELF.x - SHELF.width / 2 + index * step,
		z: SHELF.z,
		h: SHELF.h + ON_SHELF,
	};
}
