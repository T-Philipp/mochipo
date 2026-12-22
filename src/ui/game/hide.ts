/**
 * Spiel „Verstecken“ auf der Wiese: reine Regeln, damit sich der Ablauf prüfen lässt. Zufall
 * kommt als Zahl herein. Ablauf und Bühne: `HideField.tsx`.
 *
 * Eine Runde: Mochipo versteckt sich nacheinander `hides`-mal hinter einem von `spots`
 * Büschen, nie zweimal hintereinander hinter demselben (`pickOther`). Je Versteck hat man
 * `tries` Versuche; danach zeigt es sich von selbst. Ab `toWin` gefundenen ist die Runde
 * gewonnen. Wer gewinnt, steigt eine Stufe auf: weniger Rascheln, und Mochipo wechselt
 * manchmal heimlich das Versteck; wer verliert, steigt eine ab.
 */
import { BALANCE } from "../../core/balance";
import type { Result, Skill } from "./rounds";

const RULES = BALANCE.hideAndSeek;

/** Alle wie viele Sekunden das Versteck raschelt; `undefined`: gar nicht. */
export function rustleSeconds(skill: Skill): number | undefined {
	const seconds = RULES.rustleSeconds[skill];
	return seconds > 0 ? seconds : undefined;
}

/** Wechselt Mochipo nach einem Fehlversuch heimlich das Versteck? */
export const switches = (skill: Skill, roll: number): boolean =>
	roll < RULES.switchChance[skill];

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

/**
 * Welcher Busch ist gemeint? Der mit der nächsten Mitte: Auf dem Handy überlappen die Büsche,
 * und der Knopf des rechten Nachbarn läge sonst über dem Rand des linken. `centers`: Mitten der
 * Büsche, waagrecht wie `x`; ohne `x` (Tastatur) oder Mitten bleibt es bei `pressed`.
 */
export function bushAt(
	pressed: number,
	x: number | undefined,
	centers: readonly (number | undefined)[],
): number {
	if (x === undefined) return pressed;
	let nearest = pressed;
	let least = Number.POSITIVE_INFINITY;
	centers.forEach((center, spot) => {
		if (center === undefined || Math.abs(x - center) >= least) return;
		least = Math.abs(x - center);
		nearest = spot;
	});
	return nearest;
}

/** Was ein Tipp auf einen Busch bewirkt. */
export type Guess =
	/** Gefunden. */
	| { readonly kind: "found"; readonly seek: Seek }
	/** Daneben, weitersuchen. */
	| { readonly kind: "miss"; readonly seek: Seek }
	/** Daneben, und das war der letzte Versuch: Mochipo zeigt sich. */
	| { readonly kind: "reveal"; readonly seek: Seek };

export function guess(seek: Seek, spot: number): Guess {
	if (spot === seek.spot)
		return { kind: "found", seek: { ...seek, found: [...seek.found, true] } };
	const misses = seek.misses + 1;
	if (misses >= RULES.tries)
		return {
			kind: "reveal",
			seek: { ...seek, misses, found: [...seek.found, false] },
		};
	return { kind: "miss", seek: { ...seek, misses } };
}

/** Nach einem Versteck: das nächste, oder die Runde ist vorbei (`undefined`). */
export function nextHide(seek: Seek, spot: number): Seek | undefined {
	if (seek.found.length >= RULES.hides) return undefined;
	return { ...seek, hide: seek.hide + 1, spot, misses: 0 };
}

/** Ergebnis einer fertigen Runde. */
export const resultOf = (seek: Seek): Result =>
	seek.found.filter(Boolean).length >= RULES.toWin ? "won" : "lost";
