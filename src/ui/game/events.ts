/**
 * Kleine Ereignisse (M2.17 Schritt 2, Philipp 2026-12-18, AQ): Jeder Besuch nach einer Pause
 * bringt etwas, das man nicht planen kann. Das erste kommt im Zimmer kurz nach der Begrüßung,
 * während des Besuchs selten ein zweites, nie zweimal hintereinander dasselbe. Im Winter
 * schneit es auf der Wiese. Nur Freude, keine Wirkung im Kern, nichts zu sammeln. Reine
 * Daten und Funktionen; Ablauf und Bühne in `EventField.tsx`.
 */
import { BALANCE } from "../../core/balance";
import type { PlaceName } from "./places";

/**
 * - `bird`: ein Vogel landet auf der Lampe im Zimmer
 * - `butterfly`: ein Schmetterling flattert um Mochipo, an jedem Ort
 * - `dream`: nach der Nacht schwebt noch eine Traumblase über Mochipo
 * - `snow`: im Winter schneit es auf der Wiese
 */
export type EventId = "bird" | "butterfly" | "dream" | "snow";

export interface EventDef {
	readonly id: EventId;
	/** Wo es vorkommt. */
	readonly places: readonly PlaceName[];
	/** Kommt nur als erstes Ereignis eines Besuchs (der Traum gehört zum Aufwachen). */
	readonly arrivalOnly?: boolean;
	/** Nur nach einer Nacht (Mochipo hat in der Pause geschlafen). */
	readonly afterSleep?: boolean;
	/** Nur in diesen Monaten (0 = Januar), nach der Uhr des Geräts. */
	readonly months?: readonly number[];
}

/** Alle Ereignisse; ein neues ist ein neuer Eintrag, sein Ablauf in `EventField.tsx`. */
export const EVENTS: readonly EventDef[] = [
	{ id: "bird", places: ["room"] },
	{ id: "butterfly", places: ["room", "kitchen", "bath", "meadow"] },
	{ id: "dream", places: ["room"], arrivalOnly: true, afterSleep: true },
	{ id: "snow", places: ["meadow"], months: [11, 0, 1] },
];

const eventOf = (id: EventId): EventDef =>
	EVENTS.find((event) => event.id === id) ?? { id, places: [] };

/** Wonach ein Ereignis gewählt wird. */
export interface EventContext {
	readonly place: PlaceName;
	/** Erstes Ereignis dieses Besuchs. */
	readonly arrival: boolean;
	/** Mochipo hat in der Pause geschlafen. */
	readonly slept: boolean;
	/** Monat nach der Uhr des Geräts, 0 = Januar. */
	readonly month: number;
	/** Das zuletzt gezeigte Ereignis: nie zweimal hintereinander dasselbe. */
	readonly last: EventId | undefined;
}

/** Kann dieses Ereignis jetzt kommen? */
export function possible(id: EventId, context: EventContext): boolean {
	const event = eventOf(id);
	if (!event.places.includes(context.place)) return false;
	if (event.arrivalOnly && !context.arrival) return false;
	if (event.afterSleep && !context.slept) return false;
	if (event.months && !event.months.includes(context.month)) return false;
	return id !== context.last;
}

/**
 * Ein Ereignis für diesen Moment, `roll` von 0 bis unter 1. Nach einer Nacht kommt zuerst der
 * Traum. Der Schnee hat seinen eigenen Anlass (`snowsHere`) und wird hier nicht gewählt.
 */
export function pickEvent(
	context: EventContext,
	roll: number,
): EventId | undefined {
	if (possible("dream", context)) return "dream";
	const choices = EVENTS.map((event) => event.id).filter(
		(id) => id !== "dream" && id !== "snow" && possible(id, context),
	);
	return choices[
		Math.min(choices.length - 1, Math.floor(roll * choices.length))
	];
}

/** Schneit es hier jetzt? Auf der Wiese im Winter, einmal je Besuch. */
export const snowsHere = (
	place: PlaceName,
	month: number,
	snowedThisVisit: boolean,
): boolean =>
	!snowedThisVisit &&
	possible("snow", {
		place,
		arrival: false,
		slept: false,
		month,
		last: undefined,
	});

/** Kommt nach dem ersten noch ein zweites Ereignis? `roll` von 0 bis unter 1. */
export const secondComes = (
	roll: number,
	chance = BALANCE.events.secondChance,
): boolean => roll < chance;

/** Eine von mehreren Fassungen (Farbe des Vogels, des Schmetterlings, Bild im Traum). */
export function variantOf<T>(choices: readonly T[], roll: number): T {
	return choices[
		Math.min(choices.length - 1, Math.floor(roll * choices.length))
	] as T;
}

export const BIRD_COLORS = ["blue", "yellow", "pink"] as const;
export const BUTTERFLY_COLORS = ["a", "b"] as const;
export const DREAMS = ["ball", "blossom", "snack", "heart"] as const;
export type Dream = (typeof DREAMS)[number];
