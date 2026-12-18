/**
 * Startzustand und kleine Auskünfte über den Zustand (M1.1). Reine Funktionen.
 */
import { BALANCE, type Balance } from "./balance";
import { CATALOG, fallbackForm, stageOf } from "./forms";
import { inbornOf } from "./temperament";
import type { Catalog, PetState, StageId, StageTally } from "./types";

/** Zähler einer Stufe, in der noch nichts zusammenkam. */
export const NO_TALLY: StageTally = {
	careMistakes: 0,
	affectionDays: 0,
	strokes: 0,
};

/**
 * Der Zustand eines frisch gelegten Eis in Uhr-Minute 0.
 *
 * @param utcOffsetMinutes Abstand der Ortszeit zu UTC beim Anlegen (Berlin im Winter: 60)
 * @param seed Startwert des Tiers (`Pet.seed`): Aus ihm entsteht das angeborene
 *   Temperament. Das Spiel gibt ihn immer an. Mit `null` entsteht ein Mochipo ohne
 *   Temperament – nur für Tests und Werkzeuge.
 */
export function initialState(
	utcOffsetMinutes: number,
	seed: number | null,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): PetState {
	const stage = stageOf(catalog.start, catalog);
	const inborn =
		seed === null
			? { temperament: {}, discipline: 0 }
			: inbornOf(seed, balance);
	return {
		minute: 0,
		livedMinutes: 0,
		utcOffsetMinutes,

		stage: stage.id,
		form: fallbackForm(stage.id, catalog).id,
		growths: [],
		stageEnteredAt: 0,
		stageCredit: 0,
		temperament: inborn.temperament,

		fullness: balance.start.fullness,
		mood: balance.start.mood,
		poops: 0,
		weight: stage.normalWeight,
		discipline: Math.min(
			balance.discipline.max,
			balance.start.discipline + inborn.discipline,
		),
		health: "healthy",
		asleep: false,
		lightOn: true,
		whining: null,
		proudUntil: null,
		lastWhineAt: null,
		lastPraiseAt: null,
		praisesOn: null,
		comfortUntil: null,
		lessonDays: {},
		lastEatenDay: null,
		lesson: null,
		stayUpUntil: null,
		groggyUntil: null,
		holdout: {},
		vacation: null,
		death: null,

		illness: null,
		timers: {
			fullnessProgress: 0,
			moodProgress: 0,
			hungryMinutes: 0,
			sadMinutes: 0,
			dirtyMinutes: 0,
			hungryBlockFrom: 0,
			sadBlockFrom: 0,
			dirtyBlockFrom: 0,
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
		toyHits: 0,
		likes: {},
		likesAt: 0,
		dishes: {},
		keepsakes: [],
		presentUntil: 0,
		spots: 0,
		dirtRolls: 0,
	};
}

/** Was in einer Stufe zusammenkam; für eine Stufe ohne Eintrag lauter Nullen. */
export const tallyOf = (
	state: Pick<PetState, "tallies">,
	stage: StageId,
): StageTally =>
	(Object.hasOwn(state.tallies, stage) ? state.tallies[stage] : undefined) ??
	NO_TALLY;

/** Summe eines Zählers über das ganze Leben oder nur über die genannten Stufen. */
const sumOf =
	(field: keyof StageTally) =>
	(
		state: Pick<PetState, "tallies">,
		stages: readonly StageId[] = Object.keys(state.tallies),
	): number =>
		stages.reduce((sum, stage) => sum + tallyOf(state, stage)[field], 0);

/** Pflegefehler im ganzen Leben oder nur in den genannten Stufen. */
export const careMistakes = sumOf("careMistakes");

/** Tage mit Zuwendung im ganzen Leben oder nur in den genannten Stufen. */
export const affectionDays = sumOf("affectionDays");

/** Gezähltes Streicheln im ganzen Leben oder nur in den genannten Stufen. */
export const strokesIn = sumOf("strokes");
