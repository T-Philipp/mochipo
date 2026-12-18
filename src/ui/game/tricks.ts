/**
 * Kunststücke (M2.17, Philipp 2026-12-18, AO): Mochipo lernt sie über Tage. Man übt auf der
 * Turnmatte im Zimmer: Mochipo holt Schwung, und wer im richtigen Moment tippt, hilft ihm.
 * Je Kunststück zählt eine Übung am Tag; ein verpasster Tag kostet nichts, Gelerntes geht nie
 * verloren.
 * Gelernt zeigt Mochipo sie von sich aus. Die Kunststücke gehören zum jeweiligen Mochipo
 * (`Pet.tricks`), der Kern benutzt sie nicht. Reine Daten und Funktionen.
 */
import { BALANCE } from "../../core/balance";
import type { Pet, StageId, TrickProgress } from "../../core/types";

/** Ab der Kind-Stufe; ein Baby lernt noch nichts. */
const FROM_CHILD: readonly StageId[] = ["child", "teen", "adult", "senior"];
const FROM_TEEN: readonly StageId[] = ["teen", "adult", "senior"];

/**
 * Alle Kunststücke in der Reihenfolge, in der Mochipo sie lernt, und ab welcher Stufe.
 * Ein neues Kunststück ist ein neuer Eintrag hier, drei Animationen in `clips.ts`
 * (`<id>-0` bis `<id>-2`) und ein Name unter `tricks` in `de.ts`.
 */
export const TRICKS = [
	{ id: "roll", stages: FROM_CHILD },
	{ id: "pancake", stages: FROM_CHILD },
	{ id: "star", stages: FROM_TEEN },
] as const;
export type TrickId = (typeof TRICKS)[number]["id"];
export const TRICK_IDS: readonly TrickId[] = TRICKS.map((trick) => trick.id);

/** Ein bekanntes Kunststück? Ältere oder fremde Namen im Speicher fallen so heraus. */
export const isTrick = (id: string): id is TrickId =>
	(TRICK_IDS as readonly string[]).includes(id);

/** Wie gut ein Kunststück gelingt: 0 wackelig, 1 fast, 2 sitzt. */
export type TrickLevel = 0 | 1 | 2;

type Tricks = Pet["tricks"];

const progressOf = (tricks: Tricks, id: TrickId): TrickProgress =>
	tricks?.[id] ?? { days: 0, lastDay: -Infinity };

export const isLearned = (
	tricks: Tricks,
	id: TrickId,
	days = BALANCE.tricks.daysToLearn,
): boolean => {
	const progress = progressOf(tricks, id);
	return progress.learned ?? progress.days >= days;
};

/**
 * K2 (M3.15, BD): So viele Übungstage braucht ein Kunststück bei dieser Erziehung – ein
 * freches Mochipo hört schlechter zu, ein braves lernt schneller.
 */
export function daysToLearnAt(
	discipline: number,
	balance: typeof BALANCE = BALANCE,
): number {
	const { daysToLearn, daysToLearnCheeky, daysToLearnObedient } =
		balance.tricks;
	if (discipline < balance.tricks.cheekyBelow) return daysToLearnCheeky;
	if (discipline >= balance.tricks.obedientFrom) return daysToLearnObedient;
	return daysToLearn;
}

/** Gelernte Kunststücke, in der Reihenfolge von `TRICKS`. */
export const learned = (tricks: Tricks): readonly TrickId[] =>
	TRICK_IDS.filter((id) => isLearned(tricks, id));

/** Gibt es auf dieser Stufe überhaupt etwas zu üben oder zu zeigen? Sonst bleibt die Matte weg. */
export const matHere = (stage: StageId): boolean =>
	TRICKS.some((trick) => (trick.stages as readonly StageId[]).includes(stage));

/**
 * Das Kunststück, das gerade geübt wird: das erste noch nicht gelernte, das auf dieser
 * Stufe geht. Alles gelernt: `undefined`, dann zeigt Mochipo auf der Matte eins zum Spaß.
 */
export function currentTrick(
	tricks: Tricks,
	stage: StageId,
): TrickId | undefined {
	return TRICKS.find(
		(trick) =>
			(trick.stages as readonly StageId[]).includes(stage) &&
			!isLearned(tricks, trick.id),
	)?.id;
}

/**
 * Wie gut es beim Üben gelingt: am ersten Tag wackelig, dann fast, dann sitzt es. Gelernt
 * immer sauber.
 */
export function levelOf(
	tricks: Tricks,
	id: TrickId,
	days = BALANCE.tricks.daysToLearn,
): TrickLevel {
	const done = progressOf(tricks, id).days;
	if (done >= days) return 2;
	// Die Stufen verteilen sich auf die Übungstage: der erste wackelig, der letzte sitzt fast
	const step = Math.floor((done * 3) / days);
	return Math.min(2, step) as TrickLevel;
}

/** Ist für dieses Kunststück heute schon eine Übung gezählt worden? Deckel: eine je Kunststück und Tag (AO1). */
export const practisedOn = (
	tricks: Tricks,
	id: TrickId,
	day: number,
): boolean => progressOf(tricks, id).lastDay === day;

/**
 * Eine gelungene Übung: zählt, wenn heute noch keine gezählt hat. Liefert die neuen
 * Kunststücke oder `undefined`, wenn sich nichts ändert.
 */
export function practise(
	tricks: Tricks,
	id: TrickId,
	day: number,
	need = BALANCE.tricks.daysToLearn,
): NonNullable<Tricks> | undefined {
	if (practisedOn(tricks, id, day) || isLearned(tricks, id)) return undefined;
	const days = progressOf(tricks, id).days + 1;
	return { ...tricks, [id]: { days, lastDay: day, learned: days >= need } };
}

/** Zählt die Übung? Ab so vielen Treffern (`hitsToCount`). */
export const counts = (hits: number, need = BALANCE.tricks.hitsToCount) =>
	hits >= need;

/** Liegt ein Tipp, so viele Sekunden nach Beginn des Schwungholens, im richtigen Moment? */
export function inTime(
	seconds: number,
	window: readonly [number, number] = BALANCE.tricks.moment,
): boolean {
	return seconds >= window[0] && seconds <= window[1];
}

/** Ein gelerntes Kunststück zum Vorzeigen, `roll` von 0 bis unter 1. */
export function pickShow(
	known: readonly TrickId[],
	roll: number,
): TrickId | undefined {
	return known[Math.min(known.length - 1, Math.floor(roll * known.length))];
}
