/**
 * Orte als Daten (M2.4, `docs/design.md`, „Pflege am Ort“). Reine Daten und Funktionen.
 *
 * Jede Bedürfnis-Blase führt an einen Ort; dort liegen Gegenstände, und jeder Gegenstand
 * hat einen Handgriff. Ein neuer Ort ist ein Eintrag in `PLACES` mit Hintergrund
 * (`Setting` aus der Szene) und Gegenständen; ein neuer Gegenstand ein Eintrag in `ITEMS`.
 *
 * Platzhalter: Wo Gegenstände stehen und wann es zurück ins Zimmer geht.
 */
import type { CareKind, Level, Pet, PetState } from "../../core/types";
import { cleanliness, restLevel, type Setting } from "../../scene/expression";
import type { PropKind } from "../../scene/props";

/** Bedürfnisse in der Reihenfolge der Blasen. */
export const NEEDS = ["hunger", "mood", "clean", "sleep"] as const;
export type Need = (typeof NEEDS)[number];

/**
 * Handgriffe. Antippen bewirkt bei jedem dasselbe wie die Geste (für kleine Kinder,
 * `docs/design.md`): Futter fliegt von selbst zum Mund, der Schwamm rubbelt von selbst.
 * - `feed`: zum Mund ziehen
 * - `rub`: über Mochipo rubbeln
 * - `toss`: zu Mochipo werfen
 * - `press`: antippen
 */
export type Gesture = "feed" | "rub" | "toss" | "press";

export interface Item {
	readonly gesture: Gesture;
	/**
	 * Pflege, die der Handgriff auslöst; `undefined`: nur zum Spielen, ohne Wirkung im
	 * Kern (der Ball im Zimmer).
	 */
	readonly care:
		| Exclude<CareKind, "light-off" | "light-on">
		| "light"
		| undefined;
	/** Lage in Szenen-Einheiten: waagrecht von Mochipo aus, senkrecht vom Boden (nach unten positiv). */
	readonly x: number;
	readonly y: number;
	/**
	 * Bild auf der Bühne (`gegenstaende.json` aus Blender) und wie es sich bewegt. Ohne Bild
	 * bleibt der Gegenstand ein Element im Dokument (die Lampe gehört zum Zimmer).
	 */
	readonly prop?: { readonly sprite: string; readonly kind: PropKind };
}

export const ITEMS = {
	meal: {
		gesture: "feed",
		care: "meal",
		x: 0.32,
		y: 0.04,
		prop: { sprite: "meal", kind: "thing" },
	},
	snack: {
		gesture: "feed",
		care: "snack",
		x: 0.4,
		y: 0.2,
		prop: { sprite: "snack", kind: "thing" },
	},
	medicine: {
		gesture: "feed",
		care: "medicine",
		x: -0.34,
		y: 0.12,
		prop: { sprite: "medicine", kind: "thing" },
	},
	sponge: {
		gesture: "rub",
		care: "clean",
		x: 0.34,
		y: 0.12,
		prop: { sprite: "sponge", kind: "thing" },
	},
	/** Auf der Wiese: Spielen, wenn der Ball Mochipo trifft. Bis zum Minispiel (M2.6) zählt das als gewonnen. */
	ball: {
		gesture: "toss",
		care: "play",
		x: 0.34,
		y: 0.12,
		prop: { sprite: "ball", kind: "ball" },
	},
	/** Im Zimmer: ein Ball zum Anstoßen, ohne Wirkung im Kern (Philipp, 2026-12-17, I3). */
	toy: {
		gesture: "toss",
		care: undefined,
		x: -0.36,
		y: 0.2,
		prop: { sprite: "toy", kind: "ball" },
	},
	lamp: { gesture: "press", care: "light", x: 0.38, y: 0 },
} as const satisfies Record<string, Item>;

export type ItemName = keyof typeof ITEMS;

export interface Place {
	/** Hintergrund des Orts, mit und ohne Licht. */
	readonly setting: Setting;
	/** Blase, die hierher führt. */
	readonly need: Need;
	/** Gegenstände, die hier liegen. Häufchen liegen, wo sie gemacht wurden: im Zimmer. */
	readonly items: readonly ItemName[];
	readonly poops: boolean;
}

export const PLACES = {
	room: { setting: "room", need: "sleep", items: ["lamp", "toy"], poops: true },
	kitchen: {
		setting: "kitchen",
		need: "hunger",
		items: ["meal", "snack"],
		poops: false,
	},
	meadow: { setting: "meadow", need: "mood", items: ["ball"], poops: false },
	bath: { setting: "bath", need: "clean", items: ["sponge"], poops: false },
} as const satisfies Record<string, Place>;

export type PlaceName = keyof typeof PLACES;

/** Der Ort, an dem man ist, wenn man nirgends hingeht. */
export const HOME: PlaceName = "room";

/** Ort zu einer Blase. */
export function placeOf(need: Need): PlaceName {
	const found = (Object.keys(PLACES) as PlaceName[]).find(
		(name) => PLACES[name].need === need,
	);
	return found ?? HOME;
}

/** Füllstand einer Blase. */
export function levelOf(
	need: Need,
	state: PetState,
	pet: Pick<Pet, "createdAt">,
): Level {
	switch (need) {
		case "hunger":
			return state.fullness;
		case "mood":
			return state.mood;
		case "clean":
			return cleanliness(state);
		case "sleep":
			return restLevel(state, pet);
	}
}

/**
 * Zurück ins Zimmer, sobald das Bedürfnis des Orts gestillt ist. So bleibt man zum
 * Füttern, bis Mochipo satt ist, und muss nicht nach jedem Happen neu hingehen.
 */
export function isDone(
	place: PlaceName,
	state: PetState,
	pet: Pick<Pet, "createdAt">,
): boolean {
	if (place === HOME) return false;
	return levelOf(PLACES[place].need, state, pet) === 4;
}

/** Gegenstände, die gerade zu sehen sind: die des Orts, dazu Medizin bei Krankheit. */
export function itemsAt(
	place: PlaceName,
	state: PetState,
): readonly ItemName[] {
	const items: ItemName[] = [...PLACES[place].items];
	if (state.illness) items.push("medicine");
	return items;
}
