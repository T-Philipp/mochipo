/**
 * Gesundheit als Zusammenfassung (M1.4, ausgebaut in M1.6). Reine Funktion: liest
 * Krankheit, Zähler und Tod und sagt, wie es Mochipo geht.
 */
import { BALANCE, type Balance } from "./balance";
import type { Health, PetState } from "./types";

export function healthOf(
	state: Pick<PetState, "death" | "illness" | "timers">,
	balance: Balance = BALANCE,
): Health {
	if (state.death) return "dead";
	const { afterSickMinutes, afterHungryMinutes } = balance.critical;
	const sickTooLong =
		state.illness !== null && state.timers.sickMinutes >= afterSickMinutes;
	const hungryTooLong = state.timers.hungryMinutes >= afterHungryMinutes;
	if (sickTooLong || hungryTooLong) return "critical";
	return state.illness ? "sick" : "healthy";
}

/**
 * Bringt Zähler und Gesundheit in Einklang mit den Werten – nach jeder Aktion und
 * später nach jedem Takt: Wer nicht mehr hungrig, traurig, schmutzig oder krank ist,
 * dessen Frist beginnt neu. Zähler, deren Grund fortbesteht, bleiben unberührt.
 */
export function settle(state: PetState, balance: Balance = BALANCE): PetState {
	const timers = {
		...state.timers,
		hungryMinutes: state.fullness > 0 ? 0 : state.timers.hungryMinutes,
		sadMinutes: state.mood > 0 ? 0 : state.timers.sadMinutes,
		dirtyMinutes: state.poops === 0 ? 0 : state.timers.dirtyMinutes,
		sickMinutes: state.illness ? state.timers.sickMinutes : 0,
	};
	const health = healthOf({ ...state, timers }, balance);
	return {
		...state,
		health,
		timers: {
			...timers,
			criticalMinutes: health === "critical" ? timers.criticalMinutes : 0,
		},
	};
}
