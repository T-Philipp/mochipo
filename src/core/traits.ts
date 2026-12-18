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
 * - rundlich: das Gewicht über der Grenze „rundlich“ (M2.18, AS4 b, `weight.ts`); kein
 *   Spielstil, sondern der Zustand von jetzt, ohne angeborenen Zuschlag
 *
 * Dazu kommt bei allen außer brav und frech das angeborene Temperament als kleiner
 * Zuschlag (`temperament.ts`). Brav und frech hängen allein an der Erziehung; dort
 * steckt das Angeborene im Startwert.
 *
 * Die erste Zeit zählt als ganzer Tag, damit ein einzelnes Spiel kurz nach dem
 * Schlüpfen nicht gleich „sehr verspielt“ heißt.
 */
import { BALANCE, type Balance, DAY } from "./balance";
import { CATALOG } from "./forms";
import { inSpan } from "./time";
import type { Catalog, PetState, TraitId, Traits } from "./types";
import { roundness } from "./weight";

/** Auf 0 bis 1 begrenzt; was sich nicht rechnen lässt (Teiler 0), zählt als 0. */
const unit = (value: number) =>
	Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;

/**
 * Die Züge ohne das Angeborene: nur das, was der Spieler mit seiner Pflege erreicht
 * hat. Daran hängen die Geheimformen – sie soll es nicht geschenkt geben.
 */
export const learnedTraitsOf = (
	state: PetState,
	balance: Balance = BALANCE,
	catalog: Catalog = CATALOG,
): Traits => traitsOf({ ...state, temperament: {} }, balance, catalog);

export function traitsOf(
	state: PetState,
	balance: Balance = BALANCE,
	catalog: Catalog = CATALOG,
): Traits {
	const { style } = state;
	const numbers = balance.traits;
	const days = Math.max(numbers.minDays, state.livedMinutes / DAY);
	const snackShare =
		style.snacks / (style.meals + style.snacks + numbers.priorFeedings);
	const obedient = unit(state.discipline / balance.discipline.max);
	/** Erworbener Wert plus angeborener Zuschlag. */
	const tempered = (trait: TraitId, learned: number) =>
		unit(learned + (state.temperament[trait] ?? 0));

	return {
		playful: tempered(
			"playful",
			style.plays / days / numbers.playsPerDayForFull,
		),
		cuddly: tempered(
			"cuddly",
			style.strokes / days / numbers.strokesPerDayForFull,
		),
		gourmand: tempered("gourmand", snackShare / numbers.snackShareForFull),
		obedient,
		cheeky: 1 - obedient,
		"night-owl": tempered(
			"night-owl",
			style.careEvening / (style.careTotal + numbers.priorCareActions),
		),
		round: roundness(state, catalog, balance),
	};
}

/** Liegt eine Uhrzeit (Minuten seit Mitternacht, Ortszeit) im Abend? */
export function isEvening(
	minuteOfDay: number,
	balance: Balance = BALANCE,
): boolean {
	const { eveningFrom, eveningTo } = balance.traits;
	return inSpan(minuteOfDay, eveningFrom, eveningTo);
}
