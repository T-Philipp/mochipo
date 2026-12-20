/**
 * Wie viel sich die Szene bewegt (M2.3): volle Bewegung oder die ruhige Fassung für
 * `prefers-reduced-motion`. Reine Daten und Funktionen. Geprüft in M4.2: Es reicht so.
 *
 * Ruhig heißt: kein Springen, halb so viel Stauchen und Neigen, kein Nachwabbeln, keine
 * Welle beim Antippen, kein Funkeln. Atmen, Blinzeln, Mund und die Delle unter dem Finger
 * bleiben – ohne sie wäre Mochipo ein Standbild.
 */
import type { IdleAct } from "./character";
import type { Targets } from "./clips";
import type { EffectName } from "./effects";

export interface Motion {
	/** Faktor auf die Sprunghöhe. */
	readonly jump: number;
	/** Faktor auf Stauchen, Dehnen und Neigen (Abweichung von der Ruhe). */
	readonly sway: number;
	/** Federn schwingen nach; sonst laufen sie ohne Überschwingen ins Ziel. */
	readonly wobble: boolean;
	/** Welle über den Körper nach dem Antippen. */
	readonly ripples: boolean;
	/** Effekte, die entfallen. */
	readonly skips: readonly EffectName[];
	/** Einfälle, die durch einen ruhigeren ersetzt werden. */
	readonly instead: Readonly<Partial<Record<IdleAct, IdleAct>>>;
}

export const MOTIONS = {
	full: {
		jump: 1,
		sway: 1,
		wobble: true,
		ripples: true,
		skips: [],
		instead: {},
	},
	reduced: {
		jump: 0,
		sway: 0.5,
		wobble: false,
		ripples: false,
		skips: ["sparkles", "glisten"],
		instead: { hop: "look", wiggle: "look" },
	},
} as const satisfies Record<string, Motion>;

export type MotionName = keyof typeof MOTIONS;

/** Zielwerte einer Haltung, gedämpft auf das erlaubte Maß. */
export function calm(targets: Targets, motion: Motion): Targets {
	if (motion.jump === 1 && motion.sway === 1) return targets;
	return {
		...targets,
		squash: 1 + (targets.squash - 1) * motion.sway,
		lean: targets.lean * motion.sway,
		jump: targets.jump * motion.jump,
		// Ruhig: kein Purzelbaum, Mochipo bleibt aufrecht
		spin: targets.spin * motion.jump,
	};
}

/**
 * Dämpfung einer Feder. Mit Nachwabbeln die gewünschte; ohne mindestens so viel, dass
 * sie nicht überschwingt (kritische Dämpfung: zweimal die Wurzel der Steifigkeit).
 */
export function dampingFor(
	motion: Motion,
	stiffness: number,
	damping: number,
): number {
	return motion.wobble ? damping : Math.max(damping, 2 * Math.sqrt(stiffness));
}
