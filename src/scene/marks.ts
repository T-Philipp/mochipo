/**
 * Was auf und unter Mochipos Körper liegt: Schatten mit Schimmer, Schaum, Bissen im Gelee, die
 * Decke und die Andenken. Reine Daten und Funktionen, ohne Browser; die Bühne (`stage.ts`)
 * zeichnet. Orte in Bildkoordinaten der Figur, Maße in Körperbreiten und -höhen. Die Flecken
 * stehen in `spots.ts`.
 */
import { clamp } from "../core/math";
import { type Color, lightened } from "./color";
import type { Rig } from "./deform";
import type { Point } from "./figure";
import { mix, smoothstep } from "./math";

/** Ein Bild auf dem Körper: Mitte, halbe Kantenlänge, Drehung (Bogenmaß) und Deckkraft. */
export interface Mark {
	readonly x: number;
	readonly y: number;
	readonly half: number;
	readonly angle: number;
	readonly alpha: number;
}

/**
 * Schatten unter Mochipo: halbe Breite (Körperbreiten), halbe Höhe (mal Größe der Figur), wie
 * hoch über dem Boden, Deckkraft. Springt Mochipo, wird er kleiner und blasser, bis er bei
 * `jump` ganz gehoben ist. Zerfließt Mochipo, wird er breiter (`melt`, wie in `deform.ts`).
 */
const SHADOW = {
	width: 0.56,
	height: 0.03,
	floor: 0.004,
	alpha: 0.85,
	/** So viel kleiner und blasser ist er ganz gehoben. */
	shrink: 0.3,
	fade: 0.35,
	jump: 0.42,
	melt: 0.42,
	/** So weit gestaucht wird er höchstens breiter (wie beim Körper). */
	squash: 0.2,
} as const;

/**
 * Schimmer in Mochipos Farbe im Schatten: so stark (im Dunkeln die Hälfte, gehoben weniger), so
 * breit und hoch wie der Schatten mal diese Anteile, um so viel Schattenhöhe nach vorn gerückt:
 * Hinter dem Körper sähe man ihn nicht. Die Konturfarbe, um `light` zu Weiß aufgehellt.
 */
const CAUSTIC = {
	alpha: 0.4,
	width: 0.5,
	height: 0.6,
	forward: 0.7,
	dark: 0.5,
	lifted: 0.6,
	light: 0.55,
} as const;

/** Ein Rechteck auf dem Boden: Mitte, halbe Breite und Höhe, Deckkraft. */
export interface Patch {
	readonly x: number;
	readonly y: number;
	readonly halfWidth: number;
	readonly halfHeight: number;
	readonly alpha: number;
}

/**
 * Schatten und Schimmer unter Mochipo. `squash`, `melt`, `jump`: die Haltung, `girthWidth`: wie
 * breit das Gewicht macht, `darkness`: wie dunkel der Raum ist (0..1).
 */
export function shadowOf(
	rig: Rig,
	unit: number,
	pose: { squash: number; melt: number; jump: number },
	girthWidth: number,
	darkness: number,
): { shadow: Patch; caustic: Patch } {
	const widthFactor =
		(1 / Math.sqrt(Math.max(SHADOW.squash, pose.squash))) *
		(1 + SHADOW.melt * pose.melt) *
		girthWidth;
	const lift = Math.min(1, Math.max(0, pose.jump) / SHADOW.jump);
	const halfWidth =
		rig.width * SHADOW.width * widthFactor * (1 - SHADOW.shrink * lift);
	const halfHeight = SHADOW.height * unit * (1 - SHADOW.shrink * lift);
	const y = rig.groundY + SHADOW.floor;
	return {
		shadow: {
			x: rig.groundX,
			y,
			halfWidth,
			halfHeight,
			alpha: SHADOW.alpha - SHADOW.fade * lift,
		},
		caustic: {
			x: rig.groundX,
			y: y - halfHeight * CAUSTIC.forward,
			halfWidth: halfWidth * CAUSTIC.width,
			halfHeight: halfHeight * CAUSTIC.height,
			alpha:
				CAUSTIC.alpha *
				(1 - CAUSTIC.dark * darkness) *
				(1 - CAUSTIC.lifted * lift),
		},
	};
}

/** Farbe des Schimmers aus der Konturfarbe (0..255), als 0..1. */
export const causticColor = (line: Color): Color =>
	lightened(line, CAUSTIC.light);

