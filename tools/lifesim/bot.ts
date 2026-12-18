/**
 * Was ein Bot bei einem Besuch als Nächstes tut (M1.11). Reine Funktion.
 *
 * Der Bot tut, was gerade nötig ist, in einer festen Reihenfolge: im Schlaf Licht aus und
 * Saubermachen; wach Schimpfen beim Quengeln, Loben im stolzen Moment, Trösten nach einem
 * verlorenen Spiel (wenn das Profil streichelt, M3.22), Medizin, Saubermachen,
 * Waschen, Füttern und Spielen bis voll, einmal Streicheln, zuletzt ab der Zubettgehzeit
 * ins Bett bringen (Licht aus).
 * Wie oft er spielt und ob er streichelt, sagt das Profil.
 * Beim Ei streichelt er, bis es schlüpft. Seine Pflege prägt den Charakter.
 *
 * Seit M3.13 (AX5) wählt er, womit er spielt, aus dem Katalog der Beschäftigungen: Spiele,
 * Spielzeug, Übungen, je nach seinem Liebling öfter das, was darauf einzahlt. Ein neues
 * Spiel im Katalog spielt er also von selbst. Das Gericht wählt er zufällig.
 */
import { isProud, wantsComfort } from "../../src/core/actions";
import { BALANCE } from "../../src/core/balance";
import { CATALOG, PREFERENCE_IDS } from "../../src/core/forms";
import { isBedtime, isSleepTime } from "../../src/core/sleep";
import type {
	ActivityDef,
	CareAction,
	Pet,
	PetState,
	PreferenceId,
} from "../../src/core/types";
import { holdsOut } from "../../src/core/whining";
import { MAX_PLAYS, type Profile } from "./profiles";

/** So viel öfter wählt ein Bot, was auf seinen Liebling einzahlt. */
const FAVOURITE = 4;
/** Ein Liebling „verschmust“ spielt höchstens so oft je Besuch, „Genießer“ nascht so oft. */
const CUDDLY_PLAYS = 2;
const GOURMET_SNACKS = 0.4;
/** Übungen gibt es ab der Stufe Kind (wie die Kunststücke im Spiel). */
const EXERCISE_FROM_CHILD = true;

/** Was ein Bot freiwillig tun kann: Spiele, Spielzeug, Übungen aus dem Katalog. */
const JOYS: readonly ActivityDef[] = CATALOG.activities.filter(
	(activity) =>
		!activity.generic &&
		Object.keys(activity.feeds).length > 0 &&
		(activity.kind === "play" ||
			activity.kind === "toy" ||
			activity.kind === "exercise"),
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
export interface VisitMemory {
	plays: number;
	stroked: boolean;
	eggStrokes: number;
	/** Für dieses Quengeln (Minute) ist entschieden, ob geschimpft wird. */
	whiningDecided: number | null;
	/** Für diesen stolzen Moment (Ende) ist entschieden, ob gelobt wird. */
	proudDecided: number | null;
	/** Noch so viele Balltreffer, bis der Punkt Laune voll ist; welches Spielzeug. */
	toyLeft: number;
	toy: string | undefined;
}

export const newMemory = (): VisitMemory => ({
	plays: 0,
	stroked: false,
	eggStrokes: 0,
	whiningDecided: null,
	proudDecided: null,
	toyLeft: 0,
	toy: undefined,
});

export { MAX_PLAYS };
/** Beim Ei streichelt er höchstens so oft; das Ei braucht zehn. */
export const MAX_EGG_STROKES = 15;
const FULL = 4;

type Who = Pick<Pet, "createdAt">;

/** Ein Handgriff ohne Zeitpunkt; den setzt der Simulator. */
export type CareDraft = CareAction extends infer A
	? A extends CareAction
		? Omit<A, "at">
		: never
	: never;

/** Die nächste Handlung oder `null`, wenn gerade nichts zu tun ist. */
export function nextAction(
	state: PetState,
	pet: Who,
	profile: Profile,
	memory: VisitMemory,
	roll: () => number,
	taste: PreferenceId | null = null,
): CareDraft | null {
	if (state.death || state.vacation) return null;
	if (state.stage === "egg") {
		if (memory.eggStrokes >= MAX_EGG_STROKES) return null;
		memory.eggStrokes++;
		return { kind: "stroke" };
	}
	if (state.asleep) {
		if (state.lightOn) return { kind: "light-off" };
		// Saubermachen geht auch im Schlaf (W4): das Häufchen nach dem Abendessen
		return state.poops > 0 ? { kind: "clean" } : null;
	}

	// Quengeln (M3.15): Nein sagen oder nachgeben, je nach Profil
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
	// Nach einem verlorenen Spiel tröstet, wer streichelt (M3.22)
	if (profile.strokes && wantsComfort(state)) return { kind: "stroke" };
	// Nach dem Nachgeben lässt Mochipo Medizin und Waschen eine Weile nicht zu (M3.15)
	if (state.illness && !holdsOut(state, "medicine"))
		return { kind: "medicine" };
	if (state.poops > 0) return { kind: "clean" };
	// Flecken einzeln abwaschen (M2.15 f, AE2)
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
	if (state.fullness < FULL) {
		if (roll() < snackShare) return { kind: "snack" };
		const dish = pick(DISHES, () => 1, roll());
		return { kind: "meal", ...named(dish?.id) };
	}
	const maxPlays =
		taste === "cuddly"
			? Math.min(profile.maxPlays, CUDDLY_PLAYS)
			: profile.maxPlays;
	if (state.mood < FULL && memory.plays < maxPlays) {
		memory.plays++;
		const offered = JOYS.filter(
			(activity) =>
				activity.kind !== "exercise" ||
				!EXERCISE_FROM_CHILD ||
				(state.stage !== "baby" && state.stage !== "egg"),
		);
		// Erst die Vorliebe, dann eine Beschäftigung dazu: Mehr Einträge im Katalog für eine
		// Vorliebe heißen nicht, dass sie öfter gewählt wird
		const fed = PREFERENCE_IDS.filter((id) =>
			offered.some((activity) => (activity.feeds[id] ?? 0) > 0),
		);
		const wanted = pick(fed, (id) => (id === taste ? FAVOURITE : 1), roll());
		const joy = pick(
			offered.filter(
				(activity) => wanted !== undefined && (activity.feeds[wanted] ?? 0) > 0,
			),
			() => 1,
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
	if (profile.strokes && !memory.stroked) {
		memory.stroked = true;
		return { kind: "stroke" };
	}
	// Ab der Zubettgehzeit bringt der Bot Mochipo ins Bett (M2.15 f, AE1 a). Die Nachteule
	// macht das Licht erst aus, wenn Mochipo schon schläft (oben) – sie will noch spielen
	if (profile.earlyBed === false) return null;
	const bedtime =
		isBedtime(state, pet) || isSleepTime(state, pet, state.minute);
	if (state.lightOn && bedtime) return { kind: "light-off" };
	return null;
}
