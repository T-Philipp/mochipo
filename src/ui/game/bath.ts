/**
 * Baden: wie weit ein Fleck abgeschrubbt ist, was der Schwamm gerade bewirkt, und der Tipp auf
 * einen Fleck. Die Regeln selbst stehen im Kern (`wash` in `src/core/actions.ts`); hier steht,
 * was der Spieler davon sieht, bevor er sich abmüht.
 */

import { clamp } from "../../core/math";
import { holdsOut } from "../../core/state";
import type { Pet, PetState } from "../../core/types";
import { refuses } from "../../core/whining";
import type { MoodName } from "../../scene/moods";
import { UNWILLING } from "../../scene/reactions";
import type { ScreenPoint } from "../../scene/stage";
import type { Game } from "./game";
import type { PlaceName } from "./places";

/** Der Ort, an dem gewaschen wird. */
export const BATH: PlaceName = "bath";

/**
 * So weit muss man je Fleck rubbeln, in Körperbreiten: zwei, drei kurze Striche. Sie zählen
 * zusammen, auch wenn der Finger dazwischen absetzt. Platzhalter.
 */
export const SCRUB_WIDTHS = 1.2;
/** Alle so viele Pixel Rubbeln wächst ein Schaumhäufchen auf Mochipo. Platzhalter. */
export const FOAM_EVERY_PX = 28;

/** Fortschritt beim Schrubben. Er bleibt, wenn der Finger absetzt. */
export interface Scrub {
	/** Geschrubbte Strecke am Fleck, der gerade dran ist, in Körperbreiten. */
	readonly rubbed: number;
	/** Strecke seit dem letzten Schaumhäufchen, in Pixeln. */
	readonly sinceFoam: number;
}

export const NO_SCRUB: Scrub = { rubbed: 0, sinceFoam: 0 };

/** Wie weit der Fleck abgeschrubbt ist, 0 bis 1. */
export const scrubbedShare = (scrub: Scrub) =>
	clamp(scrub.rubbed / SCRUB_WIDTHS, 0, 1);

/**
 * Ein Stück über den Körper gerieben: `pixels` weit, bei einem Körper von `bodyWidth` Pixeln.
 * `foam`: Jetzt wächst ein Schaumhäufchen. `washed`: Der Fleck ist ab, der Fortschritt beginnt
 * für den nächsten von vorn.
 */
export function scrub(
	before: Scrub,
	pixels: number,
	bodyWidth: number,
): { readonly scrub: Scrub; readonly foam: boolean; readonly washed: boolean } {
	if (!(pixels > 0) || !(bodyWidth > 0))
		return { scrub: before, foam: false, washed: false };
	const rubbed = before.rubbed + pixels / bodyWidth;
	const sinceFoam = before.sinceFoam + pixels;
	const foam = sinceFoam > FOAM_EVERY_PX;
	const washed = rubbed >= SCRUB_WIDTHS;
	return {
		scrub: { rubbed: washed ? 0 : rubbed, sinceFoam: foam ? 0 : sinceFoam },
		foam,
		washed,
	};
}

/**
 * Was der Schwamm gerade bewirkt:
 * - `scrub`: Ein Fleck ist da und lässt sich abschrubben (Mochipo kann sich dabei noch sträuben).
 * - `clean`: Es ist kein Fleck da.
 * - `unwilling`: Mochipo lässt sich nach dem Nachgeben eine Weile nicht waschen.
 * - `asleep`: Es schläft oder ruht in der Pause.
 */
export type Bathing = "scrub" | "clean" | "unwilling" | "asleep";

export function bathingOf(state: PetState): Bathing {
	if (state.asleep || state.vacation) return "asleep";
	if (state.spots === 0) return "clean";
	return holdsOut(state, "wash") ? "unwilling" : "scrub";
}

/**
 * Wird sich Mochipo gleich sträuben? Der Kern würfelt je Minute, erst mit dem Handgriff. Wer es
 * schon bei der ersten Berührung weiß, lässt Mochipo sofort ausweichen, statt einen Fleck
 * verblassen zu lassen, der dann zurückkommt.
 */
export const willBalk = (state: PetState, pet: Pick<Pet, "seed">): boolean =>
	bathingOf(state) === "scrub" && refuses(state, "no-bath", pet);

/** Stimmungen, die dem Trotz weichen: Nur wem sonst nichts fehlt, sieht man ihn an. */
const EASY_MOODS: readonly MoodName[] = ["content", "happy", "awkward"];

/**
 * Im Bad, solange Mochipo sich nicht waschen lässt: Es schmollt, statt zufrieden zu sein. So
 * sieht man es, ohne den Schwamm anzufassen. Was dringender ist (Hunger, krank, müde), geht vor.
 */
export const bathMood = (
	mood: MoodName,
	state: PetState,
	place: PlaceName,
): MoodName =>
	place === BATH &&
	EASY_MOODS.includes(mood) &&
	bathingOf(state) === "unwilling"
		? "sulky"
		: mood;

/**
 * Ein Fleck wurde angetippt. Im Bad wäscht das ihn ab, mit einem Schaumtupfer an der Stelle;
 * will Mochipo gerade nicht, wehrt es sich. `true` heißt: Der Tipp ist damit erledigt. Sonst
 * (anderer Ort, im Schlaf) zählt er wie jeder Tipp auf Mochipo.
 */
export function washSpot(game: Game, at: ScreenPoint): boolean {
	const state = game.session.state.value;
	const stage = game.stage.value;
	if (game.place.value !== BATH || !state || !stage) return false;
	switch (bathingOf(state)) {
		case "unwilling":
			game.director.react(UNWILLING);
			return true;
		case "scrub":
			// Ein Tupfer Schaum, der gleich zerplatzt
			stage.addFoam(at);
			stage.rinseFoam();
			game.sound.world("rub");
			game.director.perform("wash");
			return true;
		default:
			return false;
	}
}
