/**
 * Dauer einer Stufe (M1.6, M1.8). Reine Funktion.
 *
 * Feste Stufen dauern, was im Katalog steht. Die Erwachsenenzeit hängt an der Pflege:
 * Grundwert, minus Abzug je Pflegefehler im ganzen Leben, plus ein Tag je einigen
 * Tagen mit Zuwendung – beides gedeckelt.
 */
import { DAY } from "./balance";
import { affectionDays, careMistakes } from "./state";
import type { PetState, StageDef } from "./types";

/** Wie viele gelebte Minuten die Stufe für dieses Tier dauert, Stand jetzt. */
export function stageMinutes(
	stage: Pick<StageDef, "duration">,
	state: Pick<PetState, "tallies">,
): number {
	const { duration } = stage;
	if (duration.kind === "fixed") return duration.minutes;
	const penalty = Math.min(
		duration.daysPerMistake * careMistakes(state),
		duration.maxPenaltyDays,
	);
	const bonus = Math.min(
		Math.floor(affectionDays(state) / duration.affectionDaysPerBonusDay),
		duration.maxBonusDays,
	);
	return Math.round((duration.baseDays - penalty + bonus) * DAY);
}

/**
 * Wie weit die aktuelle Stufe ist, von 0 bis 1. Hilfe des Spielers zählt als gelebte Zeit
 * (beim Ei: jedes Antippen). Die Szene zeigt daran die Risse des Eis (M2.7).
 */
export function stageDone(
	stage: Pick<StageDef, "duration">,
	state: Pick<
		PetState,
		"tallies" | "livedMinutes" | "stageEnteredAt" | "stageCredit"
	>,
): number {
	const total = stageMinutes(stage, state);
	if (total <= 0) return 1;
	const done = state.livedMinutes - state.stageEnteredAt + state.stageCredit;
	return Math.min(1, Math.max(0, done / total));
}

/** Ist die Zeit in der aktuellen Stufe um? Hilfe des Spielers zählt als gelebte Zeit. */
export const stageIsOver = (
	stage: Pick<StageDef, "duration">,
	state: Pick<
		PetState,
		"tallies" | "livedMinutes" | "stageEnteredAt" | "stageCredit"
	>,
): boolean =>
	state.livedMinutes - state.stageEnteredAt + state.stageCredit >=
	stageMinutes(stage, state);
