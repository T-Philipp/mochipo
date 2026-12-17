/**
 * Was ein Bot bei einem Besuch als Nächstes tut (M1.11). Reine Funktion.
 *
 * Der Bot tut, was gerade nötig ist, in einer festen Reihenfolge: im Schlaf Licht aus und
 * Saubermachen; wach Schimpfen beim Quengeln, Loben im stolzen Moment, Medizin, Saubermachen,
 * Waschen, Füttern und Spielen bis voll, einmal Streicheln, zuletzt ab der Zubettgehzeit
 * ins Bett bringen (Licht aus).
 * Wie oft er spielt und ob er streichelt, sagt das Profil.
 * Beim Ei streichelt er, bis es schlüpft. Er pflegt als Spieler, nicht als Helfer:
 * Seine Pflege prägt den Charakter.
 */
import { isProud } from "../../src/core/actions";
import { isBedtime, isSleepTime } from "../../src/core/sleep";
import type { CareAction, Pet, PetState } from "../../src/core/types";
import { MAX_PLAYS, type Profile } from "./profiles";

/** Was sich der Bot während eines Besuchs merkt. */
export interface VisitMemory {
	plays: number;
	stroked: boolean;
	eggStrokes: number;
	/** Für dieses Quengeln (Minute) ist entschieden, ob geschimpft wird. */
	whiningDecided: number | null;
	/** Für diesen stolzen Moment (Ende) ist entschieden, ob gelobt wird. */
	proudDecided: number | null;
}

export const newMemory = (): VisitMemory => ({
	plays: 0,
	stroked: false,
	eggStrokes: 0,
	whiningDecided: null,
	proudDecided: null,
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

	if (state.whining && memory.whiningDecided !== state.whining.since) {
		memory.whiningDecided = state.whining.since;
		if (roll() < profile.discipline) return { kind: "scold" };
	}
	if (isProud(state) && memory.proudDecided !== state.proudUntil) {
		// Loben verbraucht den Moment. Der nächste ist ein neuer Anlass, auch wenn er in
		// derselben Minute beginnt und darum genauso lange dauert.
		if (roll() < profile.discipline) return { kind: "praise" };
		memory.proudDecided = state.proudUntil;
	}
	if (state.illness) return { kind: "medicine" };
	if (state.poops > 0) return { kind: "clean" };
	// Flecken einzeln abwaschen (M2.15 f, AE2)
	if (state.spots > 0) return { kind: "wash" };
	if (state.fullness < FULL)
		return { kind: roll() < profile.snackShare ? "snack" : "meal" };
	if (state.mood < FULL && memory.plays < profile.maxPlays) {
		memory.plays++;
		return { kind: "play", result: roll() < profile.winRate ? "won" : "lost" };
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
