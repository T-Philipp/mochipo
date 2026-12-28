/**
 * Was ein Bot bei einem Besuch als Nächstes tut. `nextAction` schreibt dabei in das
 * Gedächtnis des Besuchs (`VisitMemory`) und verbraucht Würfe.
 *
 * Der Bot tut, was gerade nötig ist, in einer festen Reihenfolge: im Schlaf Licht aus und
 * Saubermachen; wach Nein oder Nachgeben beim Quengeln, Loben im stolzen Moment, Trösten
 * nach einem verlorenen Spiel (wenn das Profil streichelt), Medizin, Saubermachen,
 * Waschen, Füttern und Spielen bis voll, nebenbei der Ball, Streicheln, zuletzt ab der Zubettgehzeit
 * ins Bett bringen (Licht aus).
 * Wie oft er spielt, wie viel Ball und ob er streichelt, sagt das Profil.
 * Beim Ei streichelt er, bis es schlüpft. Seine Pflege prägt den Charakter.
 *
 * Womit er spielt, wählt er aus dem Katalog der Beschäftigungen: Spiele, Spielzeug,
 * Übungen, je nach seinem Liebling öfter das, was darauf einzahlt. Ein Spiel, das im
 * Katalog dazukommt, spielt er also von selbst, ab der Stufe, ab der es das Spiel gibt.
 * Das Gericht wählt er zufällig.
 */
import { BALANCE } from "../../src/core/balance";
import { CATALOG, hasNeeds, offeredAt, stageOf } from "../../src/core/forms";
import { mayGoToBed } from "../../src/core/sleep";
import { holdsOut, isProud, wantsComfort } from "../../src/core/state";
import type {
	ActivityDef,
	Born,
	CareAction,
	Draft,
	PetState,
	PreferenceId,
} from "../../src/core/types";
import type { Profile } from "./profiles";

/** So viel öfter wählt ein Bot, was auf seinen Liebling einzahlt. */
const FAVOURITE = 4;
/** Ein Liebling „verschmust“ spielt höchstens so oft je Besuch, „Genießer“ nascht so oft. */
const CUDDLY_PLAYS = 2;
const GOURMET_SNACKS = 0.4;

/** Was ein Bot freiwillig tun kann: Spiele, Spielzeug, Übungen aus dem Katalog. */
const JOYS: readonly ActivityDef[] = CATALOG.activities.filter(
	(activity) =>
		// „toy“ ist zugleich der Ersatz für unbekanntes Spielzeug und der Ball im Zimmer
		(!activity.generic || activity.kind === "toy") &&
		Object.keys(activity.feeds).length > 0 &&
		(activity.kind === "play" ||
			activity.kind === "toy" ||
			activity.kind === "exercise"),
);
const TOYS: readonly ActivityDef[] = CATALOG.activities.filter(
	(activity) => activity.kind === "toy",
);
const DISHES: readonly ActivityDef[] = CATALOG.activities.filter(
	(activity) => activity.kind === "meal",
);

/** Die Beschäftigung als Feld des Eintrags, nur wenn es eine gibt. */
const named = (id: string | undefined) =>
	id === undefined ? {} : { activity: id };

function pick<T>(
	items: readonly T[],
	weight: (item: T) => number,
	roll: number,
) {
	const total = items.reduce((sum, item) => sum + weight(item), 0);
	let left = roll * total;
	for (const item of items) {
		left -= weight(item);
		if (left < 0) return item;
	}
	return items.at(-1);
}

/** Was sich der Bot während eines Besuchs merkt. */
interface VisitMemory {
	plays: number;
	stroked: boolean;
	eggStrokes: number;
	/** Für dieses Quengeln (Minute) ist entschieden, ob der Bot Nein sagt. */
	whiningDecided: number | null;
	/** Für diesen stolzen Moment (Ende) ist entschieden, ob gelobt wird. */
	proudDecided: number | null;
	/** Noch so viele Balltreffer, bis der Punkt Laune voll ist; welches Spielzeug. */
	toyLeft: number;
	toy: string | undefined;
	/** Punkte Ballspiel nebenbei (`Profile.tosses`). */
	tosses: number;
	/** Weiteres Streicheln (`Profile.pats`). */
	pats: number;
}

export const newMemory = (): VisitMemory => ({
	plays: 0,
	stroked: false,
	eggStrokes: 0,
	whiningDecided: null,
	proudDecided: null,
	toyLeft: 0,
	toy: undefined,
	tosses: 0,
	pats: 0,
});

/**
 * Beim Ei streichelt er höchstens so oft: mehr, als es zum Schlüpfen braucht
 * (`stages.egg` in `balance.ts`).
 */
export const MAX_EGG_STROKES = 15;