/**
 * Schaum beim Rubbeln: höchstens so viele Häufchen, Größe (von, bis), Sekunden zum Wachsen,
 * Bleiben, Vergehen und Zerplatzen; beim Zerplatzen so viel größer. Er sitzt höchstens so weit
 * neben der Mitte und zwischen diesen Höhen.
 */
export const FOAM = {
	most: 8,
	size: [0.36, 0.5],
	grow: 0.3,
	stay: 5,
	fade: 1,
	pop: 0.35,
	burst: 0.6,
	aside: 0.42,
	low: 0.08,
	high: 0.85,
} as const;

/** Ein Häufchen Schaum: Ort in Körpermaßen ab der Mitte am Boden, Alter und Zerplatzen in Sekunden. */
export interface Foam {
	readonly x: number;
	readonly y: number;
	readonly size: number;
	age: number;
	rinse: number | undefined;
}

/**
 * Ein neues Häufchen an dieser Stelle (Körpermaße ab der Mitte am Boden); `roll` (0..1) wählt die
 * Größe. Sind es zu viele, zerplatzt das älteste.
 */
export function spawnFoam(foams: Foam[], x: number, y: number, roll: number) {
	const [small, large] = FOAM.size;
	foams.push({
		x: clamp(x, -FOAM.aside, FOAM.aside),
		y: clamp(y, FOAM.low, FOAM.high),
		size: small + roll * (large - small),
		age: 0,
		rinse: undefined,
	});
	const living = foams.filter((foam) => foam.rinse === undefined);
	const oldest = living[0];
	if (living.length > FOAM.most && oldest) oldest.rinse = 0;
}

/** Schaum wächst, bleibt eine Weile und vergeht; abgespült zerplatzt er. */
export function stepFoams(foams: Foam[], seconds: number) {
	for (let i = foams.length - 1; i >= 0; i--) {
		const foam = foams[i];
		if (!foam) continue;
		foam.age += seconds;
		if (foam.rinse !== undefined) foam.rinse += seconds;
		const gone =
			foam.rinse !== undefined
				? foam.rinse >= FOAM.pop
				: foam.age >= FOAM.stay + FOAM.fade;
		if (gone) foams.splice(i, 1);
	}
}

/** Bewegt sich Schaum gerade (er wächst oder zerplatzt)? Steht er still, genügt der ruhige Takt. */
export const foamMoving = (foams: readonly Foam[]) =>
	foams.some((foam) => foam.age < FOAM.grow || foam.rinse !== undefined);

/** Wo und wie ein Häufchen Schaum zu sehen ist. */
export function foamMark(foam: Foam, rig: Rig): Mark {
	const grown = Math.min(1, foam.age / FOAM.grow);
	const popped =
		foam.rinse === undefined ? 0 : Math.min(1, foam.rinse / FOAM.pop);
	const fading = Math.max(0, (foam.age - FOAM.stay) / FOAM.fade);
	return {
		x: rig.groundX + foam.x * rig.width,
		y: rig.groundY + foam.y * rig.height,
		half: (foam.size * rig.width * grown * (1 + FOAM.burst * popped)) / 2,
		angle: 0,
		alpha: (1 - popped) * (1 - Math.min(1, fading)),
	};
}

/**
 * Bissen im Gelee: Sekunden, Größe, wie tief er unter den Mund sinkt (Anteil der Körperhöhe,
 * höchstens bis knapp über den Boden), wie deutlich er durchscheint. Er blendet im ersten Teil
 * seiner Zeit ein und ab `fadeFrom` aus, schrumpft dabei um `shrink` und dreht sich `turn`-mal
 * (Bogenmaß).
 */
export const BITE = {
	seconds: 2,
	size: 0.34,
	sink: 0.2,
	floor: 0.08,
	alpha: 0.85,
	fadeIn: 0.12,
	fadeFrom: 0.55,
	shrink: 0.55,
	turn: 2,
} as const;

/** Farbe des Bissens je Essen (0..1); sonst die erste. Platzhalter. */
const BITE_COLORS: Readonly<Record<string, Color>> = {
	meal: [1, 0.97, 0.88],
	"meal-soup": [1, 0.74, 0.45],
	"meal-fruit": [1, 0.55, 0.55],
	snack: [1, 0.66, 0.8],
	medicine: [0.72, 0.86, 1],
};

/** Farbe des Bissens zu einem Bild der Gegenstände. */
export const biteColor = (sprite: string): Color =>
	BITE_COLORS[sprite] ?? BITE_COLORS.meal ?? [1, 1, 1];

