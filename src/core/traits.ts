/**
 * Charakterzüge aus dem Spielstil. Reine Funktion: Die Züge werden nicht gespeichert,
 * sondern bei Bedarf aus den Rohdaten des Zustands berechnet. So lässt sich die Formel
 * einstellen, ohne Spielstände anzufassen.
 *
 * Formeln (Startwerte, Zahlen in `balance.ts`):
 * - die Vorlieben (flink, neugierig, Wasserratte, fleißig, verschmust, Genießer): ihr
 *   Anteil an allen Freuden (`likes.ts`), gemessen am Anteil für „voll“
 * - brav: Erziehung in Prozent; frech: der Rest bis 100
 * - Nachteule: Anteil der Pflege am Abend
 * - rundlich: das Gewicht über der Grenze „rundlich“ (`weight.ts`); kein
 *   Spielstil, sondern der Zustand von jetzt, ohne angeborenen Zuschlag
 *
 * Dazu kommt bei den Vorlieben und der Nachteule das angeborene Temperament als
 * Zuschlag, klein, bei der Begabung groß (`temperament.ts`). Brav und frech hängen allein an der Erziehung; dort
 * steckt das Angeborene im Startwert.
 */
import { BALANCE, type Balance } from "./balance";
import { CATALOG, PREFERENCE_IDS } from "./forms";
import { shareOf, strengthOf } from "./likes";
import { unit } from "./math";
import { inSpan } from "./time";
import type { Catalog, PetState, TraitId, Traits } from "./types";
import { roundness } from "./weight";

/**
 * Die Züge ohne das Angeborene: nur das, was der Spieler mit seiner Pflege erreicht
 * hat. Daran hängen die Geheimformen – sie soll es nicht geschenkt geben.
 */
export const learnedTraitsOf = (
	state: PetState,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): Traits => traitsOf({ ...state, temperament: {} }, catalog, balance);

export function traitsOf(
	state: PetState,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): Traits {
	const { style } = state;
	const shares = shareOf(state, balance);
	const obedient = unit(state.discipline / balance.discipline.max);
	/** Erworbener Wert plus angeborener Zuschlag. */
	const tempered = (trait: TraitId, learned: number) =>
		unit(learned + (state.temperament[trait] ?? 0));

	const preferences = Object.fromEntries(
		PREFERENCE_IDS.map((id) => [
			id,
			tempered(id, strengthOf(shares[id], balance)),
		]),
	) as Record<(typeof PREFERENCE_IDS)[number], number>;

	return {
		...preferences,
		obedient,
		cheeky: 1 - obedient,
		"night-owl": tempered(
			"night-owl",
			style.careEvening / (style.careTotal + balance.traits.priorCareActions),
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
