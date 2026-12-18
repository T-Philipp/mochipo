/**
 * Was der Status zeigt (M2.5), als reine Umrechnungen aus dem Zustand des Kerns. Der
 * Status rechnet keine Regeln nach, er liest nur, was die Sitzung schon hat.
 *
 * Entschieden am 2026-12-17 (K in docs/stand.md): Stufe als Weg aus Blättchen mit
 * Füllstrich nur bei fester Dauer, Alter in Tagen (am ersten Tag in Stunden), Gewicht
 * am Normalgewicht der Stufe gemessen, Erziehung in vier Abschnitten.
 */
import { BALANCE, type Balance, DAY, HOUR } from "../../core/balance";
import { CATALOG, stageOf } from "../../core/forms";
import { stageDone } from "../../core/lifespan";
import type { Catalog, PetState, Shown, StageId } from "../../core/types";
import { type WeightBand, weightBand, weightPercent } from "../../core/weight";

/**
 * Der Zustand, wie der Spieler ihn gesehen hat (M2.9, V2): Wartet ein Moment offline auf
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

export function ageOf(
	state: Pick<PetState, "stage" | "livedMinutes">,
	catalog: Catalog = CATALOG,
): Age {
	if (state.stage === catalog.start) return { unit: "egg" };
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

/** Die Stufen in der Reihenfolge eines Lebens, vom Start bis zur letzten. */
export function stagePath(catalog: Catalog = CATALOG): readonly StageId[] {
	const path: StageId[] = [];
	for (
		let id: StageId | null = catalog.start;
		id !== null && !path.includes(id);
		id = catalog.stages.find((stage) => stage.id === id)?.next ?? null
	)
		path.push(id);
	return path;
}

/**
 * Wie weit die aktuelle Stufe ist, von 0 bis 1 – nur bei fester Dauer. Bei den
 * Erwachsenen hängt die Dauer an Fehlern und Zuwendung; dort `null`, damit der Strich
 * nicht zurückspringt und nichts Verborgenes verrät. In der letzten Stufe (Senior) auch
 * `null`: Der Strich zeigte, wie nah der Abschied ist (Philipp, 2026-12-17).
 */
export function stageProgress(
	state: Pick<
		PetState,
		"stage" | "tallies" | "livedMinutes" | "stageEnteredAt" | "stageCredit"
	>,
	catalog: Catalog = CATALOG,
): number | null {
	const stage = stageOf(state.stage, catalog);
	if (stage.duration.kind !== "fixed" || stage.next === null) return null;
	return stageDone(stage, state);
}

export type { WeightBand };

export interface Weight {
	/** Gewicht in Gramm, gerundet: ganz, unter 10 g auf eine Stelle nach dem Komma. */
	readonly grams: number;
	readonly band: WeightBand;
	/**
	 * Lage des Zeigers auf der Skala, von 0 bis 1: Jeder Bereich nimmt ein Drittel ein,
	 * von der Untergrenze des Gewichts bis zur Obergrenze (`balance.weight`).
	 */
	readonly scale: number;
}

export function weightOf(
	state: Pick<PetState, "stage" | "weight">,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): Weight {
	const percent = weightPercent(state, catalog);
	const {
		minPercent,
		maxPercent,
		lightBelowPercent: light,
		roundAbovePercent: round,
	} = balance.weight;
	const band = weightBand(state, catalog, balance);
	const within = (value: number, from: number, to: number) =>
		Math.min(1, Math.max(0, (value - from) / (to - from)));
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

/** Erziehung als Abschnitte, jeder von 0 bis 1 gefüllt. Ein richtiges Loben füllt einen. */
export function disciplineParts(discipline: number, parts = 4): number[] {
	const per = 100 / parts;
	const clamped = Math.min(100, Math.max(0, discipline));
	return Array.from({ length: parts }, (_, index) =>
		Math.min(1, Math.max(0, (clamped - index * per) / per)),
	);
}

/**
 * Restliche Tage der Pause (Urlaubs-Modus, M2.10), aufgerundet: am ersten Tag 14, am
 * letzten 1. Ohne Pause `null`.
 */
export function vacationDaysLeft(
	state: Pick<PetState, "vacation" | "minute">,
	balance: Balance = BALANCE,
): number | null {
	if (!state.vacation) return null;
	const left =
		balance.vacation.maxMinutes - (state.minute - state.vacation.since);
	return Math.max(1, Math.ceil(left / DAY));
}
