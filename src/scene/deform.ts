/**
 * Verformung der Figur. Reine Funktionen, ohne Browser.
 *
 * Alle Koordinaten sind Bildkoordinaten der Ebenen: 0..1, Ursprung unten links.
 * Derselbe Code verformt das Gitter des Körpers und setzt die Augen an ihre Stelle.
 */
import { clamp } from "../core/math";
import { smoothstep } from "./math";

/** Haltung der Figur. Ruhe: squash 1, alles andere 0. */
export interface Pose {
	/** Höhe relativ zur Ruhe: unter 1 gestaucht, über 1 gedehnt. Die Breite gleicht aus. */
	readonly squash: number;
	/** Neigung der Kuppe zur Seite, in Körperbreiten. */
	readonly lean: number;
	/** Zerfließen, 0..1: flacher, unten breiter. */
	readonly melt: number;
	/** Aufplustern, 0..1; negativ macht sich Mochipo klein (im Versteck). */
	readonly puff: number;
	/** Höhe über dem Boden, in Körperhöhen. */
	readonly jump: number;
	/**
	 * Drehung um die Mitte des Körpers, in Umdrehungen: positiv im Uhrzeigersinn, also nach
	 * rechts rollend (Purzelbaum). Augen, Mund und Merkmale drehen mit.
	 */
	readonly spin: number;
	/**
	 * Gewicht, von −1 bis 1: rundlich breiter, vor allem unten, und mit
	 * niedrigerer Kuppe; leicht schmaler und höher. 0 bei Normalgewicht. Keine Animation,
	 * sondern die Gestalt; `heft.ts` rechnet sie aus dem Kern.
	 */
	readonly girth: number;
	/**
	 * Kippeln: Die Figur rollt auf ihrer runden Unterseite zur Seite, in Bogenmaß; positiv kippt
	 * die Spitze nach rechts. Fürs Ei, sonst 0. Augen und Merkmale kippen mit.
	 */
	readonly rock: number;
}

/** Wie stark das Gewicht die Gestalt ändert, bei `girth` 1 und −1 (Platzhalter). */
export const GIRTH = {
	/** Rundlich: so viel breiter (in der Mitte und unten), so viel niedriger. */
	roundWidth: 0.26,
	roundHeight: 0.1,
	/** Leicht: so viel schmaler, so viel höher. */
	lightWidth: 0.12,
	lightHeight: 0.06,
} as const;

/** Breite der Gestalt in dieser Höhe (0 Boden, 1 Kuppe) und ihre Höhe, als Faktoren. */
export function girthScale(
	girth: number,
	h: number,
): { width: number; height: number } {
	if (girth >= 0) {
		// Der Bauch: unten und in der Mitte breiter, oben weniger
		const belly = 0.75 + 0.25 * Math.sin(Math.PI * Math.min(1, h * 1.3));
		return {
			width: 1 + GIRTH.roundWidth * girth * belly * (1 - 0.35 * h),
			height: 1 - GIRTH.roundHeight * girth,
		};
	}
	const light = -girth;
	return {
		width: 1 - GIRTH.lightWidth * light,
		height: 1 + GIRTH.lightHeight * light,
	};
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
	spin: 0,
	girth: 0,
	rock: 0,
};

/**
 * Körperbreite der ausgeglichenen Erwachsenen (`adult-balanced`) im Bild: Maß für Größen, die
 * mit der Figur wachsen.
 */
export const REFERENCE_WIDTH = 0.6925;

/**
 * Bringt einen Punkt der Ruheform an seine Stelle in der verformten Figur: schreibt x und y
 * nach `out[offset]` und `out[offset + 1]`.
 */
export type Place = (
	x: number,
	y: number,
	out: Float32Array | number[],
	offset?: number,
) => void;

/**
 * Tippfläche: eine Ellipse um den Körper, halbe Breite und halbe Höhe in Körpermaßen. Rundlich
 * ist Mochipo breiter und niedriger; die Fläche geht mit, gemessen in dieser Höhe des Körpers.
 */
const TAP_AREA = { width: 0.52, height: 0.55, girthAt: 0.4 } as const;

/** Trifft ein Tipp an dieser Stelle (Bildkoordinaten) den Körper in Ruhe? `heft`: Gewicht, −1 bis 1. */
export function touches(rig: Rig, heft: number, x: number, y: number): boolean {
	const girth = girthScale(heft, TAP_AREA.girthAt);
	const height = rig.height * girth.height;
	const dx = (x - rig.groundX) / (rig.width * TAP_AREA.width * girth.width);
	const dy = (y - (rig.groundY + height / 2)) / (height * TAP_AREA.height);
	return dx * dx + dy * dy <= 1;
}

