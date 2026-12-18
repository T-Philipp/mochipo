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
 * Lage eines Auges auf dem verformten Körper: Mitte samt Blick (`x`, `y`) und wie der Körper
 * dort streckt und schert, zu `FOLLOW` Teilen übernommen (`ax`, `ay` für x, `bx`, `by` für y).
 */
export interface EyeFrame {
	readonly x: number;
	readonly y: number;
	readonly ax: number;
	readonly ay: number;
	readonly bx: number;
	readonly by: number;
}

/** Misst, wie der Körper an der Augenmitte liegt. Die Mitte wandert ganz mit, die Form nur zum Teil. */
export function eyeFrame(
	place: Place,
	eye: EyeRest,
	gazeX: number,
	gazeY: number,
): EyeFrame {
	place(eye.x, eye.y, here);
	place(eye.x + STEP, eye.y, right);
	place(eye.x, eye.y + STEP, above);
	const [cx = 0, cy = 0] = here;
	return {
		x: cx + gazeX,
		y: cy + gazeY,
		ax: 1 + (((right[0] ?? 0) - cx) / STEP - 1) * FOLLOW,
		ay: (((right[1] ?? 0) - cy) / STEP) * FOLLOW,
		bx: (((above[0] ?? 0) - cx) / STEP) * FOLLOW,
		by: 1 + (((above[1] ?? 0) - cy) / STEP - 1) * FOLLOW,
	};
}

/**
 * Derselbe Rahmen ohne Strecken und Scheren, nur gleichmäßig so groß wie das Auge: für die
 * Glanzpunkte (M3.17), die beim Verformen nicht mitverzerren sollen.
 */
export function rigidFrame(frame: EyeFrame): EyeFrame {
	const scale = Math.sqrt(
		Math.max(0.01, Math.abs(frame.ax * frame.by - frame.ay * frame.bx)),
	);
	return { x: frame.x, y: frame.y, ax: scale, ay: 0, bx: 0, by: scale };
}

/** Ein Punkt relativ zur Augenmitte, gebracht an seine Stelle im Rahmen. */
export function framePoint(
	frame: EyeFrame,
	ox: number,
	oy: number,
	out: Float32Array | number[],
	offset = 0,
): void {
	out[offset] = frame.x + frame.ax * ox + frame.bx * oy;
	out[offset + 1] = frame.y + frame.ay * ox + frame.by * oy;
}

/**
 * Ecken eines Ausschnitts relativ zur Augenmitte: unten links, unten rechts, oben links,
 * oben rechts – je x und y nach `out`.
 */
export function frameQuad(
	frame: EyeFrame,
	left: number,
	right: number,
	bottom: number,
	top: number,
	out: Float32Array | number[],
): void {
	framePoint(frame, left, bottom, out, 0);
	framePoint(frame, right, bottom, out, 2);
	framePoint(frame, left, top, out, 4);
	framePoint(frame, right, top, out, 6);
}

/**
 * Ecken eines Auges auf dem verformten Körper: unten links, unten rechts, oben links,
 * oben rechts – je x und y nach `out`. Die Mitte wandert ganz mit, die Form nur zum Teil.
 * `open` staucht das Auge um seine Mitte, `gazeX` und `gazeY` verschieben den Blick.
 * So wechseln die Zustände ohne Lid (Lachen, zu, Spirale, zusammengekniffen).
 */
export function eyeQuad(
	place: Place,
	eye: EyeRest,
	open: number,
	gazeX: number,
	gazeY: number,
	out: Float32Array | number[],
): void {
	frameQuad(
		eyeFrame(place, eye, gazeX, gazeY),
		eye.left,
		eye.right,
		eye.bottom * open,
		eye.top * open,
		out,
	);
}

/** Umriss eines Auges relativ zu seiner Mitte (aus `outlines` der Figur). */
export interface Outline {
	readonly left: number;
	readonly right: number;
	readonly bottom: number;
	readonly top: number;
}

/** Ab dieser Öffnung ist das Lid ganz oben und nicht mehr zu sehen. */
export const LID_HIDDEN = 0.98;

/** Wo das Lid steht: Oberkante dessen, was vom Auge zu sehen ist, und der Lidstrich. */
export interface Lid {
	/** Oberkante des sichtbaren Ausschnitts, relativ zur Augenmitte. */
	readonly top: number;
	/** Der Lidstrich: Mitte und halbe Breite, relativ zur Augenmitte; fehlt bei offenem Auge. */
	readonly line?: {
		readonly x: number;
		readonly y: number;
		readonly half: number;
	};
}

/**
 * Das Lid (M3.17, BT): Statt das Auge zu stauchen, deckt es das Auge von oben ab. `open` 1
 * zeigt alles, kleiner fällt das Lid über den Umriss. Der Lidstrich ist so breit wie das
 * Auge auf seiner Höhe; `thickness` ist seine Stärke, damit er die Schnittkante deckt.
 */
export function lidOf(
	eye: EyeRest,
	outline: Outline,
	open: number,
	thickness: number,
): Lid {
	if (open >= LID_HIDDEN) return { top: eye.top };
	const y = outline.bottom + (outline.top - outline.bottom) * Math.max(0, open);
	const middleY = (outline.top + outline.bottom) / 2;
	const halfHeight = (outline.top - outline.bottom) / 2;
	const halfWidth = (outline.right - outline.left) / 2;
	const t = halfHeight > 0 ? (y - middleY) / halfHeight : 0;
	return {
		top: Math.max(eye.bottom, Math.min(eye.top, y + thickness / 2)),
		line: {
			x: (outline.left + outline.right) / 2,
			y,
			// Etwas breiter als das Auge, damit der Strich an die Kontur stößt
			half: halfWidth * Math.sqrt(Math.max(0, 1 - t * t)) + thickness / 2,
		},
	};
}

/**
 * UV-Ausschnitt eines Auges, oben bis `top` abgeschnitten: `uvs` im Format unten links,
 * unten rechts, oben links, oben rechts. Schreibt nach `out`.
 */
export function cutUvs(
	uvs: Float32Array,
	eye: EyeRest,
	top: number,
	out: Float32Array,
): void {
	const share =
		eye.top > eye.bottom ? (top - eye.bottom) / (eye.top - eye.bottom) : 1;
	const bottomV = uvs[1] ?? 0;
	const topV = bottomV + ((uvs[5] ?? 1) - bottomV) * share;
	out.set(uvs);
	out[5] = topV;
	out[7] = topV;
}

/**
 * Zittern der Glanzpunkte bei feuchten Augen (M3.17, BT): ein kleiner Versatz relativ zur
 * Augenmitte, `amount` in Bildkoordinaten. Beide Augen zittern etwas verschieden.
 */
export function shimmer(
	time: number,
	eye: number,
	amount: number,
): readonly [number, number] {
	const phase = eye * 1.7;
	return [
		amount * (0.6 * Math.sin(time * 23 + phase) + 0.4 * Math.sin(time * 37)),
		amount *
			(0.6 * Math.sin(time * 29 + phase * 1.3) + 0.4 * Math.sin(time * 17)),
	];
}
