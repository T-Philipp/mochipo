/**
 * Schlafzeit, Zubettgehzeit und Müdigkeit (M1.3, M1.4, M2.15 f). Reine Funktionen: Sie
 * fragen nur, wie spät es am Ort ist und welche Schlafzeit zur Form gehört.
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
 * Liegt die Uhr-Minute in der Spanne kurz vor der Schlafzeit? Die Spanne beginnt so viele
 * Minuten vorher und endet mit der Schlafzeit; sie darf über Mitternacht zurückreichen.
 */
function beforeSleep(
	state: Sleeper,
	pet: Pick<Pet, "createdAt">,
	minute: number,
	minutesBefore: number,
	catalog: Catalog,
): boolean {
	const sleep = sleepOf(state.form, state.stage, catalog);
	if (sleep === null) return false;
	const from = (((sleep.from - minutesBefore) % DAY) + DAY) % DAY;
	return inSpan(
		minuteOfDay(pet, minute, state.utcOffsetMinutes),
		from,
		sleep.from,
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
	return beforeSleep(
		state,
		pet,
		minute,
		balance.sleep.bedtimeBeforeMinutes,
		catalog,
	);
}

/** Ist Mochipo jetzt müde? Das ist die Zeit kurz vor der Schlafzeit (`tiredBeforeMinutes`). */
export function isTired(
	state: Sleeper & Pick<PetState, "minute">,
	pet: Pick<Pet, "createdAt">,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): boolean {
	return beforeSleep(
		state,
		pet,
		state.minute,
		balance.sleep.tiredBeforeMinutes,
		catalog,
	);
}