/** Ein Bissen: Start am Mund in Bildkoordinaten der Figur, Alter in Sekunden. */
export interface Bite {
	readonly x: number;
	readonly y: number;
	age: number;
	readonly color: Color;
}

/** Wo und wie der Bissen zu sehen ist: Er sinkt vom Mund zur Mitte nach unten und löst sich auf. */
export function biteMark(bite: Bite, rig: Rig): Mark {
	const t = Math.min(1, bite.age / BITE.seconds);
	const ease = smoothstep(t);
	const end = Math.max(
		rig.groundY + BITE.floor * rig.height,
		bite.y - BITE.sink * rig.height,
	);
	const fadeIn = Math.min(1, t / BITE.fadeIn);
	const fadeOut = 1 - Math.max(0, (t - BITE.fadeFrom) / (1 - BITE.fadeFrom));
	return {
		x: mix(bite.x, rig.groundX, ease),
		y: mix(bite.y, end, ease),
		half: (BITE.size * rig.width * (1 - BITE.shrink * t)) / 2,
		angle: t * BITE.turn,
		alpha: BITE.alpha * fadeIn * fadeOut,
	};
}

/**
 * Decke im Urlaubs-Modus: halbe Breite unten und oben in Körperbreiten (sie folgt der Rundung),
 * Unter- und Oberkante in Körperhöhen (bis unter die Augen), wie tief die obere Kante an den
 * Seiten hängt, wie schnell sie kommt, und wie fein das Gitter ist, mit dem sie sich um den
 * Körper legt. Platzhalter.
 */
export const BLANKET = {
	bottomHalf: 0.58,
	topHalf: 0.44,
	bottom: -0.05,
	top: 0.33,
	droop: 0.1,
	rate: 3,
	columns: 8,
	rows: 4,
} as const;

/** Ein Punkt des Gitters der Decke auf dem Körper in Ruhe, Zeile und Spalte von unten links. */
export function blanketPoint(
	rig: Rig,
	row: number,
	column: number,
): { x: number; y: number } {
	const v = row / BLANKET.rows;
	// Unten fast so breit wie der Körper, nach oben schneller schmaler (wie die Kuppel)
	const half =
		(BLANKET.topHalf + (BLANKET.bottomHalf - BLANKET.topHalf) * (1 - v * v)) *
		rig.width;
	const side = (2 * column) / BLANKET.columns - 1;
	// Die obere Kante liegt gewölbt über dem Körper: an den Seiten tiefer
	const top = BLANKET.top - BLANKET.droop * side * side;
	return {
		x: rig.groundX + half * side,
		y: rig.groundY + (BLANKET.bottom + (top - BLANKET.bottom) * v) * rig.height,
	};
}

/**
 * Plätze der Andenken, in der Reihenfolge der Stufen: rechts und links am Kopf, dann an beiden
 * Wangen. Je Platz ein Ankerpunkt der Figur (`mirror`: an der Mitte gespiegelt), ein Versatz in
 * Körpermaßen und eine Neigung. Platzhalter.
 */
export const KEEPSAKE_SLOTS = [
	// Am Kopf außen neben den Augen, nicht oben: Dort stehen Fühler und Öhrchen
	{ anchor: "brow", mirror: false, x: 0.12, y: -0.06, angle: -0.35 },
	{ anchor: "brow", mirror: true, x: -0.12, y: -0.06, angle: 0.35 },
	{ anchor: "cheek-right", mirror: false, x: 0.08, y: -0.09, angle: -0.2 },
	{ anchor: "cheek-left", mirror: false, x: -0.08, y: -0.09, angle: 0.2 },
] as const;
/** Größe des Bildes eines Andenkens in Körperbreiten (das Andenken füllt etwa die Hälfte). */
const KEEPSAKE_SIZE = 0.26;

/** Wo das Andenken an Platz `index` sitzt; `undefined`, wenn der Platz oder sein Ankerpunkt fehlt. */
export function keepsakeMark(
	index: number,
	anchors: Readonly<Record<string, Point>>,
	rig: Rig,
): Mark | undefined {
	const slot = KEEPSAKE_SLOTS[index];
	const at = slot && anchors[slot.anchor];
	if (!slot || !at) return undefined;
	const x = slot.mirror ? 2 * rig.groundX - at[0] : at[0];
	return {
		x: x + slot.x * rig.width,
		y: at[1] + slot.y * rig.height,
		half: (KEEPSAKE_SIZE * rig.width) / 2,
		angle: slot.angle,
		alpha: 1,
	};
}
