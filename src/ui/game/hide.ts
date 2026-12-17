/**
 * Spiel „Verstecken“ auf der Wiese (M2.15 a2, Philipp 2026-12-17, AD): reine Regeln, damit
 * sich der Ablauf prüfen lässt. Zufall kommt als Zahl herein. Ablauf und Bühne:
 * `HideField.tsx`.
 *
 * Eine Runde: Mochipo versteckt sich nacheinander `hides`-mal hinter einem von `spots`
 * Büschen. Je Versteck hat man `tries` Versuche; danach zeigt es sich von selbst. Ab
 * `toWin` gefundenen ist die Runde gewonnen. Wer gewinnt, steigt eine Stufe auf: weniger
 * Rascheln, und Mochipo wechselt manchmal heimlich das Versteck (AB2); wer verliert, steigt
 * eine ab. Die Stufe nutzen auch die Seifenblasen (`bubbles.ts`).
 */
import { BALANCE, type Balance } from "../../core/balance";

/** Stufe des Könnens, 0 bis 2. */
export type Skill = 0 | 1 | 2;

/** Wohin sich Mochipo versteckt: nie zweimal hintereinander hinter denselben Busch. */
export function nextSpot(
	roll: number,
	previous: number | undefined,
	balance: Balance = BALANCE,
): number {
	const spots = balance.hideAndSeek.spots;
	const choices = previous === undefined ? spots : spots - 1;
	let spot = Math.min(choices - 1, Math.floor(roll * choices));
	if (previous !== undefined && spot >= previous) spot += 1;
	return spot;
}

/** Alle wie viele Sekunden das Versteck raschelt; `undefined`: gar nicht. */
export function rustleSeconds(
	skill: Skill,
	balance: Balance = BALANCE,
): number | undefined {
	const seconds = balance.hideAndSeek.rustleSeconds[skill];
	return seconds > 0 ? seconds : undefined;
}

/** Wechselt Mochipo nach einem Fehlversuch heimlich das Versteck? */
export function switches(
	skill: Skill,
	roll: number,
	balance: Balance = BALANCE,
): boolean {
	return roll < balance.hideAndSeek.switchChance[skill];
}

/** Stand einer Runde. */
export interface Seek {
	/** Das wievielte Versteck (ab 0). */
	readonly hide: number;
	/** Hinter welchem Busch Mochipo gerade ist. */
	readonly spot: number;
	/** Fehlversuche bei diesem Versteck. */
	readonly misses: number;
	/** Je Versteck: gefunden (`true`) oder von selbst gezeigt (`false`). */
	readonly found: readonly boolean[];
}

export const firstSeek = (spot: number): Seek => ({
	hide: 0,
	spot,
	misses: 0,
	found: [],
});

/** Was ein Tipp auf einen Busch bewirkt. */
export type Guess =
	/** Gefunden. */
	| { readonly kind: "found"; readonly seek: Seek }
	/** Daneben, weitersuchen. */
	| { readonly kind: "miss"; readonly seek: Seek }
	/** Daneben, und das war der letzte Versuch: Mochipo zeigt sich. */
	| { readonly kind: "reveal"; readonly seek: Seek };

export function guess(
	seek: Seek,
	spot: number,
	balance: Balance = BALANCE,
): Guess {
	if (spot === seek.spot)
		return { kind: "found", seek: { ...seek, found: [...seek.found, true] } };
	const misses = seek.misses + 1;
	if (misses >= balance.hideAndSeek.tries)
		return {
			kind: "reveal",
			seek: { ...seek, misses, found: [...seek.found, false] },
		};
	return { kind: "miss", seek: { ...seek, misses } };
}

/** Nach einem Versteck: das nächste, oder die Runde ist vorbei (`undefined`). */
export function nextHide(
	seek: Seek,
	spot: number,
	balance: Balance = BALANCE,
): Seek | undefined {
	if (seek.found.length >= balance.hideAndSeek.hides) return undefined;
	return { ...seek, hide: seek.hide + 1, spot, misses: 0 };
}

/** Ergebnis einer fertigen Runde. */
export function resultOf(
	seek: Seek,
	balance: Balance = BALANCE,
): "won" | "lost" {
	return seek.found.filter(Boolean).length >= balance.hideAndSeek.toWin
		? "won"
		: "lost";
}

/** Gewonnen: eine Stufe schwerer; verloren: eine leichter. */
export function nextSkill(skill: Skill, result: "won" | "lost"): Skill {
	if (result === "won") return Math.min(2, skill + 1) as Skill;
	return Math.max(0, skill - 1) as Skill;
}
