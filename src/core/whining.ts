/**
 * Grundloses Quengeln (M1.7). Reine Funktionen.
 *
 * Mochipo quengelt ab und zu ohne Grund – gewürfelt je wacher Minute, und nur, wenn
 * ihm nichts fehlt. Das Quengeln wartet, bis der Spieler da ist: In der Abwesenheit
 * kostet es nichts. Sobald er es gesehen hat (Besuch oder irgendeine Aktion), läuft
 * eine kurze Frist. Schimpft er in dieser Zeit, wächst die Erziehung (`actions.ts`);
 * sonst hört Mochipo von selbst auf, und die Erziehung sinkt.
 *
 * Die Frist läuft nur in wachen Minuten und nicht im Urlaubs-Modus: Niemand verliert
 * Erziehung, ohne dass er hätte schimpfen können.
 *
 * Platzhalter, nicht entschieden: Häufigkeit, Frist und Abzug (`balance.ts`). „Ohne
 * Grund“ heißt hier: nicht krank, Sattheit und Laune über 0. Bekommt Mochipo beim
 * Quengeln einen echten Grund, hört das Quengeln ohne Folgen auf.
 */
import { BALANCE, type Balance } from "./balance";
import { CATALOG, stageOf } from "./forms";
import { CHANNELS, rand } from "./random";
import type { Catalog, Pet, PetState } from "./types";

/** Hebt oder senkt die Erziehung, in den Grenzen von 0 bis zum Höchstwert. */
export const trained = (
	state: PetState,
	by: number,
	balance: Balance,
): PetState => ({
	...state,
	discipline: Math.max(
		0,
		Math.min(balance.discipline.max, state.discipline + by),
	),
});

/**
 * Der Spieler ist da: Quengelt Mochipo, hat er es ab dieser Minute gesehen. Im Schlaf
 * und im Urlaubs-Modus nicht – dann könnte er nicht schimpfen, und die Frist liefe
 * nach dem Aufwachen oder nach der Pause ohne jede Chance ab.
 */
export function noticeWhining(state: PetState): PetState {
	if (
		!state.whining ||
		state.whining.seenAt !== null ||
		state.asleep ||
		state.vacation
	)
		return state;
	return { ...state, whining: { ...state.whining, seenAt: state.minute } };
}

/** Fehlt Mochipo wirklich etwas? Dann ist Quengeln nicht mehr grundlos. */
const hasReason = (state: PetState) =>
	state.illness !== null || state.fullness === 0 || state.mood === 0;

/**
 * Quengeln im Minutentakt: Die Frist zum Schimpfen läuft in wachen Minuten; ist sie
 * um, kostet das Erziehung. Sonst kann Mochipo neu zu quengeln beginnen.
 *
 * @param state der Zustand im neuen Moment
 * @param before der Zustand vor dem Takt – er sagt, ob die vergangene Minute wach war
 */
export function whine(
	state: PetState,
	before: Pick<PetState, "asleep">,
	pet: Pick<Pet, "seed">,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): PetState {
	const { everyMinutesOnAverage, patienceMinutes, ignored } = balance.whining;
	const { whining, minute } = state;

	if (whining) {
		// Aus dem grundlosen Quengeln ist ein echter Grund geworden: Es endet ohne Folgen.
		if (hasReason(state)) return { ...state, whining: null };
		if (whining.seenAt === null || before.asleep) return state;
		const seenFor = whining.seenFor + 1;
		return seenFor >= patienceMinutes
			? { ...trained(state, ignored, balance), whining: null }
			: { ...state, whining: { ...whining, seenFor } };
	}

	const stage = stageOf(state.stage, catalog);
	const hasNeeds =
		stage.fullnessEveryMinutes !== null || stage.moodEveryMinutes !== null;
	const awake = !before.asleep && !state.asleep;
	if (!hasNeeds || hasReason(state) || !awake) return state;
	if (rand(pet.seed, minute, CHANNELS.whining) >= 1 / everyMinutesOnAverage)
		return state;
	return { ...state, whining: { since: minute, seenAt: null, seenFor: 0 } };
}
