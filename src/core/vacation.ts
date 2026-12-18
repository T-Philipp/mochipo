/**
 * Urlaubs-Modus (M1.13). Reine Funktionen.
 *
 * In der Pause altert Mochipo nicht, und es passiert nichts: Der Takt lässt nur die
 * Uhr laufen, Aktionen werden abgelehnt. Grenzen: Eine Pause dauert höchstens so lange,
 * wie die Zahlen sagen, und endet dann von selbst. Solange Mochipo kritisch ist, lässt
 * sie sich nicht einschalten.
 *
 * Platzhalter, nicht entschieden: Endet die Pause in der Schlafzeit, schläft Mochipo
 * im Dunkeln weiter. Auch ein Ei lässt sich pausieren. Zwischen zwei Pausen gibt es
 * keine Sperrfrist, und Tage mit Zuwendung zählen nach dem Kalender – wer Pausen
 * aneinanderreiht, sammelt sie ohne gelebte Zeit.
 */

import type { ActionResult } from "./actions";
import { BALANCE, type Balance } from "./balance";
import { CATALOG } from "./forms";
import { isSleepTime } from "./sleep";
import type { Catalog, Pet, PetState } from "./types";
import { noticeWhining } from "./whining";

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
	pet: Pick<Pet, "createdAt">,
	catalog: Catalog = CATALOG,
): ActionResult {
	if (state.death) return { ok: false, reason: "dead" };
	if (!state.vacation) return { ok: false, reason: "not-paused" };
	// Wer die Pause beendet, ist da – und sieht, falls Mochipo quengelt.
	return { ok: true, state: noticeWhining(resume(state, pet, catalog)) };
}

/** Ist die Höchstdauer der Pause in dieser Uhr-Minute erreicht? */
export const vacationIsOver = (
	vacation: NonNullable<PetState["vacation"]>,
	minute: number,
	balance: Balance = BALANCE,
): boolean => minute - vacation.since >= balance.vacation.maxMinutes;

/**
 * Lässt das Leben weitergehen.
 *
 * Schlaf und Licht richten sich nach der Uhrzeit, zu der die Pause endet – sonst
 * schliefe Mochipo nach einer Pause, die nachts von selbst endet, mit Licht ein und
 * bekäme einen Pflegefehler, ohne dass jemand da war. Wer wach war und wach bleibt,
 * behält sein Licht, wie es war.
 *
 * Was an der Uhr hängt, rückt um die Dauer der Pause mit: der stolze Moment, die
 * Stunde bis zum nächsten Streichel-Bonus, das Fenster der Snacks und seit M3.15 die
 * Fristen des Quengelns, Lobens, Aufbleibens und Verweigerns. Die Pause ist
 * keine Zeit, die für Mochipo vergangen wäre.
 */
export function resume(
	state: PetState,
	pet: Pick<Pet, "createdAt">,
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
		recentSnacks: state.recentSnacks.map((minute) => minute + paused),
		timers: { ...state.timers, lightOnAsleepMinutes: 0 },
	};
}
