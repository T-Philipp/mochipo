/**
 * Augen der Figur (M2.3, aus der Bühne der Werkbank herausgezogen): Wechsel zwischen
 * Zuständen, Öffnung der Lider und Lage eines Auges auf dem verformten Körper.
 * Reine Funktionen, ohne Browser.
 */

/** Dauer des Wechsels zwischen zwei Augenzuständen in Sekunden: zu, tauschen, auf. */
export const EYE_SWAP = 0.16;
/** So weit bleiben die Augen beim Blinzeln und beim Tauschen offen: ein Strich, nie nichts. */
export const EYE_SLIT = 0.06;

export interface EyeMotion {
	/** Der Zustand, dessen Bild gerade zu sehen ist. */
	readonly shown: string;
	/** Rest des laufenden Wechsels in Sekunden; 0 = kein Wechsel. */
	readonly swap: number;
}

/**
 * Führt die Augen einen Zeitschritt weiter. Ein neuer Zustand kommt wie ein Blinzeln:
 * Die Augen gehen zu, in der Mitte wechselt das Bild, dann gehen sie wieder auf.
 */
export function stepEyes(
	eyes: EyeMotion,
	wanted: string,
	seconds: number,
): EyeMotion {
	if (eyes.swap > 0) {
		const swap = Math.max(0, eyes.swap - seconds);
		const half = EYE_SWAP / 2;
		// Getauscht wird genau einmal: beim Überschreiten der Mitte
		const shown = eyes.swap > half && swap <= half ? wanted : eyes.shown;
		return { shown, swap };
	}
	if (eyes.shown !== wanted) return { shown: eyes.shown, swap: EYE_SWAP };
	return eyes;
}

/**
 * Öffnung der Augen, 0..1. `blinks`: Der gezeigte Zustand hat Lider (aus der Figur);
 * nur dann wirken die Haltung (`lids`, 0..1) und das Blinzeln.
 */
export function eyeOpening(
	eyes: EyeMotion,
	blinks: boolean,
	lids: number,
	blinking: boolean,
): number {
	const swap = eyes.swap > 0 ? Math.abs(1 - (2 * eyes.swap) / EYE_SWAP) : 1;
	const lid = blinks ? lids * (blinking ? EYE_SLIT : 1) : 1;
	return Math.max(EYE_SLIT, lid * swap);
}

/** Ein Auge in Ruhe: Mitte und Ecken seines Bildausschnitts relativ zur Mitte. */
export interface EyeRest {
	readonly x: number;
	readonly y: number;
	readonly left: number;
	readonly right: number;
	readonly bottom: number;
	readonly top: number;
}

/** Bringt einen Punkt der Ruheform an seine Stelle in der verformten Figur. */
export type Place = (
	x: number,
	y: number,
	out: Float32Array | number[],
	offset?: number,
) => void;

/** So stark folgen die Augen der Verzerrung des Gelees: Sie sitzen darauf, zerfließen aber nicht ganz mit. */
const FOLLOW = 0.6;
const STEP = 0.01;
const here = [0, 0];
const right = [0, 0];
const above = [0, 0];

/**
 * Ecken eines Auges auf dem verformten Körper: unten links, unten rechts, oben links,
 * oben rechts – je x und y nach `out`. Die Mitte wandert ganz mit, die Form nur zum Teil.
 * `open` staucht das Auge um seine Mitte, `gazeX` und `gazeY` verschieben den Blick.
 */
export function eyeQuad(
	place: Place,
	eye: EyeRest,
	open: number,
	gazeX: number,
	gazeY: number,
	out: Float32Array | number[],
): void {
	place(eye.x, eye.y, here);
	place(eye.x + STEP, eye.y, right);
	place(eye.x, eye.y + STEP, above);
	const [cx = 0, cy = 0] = here;
	// Wie der Körper an dieser Stelle streckt und schert, zu `FOLLOW` Teilen übernommen
	const ax = 1 + (((right[0] ?? 0) - cx) / STEP - 1) * FOLLOW;
	const ay = (((right[1] ?? 0) - cy) / STEP) * FOLLOW;
	const bx = (((above[0] ?? 0) - cx) / STEP) * FOLLOW;
	const by = 1 + (((above[1] ?? 0) - cy) / STEP - 1) * FOLLOW;
	let n = 0;
	for (const oy of [eye.bottom * open, eye.top * open]) {
		for (const ox of [eye.left, eye.right]) {
			out[n++] = cx + gazeX + ax * ox + bx * oy;
			out[n++] = cy + gazeY + ay * ox + by * oy;
		}
	}
}
