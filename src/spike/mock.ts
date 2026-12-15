/**
 * Attrappe für den UI-Entwurf (M0.6): ein winziger Spielzustand mit schnellem Zeitablauf,
 * damit der Hauptbildschirm klickbar wird. Reine Funktionen.
 *
 * Das ist NICHT der Spielkern. Die echten Regeln, Zahlen und Zeiten entstehen in Phase 1
 * in `src/core/`; hier steht nur so viel, dass man die Bedienung ausprobieren kann.
 */
import type { MoodName } from "./moods";

export type Level = 0 | 1 | 2 | 3 | 4;

export interface MockState {
	/** Zähler der Takte; ein Takt dauert in der Werkbank wenige Sekunden. */
	readonly clock: number;
	readonly fullness: Level;
	readonly mood: Level;
	readonly energy: Level;
	readonly poops: 0 | 1 | 2 | 3;
	readonly lightOn: boolean;
	readonly sick: boolean;
	readonly whining: boolean;
	/** Takte, bis aus der letzten Mahlzeit ein Häufchen wird; 0 = nichts unterwegs. */
	readonly digesting: number;
	/** Takte in Folge mit mindestens zwei Häufchen. */
	readonly dirtyFor: number;
}

export const START: MockState = {
	clock: 0,
	fullness: 3,
	mood: 3,
	energy: 3,
	poops: 0,
	lightOn: true,
	sick: false,
	whining: false,
	digesting: 0,
	dirtyFor: 0,
};

export type MockAction =
	| "meal"
	| "snack"
	| "play"
	| "clean"
	| "light"
	| "medicine"
	| "scold"
	| "praise";

/** Was eine Aktion bewirkt hat – daraus wählt die Szene Mochipos Reaktion. */
export type Outcome =
	| "ate"
	| "snacked"
	| "refused"
	| "played"
	| "cleaned"
	| "healed"
	| "scolded"
	| "praised"
	| "sleeps"
	| "wakes";

const level = (value: number): Level =>
	Math.max(0, Math.min(4, Math.round(value))) as Level;

export const isAsleep = (state: MockState) => !state.lightOn;

/** Ein Bedürfnis ruft, wenn sein Füllstand fast leer ist. */
export const isLow = (value: Level) => value <= 1;

/** Erfundene Angaben für den Status-Entwurf. */
export const mockAgeDays = (state: MockState) =>
	1 + Math.floor(state.clock / 12);
export const mockWeight = (state: MockState) =>
	30 + state.fullness - state.mood;

/** Füllstand der Sauberkeit: sinkt mit jedem Häufchen. */
export const cleanliness = (state: MockState): Level =>
	level(4 - state.poops * (4 / 3));

/** Ein Takt Zeit: Werte sinken reihum, Verdauung, Schmutz macht krank, ab und zu Quengeln. */
export function tick(state: MockState): MockState {
	const clock = state.clock + 1;
	if (isAsleep(state))
		return { ...state, clock, energy: level(state.energy + 1), whining: false };

	const turn = clock % 3;
	const digesting = Math.max(0, state.digesting - 1);
	const poops =
		state.digesting === 1
			? (Math.min(3, state.poops + 1) as 0 | 1 | 2 | 3)
			: state.poops;
	const dirtyFor = poops >= 2 ? state.dirtyFor + 1 : 0;
	const sick = state.sick || dirtyFor >= 3;
	return {
		...state,
		clock,
		fullness: turn === 0 ? level(state.fullness - 1) : state.fullness,
		mood: turn === 1 ? level(state.mood - 1) : state.mood,
		energy: turn === 2 ? level(state.energy - 1) : state.energy,
		digesting,
		poops,
		dirtyFor,
		sick,
		// Quengelt ab und zu ohne Grund und hört von selbst wieder auf
		whining: !sick && (clock % 9 === 5 || (state.whining && clock % 9 !== 8)),
	};
}

/** Wendet eine Aktion an. Abgelehntes ändert nichts und meldet „refused“. */
export function act(
	state: MockState,
	action: MockAction,
): { state: MockState; outcome: Outcome } {
	if (action === "light") {
		const lightOn = !state.lightOn;
		return {
			state: { ...state, lightOn, whining: false },
			outcome: lightOn ? "wakes" : "sleeps",
		};
	}
	const refused = { state, outcome: "refused" as const };
	if (isAsleep(state)) return refused;

	switch (action) {
		case "meal":
			if (state.sick || state.fullness >= 4) return refused;
			return {
				state: { ...state, fullness: level(state.fullness + 1), digesting: 2 },
				outcome: "ate",
			};
		case "snack":
			if (state.sick) return refused;
			return {
				state: {
					...state,
					fullness: level(state.fullness + 1),
					mood: level(state.mood + 1),
				},
				outcome: "snacked",
			};
		case "play":
			if (state.sick || state.energy === 0) return refused;
			return {
				state: { ...state, mood: level(state.mood + 1) },
				outcome: "played",
			};
		case "clean":
			if (state.poops === 0) return refused;
			return { state: { ...state, poops: 0, dirtyFor: 0 }, outcome: "cleaned" };
		case "medicine":
			if (!state.sick) return refused;
			return {
				state: { ...state, sick: false, dirtyFor: 0 },
				outcome: "healed",
			};
		case "scold":
			if (!state.whining) return refused;
			return { state: { ...state, whining: false }, outcome: "scolded" };
		case "praise":
			return {
				state: { ...state, whining: false, mood: level(state.mood + 1) },
				outcome: "praised",
			};
	}
}

/**
 * Übersetzt den Zustand in eine Stimmung. Das ist die Grenze aus der Leitlinie
 * „Erweiterbarkeit“: Der Zustand kennt keine Animationen, die Szene wählt den Ausdruck.
 */
export function moodFor(state: MockState): MoodName {
	if (isAsleep(state)) return "asleep";
	if (state.sick) return "sick";
	if (state.whining) return "whiny";
	if (state.fullness === 0 || state.mood === 0) return "sad";
	if (state.energy <= 1) return "tired";
	if (state.fullness <= 1) return "touched";
	if (state.mood === 4 && state.fullness >= 3) return "happy";
	return "content";
}
