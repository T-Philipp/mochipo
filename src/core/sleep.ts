/**
 * Schlafzeit, Zubettgehzeit und Müdigkeit. Reine Funktionen: Sie fragen nur, wie spät es
 * am Ort ist und welche Schlafzeit zur Form gehört.
 */
import { BALANCE, type Balance } from "./balance";
import { CATALOG, sleepOf } from "./forms";
import { inSpan, minuteOfDay, wrapDay } from "./time";
import type { Born, Catalog, PetState } from "./types";

type Sleeper = Pick<PetState, "form" | "stage" | "utcOffsetMinutes">;

/** Liegt die genannte Uhr-Minute in der Schlafzeit der Form? */
export function isSleepTime(
	state: Sleeper,
	pet: Born,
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
	pet: Born,
	minute: number,
	minutesBefore: number,
	catalog: Catalog,
): boolean {
	const sleep = sleepOf(state.form, state.stage, catalog);
	if (sleep === null) return false;
	return inSpan(
		minuteOfDay(pet, minute, state.utcOffsetMinutes),
		wrapDay(sleep.from - minutesBefore),
		sleep.from,
	);
}

/**
 * Zubettgehzeit: die Zeit kurz vor der Schlafzeit, in der das Licht aus darf. Ist es dann
 * dunkel, schläft Mochipo ein – man bringt es ins Bett.
 */
export function isBedtime(
	state: Sleeper & Pick<PetState, "minute">,
	pet: Born,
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
	pet: Born,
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

/**
 * Darf das Licht jetzt aus? Im Schlaf, in der Schlafzeit und in der Zubettgehzeit davor.
 * Die Regel der Aktion und die Bots des Simulators fragen dasselbe.
 */
export function mayGoToBed(
	state: Sleeper & Pick<PetState, "minute" | "asleep">,
	pet: Born,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): boolean {
	return (
		state.asleep ||
		isSleepTime(state, pet, state.minute, catalog) ||
		isBedtime(state, pet, catalog, balance)
	);
}
