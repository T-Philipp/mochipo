/**
 * Gewicht mit Stoffwechsel (M2.18, AS1, AT). Reine Funktionen.
 *
 * Gespeichert wird das Gewicht in Gramm (`PetState.weight`), gerechnet in Prozent vom
 * Normalgewicht der Stufe: So wirkt ein Kuchen beim Baby wie beim Erwachsenen.
 * - Füttern, Naschen und Spielen ändern es um ihren Anteil (`care` in `balance.ts`);
 *   Spielen baut nur ab, was über dem Normalgewicht liegt.
 * - Wach baut Mochipo ab, was über dem Normalgewicht liegt, nie darunter; mit leerer
 *   Sattheit nimmt es ab, bis zur Untergrenze. Im Schlaf ruht beides.
 * - Beim Stufenwechsel bleibt der Anteil (`rescaled`).
 *
 * Das Gewicht hat Folgen: Ein rundliches Mochipo verträgt weniger Kuchen (`actions.ts`),
 * und der Zug „rundlich“ spricht bei der Entwicklung für die runden Formen (`traits.ts`).
 */
import { BALANCE, type Balance, HOUR } from "./balance";
import { CATALOG, stageOf } from "./forms";
import type { Catalog, PetState, StageId } from "./types";

type Weighed = Pick<PetState, "stage" | "weight">;

export type WeightBand = "light" | "fine" | "round";

/** Gewicht in Prozent vom Normalgewicht der Stufe. */
export function weightPercent(
	state: Weighed,
	catalog: Catalog = CATALOG,
): number {
	const normal = stageOf(state.stage, catalog).normalWeight;
	return normal > 0 ? (100 * state.weight) / normal : 100;
}

/** Leicht, gut oder rundlich. */
export function weightBand(
	state: Weighed,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): WeightBand {
	const percent = weightPercent(state, catalog);
	const { lightBelowPercent, roundAbovePercent } = balance.weight;
	if (percent < lightBelowPercent) return "light";
	return percent > roundAbovePercent ? "round" : "fine";
}

/**
 * Wie rundlich, von 0 bis 1: 0 bis zur Grenze „rundlich“, 1 ab `roundFullPercent`. Der Zug
 * „rundlich“ für die Formwahl, und für die Anzeige (breiter, träger).
 */
export function roundness(
	state: Weighed,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): number {
	const { roundAbovePercent: from, roundFullPercent: to } = balance.weight;
	const share = (weightPercent(state, catalog) - from) / (to - from);
	return Number.isFinite(share) ? Math.max(0, Math.min(1, share)) : 0;
}

/** Setzt das Gewicht auf diesen Anteil, begrenzt auf die Spanne aus `balance.weight`. */
function atPercent(
	stage: StageId,
	percent: number,
	catalog: Catalog,
	balance: Balance,
): number {
	const { minPercent, maxPercent } = balance.weight;
	const normal = stageOf(stage, catalog).normalWeight;
	const bounded = Math.max(minPercent, Math.min(maxPercent, percent));
	return (normal * bounded) / 100;
}

/**
 * Ändert das Gewicht um so viel Prozent vom Normalgewicht (Füttern, Naschen, Spielen).
 * Abnehmen (Spielen) baut nur ab, was über dem Normalgewicht liegt: Leicht macht allein
 * der Hunger, nicht viel Bewegung.
 */
export function changedWeight<S extends Weighed>(
	state: S,
	byPercent: number,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): S {
	const before = weightPercent(state, catalog);
	if (byPercent < 0 && before <= 100) return state;
	const percent =
		byPercent < 0 ? Math.max(100, before + byPercent) : before + byPercent;
	return {
		...state,
		weight: atPercent(state.stage, percent, catalog, balance),
	};
}

/**
 * Eine Minute Stoffwechsel: nur wach. Mit leerer Sattheit nimmt Mochipo ab, bis zur
 * Untergrenze; sonst baut es ab, was über dem Normalgewicht liegt, nie darunter.
 */
export function metabolized(
	state: Pick<PetState, "stage" | "weight" | "asleep" | "fullness">,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): number {
	if (state.asleep) return state.weight;
	const numbers = balance.weight;
	const percent = weightPercent(state, catalog);
	const excess = Math.max(0, percent - 100);
	const burn =
		excess > 0
			? (numbers.burnPercentPerHour +
					numbers.burnShareOfExcessPerHour * excess) /
				HOUR
			: 0;
	if (state.fullness === 0) {
		if (percent <= numbers.minPercent) return state.weight;
		// Hungrig nie langsamer als satt: der größere der beiden Werte
		const loss = Math.max(numbers.hungerPercentPerHour / HOUR, burn);
		return atPercent(state.stage, percent - loss, catalog, balance);
	}
	if (excess === 0) return state.weight;
	return atPercent(
		state.stage,
		Math.max(100, percent - burn),
		catalog,
		balance,
	);
}

/** Beim Stufenwechsel bleibt der Anteil am Normalgewicht. */
export function rescaled(
	state: Weighed,
	to: StageId,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): number {
	return atPercent(to, weightPercent(state, catalog), catalog, balance);
}

/** Das Normalgewicht der Stufe in Gramm. */
export const normalWeightOf = (stage: StageId, catalog: Catalog = CATALOG) =>
	stageOf(stage, catalog).normalWeight;
