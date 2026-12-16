/**
 * Verformung der Figur (M0.8, seit M2.3 in der Szene). Reine Funktionen, ohne Browser.
 *
 * Alle Koordinaten sind Bildkoordinaten der Ebenen: 0..1, Ursprung unten links.
 * Derselbe Code verformt das Gitter des Körpers und setzt die Augen an ihre Stelle.
 */

/** Haltung der Figur. Ruhe: squash 1, alles andere 0. */
export interface Pose {
	/** Höhe relativ zur Ruhe: unter 1 gestaucht, über 1 gedehnt. Die Breite gleicht aus. */
	readonly squash: number;
	/** Neigung der Kuppe zur Seite, in Körperbreiten. */
	readonly lean: number;
	/** Zerfließen, 0..1: flacher, unten breiter. */
	readonly melt: number;
	/** Aufplustern, 0..1. */
	readonly puff: number;
	/** Höhe über dem Boden, in Körperhöhen. */
	readonly jump: number;
}

/** Lage des Körpers im Bild der Ebenen. */
export interface Rig {
	readonly groundX: number;
	readonly groundY: number;
	readonly width: number;
	readonly height: number;
}

/** Delle beim Ziehen mit dem Finger: Ursprung und aktuelle Auslenkung. */
export interface Grab {
	readonly x: number;
	readonly y: number;
	readonly dx: number;
	readonly dy: number;
	readonly radius: number;
}

/** Welle nach dem Antippen: läuft vom Tipp-Punkt nach außen und klingt ab. */
export interface Ripple {
	readonly x: number;
	readonly y: number;
	/** Sekunden seit dem Antippen. */
	readonly age: number;
	readonly strength: number;
}

export const REST_POSE: Pose = {
	squash: 1,
	lean: 0,
	melt: 0,
	puff: 0,
	jump: 0,
};

/** Körperbreite der Figur aus Testrender 04: Maß für Größen, die mit der Figur wachsen. */
export const REFERENCE_WIDTH = 0.6925;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** Lage des Körpers aus seinem Umriss [links, unten, rechts, oben]. */
export function rigFromBox(box: readonly number[]): Rig {
	const [left = 0, bottom = 0, right = 1, top = 1] = box;
	return {
		groundX: (left + right) / 2,
		groundY: bottom,
		width: right - left,
		height: top - bottom,
	};
}

/**
 * Verschiebt einen Punkt der Ruheform an seine Stelle in der verformten Figur.
 * Schreibt x und y nach `out[offset]` und `out[offset + 1]`.
 */
export function deformPoint(
	rig: Rig,
	pose: Pose,
	grab: Grab | undefined,
	ripples: readonly Ripple[],
	x: number,
	y: number,
	out: Float32Array | number[],
	offset = 0,
): void {
	const relX = x - rig.groundX;
	const relY = y - rig.groundY;
	// Höhe im Körper: 0 am Boden, 1 an der Kuppe
	const h = clamp01(relY / rig.height);
	// Der Boden haftet: Dellen und Wellen wirken dort nicht
	const planted = h * h * (3 - 2 * h);

	// Stauchen und Dehnen: Die Breite gleicht die Höhe aus, in der Mitte am stärksten
	const widen = 1 / Math.sqrt(Math.max(0.2, pose.squash));
	const bulge = 0.55 + 0.45 * Math.sin(Math.PI * h);
	const squashWidth = 1 + (widen - 1) * bulge * 1.2;
	// Zerfließen: flacher, unten breiter
	const meltWidth = 1 + 0.42 * pose.melt * (1 - h) ** 1.2;
	const meltHeight = 1 - 0.38 * pose.melt;
	const puffScale = 1 + 0.1 * pose.puff;

	let px =
		rig.groundX +
		relX * squashWidth * meltWidth * puffScale +
		pose.lean * rig.width * h ** 1.6;
	let py =
		rig.groundY +
		relY * pose.squash * meltHeight * puffScale +
		pose.jump * rig.height;

	if (grab) {
		const distance = Math.hypot(x - grab.x, y - grab.y);
		const weight = Math.exp(-((distance / grab.radius) ** 2)) * planted;
		px += grab.dx * weight;
		py += grab.dy * weight;
	}

	for (const ripple of ripples) {
		const rx = x - ripple.x;
		const ry = y - ripple.y;
		const distance = Math.hypot(rx, ry);
		if (distance < 1e-6) continue;
		// Wellenlänge und Reichweite wachsen mit der Figur
		const reach = (distance * REFERENCE_WIDTH) / rig.width;
		const wave =
			ripple.strength *
			Math.exp(-4 * ripple.age) *
			Math.sin(18 * ripple.age - 14 * reach) *
			Math.exp(-((reach / 0.5) ** 2)) *
			planted;
		px += (rx / distance) * wave;
		py += (ry / distance) * wave;
	}

	out[offset] = px;
	out[offset + 1] = py;
}

/** Gedämpfte Feder für eine Größe: läuft dem Ziel nach und schwingt aus (Nachwabbeln). */
export interface Spring {
	value: number;
	velocity: number;
}

export function stepSpring(
	spring: Spring,
	target: number,
	stiffness: number,
	damping: number,
	seconds: number,
): void {
	// Feste kleine Teilschritte, damit die Feder auch bei Rucklern stabil bleibt
	const steps = Math.max(1, Math.ceil(seconds / (1 / 240)));
	const dt = seconds / steps;
	for (let i = 0; i < steps; i++) {
		const force =
			(target - spring.value) * stiffness - spring.velocity * damping;
		spring.velocity += force * dt;
		spring.value += spring.velocity * dt;
	}
}

/** Schrittweite, mit der die Neigung des Körpers an einer Stelle gemessen wird. */
const STEP = 0.01;
const at = [0, 0];
const beside = [0, 0];

/**
 * Ecken einer starren Ebene (etwa ein Hut): unten links, unten rechts, oben links, oben
 * rechts – je x und y nach `out`. Das Bild behält Form und Größe; es wandert mit seinem
 * Ankerpunkt und neigt sich so, wie sich der Körper dort neigt.
 * `place` bringt einen Punkt der Ruheform an seine Stelle in der verformten Figur.
 */
export function rigidQuad(
	place: (x: number, y: number, out: number[]) => void,
	anchor: readonly [number, number],
	box: readonly [number, number, number, number],
	out: Float32Array | number[],
): void {
	const [ax, ay] = anchor;
	place(ax, ay, at);
	place(ax + STEP, ay, beside);
	const [px = 0, py = 0] = at;
	const dx = (beside[0] ?? 0) - px;
	const dy = (beside[1] ?? 0) - py;
	const length = Math.hypot(dx, dy);
	// Fällt die Stelle in sich zusammen, bleibt das Bild aufrecht
	const cos = length > 1e-9 ? dx / length : 1;
	const sin = length > 1e-9 ? dy / length : 0;
	const [left, bottom, right, top] = box;
	let n = 0;
	for (const y of [bottom - ay, top - ay]) {
		for (const x of [left - ax, right - ax]) {
			out[n++] = px + x * cos - y * sin;
			out[n++] = py + x * sin + y * cos;
		}
	}
}
