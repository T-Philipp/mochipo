/**
 * Kleine Wünsche wie bei den Sims: Mochipo teilt ab und zu in einer freundlichen
 * Gedankenblase mit, was es gerade möchte. Ein Spiel-Wunsch startet per
 * Tipp, einen Handlungs-Wunsch erfüllt man, indem man es tut. Erfüllt gibt es Freude; die
 * Zuwendung zählt die Handlung selbst (der Kern bleibt unverändert). Reine Daten und
 * Funktionen; Anzeige in `FriendlyWish.tsx`.
 */
import { BALANCE } from "../../core/balance";
import { activityOf, offeredAt } from "../../core/forms";
import type { StageId } from "../../core/types";
import type { PlaceName } from "./places";

/** Pflege, die die Regie als Handlung meldet, sobald der Kern sie annimmt. */
const CARE_ACTS = [
	"stroke",
	"toy",
	"meal",
	"snack",
	"wash",
	"clean",
	"play",
	"medicine",
] as const;

/**
 * Handlungen, die die Regie meldet (`Director.acted`): angenommene Pflege, dazu `won` für eine
 * gewonnene Runde (für die Fundstücke).
 */
export type Act = (typeof CARE_ACTS)[number] | "won";

/** Zählt diese Pflege als Handlung? */
export const isCareAct = (care: string): care is Act =>
	(CARE_ACTS as readonly string[]).includes(care);

/**
 * Spiele, die ein Wunsch starten kann; `tricks`: Kunststück üben auf der Turnmatte;
 * `recipe`: das Küchenspiel.
 */
export type MiniGame =
	"hide" | "blossoms" | "bubbles" | "tricks" | "recipe" | "mirror";

export type WishId =
	| "pet"
	| "ball"
	| "hide"
	| "blossoms"
	| "bubbles"
	| "snack"
	| "practice"
	| "recipe"
	| "mirror";

export interface Wish {
	readonly id: WishId;
	/** Wo der Wunsch vorkommt. */
	readonly places: readonly PlaceName[];
	/** Erfüllt durch diese Handlung … */
	readonly act?: Act;
	/** … oder ein Tipp startet dieses Spiel. */
	readonly game?: MiniGame;
	/** Bringt Mochipo in Bewegung: Ein rundliches Mochipo wünscht sich das öfter. */
	readonly moves?: boolean;
	/** Naschen: Ein rundliches Mochipo wünscht sich das nicht. */
	readonly treat?: boolean;
}

/** Alle Wünsche; ein neuer Wunsch ist ein neuer Eintrag (Platzhalter). */
export const WISHES: readonly Wish[] = [
	{ id: "pet", places: ["room", "kitchen", "bath", "meadow"], act: "stroke" },
	{ id: "ball", places: ["room", "meadow"], act: "toy", moves: true },
	{ id: "hide", places: ["meadow"], game: "hide", moves: true },
	{ id: "blossoms", places: ["meadow"], game: "blossoms", moves: true },
	{ id: "bubbles", places: ["bath"], game: "bubbles", moves: true },
	{ id: "snack", places: ["kitchen"], act: "snack", treat: true },
	// Ab der Jugend: Die Küche bietet es nur an, wenn es das Spiel schon gibt (`gameAt`)
	{ id: "recipe", places: ["kitchen"], game: "recipe" },
	// Für Erwachsene, ebenso nur, wenn es das Spiel schon gibt
	{ id: "mirror", places: ["bath"], game: "mirror" },
	// Einmal am Tag, solange heute noch eine Übung oder die Kür zählt; angeboten vom Zimmer
	{ id: "practice", places: ["room"], game: "tricks", moves: true },
];

/** Zeiten der Wünsche in ms, aus `BALANCE.wishes`. */
export const WISH_TIMES = {
	first: BALANCE.wishes.firstSeconds * 1000,
	game: BALANCE.wishes.gameSeconds * 1000,
	act: BALANCE.wishes.actSeconds * 1000,
	again: BALANCE.wishes.againSeconds * 1000,
} as const;

/** Ein rundliches Mochipo, aus `BALANCE.wishes`. */
export const ROUND_WISHES = {
	movesWeight: BALANCE.wishes.roundMovesWeight,
	againShare: BALANCE.wishes.roundAgainShare,
} as const;

/**
 * Ein Wunsch für diesen Ort, nicht derselbe wie zuletzt; `roll` von 0 bis unter 1.
 * `round`: Mochipo ist rundlich – es wünscht sich öfter Bewegung und nichts zum Naschen. So
 * wird der Weg zurück sichtbar und macht Spaß.
 */
export function pickWish(
	place: PlaceName,
	roll: number,
	previous?: WishId,
	wishes: readonly Wish[] = WISHES,
	round = false,
): Wish | undefined {
	const here = wishes.filter(
		(wish) => wish.places.includes(place) && !(round && wish.treat),
	);
	const fresh =
		here.length > 1 ? here.filter((wish) => wish.id !== previous) : here;
	const weightOf = (wish: Wish) =>
		round && wish.moves ? ROUND_WISHES.movesWeight : 1;
	const total = fresh.reduce((sum, wish) => sum + weightOf(wish), 0);
	let left = roll * total;
	for (const wish of fresh) {
		left -= weightOf(wish);
		if (left < 0) return wish;
	}
	return fresh.at(-1);
}

/**
 * Gibt es dieses Spiel auf dieser Stufe schon? Steht im Katalog der
 * Beschäftigungen des Kerns (`from`), etwa das Küchenspiel ab der Jugend. Die Kunststücke
 * regelt `tricks.ts`.
 */
export const gameAt = (game: MiniGame, stage: StageId): boolean =>
	game === "tricks" || offeredAt(activityOf("play", game) ?? {}, stage);

/** Erfüllt diese Handlung den Wunsch? */
export const fulfills = (wish: Wish, act: Act): boolean => wish.act === act;
