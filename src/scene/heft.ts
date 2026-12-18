/**
 * Gewicht in der Szene (M2.18, AS2, AS3): wie rundlich oder leicht Mochipo aussieht und
 * wie träge es sich bewegt. Reine Daten und Funktionen; die Regeln zum Gewicht stehen im
 * Kern (`src/core/weight.ts`).
 *
 * `heft` läuft stufenlos von −1 (so leicht wie möglich) über 0 (Normalgewicht) bis 1 (so
 * rundlich wie möglich). Schon kleine Abweichungen sind ein wenig zu sehen, die Grenzen
 * „leicht“ und „rundlich“ der Karte liegen dazwischen.
 *
 * Ohne Spott (AS, Kinder spielen mit): rundlich heißt gemütlich und schwer, nicht
 * ungeschickt.
 */
import { BALANCE, type Balance } from "../core/balance";
import { CATALOG } from "../core/forms";
import type { Catalog, PetState } from "../core/types";
import { weightPercent } from "../core/weight";

/** Wie stark das Gewicht wirkt, bei `heft` 1 (Platzhalter). */
export const HEFT = {
	/** Rundlich: Mochipo braucht so viel länger für alles (Tempo, Laufen, Schwungholen). */
	slowdown: 0.35,
	/** Rundlich: Sprünge und Hüpfer so viel niedriger. */
	lowerJump: 0.4,
	/** Rundlich: das Wackeln schwingt so viel langsamer und länger nach. */
	heavierWobble: 0.3,
	/** Ab so viel `heft` schnauft Mochipo nach einem Spiel. */
	pantsFrom: 0.25,
	/** … und nach so vielen Balltreffern hintereinander (AU2) … */
	pantsAfterHits: 8,
	/** … wenn zwischen zwei Treffern höchstens so viele Sekunden liegen. */
	hitGapSeconds: 20,
} as const;

/** Gewicht → `heft` von −1 bis 1, gemessen an der Spanne des Gewichts im Kern. */
export function heftOf(
	state: Pick<PetState, "stage" | "weight">,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): number {
	const percent = weightPercent(state, catalog);
	const { minPercent, maxPercent } = balance.weight;
	const share =
		percent >= 100
			? (percent - 100) / (maxPercent - 100)
			: -(100 - percent) / (100 - minPercent);
	return Number.isFinite(share) ? Math.max(-1, Math.min(1, share)) : 0;
}

/** Nur der rundliche Teil, 0 bis 1. */
export const roundOf = (heft: number) => Math.max(0, Math.min(1, heft));

/** Um so viel länger dauert alles: 1 bei Normalgewicht, größer, wenn rundlich. */
export const slowness = (heft: number) => 1 + HEFT.slowdown * roundOf(heft);

/** Schnauft Mochipo nach einem Spiel? */
export const pants = (heft: number) => heft >= HEFT.pantsFrom;
