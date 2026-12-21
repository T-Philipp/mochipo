/**
 * Orte als Daten (`docs/design.md`, „Bedienung: Bedürfnis-Blasen und Pflege am Ort“). Reine Daten und Funktionen.
 *
 * Jede Bedürfnis-Blase führt an einen Ort; dort liegen Gegenstände, und jeder Gegenstand
 * hat einen Handgriff. Ein neuer Ort ist ein Eintrag in `PLACES` mit Hintergrund
 * (`Setting` aus der Szene) und Gegenständen; ein neuer Gegenstand ein Eintrag in `ITEMS`.
 *
 * Platzhalter: Wo Gegenstände stehen.
 */
import type { CareKind, Level, Pet, PetState } from "../../core/types";
import {
	cleanliness,
	isLow,
	restCalls,
	restLevel,
	type Setting,
} from "../../scene/expression";
import type { PropKind } from "../../scene/props";
import { matHere } from "./tricks";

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
	 * Pflege, die der Handgriff auslöst; `undefined`: ohne Wirkung im Kern (der Blütenbaum,
	 * er startet das Minispiel).
	 */
	readonly care:
		| Exclude<CareKind, "light-off" | "light-on">
		| "light"
		| undefined;
	/** Lage in Szenen-Einheiten: waagrecht von Mochipo aus, senkrecht vom Boden (nach unten positiv). */
	readonly x: number;
	readonly y: number;
	/**
	 * Bild auf der Bühne (`gegenstaende.json` aus Blender) und wie es sich bewegt; `dark`:
	 * Bild bei ausgeschaltetem Licht (die Lampe). Die Bühne zeichnet den Gegenstand, der Knopf
	 * darüber bleibt unsichtbar, bis das Bild da ist.
	 */
	readonly prop: {
		readonly sprite: string;
		readonly dark?: string;
		readonly kind: PropKind;
	};
}

export const ITEMS = {
	meal: {
		gesture: "feed",
		care: "meal",
		x: 0.32,
		y: 0.04,
		prop: { sprite: "meal", kind: "thing" },
	},
	// Das zweite Gericht zur Wahl, links von Mochipo
	"meal-2": {
		gesture: "feed",
		care: "meal",
		x: -0.32,
		y: 0.04,
		prop: { sprite: "meal-soup", kind: "thing" },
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
	/** Im Bad: Flecken einzeln abwaschen; die Häufchen macht man im Zimmer weg. */
	sponge: {
		gesture: "rub",
		care: "wash",
		x: 0.34,
		y: 0.12,
		prop: { sprite: "sponge", kind: "thing" },
	},
	/**
	 * Auf der Wiese: Ballspielen, wenn der Ball Mochipo trifft – ein bisschen Laune, weniger
	 * als das Minispiel.
	 */
	ball: {
		gesture: "toss",
		care: "toy",
		x: 0.34,
		y: 0.12,
		prop: { sprite: "ball", kind: "ball" },
	},
	/** Im Zimmer: ein Ball zum Werfen; jeder Treffer bringt ein wenig Laune wie auf der Wiese. */
	toy: {
		gesture: "toss",
		care: "toy",
		x: -0.36,
		y: 0.2,
		prop: { sprite: "toy", kind: "ball" },
	},
	/** Auf der Wiese: Antippen startet das Minispiel „Blüten fangen“. Steht hinter Mochipo. */
	tree: {
		gesture: "press",
		care: undefined,
		x: -0.34,
		y: -0.14,
		prop: { sprite: "tree", kind: "thing" },
	},
	/**
	 * Im Zimmer ab der Kind-Stufe: Antippen startet das Üben eines Kunststücks. Liegt
	 * hinten links flach am Boden; zum Üben hüpft Mochipo hin.
	 */
	mat: {
		gesture: "press",
		care: undefined,
		x: -0.3,
		y: -0.1,
		prop: { sprite: "mat", kind: "thing" },
	},
	/** Die Lampe: steht knapp hinter Mochipo und dem Ball. */
	lamp: {
		gesture: "press",
		care: "light",
		x: 0.38,
		y: -0.03,
		prop: { sprite: "lamp-on", dark: "lamp-off", kind: "thing" },
	},
} as const satisfies Record<string, Item>;

export type ItemName = keyof typeof ITEMS;

interface Place {
	/** Hintergrund des Orts, mit und ohne Licht. */
	readonly setting: Setting;
	/** Blase, die hierher führt. */
	readonly need: Need;
	/** Gegenstände, die hier liegen. Häufchen liegen, wo sie gemacht wurden: im Zimmer. */
	readonly items: readonly ItemName[];
	readonly poops: boolean;
}

export const PLACES = {
	room: {
		setting: "room",
		need: "sleep",
		items: ["lamp", "toy", "mat"],
		poops: true,
	},
	kitchen: {
		setting: "kitchen",
		need: "hunger",
		items: ["meal", "meal-2", "snack"],
		poops: false,
	},
	meadow: {
		setting: "meadow",
		need: "mood",
		items: ["tree", "ball"],
		poops: false,
	},
	bath: { setting: "bath", need: "clean", items: ["sponge"], poops: false },
} as const satisfies Record<string, Place>;

export type PlaceName = keyof typeof PLACES;

/** Der Ort, an dem man ist, wenn man nirgends hingeht. */
export const HOME: PlaceName = "room";

/** Die vordere Reihe am Boden (z ≥ 0 liegt vor Mochipo): Funde im Zimmer, Zutaten in der Küche. */
export const FRONT_Z = 0.34;

/** Halbe Breite der Bühne (Szenen-Einheiten), solange die Bühne sie noch nicht kennt. */
export const REACH = 0.6;

/** Ort zu einer Blase. */
export function placeOf(
	need: Need,
	state?: Pick<PetState, "poops">,
): PlaceName {
	// Sauberkeit hat zwei Ursachen: Häufchen im Zimmer, Flecken im Bad – erst die Häufchen
	if (need === "clean" && state && state.poops > 0) return HOME;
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
 * Ruft die Blase (sie hüpft)? Hunger, Laune und Sauberkeit rufen, wenn sie fast leer
 * sind. Die Schlaf-Blase zeigt die Kraft und ruft, wenn das Licht aus soll (`restCalls`).
 */
export function callsOf(
	need: Need,
	state: PetState,
	pet: Pick<Pet, "createdAt">,
): boolean {
	return need === "sleep"
		? restCalls(state, pet)
		: isLow(levelOf(need, state, pet));
}

/** Was beim Kochen in der Küche weggeräumt ist: Platz für Topf und Zutaten. */
const CLEARED_FOR_COOKING: readonly ItemName[] = PLACES.kitchen.items;

/**
 * Gegenstände, die gerade zu sehen sind: die des Orts, dazu Medizin bei Krankheit. Im
 * Minispiel (`playing`) bleibt der Ball weg, er stieße sonst mit Mochipo zusammen, und in
 * der Küche stehen dann nur Topf und Zutaten. Die Turnmatte liegt erst da, wenn Mochipo
 * etwas lernen kann.
 */
export function itemsAt(
	place: PlaceName,
	state: PetState,
	playing = false,
): readonly ItemName[] {
	const items: ItemName[] = PLACES[place].items.filter(
		(name) =>
			!(playing && name === "ball") &&
			!(playing && CLEARED_FOR_COOKING.includes(name)) &&
			(name !== "mat" || matHere(state.stage)),
	);
	if (state.illness) items.push("medicine");
	return items;
}
