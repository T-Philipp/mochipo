/**
 * Spiel „Seifenblasen“ im Bad (M2.15 a3, Philipp 2026-12-17): reine Planung, damit sich der
 * Ablauf prüfen lässt; Zufall kommt als Funktion herein. Ablauf und Bühne: `BubbleField.tsx`.
 *
 * Eine Runde: Blasen steigen nacheinander vom Boden auf, schaukeln und entwischen oben.
 * Wer eine antippt, lässt sie platzen. Ab `toWin` geplatzten ist die Runde gewonnen; wer
 * gewinnt, bekommt schnellere Blasen (AB2).
 */
import { BALANCE, type Balance } from "../../core/balance";
import type { Skill } from "./hide";

export interface Bubble {
	readonly name: string;
	/** Wann sie aufsteigt, ms nach dem Start. */
	readonly at: number;
	/** Wo, in Szenen-Einheiten von der Mitte. */
	readonly x: number;
}

/** Die erste Blase kommt kurz nach dem Start. */
export const FIRST_BUBBLE_MS = 500;
/** Anteil der halben Bühnenbreite, in dem Blasen aufsteigen. */
const SPREAD = 0.8;

/** Sekunden, bis eine Blase oben entwischt, je Stufe des Könnens. */
export const riseSeconds = (skill: Skill, balance: Balance = BALANCE): number =>
	balance.bubbles.riseSeconds[skill] ?? balance.bubbles.riseSeconds[0] ?? 4;

export function planBubbles(
	reach: number,
	random: () => number,
	round = 0,
	balance: Balance = BALANCE,
): Bubble[] {
	const { bubbles: count, seconds, riseSeconds: rise } = balance.bubbles;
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
			Math.min(
				span,
				Math.max(0, i * spacing + (random() - 0.5) * 0.5 * spacing),
			),
		x: (random() * 2 - 1) * SPREAD * reach,
	}));
}

/** Ergebnis, sobald jede Blase geplatzt oder entwischt ist; sonst `undefined`. */
export function resultOf(
	popped: number,
	escaped: number,
	balance: Balance = BALANCE,
): "won" | "lost" | undefined {
	const { bubbles, toWin } = balance.bubbles;
	if (popped >= toWin) return popped + escaped >= bubbles ? "won" : undefined;
	if (escaped > bubbles - toWin) return "lost";
	return popped + escaped >= bubbles ? "lost" : undefined;
}
