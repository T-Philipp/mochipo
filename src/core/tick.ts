/**
 * Der Minutentakt (M1.3): rechnet den Zustand genau eine Minute weiter. Reine Funktion.
 *
 * Was in dieser Minute geschieht, in dieser Reihenfolge:
 * 1. Die vergangene Minute wirkt: Sattheit und Laune bauen ab (im Schlaf langsamer),
 *    die Verdauung läuft, aus Mahlzeiten werden Häufchen.
 * 2. Der neue Moment: Nach der Uhrzeit am Ort schläft Mochipo ein oder wacht auf.
 *    Beim Aufwachen geht das Licht von selbst an.
 *
 * Platzhalter, nicht entschieden: Die Verdauung läuft im Schlaf normal weiter. Ist ein
 * Füllstand leer, beginnt seine Frist nach dem Auffüllen von vorn.
 *
 * Tot oder im Urlaubs-Modus läuft nur die Uhr weiter. Pflegefehler, Krankheit,
 * Quengeln und Entwicklung kommen mit ihren Aufgaben dazu (M1.5 bis M1.8).
 */
import { BALANCE, type Balance } from "./balance";
import { CATALOG, sleepOf, stageOf } from "./forms";
import { inSpan, minuteOfDay } from "./time";
import type { Catalog, Level, Pet, PetState, PoopCount } from "./types";

/** Eine wache Minute zählt 100 Hundertstel. */
const AWAKE = 100;

/** Baut einen Füllstand ab, sobald der Weg dahin voll ist. */
function wearDown(
	level: Level,
	progress: number,
	everyMinutes: number | null,
	step: number,
): { level: Level; progress: number } {
	// Kein Abbau in dieser Stufe, oder schon leer: Der Weg beginnt später von vorn.
	if (everyMinutes === null || level === 0) return { level, progress: 0 };
	const next = progress + step;
	const full = everyMinutes * AWAKE;
	return next >= full
		? { level: (level - 1) as Level, progress: next - full }
		: { level, progress: next };
}

export function tick(
	state: PetState,
	pet: Pick<Pet, "createdAt">,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): PetState {
	const minute = state.minute + 1;
	if (state.death || state.vacation) return { ...state, minute };

	// 1. Die vergangene Minute
	const stage = stageOf(state.stage, catalog);
	const step = state.asleep ? balance.sleep.decayPercent : AWAKE;
	const fullness = wearDown(
		state.fullness,
		state.timers.fullnessProgress,
		stage.fullnessEveryMinutes,
		step,
	);
	const mood = wearDown(
		state.mood,
		state.timers.moodProgress,
		stage.moodEveryMinutes,
		step,
	);

	let { digestion, poops } = state;
	if (digestion.length > 0) {
		const waiting = digestion.map((minutes) => minutes - 1);
		const arrived = waiting.filter((minutes) => minutes <= 0).length;
		digestion = waiting.filter((minutes) => minutes > 0);
		poops = Math.min(balance.maxPoops, poops + arrived) as PoopCount;
	}

	// 2. Der neue Moment
	const sleep = sleepOf(state.form, state.stage, catalog);
	const asleep =
		sleep !== null &&
		inSpan(
			minuteOfDay(pet, minute, state.utcOffsetMinutes),
			sleep.from,
			sleep.to,
		);
	const fallsAsleep = asleep && !state.asleep;
	const wakesUp = !asleep && state.asleep;

	return {
		...state,
		minute,
		livedMinutes: state.livedMinutes + 1,
		fullness: fullness.level,
		mood: mood.level,
		poops,
		digestion,
		asleep,
		lightOn: wakesUp ? true : state.lightOn,
		timers: {
			...state.timers,
			fullnessProgress: fullness.progress,
			moodProgress: mood.progress,
			lightOnAsleepMinutes: fallsAsleep ? 0 : state.timers.lightOnAsleepMinutes,
		},
	};
}
