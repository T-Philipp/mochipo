/**
 * Charakterzüge aus dem Spielstil (M1.1). Reine Funktion: Die Züge werden nicht
 * gespeichert, sondern bei Bedarf aus den Rohdaten des Zustands berechnet. So lässt
 * sich die Formel einstellen, ohne Spielstände anzufassen.
 *
 * Formeln (Startwerte, Zahlen in `balance.ts`):
 * - verspielt: Spiele je gelebtem Tag, gemessen am Wert für „voll“
 * - verschmust: Streicheln je gelebtem Tag, gemessen am Wert für „voll“
 * - verfressen: Anteil der Snacks am Futter, gemessen am Wert für „voll“
 * - brav: Erziehung in Prozent; frech: der Rest bis 100
 * - Nachteule: Anteil der Pflege am Abend
 *
 * Die erste Zeit zählt als ganzer Tag, damit ein einzelnes Spiel kurz nach dem
 * Schlüpfen nicht gleich „sehr verspielt“ heißt.
 */
import { BALANCE, type Balance, DAY } from "./balance";
import type { PetState, Traits } from "./types";

/** Auf 0 bis 1 begrenzt; was sich nicht rechnen lässt (Teiler 0), zählt als 0. */
const unit = (value: number) =>
	Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;

export function traitsOf(state: PetState, balance: Balance = BALANCE): Traits {
	const { style } = state;
	const numbers = balance.traits;
	const days = Math.max(numbers.minDays, state.livedMinutes / DAY);
	const snackShare =
		style.snacks / (style.meals + style.snacks + numbers.priorFeedings);
	const obedient = unit(state.discipline / balance.discipline.max);

	return {
		playful: unit(style.plays / days / numbers.playsPerDayForFull),
		cuddly: unit(style.strokes / days / numbers.strokesPerDayForFull),
		gourmand: unit(snackShare / numbers.snackShareForFull),
		obedient,
		cheeky: 1 - obedient,
		"night-owl": unit(
			style.careEvening / (style.careTotal + numbers.priorCareActions),
		),
	};
}

/** Liegt eine Uhrzeit (Minuten seit Mitternacht, Ortszeit) im Abend? */
export function isEvening(
	minuteOfDay: number,
	balance: Balance = BALANCE,
): boolean {
	const { eveningFrom, eveningTo } = balance.traits;
	return eveningFrom <= eveningTo
		? minuteOfDay >= eveningFrom && minuteOfDay < eveningTo
		: minuteOfDay >= eveningFrom || minuteOfDay < eveningTo;
}
