/**
 * Startzustand und kleine Auskünfte über den Zustand. Reine Funktionen.
 */
import { BALANCE, type Balance } from "./balance";
import { CATALOG, fallbackForm, stageOf } from "./forms";
import { inbornOf } from "./temperament";
import type {
	Catalog,
	HoldoutKind,
	PetState,
	StageId,
	StageTally,
} from "./types";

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
		formGift: null,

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
		strokesMore: 0,
		lastToyLikeAt: null,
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

/**
 * Die Zähler je Stufe, mit einem mehr im genannten Feld der aktuellen Stufe. Gezählt wird
 * unter der ID, die im Zustand steht, auch wenn der Katalog sie nicht kennt.
 */
export function tallied(
	state: Pick<PetState, "tallies" | "stage">,
	field: keyof StageTally,
): PetState["tallies"] {
	const tally = tallyOf(state, state.stage);
	return {
		...state.tallies,
		[state.stage]: { ...tally, [field]: tally[field] + 1 },
	};
}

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

/**
 * Ist jemand da? Gefragt wird für die Minute, in der der Zustand steht; der Takt fragt für
 * die Minute, die er gerade erreicht.
 */
export const isPresent = (
	state: Pick<PetState, "minute" | "presentUntil">,
	minute: number = state.minute,
): boolean => minute <= state.presentUntil;

/** Bleibt Mochipo nach dem Nachgeben noch wach? Die Minute wie bei `isPresent`. */
export const isStayingUp = (
	state: Pick<PetState, "minute" | "stayUpUntil">,
	minute: number = state.minute,
): boolean => state.stayUpUntil !== null && minute < state.stayUpUntil;

/** Sieht Mochipo nach einer zu kurzen Nacht noch müde aus? */
export const isGroggy = (
	state: Pick<PetState, "minute" | "groggyUntil">,
): boolean => state.groggyUntil !== null && state.minute < state.groggyUntil;

/** Satt und gesund: Nur dann will Mochipo naschen, obwohl es nichts braucht. */
export const isSated = (
	state: Pick<PetState, "illness" | "fullness">,
	balance: Balance = BALANCE,
): boolean =>
	state.illness === null && state.fullness >= balance.whining.snackFromFullness;

/** Läuft gerade ein „stolzer Moment“, in dem Loben zählt? */
export const isProud = (
	state: Pick<PetState, "minute" | "proudUntil">,
): boolean => state.proudUntil !== null && state.minute < state.proudUntil;

/** Will Mochipo gerade getröstet werden, nach einem verlorenen Spiel? */
export const wantsComfort = (
	state: Pick<PetState, "minute" | "comfortUntil">,
): boolean => state.comfortUntil !== null && state.minute < state.comfortUntil;

/** Lässt Mochipo diesen Handgriff nach dem Nachgeben gerade nicht zu? */
export const holdsOut = (
	state: Pick<PetState, "minute" | "holdout">,
	kind: HoldoutKind,
): boolean => (state.holdout[kind] ?? Number.NEGATIVE_INFINITY) > state.minute;
