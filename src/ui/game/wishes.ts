/**
 * Kleine Wünsche wie bei den Sims (M2.15 b, Philipp 2026-12-17): Mochipo teilt ab und zu in
 * einer freundlichen Gedankenblase mit, was es gerade möchte. Ein Spiel-Wunsch startet per
 * Tipp, einen Handlungs-Wunsch erfüllt man, indem man es tut. Erfüllt gibt es Freude; die
 * Zuwendung zählt die Handlung selbst (der Kern bleibt unverändert). Reine Daten und
 * Funktionen; Anzeige in `FriendlyWish.tsx`.
 */
import { BALANCE } from "../../core/balance";
import { activityOf, offeredAt } from "../../core/forms";
import type { StageId } from "../../core/types";
import type { PlaceName } from "./places";

/** Handlungen, die die Regie meldet (`Director.acted`). */
export type Act =
	| "stroke"
	| "toy"
	| "meal"
	| "snack"
	| "wash"
	| "clean"
	| "play"
	| "medicine"
	/** Eine Runde eines Spiels ist gewonnen (für die Fundstücke, M2.15 e). */
	| "won";

/**
 * Spiele, die ein Wunsch starten kann; `tricks`: Kunststück üben auf der Turnmatte (M2.17);
 * `recipe`: das Küchenspiel (M3.23).
 */
export type MiniGame = "hide" | "blossoms" | "bubbles" | "tricks" | "recipe";

export type WishId =
	| "pet"
	| "ball"
	| "hide"
	| "blossoms"
	| "bubbles"
	| "snack"
	| "practice"
	| "recipe";

export interface Wish {
	readonly id: WishId;
	/** Wo der Wunsch vorkommt. */
	readonly places: readonly PlaceName[];
	/** Erfüllt durch diese Handlung … */
	readonly act?: Act;
	/** … oder ein Tipp startet dieses Spiel. */
	readonly game?: MiniGame;
	/** Bringt Mochipo in Bewegung: Ein rundliches Mochipo wünscht sich das öfter (M2.18, AT1). */
	readonly moves?: boolean;
	/** Naschen: Ein rundliches Mochipo wünscht sich das nicht (M2.18, AT1). */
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
	// Ab der Jugend (M3.23, BP): Die Küche bietet es nur an, wenn es das Spiel schon gibt (`gameAt`)
	{ id: "recipe", places: ["kitchen"], game: "recipe" },
	// Einmal am Tag, solange heute noch eine Übung zählt (M2.17, AO4); angeboten vom Zimmer
	{ id: "practice", places: ["room"], game: "tricks", moves: true },
];

/** Zeiten der Wünsche in ms, aus `BALANCE.wishes`. */
export const WISH_TIMES = {
	first: BALANCE.wishes.firstSeconds * 1000,
	game: BALANCE.wishes.gameSeconds * 1000,
	act: BALANCE.wishes.actSeconds * 1000,
	again: BALANCE.wishes.againSeconds * 1000,
} as const;

/** Ein rundliches Mochipo (M2.18, AT1), aus `BALANCE.wishes`. */
export const ROUND_WISHES = {
	movesWeight: BALANCE.wishes.roundMovesWeight,
	againShare: BALANCE.wishes.roundAgainShare,
} as const;

/**
 * Ein Wunsch für diesen Ort, nicht derselbe wie zuletzt; `roll` von 0 bis unter 1.
 * `round`: Mochipo ist rundlich – es wünscht sich öfter Bewegung und nichts zum Naschen
 * (M2.18, AT1). So wird der Weg zurück sichtbar und macht Spaß.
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
 * Gibt es dieses Spiel auf dieser Stufe schon (M3.23, BO)? Steht im Katalog der
 * Beschäftigungen des Kerns (`from`), etwa das Küchenspiel ab der Jugend. Die Kunststücke
 * regelt `tricks.ts`.
 */
export const gameAt = (game: MiniGame, stage: StageId): boolean =>
	game === "tricks" || offeredAt(activityOf("play", game) ?? {}, stage);

/** Erfüllt diese Handlung den Wunsch? */
export const fulfills = (wish: Wish, act: Act): boolean => wish.act === act;