/**
 * Umriss des Körpers in Ruhe mit der Gestalt nach Gewicht, in Bildkoordinaten. Die Breite gilt
 * etwas unter der Mitte, wo der Bauch am breitesten ist. `tall`: Faktor auf die Höhe.
 */
export function bodyBox(
	rig: Rig,
	heft: number,
): { left: number; right: number; bottom: number; top: number; tall: number } {
	const girth = girthScale(heft, 0.3);
	const tall = girthScale(heft, 1).height;
	return {
		left: rig.groundX - (rig.width / 2) * girth.width,
		right: rig.groundX + (rig.width / 2) * girth.width,
		bottom: rig.groundY,
		top: rig.groundY + rig.height * tall,
		tall,
	};
}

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
	const h = clamp(relY / rig.height, 0, 1);
	// Der Boden haftet: Dellen und Wellen wirken dort nicht
	const planted = smoothstep(h);

	// Stauchen und Dehnen: Die Breite gleicht die Höhe aus, in der Mitte am stärksten
	const widen = 1 / Math.sqrt(Math.max(0.2, pose.squash));
	const bulge = 0.55 + 0.45 * Math.sin(Math.PI * h);
	const squashWidth = 1 + (widen - 1) * bulge * 1.2;
	// Zerfließen: flacher, unten breiter
	const meltWidth = 1 + 0.42 * pose.melt * (1 - h) ** 1.2;
	const meltHeight = 1 - 0.38 * pose.melt;
	const puffed = puffScale(pose.puff);
	const girth = girthScale(pose.girth, h);

	let px =
		rig.groundX +
		relX * squashWidth * meltWidth * puffed * girth.width +
		pose.lean * rig.width * h ** 1.6;
	let py =
		rig.groundY +
		relY * pose.squash * meltHeight * puffed * girth.height +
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
	spinPoint(rig, pose, out, offset);
}

/** Wie viel größer Aufplustern Mochipo macht, in Höhe und Breite. */
export const puffScale = (puff: number) => 1 + 0.1 * puff;

/**
 * Dreht einen schon verformten Punkt um die Mitte des Körpers, wie er gerade steht
 * (gestaucht, zerflossen, in der Luft), um `pose.spin` Umdrehungen; vorher kippelt er um
 * `pose.rock`. `deformPoint` tut das selbst; für die Augen, die sich nur zum Teil
 * mitverformen, aber ganz mitdrehen, einzeln.
 */
export function spinPoint(
	rig: Rig,
	pose: Pose,
	out: Float32Array | number[],
	offset = 0,
): void {
	rockPoint(rig, pose.rock, out, offset);
	if (pose.spin === 0) return;
	const meltHeight = 1 - 0.38 * pose.melt;
	const puffed = puffScale(pose.puff);
	const girthHeight = girthScale(pose.girth, 0.5).height;
	const centerY =
		rig.groundY +
		pose.jump * rig.height +
		0.5 * rig.height * pose.squash * meltHeight * puffed * girthHeight;
	const angle = -2 * Math.PI * pose.spin;
	const cos = Math.cos(angle);
	const sin = Math.sin(angle);
	const dx = (out[offset] ?? 0) - rig.groundX;
	const dy = (out[offset + 1] ?? 0) - centerY;
	out[offset] = rig.groundX + dx * cos - dy * sin;
	out[offset + 1] = centerY + dx * sin + dy * cos;
}

/**
 * Kippeln: rollt einen Punkt auf der runden Unterseite um `angle` (Bogenmaß, positiv nach
 * rechts). Gedreht wird um den Mittelpunkt der Rundung, eine halbe Körperbreite über dem
 * Boden; er wandert dabei so weit zur Seite, wie die Unterseite abrollt.
 */
function rockPoint(
	rig: Rig,
	angle: number,
	out: Float32Array | number[],
	offset = 0,
): void {
	if (angle === 0) return;
	const radius = rig.width / 2;
	const centerY = rig.groundY + radius;
	const cos = Math.cos(angle);
	const sin = Math.sin(angle);
	const dx = (out[offset] ?? 0) - rig.groundX;
	const dy = (out[offset + 1] ?? 0) - centerY;
	out[offset] = rig.groundX + radius * angle + dx * cos + dy * sin;
	out[offset + 1] = centerY - dx * sin + dy * cos;
}

/** Gedämpfte Feder für eine Größe: läuft dem Ziel nach und schwingt aus (Nachwabbeln). */
export interface Spring {
	value: number;
	velocity: number;
}

/** Hält eine Feder an: Wert setzen, Tempo null. */
export function halt(spring: Spring, value = 0): void {
	spring.value = value;
	spring.velocity = 0;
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
 */
export function rigidQuad(
	place: Place,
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
