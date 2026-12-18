/**
 * Charakterzüge aus dem Spielstil (M1.1, seit M3.13 Vorlieben statt Mengen). Reine
 * Funktion: Die Züge werden nicht gespeichert, sondern bei Bedarf aus den Rohdaten des
 * Zustands berechnet. So lässt sich die Formel einstellen, ohne Spielstände anzufassen.
 *
 * Formeln (Startwerte, Zahlen in `balance.ts`):
 * - die Vorlieben (flink, neugierig, Wasserratte, fleißig, verschmust, Genießer): ihr
 *   Anteil an allen Freuden (`likes.ts`), gemessen am Anteil für „voll“ (AX2)
 * - brav: Erziehung in Prozent; frech: der Rest bis 100
 * - Nachteule: Anteil der Pflege am Abend
 * - rundlich: das Gewicht über der Grenze „rundlich“ (M2.18, AS4 b, `weight.ts`); kein
 *   Spielstil, sondern der Zustand von jetzt, ohne angeborenen Zuschlag
 *
 * Dazu kommt bei den Vorlieben und der Nachteule das angeborene Temperament als kleiner
 * Zuschlag (`temperament.ts`). Brav und frech hängen allein an der Erziehung; dort
 * steckt das Angeborene im Startwert.
 */
import { BALANCE, type Balance } from "./balance";
import { CATALOG, PREFERENCE_IDS } from "./forms";
import { shareOf } from "./likes";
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
	const shares = shareOf(state, balance);
	const obedient = unit(state.discipline / balance.discipline.max);
	/** Erworbener Wert plus angeborener Zuschlag. */
	const tempered = (trait: TraitId, learned: number) =>
		unit(learned + (state.temperament[trait] ?? 0));

	const preferences = Object.fromEntries(
		PREFERENCE_IDS.map((id) => [
			id,
			tempered(id, shares[id] / balance.likes.shareForFull),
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
