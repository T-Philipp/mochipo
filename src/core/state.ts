/**
 * Startzustand und kleine Auskünfte über den Zustand (M1.1). Reine Funktionen.
 */
import { BALANCE, type Balance } from "./balance";
import { CATALOG, fallbackForm, stageOf } from "./forms";
import type { Catalog, PetState, StageId, StageTally } from "./types";

const NO_TALLY: StageTally = { careMistakes: 0, affectionDays: 0 };

/**
 * Der Zustand eines frisch gelegten Eis in Uhr-Minute 0.
 *
 * @param utcOffsetMinutes Abstand der Ortszeit zu UTC beim Anlegen (Berlin im Winter: 60)
 */
export function initialState(
	utcOffsetMinutes: number,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): PetState {
	const stage = stageOf(catalog.start, catalog);
	return {
		minute: 0,
		livedMinutes: 0,
		utcOffsetMinutes,

		stage: stage.id,
		form: fallbackForm(stage.id, catalog).id,
		growths: [],
		stageEnteredAt: 0,

		fullness: balance.start.fullness,
		mood: balance.start.mood,
		poops: 0,
		weight: stage.normalWeight,
		discipline: balance.start.discipline,
		health: "healthy",
		asleep: false,
		lightOn: true,
		whining: null,
		proudUntil: null,
		vacation: null,
		death: null,

		illness: null,
		timers: {
			fullnessProgress: 0,
			moodProgress: 0,
			hungryMinutes: 0,
			sadMinutes: 0,
			dirtyMinutes: 0,
			lightOnAsleepMinutes: 0,
			sickMinutes: 0,
			criticalMinutes: 0,
		},
		tallies: {},
		mistakeDays: {},
		lastAffectionDay: null,
		style: {
			plays: 0,
			meals: 0,
			snacks: 0,
			strokes: 0,
			careTotal: 0,
			careEvening: 0,
		},
		recentSnacks: [],
		digestion: [],
		lastStrokeAt: null,
	};
}

/** Was in einer Stufe zusammenkam; für eine Stufe ohne Eintrag lauter Nullen. */
export const tallyOf = (
	state: Pick<PetState, "tallies">,
	stage: StageId,
): StageTally =>
	(Object.hasOwn(state.tallies, stage) ? state.tallies[stage] : undefined) ??
	NO_TALLY;

/** Pflegefehler im ganzen Leben oder nur in den genannten Stufen. */
export const careMistakes = (
	state: Pick<PetState, "tallies">,
	stages: readonly StageId[] = Object.keys(state.tallies),
): number =>
	stages.reduce((sum, stage) => sum + tallyOf(state, stage).careMistakes, 0);

/** Tage mit Zuwendung im ganzen Leben oder nur in den genannten Stufen. */
export const affectionDays = (
	state: Pick<PetState, "tallies">,
	stages: readonly StageId[] = Object.keys(state.tallies),
): number =>
	stages.reduce((sum, stage) => sum + tallyOf(state, stage).affectionDays, 0);
