/**
 * Kleine Ereignisse (M2.17 Schritt 2, Philipp 2026-12-18, AQ): Jeder Besuch nach einer Pause
 * bringt etwas, das man nicht planen kann. Das erste kommt im Zimmer kurz nach der Begrüßung,
 * während des Besuchs selten ein zweites, nie zweimal hintereinander dasselbe. Im Winter
 * schneit es auf der Wiese. Nur Freude, keine Wirkung im Kern, nichts zu sammeln. Reine
 * Daten und Funktionen; Ablauf und Bühne in `EventField.tsx`.
 *
 * Seit M3.23 (BO): Marienkäfer, Herbstblätter, Regen mit Pfütze, Jubel an runden Lebenstagen.
 */
import { BALANCE } from "../../core/balance";
import type { PlaceName } from "./places";

/**
 * - `bird`: ein Vogel landet auf der Lampe im Zimmer
 * - `butterfly`: ein Schmetterling flattert um Mochipo, an jedem Ort
 * - `dream`: nach der Nacht schwebt noch eine Traumblase über Mochipo
 * - `snow`: im Winter schneit es auf der Wiese
 * - `ladybug`: ein Marienkäfer landet auf Mochipo, im Zimmer und auf der Wiese (M3.23)
 * - `leaves`: im Herbst fallen Blätter auf der Wiese (M3.23)
 * - `rain`: ein kurzer Schauer auf der Wiese, danach eine Pfütze (M3.23)
 * - `jubilee`: kleiner Jubel bei der Begrüßung an runden Lebenstagen (M3.23)
 */
export type EventId =
	| "bird"
	| "butterfly"
	| "dream"
	| "snow"
	| "ladybug"
	| "leaves"
	| "rain"
	| "jubilee";

/** Wetter auf der Wiese: hat seinen eigenen Anlass (`weatherHere`), einmal je Besuch. */
export type Weather = "snow" | "leaves" | "rain";
export const WEATHER: readonly EventId[] = ["snow", "leaves", "rain"];
/** Gäste und Momente, die `pickEvent` wählt. */
export type Moment = Exclude<EventId, Weather>;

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
	{ id: "ladybug", places: ["room", "meadow"] },
	{ id: "leaves", places: ["meadow"], months: [8, 9, 10] },
	// Nie im Winter, dann schneit es
	{ id: "rain", places: ["meadow"], months: [2, 3, 4, 5, 6, 7, 8, 9, 10] },
	{ id: "jubilee", places: ["room"], arrivalOnly: true },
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
	/** Heute ist ein runder Lebenstag, und gejubelt wurde noch nicht (M3.23). */
	readonly jubilee?: boolean;
}

/** Kann dieses Ereignis jetzt kommen? */
export function possible(id: EventId, context: EventContext): boolean {
	const event = eventOf(id);
	if (!event.places.includes(context.place)) return false;
	if (event.arrivalOnly && !context.arrival) return false;
	if (event.afterSleep && !context.slept) return false;
	if (event.months && !event.months.includes(context.month)) return false;
	if (id === "jubilee") return context.jubilee === true;
	return id !== context.last;
}

/**
 * Ein Ereignis für diesen Moment, `roll` von 0 bis unter 1. An einem runden Lebenstag kommt
 * zuerst der Jubel, nach einer Nacht der Traum. Das Wetter hat seinen eigenen Anlass
 * (`weatherHere`) und wird hier nicht gewählt.
 */
export function pickEvent(
	context: EventContext,
	roll: number,
): Moment | undefined {
	if (possible("jubilee", context)) return "jubilee";
	if (possible("dream", context)) return "dream";
	const choices = EVENTS.map((event) => event.id).filter(
		(id): id is Moment =>
			id !== "dream" &&
			id !== "jubilee" &&
			!WEATHER.includes(id) &&
			possible(id, context),
	);
	return choices[
		Math.min(choices.length - 1, Math.floor(roll * choices.length))
	];
}

/**
 * Wetter auf der Wiese, einmal je Besuch: im Winter Schnee; sonst manchmal ein Schauer
 * (`roll` unter `rainChance`), im Herbst sonst fallende Blätter. `undefined`: keins.
 */
export function weatherHere(
	place: PlaceName,
	month: number,
	hadWeather: boolean,
	roll: number,
	rainChance = BALANCE.events.rainChance,
): Weather | undefined {
	if (hadWeather) return undefined;
	const context = {
		place,
		arrival: false,
		slept: false,
		month,
		last: undefined,
	};
	if (possible("snow", context)) return "snow";
	if (possible("rain", context) && roll < rainChance) return "rain";
	if (possible("leaves", context)) return "leaves";
	return undefined;
}

/** Ist heute ein runder Lebenstag (`livedDays` aus `status.ts`)? */
export const jubileeOn = (
	day: number,
	days: readonly number[] = BALANCE.events.jubileeDays,
): boolean => days.includes(day);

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
