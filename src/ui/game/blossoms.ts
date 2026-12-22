/**
 * Minispiel „Blüten fangen“: Planung einer Runde und ihr Ergebnis. Rein, damit es sich prüfen
 * lässt; Zufall kommt als Funktion herein. Ablauf und Bühne: `BlossomField.tsx`.
 *
 * Eine Runde beginnt gemütlich und wird immer schneller, mit Schüben und goldenen Blüten. Sie
 * endet nach `lives` verpassten Blüten, spätestens nach `seconds`. Zahlen in
 * `BALANCE.minigame`.
 */

import { BALANCE } from "../../core/balance";
import { clamp } from "../../core/math";
import { FEEL } from "../../scene/feel";
import type { Result, Skill } from "./rounds";

const RULES = BALANCE.minigame;

/** Eine Blüte der Runde: wann sie losfällt (ms nach dem Start), wo (Szenen-Einheiten) und wie lange (s). */
export interface Drop {
	readonly name: string;
	readonly at: number;
	readonly x: number;
	readonly fall: number;
	readonly golden: boolean;
}

/** So lange schüttelt sich der Baum, bevor die erste Blüte fällt (ms). */
export const FIRST_DROP_MS = 600;
/** Blüten fallen nicht ganz am Rand: Anteil der halben Breite. */
const SPREAD = 0.85;
/** Abstand zur nächsten Blüte und Fallzeit (s) bei der so vielten Blüte. */
export function paceAt(blossom: number): {
	readonly gap: number;
	readonly fall: number;
} {
	const done = 1 - Math.exp(-blossom / RULES.rampBlossoms);
	const between = ([first, last]: readonly [number, number]) =>
		first + (last - first) * done;
	return {
		gap: between(RULES.gapSeconds),
		fall: between(RULES.fallSeconds),
	};
}

/** Eine ganze Zahl von `from` bis `to`, beide eingeschlossen. */
const whole = ([from, to]: readonly [number, number], roll: number) =>
	from + Math.floor(roll * (to - from + 1));

/**
 * Wann und wo die Blüten fallen. Geplant wird die Landung, daraus ergibt sich der Beginn: So
 * landen sie immer nacheinander, auch wenn eine goldene die anderen überholt. `reach`: halbe
 * Breite der Bühne.
 */
export function planDrops(
	skill: Skill,
	reach: number,
	random: () => number,
	round = 0,
): Drop[] {
	const { apart, burst, golden, reachable } = RULES;
	const edge = SPREAD * reach;
	/** So weit kommt Mochipo in einer Sekunde. */
	const speed = (2 * reach) / FEEL.crossSeconds;
	const drops: Drop[] = [];
	let blossom = RULES.headStart[skill];
	let landing = FIRST_DROP_MS / 1000 + paceAt(blossom).fall;
	let x = (random() * 2 - 1) * edge;
	let nextGolden = whole(golden.every, random());
	/** Laufender Schub: so viele kommen noch, in diese Richtung. */
	let left = 0;
	let side = 1;
	while (landing <= RULES.seconds) {
		const pace = paceAt(blossom);
		const isGolden = drops.length === nextGolden;
		if (isGolden) nextGolden += whole(golden.every, random());
		const fall = pace.fall * (isGolden ? golden.fallShare : 1);
		drops.push({
			name: `petal-${round}-${drops.length}`,
			at: Math.round((landing - fall) * 1000),
			x,
			fall,
			golden: isGolden,
		});
		blossom++;
		if (left === 0 && blossom >= burst.from && random() < burst.chance) {
			left = whole(burst.size, random());
			side = x > 0 ? -1 : 1;
		}
		if (left > 0) {
			left--;
			landing += pace.gap * burst.gapShare;
			x = clamp(x + side * burst.step * reach, -edge, edge);
			continue;
		}
		landing += pace.gap;
		const most = speed * pace.gap * reachable;
		let step = (random() * 2 - 1) * edge - x;
		// Nicht zweimal an dieselbe Stelle: Mochipo soll hüpfen
		if (Math.abs(step) < apart * reach) step = apart * reach * (x > 0 ? -1 : 1);
		x = clamp(x + clamp(step, -most, most), -edge, edge);
	}
	return drops;
}

/** So viele Punkte bringt eine gefangene Blüte. */
export const pointsOf = (drop: Pick<Drop, "golden">): number =>
	drop.golden ? RULES.golden.points : 1;

export interface Tally {
	readonly points: number;
	readonly missed: number;
	/** So viele Blüten sind noch nicht unten. */
	readonly left: number;
}

/** Ergebnis, sobald zu viele verpasst oder alle Blüten unten sind; davor `undefined`. */
export function resultOf(tally: Tally): Result | undefined {
	if (tally.missed < RULES.lives && tally.left > 0) return undefined;
	return tally.points >= RULES.toWin ? "won" : "lost";
}

/**
 * Fällt der Rekord dieses Mochipo? Die erste Runde setzt ihn nur, gefeiert wird erst, wenn
 * eine spätere ihn übertrifft.
 */
export const beatsRecord = (points: number, best: number | undefined) =>
	best !== undefined && points > best;