/** Die nächste Handlung oder `null`, wenn gerade nichts zu tun ist. */
export function nextAction(
	state: PetState,
	pet: Born,
	profile: Profile,
	memory: VisitMemory,
	roll: () => number,
	taste: PreferenceId | null = null,
): Draft<CareAction> | null {
	if (state.death || state.vacation) return null;
	// Das Ei: Es nimmt nur Hilfe beim Schlüpfen an
	if (!hasNeeds(stageOf(state.stage))) {
		if (memory.eggStrokes >= MAX_EGG_STROKES) return null;
		memory.eggStrokes++;
		return { kind: "stroke" };
	}
	if (state.asleep) {
		if (state.lightOn) return { kind: "light-off" };
		// Saubermachen geht auch im Schlaf: das Häufchen nach dem Abendessen
		return state.poops > 0 ? { kind: "clean" } : null;
	}

	// Quengeln: Nein sagen oder nachgeben, je nach Profil
	if (state.whining && memory.whiningDecided !== state.whining.since) {
		memory.whiningDecided = state.whining.since;
		return { kind: roll() < profile.discipline ? "scold" : "give-in" };
	}
	if (isProud(state) && memory.proudDecided !== state.proudUntil) {
		// Loben verbraucht den Moment. Der nächste ist ein neuer Anlass, auch wenn er in
		// derselben Minute beginnt und darum genauso lange dauert.
		if (roll() < profile.discipline) return { kind: "praise" };
		memory.proudDecided = state.proudUntil;
	}
	// Nach einem verlorenen Spiel tröstet, wer streichelt
	if (profile.strokes && wantsComfort(state)) return { kind: "stroke" };
	// Nach dem Nachgeben lässt Mochipo Medizin und Waschen eine Weile nicht zu
	if (state.illness && !holdsOut(state, "medicine"))
		return { kind: "medicine" };
	if (state.poops > 0) return { kind: "clean" };
	// Flecken einzeln abwaschen
	if (state.spots > 0 && !holdsOut(state, "wash")) return { kind: "wash" };
	// Ballspielen dauert ein paar Treffer, bis die Laune einen Punkt steigt
	if (memory.toyLeft > 0) {
		memory.toyLeft--;
		return { kind: "toy", ...named(memory.toy) };
	}
	const snackShare =
		taste === "gourmet"
			? Math.max(profile.snackShare, GOURMET_SNACKS)
			: profile.snackShare;
	if (state.fullness < BALANCE.maxLevel) {
		if (roll() < snackShare) return { kind: "snack" };
		const dish = pick(DISHES, () => 1, roll());
		return { kind: "meal", ...named(dish?.id) };
	}
	const maxPlays =
		taste === "cuddly"
			? Math.min(profile.maxPlays, CUDDLY_PLAYS)
			: profile.maxPlays;
	if (state.mood < BALANCE.maxLevel && memory.plays < maxPlays) {
		memory.plays++;
		// Was es auf dieser Stufe schon gibt: Übungen ab dem Kind, das Küchenspiel ab der
		// Jugend
		const offered = JOYS.filter((activity) => offeredAt(activity, state.stage));
		// Ein Mensch greift zu dem, was daliegt, nicht zu einer Vorliebe: Jedes Ding zählt gleich,
		// was auf den Liebling einzahlt, öfter. Die Turnmatte ist ein Ding mit vielen Kunststücken
		const tricks = offered.filter(({ kind }) => kind === "exercise").length;
		const joy = pick(
			offered,
			({ kind, feeds }) =>
				(kind === "exercise" ? 1 / tricks : 1) *
				(taste !== null && (feeds[taste] ?? 0) > 0 ? FAVOURITE : 1),
			roll(),
		);
		if (joy?.kind === "toy") {
			memory.toy = joy.id;
			memory.toyLeft = BALANCE.care.toy.hitsPerMood - 1;
			return { kind: "toy", activity: joy.id };
		}
		if (joy?.kind === "exercise") return { kind: "exercise", activity: joy.id };
		return {
			kind: "play",
			result: roll() < profile.winRate ? "won" : "lost",
			...named(joy?.id),
		};
	}
	// Nebenbei fliegt der Ball, auch wenn die Laune voll ist
	if (memory.tosses < profile.tosses && !state.illness) {
		memory.tosses++;
		memory.toy = pick(TOYS, () => 1, roll())?.id;
		memory.toyLeft = BALANCE.care.toy.hitsPerMood - 1;
		return { kind: "toy", ...named(memory.toy) };
	}
	if (profile.strokes && !memory.stroked) {
		memory.stroked = true;
		return { kind: "stroke" };
	}
	if (profile.strokes && memory.pats < profile.pats) {
		memory.pats++;
		return { kind: "stroke" };
	}
	// Ab der Zubettgehzeit bringt der Bot Mochipo ins Bett. Die Nachteule macht das Licht
	// erst aus, wenn Mochipo schon schläft (oben) – sie will noch spielen
	if (!profile.earlyBed) return null;
	if (state.lightOn && mayGoToBed(state, pet)) return { kind: "light-off" };
	return null;
}
