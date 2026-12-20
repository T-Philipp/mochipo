/**
 * Dauer einer Stufe. Reine Funktion.
 *
 * Feste Stufen dauern, was im Katalog steht. Die Erwachsenenzeit hängt an der Pflege:
 * Grundwert, minus Abzug je Pflegefehler im ganzen Leben, plus ein Tag je einigen
 * Tagen mit Zuwendung – beides gedeckelt.
 */
import { DAY } from "./balance";
import { clamp } from "./math";
import { affectionDays, careMistakes } from "./state";
import type { PetState, StageDef } from "./types";

/** Was die Fragen nach der Zeit in der aktuellen Stufe vom Zustand brauchen. */
type InStage = Pick<
	PetState,
	"tallies" | "livedMinutes" | "stageEnteredAt" | "stageCredit"
>;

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

/** Gelebte Minuten in der aktuellen Stufe; Hilfe des Spielers zählt als gelebte Zeit. */
const livedInStage = (state: InStage): number =>
	state.livedMinutes - state.stageEnteredAt + state.stageCredit;

/**
 * Wie weit die aktuelle Stufe ist, von 0 bis 1. Hilfe des Spielers zählt als gelebte Zeit
 * (beim Ei: jedes Antippen). Die Szene zeigt daran die Risse des Eis.
 */
export function stageDone(
	stage: Pick<StageDef, "duration">,
	state: InStage,
): number {
	const total = stageMinutes(stage, state);
	if (total <= 0) return 1;
	return clamp(livedInStage(state) / total, 0, 1);
}

/**
 * Wie viele gelebte Minuten der aktuellen Stufe noch bleiben; die Szene zeigt daran die
 * Vorboten einer Entwicklung. Hilfe des Spielers zählt als gelebte Zeit. Null oder weniger:
 * Die Zeit ist um, der Wechsel kommt im nächsten wachen Takt.
 */
export function stageMinutesLeft(
	stage: Pick<StageDef, "duration">,
	state: InStage,
): number {
	return stageMinutes(stage, state) - livedInStage(state);
}

/** Ist die Zeit in der aktuellen Stufe um? Hilfe des Spielers zählt als gelebte Zeit. */
export const stageIsOver = (
	stage: Pick<StageDef, "duration">,
	state: InStage,
): boolean => stageMinutesLeft(stage, state) <= 0;
