/**
 * Kleine Ereignisse: Jeder Besuch nach einer Pause bringt etwas, das man nicht planen kann.
 * Das erste kommt im Zimmer kurz nach der Begrüßung, während des Besuchs selten ein zweites,
 * nie zweimal hintereinander dasselbe. Auf der Wiese gibt es Wetter. Nur Freude, keine Wirkung
 * im Kern, nichts zu sammeln. Reine Daten und Funktionen, dazu Mochipos Reaktionen auf die
 * Ereignisse; Ablauf und Bühne in `EventField.tsx` und `weather.ts`.
 */
import { BALANCE } from "../../core/balance";
import type { Reaction } from "../../scene/reactions";
import { pickAt } from "./pick";
import type { PlaceName } from "./places";

interface EventDef {
	readonly id: string;
	/** Wo es vorkommt. */
	readonly places: readonly PlaceName[];
	/** Kommt nur als erstes Ereignis eines Besuchs (der Traum gehört zum Aufwachen). */
	readonly arrivalOnly?: boolean;
	/** Nur nach einer Nacht (Mochipo hat in der Pause geschlafen). */
	readonly afterSleep?: boolean;
	/** Nur in diesen Monaten (0 = Januar), nach der Uhr des Geräts. */
	readonly months?: readonly number[];
}

/**
 * Alle Ereignisse; ein neues ist ein neuer Eintrag, sein Ablauf in `EventField.tsx`.
 * - `bird`: ein Vogel landet auf der Lampe im Zimmer
 * - `butterfly`: ein Schmetterling flattert um Mochipo, an jedem Ort
 * - `dream`: nach der Nacht schwebt noch eine Traumblase über Mochipo
 * - `snow`: im Winter schneit es auf der Wiese
 * - `ladybug`: ein Marienkäfer landet auf Mochipo, im Zimmer und auf der Wiese
 * - `leaves`: im Herbst fallen Blätter auf der Wiese
 * - `rain`: ein kurzer Schauer auf der Wiese, danach eine Pfütze
 * - `jubilee`: kleiner Jubel bei der Begrüßung an runden Lebenstagen
 */
const EVENTS = [
	{ id: "bird", places: ["room"] },
	{ id: "butterfly", places: ["room", "kitchen", "bath", "meadow"] },
	{ id: "dream", places: ["room"], arrivalOnly: true, afterSleep: true },
	{ id: "snow", places: ["meadow"], months: [11, 0, 1] },
	{ id: "ladybug", places: ["room", "meadow"] },
	{ id: "leaves", places: ["meadow"], months: [8, 9, 10] },
	// Nie im Winter, dann schneit es
	{ id: "rain", places: ["meadow"], months: [2, 3, 4, 5, 6, 7, 8, 9, 10] },
	{ id: "jubilee", places: ["room"], arrivalOnly: true },
] as const satisfies readonly EventDef[];

export type EventId = (typeof EVENTS)[number]["id"];

/** Ein bekanntes Ereignis? Was im Gerät gemerkt war, kann von einer anderen Fassung stammen. */
export const isEventId = (id: string): id is EventId =>
	EVENTS.some((event) => event.id === id);

/** Wetter auf der Wiese: hat seinen eigenen Anlass (`weatherHere`), einmal je Besuch. */
const WEATHER = ["snow", "leaves", "rain"] as const;
export type Weather = (typeof WEATHER)[number];
const isWeather = (id: EventId): id is Weather =>
	(WEATHER as readonly string[]).includes(id);

/** Gäste und Momente, die `pickEvent` wählt. */
export type Happening = Exclude<EventId, Weather>;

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
	/** Heute ist ein runder Lebenstag, und gejubelt wurde noch nicht. */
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
): Happening | undefined {
	if (possible("jubilee", context)) return "jubilee";
	if (possible("dream", context)) return "dream";
	const choices = EVENTS.map((event) => event.id).filter(
		(id): id is Exclude<Happening, "dream" | "jubilee"> =>
			id !== "dream" &&
			id !== "jubilee" &&
			!isWeather(id) &&
			possible(id, context),
	);
	return pickAt(choices, roll);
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
	if (possible("rain", context) && roll < BALANCE.events.rainChance)
		return "rain";
	if (possible("leaves", context)) return "leaves";
	return undefined;
}

