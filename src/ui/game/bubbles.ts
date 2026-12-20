/**
 * Spiel „Seifenblasen“ im Bad: reine Planung, damit sich der Ablauf prüfen lässt; Zufall
 * kommt als Funktion herein. Ablauf und Bühne: `BubbleField.tsx`.
 *
 * Eine Runde: Blasen steigen nacheinander vom Boden auf, schaukeln und entwischen oben.
 * Wer eine antippt, lässt sie platzen. Ab `toWin` geplatzten ist die Runde gewonnen; wer
 * gewinnt, bekommt schnellere Blasen.
 */

import { BALANCE } from "../../core/balance";
import { clamp } from "../../core/math";
import type { Result, Skill } from "./rounds";

export interface Bubble {
	readonly name: string;
	/** Wann sie aufsteigt, ms nach dem Start. */
	readonly at: number;
	/** Wo, in Szenen-Einheiten von der Mitte. */
	readonly x: number;
}

/** Die erste Blase kommt kurz nach dem Start. */
const FIRST_BUBBLE_MS = 500;
/** Anteil der halben Bühnenbreite, in dem Blasen aufsteigen. */
const SPREAD = 0.8;

/** Sekunden, bis eine Blase oben entwischt, je Stufe des Könnens. */
export const riseSeconds = (skill: Skill): number =>
	BALANCE.bubbles.riseSeconds[skill];

/** Wann und wo die Blasen aufsteigen: gleichmäßig verteilt, etwas unregelmäßig. */
export function planBubbles(
	reach: number,
	random: () => number,
	round = 0,
): Bubble[] {
	const { bubbles: count, seconds, riseSeconds: rise } = BALANCE.bubbles;
	// Die letzte Blase startet so früh, dass sie auch bei der langsamsten Stufe noch steigt
	const span = Math.max(
		0,
		(seconds - Math.max(...rise)) * 1000 - FIRST_BUBBLE_MS,
	);
	const spacing = count > 1 ? span / (count - 1) : 0;
	return Array.from({ length: count }, (_, i) => ({
		name: `bubble-${round}-${i}`,
		at:
			FIRST_BUBBLE_MS +
			clamp(i * spacing + (random() - 0.5) * 0.5 * spacing, 0, span),
		x: (random() * 2 - 1) * SPREAD * reach,
	}));
}

/** Ergebnis, sobald jede Blase geplatzt oder entwischt ist; sonst `undefined`. */
export function resultOf(popped: number, escaped: number): Result | undefined {
	const { bubbles, toWin } = BALANCE.bubbles;
	if (popped >= toWin) return popped + escaped >= bubbles ? "won" : undefined;
	if (escaped > bubbles - toWin) return "lost";
	return popped + escaped >= bubbles ? "lost" : undefined;
}
