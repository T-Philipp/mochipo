/**
 * Urlaubs-Modus. Reine Funktionen.
 *
 * In der Pause altert Mochipo nicht, und es passiert nichts: Der Takt lässt nur die
 * Uhr laufen, Aktionen werden abgelehnt. Grenzen: Eine Pause dauert höchstens so lange,
 * wie die Zahlen sagen, und endet dann von selbst. Solange Mochipo kritisch ist, lässt
 * sie sich nicht einschalten.
 *
 * Annahme, nicht entschieden: Endet die Pause in der Schlafzeit, schläft Mochipo
 * im Dunkeln weiter. Auch ein Ei lässt sich pausieren. Zwischen zwei Pausen gibt es
 * keine Sperrfrist, und Tage mit Zuwendung zählen nach dem Kalender – wer Pausen
 * aneinanderreiht, sammelt sie ohne gelebte Zeit.
 */
import type { ActionResult } from "./actions";
import { BALANCE, type Balance } from "./balance";
import { CATALOG } from "./forms";
import { isSleepTime } from "./sleep";
import type { Born, Catalog, PetState } from "./types";
import { noticeWhining } from "./whining";

type Vacation = NonNullable<PetState["vacation"]>;

/** Schaltet die Pause ein. */
export function startVacation(state: PetState): ActionResult {
	if (state.death) return { ok: false, reason: "dead" };
	if (state.vacation) return { ok: false, reason: "paused" };
	if (state.health === "critical") return { ok: false, reason: "critical" };
	return { ok: true, state: { ...state, vacation: { since: state.minute } } };
}

/** Beendet die Pause von Hand. */
export function endVacation(
	state: PetState,
	pet: Born,
	catalog: Catalog = CATALOG,
): ActionResult {
	if (state.death) return { ok: false, reason: "dead" };
	if (!state.vacation) return { ok: false, reason: "not-paused" };
	// Wer die Pause beendet, ist da – und sieht, falls Mochipo quengelt.
	return { ok: true, state: noticeWhining(resume(state, pet, catalog)) };
}

/** Die Uhr-Minute, in der die Pause ihre Höchstdauer erreicht und von selbst endet. */
export const vacationEnd = (
	vacation: Vacation,
	balance: Balance = BALANCE,
): number => vacation.since + balance.vacation.maxMinutes;

/** Ist die Höchstdauer der Pause in dieser Uhr-Minute erreicht? */
export const vacationIsOver = (
	vacation: Vacation,
	minute: number,
	balance: Balance = BALANCE,
): boolean => minute >= vacationEnd(vacation, balance);

/**
 * Lässt das Leben weitergehen.
 *
 * Schlaf und Licht richten sich nach der Uhrzeit, zu der die Pause endet – sonst
 * schliefe Mochipo nach einer Pause, die nachts von selbst endet, mit Licht ein und
 * bekäme einen Pflegefehler, ohne dass jemand da war. Wer wach war und wach bleibt,
 * behält sein Licht, wie es war.
 *
 * Was an der Uhr hängt, rückt um die Dauer der Pause mit: der stolze Moment, die
 * Stunde bis zum nächsten Streichel-Bonus und bis der Ball wieder prägt, das Fenster der Snacks und die Fristen des
 * Quengelns, Lobens, Tröstens, Aufbleibens und Verweigerns. Die Pause ist keine Zeit, die
 * für Mochipo vergangen wäre.
 */
export function resume(
	state: PetState,
	pet: Born,
	catalog: Catalog = CATALOG,
): PetState {
	const asleep = isSleepTime(state, pet, state.minute, catalog);
	const paused = state.vacation ? state.minute - state.vacation.since : 0;
	const later = (minute: number | null) =>
		minute === null ? null : minute + paused;
	return {
		...state,
		vacation: null,
		asleep,
		lightOn: asleep ? false : state.asleep || state.lightOn,
		proudUntil: later(state.proudUntil),
		lastWhineAt: later(state.lastWhineAt),
		lastPraiseAt: later(state.lastPraiseAt),
		comfortUntil: later(state.comfortUntil),
		stayUpUntil: later(state.stayUpUntil),
		groggyUntil: later(state.groggyUntil),
		holdout: Object.fromEntries(
			Object.entries(state.holdout).map(([kind, until]) => [
				kind,
				until + paused,
			]),
		),
		lastStrokeAt: later(state.lastStrokeAt),
		lastToyLikeAt: later(state.lastToyLikeAt),
		recentSnacks: state.recentSnacks.map((minute) => minute + paused),
		timers: { ...state.timers, lightOnAsleepMinutes: 0 },
	};
}