/** Ist heute ein runder Lebenstag (`livedDays` aus `status.ts`)? */
export const jubileeOn = (day: number): boolean =>
	BALANCE.events.jubileeDays.includes(day);

/** Kommt nach dem ersten noch ein zweites Ereignis? `roll` von 0 bis unter 1. */
export const secondComes = (roll: number): boolean =>
	roll < BALANCE.events.secondChance;

export const BIRD_COLORS = ["blue", "yellow", "pink"] as const;
export const BUTTERFLY_COLORS = ["a", "b"] as const;
export const DREAMS = ["ball", "blossom", "snack", "heart"] as const;
export type Dream = (typeof DREAMS)[number];

// ── Mochipos Reaktionen auf die Ereignisse ───────────────────────────────────

/** Mochipo sieht einen Gast landen. */
export const NOTICE: Reaction = {
	seconds: 1.2,
	eyes: "open",
	mouth: "round",
	sound: "hmhm",
};
/** Der Vogel zwitschert: Mochipo winkt mit einem Hüpfer. */
export const WAVE: Reaction = {
	seconds: 1.5,
	eyes: "happy",
	mouth: "grin",
	clip: "hop",
	sound: "giggle",
};
/** Der Schmetterling sitzt auf dem Blättchen. */
export const VISITED: Reaction = {
	seconds: 2.2,
	eyes: "happy",
	mouth: "smile",
	effects: ["hearts"],
	sound: "coo",
};
/** Der Traum platzt: verschlafenes Kichern. */
export const DREAMT: Reaction = {
	seconds: 1.6,
	eyes: "closed",
	mouth: "smile",
	effects: ["sparkles"],
	sound: "giggle",
};
/** Der Marienkäfer kitzelt. */
export const TICKLED: Reaction = {
	seconds: 1.6,
	eyes: "happy",
	mouth: "grin",
	effects: ["hearts"],
	clip: "wiggle",
	sound: "giggle",
};
/** Runder Lebenstag: Mochipo feiert. */
export const JUBILEE: Reaction = {
	seconds: 2.6,
	eyes: "happy",
	mouth: "grin",
	effects: ["sparkles", "hearts"],
	clip: "hop",
	sound: "giggle",
};
/** Eine Schneeflocke landet auf Mochipo: staunen. */
export const SNOWED: Reaction = {
	seconds: 1.4,
	eyes: "open",
	mouth: "round",
	effects: ["sparkles"],
	clip: "wiggle",
	sound: "coo",
};
/** Ein Herbstblatt landet auf Mochipo: kichern. */
export const LEAFED: Reaction = {
	seconds: 1.4,
	eyes: "happy",
	mouth: "smile",
	clip: "wiggle",
	sound: "giggle",
};
/** Die ersten Tropfen: Mochipo kneift die Augen zu und kichert. */
export const RAINED: Reaction = {
	seconds: 1.4,
	eyes: "closed",
	mouth: "grin",
	clip: "wiggle",
	sound: "giggle",
};
/** In die Pfütze gehüpft. */
export const SPLASH: Reaction = {
	seconds: 1.6,
	eyes: "happy",
	mouth: "grin",
	effects: ["sparkles"],
	clip: "hop",
	sound: "blub",
};
/** Eine Wasserratte liebt Pfützen. */
export const SPLASH_LOVE: Reaction = {
	seconds: 2.2,
	eyes: "happy",
	mouth: "grin",
	effects: ["sparkles", "hearts"],
	clip: "hop",
	sound: "giggle",
};
