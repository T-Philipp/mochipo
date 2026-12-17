/**
 * Schlafzeit und Müdigkeit (M1.3, M1.4). Reine Funktionen: Sie fragen nur, wie spät
 * es am Ort ist und welche Schlafzeit zur Form gehört.
 */
import { BALANCE, type Balance, DAY } from "./balance";
import { CATALOG, sleepOf } from "./forms";
import { inSpan, minuteOfDay } from "./time";
import type { Catalog, Pet, PetState } from "./types";

type Sleeper = Pick<PetState, "form" | "stage" | "utcOffsetMinutes">;

/** Liegt die genannte Uhr-Minute in der Schlafzeit der Form? */
export function isSleepTime(
	state: Sleeper,
	pet: Pick<Pet, "createdAt">,
	minute: number,
	catalog: Catalog = CATALOG,
): boolean {
	const sleep = sleepOf(state.form, state.stage, catalog);
	return (
		sleep !== null &&
		inSpan(
			minuteOfDay(pet, minute, state.utcOffsetMinutes),
			sleep.from,
			sleep.to,
		)
	);
}

/**
 * Zubettgehzeit (M2.15 f, AE1 a): die Zeit kurz vor der Schlafzeit, in der das Licht aus
 * darf. Ist es dann dunkel, schläft Mochipo ein – man bringt es ins Bett.
 */
export function isBedtime(
	state: Sleeper & Pick<PetState, "minute">,
	pet: Pick<Pet, "createdAt">,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
	minute: number = state.minute,
): boolean {
	const sleep = sleepOf(state.form, state.stage, catalog);
	if (sleep === null) return false;
	const from =
		(((sleep.from - balance.sleep.bedtimeBeforeMinutes) % DAY) + DAY) % DAY;
	return inSpan(
		minuteOfDay(pet, minute, state.utcOffsetMinutes),
		from,
		sleep.from,
	);
}

/** Ist Mochipo jetzt müde? Das ist die letzte Stunde vor der Schlafzeit. */
export function isTired(
	state: Sleeper & Pick<PetState, "minute">,
	pet: Pick<Pet, "createdAt">,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): boolean {
	const sleep = sleepOf(state.form, state.stage, catalog);
	if (sleep === null) return false;
	const from =
		(((sleep.from - balance.sleep.tiredBeforeMinutes) % DAY) + DAY) % DAY;
	return inSpan(
		minuteOfDay(pet, state.minute, state.utcOffsetMinutes),
		from,
		sleep.from,
	);
}
