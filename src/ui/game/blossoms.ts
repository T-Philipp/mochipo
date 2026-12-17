/**
 * Minispiel „Blüten fangen“ (M2.6): Planung einer Runde und ihr Ergebnis. Rein, damit es
 * sich prüfen lässt; Zufall kommt als Funktion herein. Ablauf und Bühne: `BlossomField.tsx`.
 */
import { BALANCE, type Balance } from "../../core/balance";
import type { PetState } from "../../core/types";
import type { Skill } from "./hide";

/** Regeln einer Runde, je nach Stufe des Könnens aus `BALANCE.minigame` (AB2). */
export interface Rules {
	readonly blossoms: number;
	readonly seconds: number;
	readonly toWin: number;
	readonly fallSeconds: number;
}

/** Die Regeln für diese Stufe des Könnens: mehr und schnellere Blüten, wer gut ist. */
export function rulesFor(skill: Skill, balance: Balance = BALANCE): Rules {
	const game = balance.minigame;
	return {
		blossoms: game.blossoms[skill],
		seconds: game.seconds,
		toWin: game.toWin[skill],
		fallSeconds: game.fallSeconds[skill],
	};
}

/** Eine Blüte der Runde: wann sie losfällt (ms nach dem Start) und wo (Szenen-Einheiten). */
export interface Drop {
	readonly name: string;
	readonly at: number;
	readonly x: number;
}

/** So lange schüttelt sich der Baum, bevor die erste Blüte fällt (ms). */
export const FIRST_DROP_MS = 600;
/** Blüten fallen nicht ganz am Rand: Anteil der halben Breite. */
const SPREAD = 0.85;
/** Zwei Blüten nacheinander liegen mindestens so weit auseinander (Anteil der halben Breite). */
const APART = 0.3;

/**
 * Wann und wo die Blüten fallen: gleichmäßig verteilt, etwas unregelmäßig, sodass die
 * letzte nach rund `seconds` am Boden ist. `reach`: halbe Breite der Bühne.
 */
export function planDrops(
	rules: Rules,
	reach: number,
	random: () => number,
	round = 0,
): Drop[] {
	const count = rules.blossoms;
	const span = Math.max(0, rules.seconds - rules.fallSeconds) * 1000;
	const spacing = count > 1 ? span / (count - 1) : 0;
	const drops: Drop[] = [];
	let previous: number | undefined;
	for (let i = 0; i < count; i++) {
		const jitter = (random() - 0.5) * 0.4 * spacing;
		const at =
			FIRST_DROP_MS +
			Math.min(span, Math.max(0, i * spacing + (i > 0 ? jitter : 0)));
		let x = (random() * 2 - 1) * SPREAD * reach;
		// Nicht zweimal an dieselbe Stelle: Mochipo soll hüpfen
		if (previous !== undefined && Math.abs(x - previous) < APART * reach)
			x =
				Math.abs(previous) < APART * reach
					? previous + Math.sign(x || 1) * APART * reach * 1.5
					: -x;
		x = Math.max(-SPREAD * reach, Math.min(SPREAD * reach, x));
		previous = x;
		drops.push({ name: `petal-${round}-${i}`, at, x });
	}
	return drops;
}

export interface Tally {
	readonly caught: number;
	readonly missed: number;
}

/** Ergebnis, sobald alle Blüten unten sind; davor `undefined`. */
export function resultOf(
	tally: Tally,
	rules: Rules,
): "won" | "lost" | undefined {
	if (tally.caught + tally.missed < rules.blossoms) return undefined;
	return tally.caught >= rules.toWin ? "won" : "lost";
}

/**
 * Fällt der Rekord dieses Mochipo? Die erste Runde setzt ihn nur, gefeiert wird erst,
 * wenn eine spätere ihn übertrifft (AB2).
 */
export const beatsRecord = (caught: number, best: number | undefined) =>
	best !== undefined && caught > best;

/**
 * Zählt die Runde im Spiel? Ist die Laune voll, spielt Mochipo nur zum Spaß: kein Eintrag
 * (Philipp, 2026-12-17, O6). Krank fällt nichts vom Baum (O7). Beides gilt für alle Spiele
 * (Blüten fangen, Verstecken, Seifenblasen).
 */
export const counts = (state: PetState) => state.mood < BALANCE.maxLevel;
export const canPlay = (state: PetState) =>
	!state.death &&
	!state.asleep &&
	!state.vacation &&
	!state.illness &&
	state.stage !== "egg";
