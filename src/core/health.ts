/**
 * Gesundheit (M1.4, M1.6). Reine Funktionen: wie es Mochipo geht, wie es krank wird
 * und woran es stirbt.
 *
 * Platzhalter, nicht entschieden: Jede zweite Krankheit ist schwer und braucht zwei
 * Dosen; die erste Dosis hält die Frist nicht an. Wer schon krank ist, wird nicht
 * kränker. Ist Mochipo aus zwei Gründen kritisch, gilt der Hunger als Todesursache –
 * und fällt einer der Gründe weg, läuft die Frist bis zum Tod für den anderen weiter,
 * statt neu zu beginnen. Auch ein Snack beendet „kritisch durch Hunger“.
 */
import { BALANCE, type Balance } from "./balance";
import { CHANNELS, rand } from "./random";
import type { DeathCause, Health, Pet, PetState } from "./types";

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
 * nach jedem Takt: Wer nicht mehr hungrig, traurig, schmutzig oder krank ist,
 * dessen Frist beginnt neu. Zähler, deren Grund fortbesteht, bleiben unberührt.
 */
export function settle(state: PetState, balance: Balance = BALANCE): PetState {
	const fed = state.fullness > 0;
	const cheered = state.mood > 0;
	const clean = state.poops === 0;
	const timers = {
		...state.timers,
		hungryMinutes: fed ? 0 : state.timers.hungryMinutes,
		hungryBlockFrom: fed ? 0 : state.timers.hungryBlockFrom,
		sadMinutes: cheered ? 0 : state.timers.sadMinutes,
		sadBlockFrom: cheered ? 0 : state.timers.sadBlockFrom,
		dirtyMinutes: clean ? 0 : state.timers.dirtyMinutes,
		dirtyBlockFrom: clean ? 0 : state.timers.dirtyBlockFrom,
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

/**
 * Würfelt, ob ein Auslöser krank macht. Wer schon krank ist, bleibt, wie er ist.
 *
 * @param channel der Kanal des Auslösers, damit jeder für sich würfelt
 * @param chance Wahrscheinlichkeit von 0 bis 1
 * @param index der wievielte Wurf dieser Art in dieser Minute
 */
export function maybeSick(
	state: PetState,
	pet: Pick<Pet, "seed">,
	minute: number,
	channel: string,
	chance: number,
	index = 0,
	balance: Balance = BALANCE,
): PetState {
	if (state.illness || state.death) return state;
	if (rand(pet.seed, minute, channel, index) >= chance) return state;
	const { minDoses, maxDoses, chanceOfSevere } = balance.sickness;
	const severe =
		rand(pet.seed, minute, CHANNELS.sicknessSeverity, index) < chanceOfSevere;
	return {
		...state,
		illness: { dosesLeft: severe ? maxDoses : minDoses },
		timers: { ...state.timers, sickMinutes: 0 },
	};
}

/** Woran Mochipo stirbt, wenn die Frist im kritischen Zustand abläuft. */
export function causeOfDeath(
	state: Pick<PetState, "timers">,
	balance: Balance = BALANCE,
): DeathCause {
	return state.timers.hungryMinutes >= balance.critical.afterHungryMinutes
		? "hunger"
		: "sickness";
}
