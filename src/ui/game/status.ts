/**
 * Was der Status zeigt, als reine Umrechnungen aus dem Zustand des Kerns. Der Status rechnet
 * keine Regeln nach, er liest nur, was die Sitzung schon hat: Stufe als Weg aus Blättchen
 * (`stageOrder` im Kern) mit Füllstrich nur bei fester Dauer, Alter in Tagen (am ersten Tag in
 * Stunden), Gewicht am Normalgewicht der Stufe gemessen, Erziehung in vier Abschnitten.
 */
import { BALANCE, DAY, HOUR } from "../../core/balance";
import { CATALOG, PREFERENCE_IDS, stageOf } from "../../core/forms";
import { stageDone } from "../../core/lifespan";
import { clamp } from "../../core/math";
import { traitsOf } from "../../core/traits";
import type { PetState, PreferenceId, Shown } from "../../core/types";
import { type WeightBand, weightBand, weightPercent } from "../../core/weight";

/**
 * Der Zustand, wie der Spieler ihn gesehen hat: Wartet ein Moment offline auf
 * sein Bild, zeigt der Status noch die gesehene Stufe und Form, nicht die neue des Kerns.
 * `waiting`: Der Moment steht noch aus.
 */
export function seenState(
	state: PetState,
	shown: Shown | undefined,
): { readonly state: PetState; readonly waiting: boolean } {
	if (!shown || shown.gone) return { state, waiting: false };
	const stage = shown.stage ?? state.stage;
	const waiting =
		stage !== state.stage ||
		shown.form !== state.form ||
		shown.growths.join() !== state.growths.join();
	if (!waiting) return { state, waiting };
	return {
		state: { ...state, stage, form: shown.form, growths: shown.growths },
		waiting,
	};
}

/** Alter seit dem Ei in gelebter Zeit; die Pause zählt nicht. Das Ei dauert höchstens Minuten. */
export type Age =
	| { readonly unit: "egg" }
	| { readonly unit: "hours"; readonly count: number }
	| { readonly unit: "days"; readonly count: number };

export function ageOf(state: Pick<PetState, "stage" | "livedMinutes">): Age {
	if (state.stage === CATALOG.start) return { unit: "egg" };
	const lived = Math.max(0, state.livedMinutes);
	if (lived < DAY) return { unit: "hours", count: Math.floor(lived / HOUR) };
	return { unit: "days", count: Math.floor(lived / DAY) };
}

/**
 * Gelebte Tage eines Mochipo für Erinnerungskarte und Galerie: angefangene Tage zählen,
 * mindestens einer.
 */
export const livedDays = (livedMinutes: number): number =>
	Math.max(1, Math.ceil(livedMinutes / DAY));

/**
 * Wie weit die aktuelle Stufe ist, von 0 bis 1 – nur bei fester Dauer. Bei den
 * Erwachsenen hängt die Dauer an Fehlern und Zuwendung; dort `null`, damit der Strich
 * nicht zurückspringt und nichts Verborgenes verrät. In der letzten Stufe (Senior) auch
 * `null`: Der Strich zeigte, wie nah der Abschied ist.
 */
export function stageProgress(
	state: Pick<
		PetState,
		"stage" | "tallies" | "livedMinutes" | "stageEnteredAt" | "stageCredit"
	>,
): number | null {
	const stage = stageOf(state.stage);
	if (stage.duration.kind !== "fixed" || stage.next === null) return null;
	return stageDone(stage, state);
}

export interface Weight {
	/** Gewicht in Gramm, gerundet: ganz, unter 10 g auf eine Stelle nach dem Komma. */
	readonly grams: number;
	readonly band: WeightBand;
	/**
	 * Lage des Zeigers auf der Skala, von 0 bis 1: Jeder Bereich nimmt ein Drittel ein,
	 * von der Untergrenze des Gewichts bis zur Obergrenze (`BALANCE.weight`).
	 */
	readonly scale: number;
}

export function weightOf(state: Pick<PetState, "stage" | "weight">): Weight {
	const percent = weightPercent(state);
	const {
		minPercent,
		maxPercent,
		lightBelowPercent: light,
		roundAbovePercent: round,
	} = BALANCE.weight;
	const band = weightBand(state);
	const within = (value: number, from: number, to: number) =>
		clamp((value - from) / (to - from), 0, 1);
	const part =
		band === "light"
			? within(percent, minPercent, light)
			: band === "fine"
				? within(percent, light, round)
				: within(percent, round, maxPercent);
	const offset = { light: 0, fine: 1, round: 2 }[band];
	// Der Kern rechnet in Bruchteilen von Gramm; gezeigt werden ganze, unter 10 g mit einer
	// Stelle nach dem Komma (ein Baby wiegt normal 5 g)
	const grams =
		state.weight < 10
			? Math.round(state.weight * 10) / 10
			: Math.round(state.weight);
	return { grams, band, scale: (offset + part) / 3 };
}

/** So viele Abschnitte hat die Erziehung im Status. */
const DISCIPLINE_PARTS = 4;

/** Erziehung als Abschnitte, jeder von 0 bis 1 gefüllt. Ein richtiges Loben füllt einen. */
export function disciplineParts(discipline: number): number[] {
	const { max } = BALANCE.discipline;
	const per = max / DISCIPLINE_PARTS;
	const clamped = clamp(discipline, 0, max);
	return Array.from({ length: DISCIPLINE_PARTS }, (_, index) =>
		clamp((clamped - index * per) / per, 0, 1),
	);
}

/**
 * Was Mochipo gerade besonders mag: die stärkste Vorliebe, das Angeborene zählt mit wie bei
 * der Wahl der Form. Liegen zwei gleichauf, beide; ist keine deutlich, keine. Die Schwellen
 * sind die der Formwahl: Was hier steht, spricht auch für eine Form.
 */
export function favouritesOf(state: PetState): readonly PreferenceId[] {
	const { minScore, minLead } = BALANCE.formChoice;
	const traits = traitsOf(state);
	const ranked = [...PREFERENCE_IDS].sort((a, b) => traits[b] - traits[a]);
	const [first] = ranked;
	if (!first || traits[first] < minScore) return [];
	return ranked
		.filter((id) => traits[first] - traits[id] < minLead)
		.slice(0, 2);
}

/**
 * Restliche Tage der Pause (Urlaubs-Modus), aufgerundet: am ersten Tag 14, am letzten 1.
 * Ohne Pause `null`.
 */
export function vacationDaysLeft(
	state: Pick<PetState, "vacation" | "minute">,
): number | null {
	if (!state.vacation) return null;
	const left =
		BALANCE.vacation.maxMinutes - (state.minute - state.vacation.since);
	return Math.max(1, Math.ceil(left / DAY));
}
