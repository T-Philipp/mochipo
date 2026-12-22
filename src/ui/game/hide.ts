/**
 * Spiel „Verstecken“ auf der Wiese, ein Hütchenspiel: reine Regeln, damit sich der Ablauf prüfen
 * lässt. Zufall kommt als Zahl oder Funktion herein. Ablauf und Bühne: `HideField.tsx`.
 *
 * Eine Runde: Mochipo versteckt sich nacheinander `hides`-mal. Man sieht, hinter welchen der
 * `spots` Büsche es hüpft, dann tauschen die Büsche ihre Plätze, und man hat einen Versuch.
 * Daneben: Es zeigt sich von selbst. Ab `toWin` gefundenen ist die Runde gewonnen. Wer gewinnt,
 * bekommt mehr und schnellere Tausche, wer verliert, weniger und langsamere.
 *
 * Büsche heißen nach ihrem Platz am Anfang (0 ist links) und behalten den Namen beim Tauschen;
 * `order` sagt, welcher Busch gerade an welchem Platz steht.
 */
import { BALANCE } from "../../core/balance";
import type { Result, Skill } from "./rounds";

const RULES = BALANCE.hideAndSeek;

/** Zwei Plätze, deren Büsche tauschen. */
export type Swap = readonly [number, number];

/** Alle Paare von Plätzen. */
const PAIRS: readonly Swap[] = Array.from({ length: RULES.spots }, (_, a) =>
	Array.from({ length: RULES.spots - a - 1 }, (_, i): Swap => [a, a + i + 1]),
).flat();

/** Die Büsche an ihren Plätzen vor dem ersten Tausch. */
export const FIRST_ORDER: readonly number[] = Array.from(
	{ length: RULES.spots },
	(_, i) => i,
);

/**
 * Die Tausche eines Verstecks (`hide` ab 0): bei jedem weiteren einer mehr, nie zweimal
 * hintereinander dieselben Plätze, sonst stünde alles wieder wie vorher.
 */
export function planSwaps(
	skill: Skill,
	hide: number,
	random: () => number,
): Swap[] {
	const swaps: Swap[] = [];
	for (let i = 0; i < RULES.swaps[skill] + hide; i++) {
		const others = PAIRS.filter((pair) => pair !== swaps.at(-1));
		const next = others[Math.floor(random() * others.length)];
		if (next) swaps.push(next);
	}
	return swaps;
}

/** So lange dauert ein Tausch (Sekunden). */
export const swapSeconds = (skill: Skill): number => RULES.swapSeconds[skill];

/** Die Büsche nach einem Tausch. */
export function swapped(
	order: readonly number[],
	[a, b]: Swap,
): readonly number[] {
	return order.map((bush, place) =>
		place === a ? (order[b] ?? bush) : place === b ? (order[a] ?? bush) : bush,
	);
}

/** Stand einer Runde. */
export interface Seek {
	/** Das wievielte Versteck (ab 0). */
	readonly hide: number;
	/** Hinter welchem Busch Mochipo gerade ist. */
	readonly spot: number;
	/** Je Versteck: gefunden (`true`) oder von selbst gezeigt (`false`). */
	readonly found: readonly boolean[];
}

export const firstSeek = (spot: number): Seek => ({
	hide: 0,
	spot,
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

/** Der eine Versuch: Ist Mochipo hinter diesem Busch? */
export const guess = (seek: Seek, bush: number): Seek => ({
	...seek,
	found: [...seek.found, bush === seek.spot],
});

/** Nach einem Versteck: das nächste, oder die Runde ist vorbei (`undefined`). */
export function nextHide(seek: Seek, spot: number): Seek | undefined {
	if (seek.found.length >= RULES.hides) return undefined;
	return { ...seek, hide: seek.hide + 1, spot };
}

/** Ergebnis einer fertigen Runde. */
export const resultOf = (seek: Seek): Result =>
	seek.found.filter(Boolean).length >= RULES.toWin ? "won" : "lost";
