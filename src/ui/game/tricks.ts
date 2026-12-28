/**
 * Kunststücke: Mochipo lernt sie über Tage. Man übt auf der
 * Turnmatte im Zimmer: Mochipo holt Schwung, und wer im richtigen Moment tippt, hilft ihm.
 * Je Kunststück zählt eine Übung am Tag; ein verpasster Tag kostet nichts, Gelerntes geht nie
 * verloren.
 * Ist alles gelernt, was gerade dran ist, turnt Mochipo auf der Matte eine Kür daraus, jeden
 * Tag eine andere (`recitalOf`).
 * Gelernt zeigt Mochipo sie von sich aus. Die Kunststücke gehören zum jeweiligen Mochipo
 * (`Pet.tricks`), der Kern benutzt sie nicht. Reine Daten und Funktionen.
 */
import { BALANCE, DAY } from "../../core/balance";
import { activityOf, offeredAt } from "../../core/forms";
import { rand } from "../../core/random";
import type { Pet, PetState, StageId, TrickProgress } from "../../core/types";
import { pickAt } from "./pick";

const RULES = BALANCE.tricks;

/**
 * Alle Kunststücke in der Reihenfolge, in der Mochipo sie lernt. Ab welcher Stufe, sagt der
 * Katalog der Beschäftigungen im Kern (`from`): Purzelbaum und Pfannkuchen ab dem
 * Kind, der Sternsprung ab der Jugend, Turm, Wackeltanz und Doppelsalto erst für Erwachsene.
 * `week`: Die Erwachsenen-Kunststücke kommen gestaffelt, je Woche der Erwachsenenzeit eins
 * (`adultEveryDays`), damit die lange Zeit immer wieder etwas Neues bringt; als Senior
 * sind alle offen. Gezählt wird gelebte Zeit: Ein Urlaub schaltet nichts frei.
 * Ein neues Kunststück ist ein neuer Eintrag hier und im Katalog, drei Animationen in
 * `clips.ts` (`<id>-0` bis `<id>-2`) und ein Name unter `tricks` in `de.ts`.
 */
export const TRICKS = [
	{ id: "roll" },
	{ id: "pancake" },
	{ id: "star" },
	{ id: "tower", week: 0 },
	{ id: "wobble", week: 1 },
	{ id: "double", week: 2 },
] as const satisfies readonly { id: string; week?: number }[];
export type TrickId = (typeof TRICKS)[number]["id"];
export const TRICK_IDS: readonly TrickId[] = TRICKS.map((trick) => trick.id);

/**
 * Was die Kunststücke vom Zustand brauchen: Stufe, und für die Staffelung die gelebte Zeit
 * darin (`stageEnteredAt` zählt gelebte Minuten, nicht die Uhr).
 */
export type TrickTime = Pick<
	PetState,
	"stage" | "livedMinutes" | "stageEnteredAt"
>;

/** Die wievielte Woche der Stufe (ab 0), in gelebter Zeit. */
const weekOf = (state: TrickTime): number =>
	Math.floor(
		Math.max(0, state.livedMinutes - state.stageEnteredAt) /
			(RULES.adultEveryDays * DAY),
	);

/** Ist dieses Kunststück jetzt dran: Stufe erreicht und, als Erwachsener, seine Woche? */
function trickOpen(id: TrickId, state: TrickTime): boolean {
	const trick = TRICKS.find((candidate) => candidate.id === id);
	const activity = activityOf("exercise", id);
	if (!trick || activity?.id !== id || !offeredAt(activity, state.stage))
		return false;
	const week = "week" in trick ? trick.week : undefined;
	return week === undefined || state.stage !== "adult" || weekOf(state) >= week;
}

/** Ein bekanntes Kunststück? Ältere oder fremde Namen im Speicher fallen so heraus. */
export const isTrick = (id: string): id is TrickId =>
	(TRICK_IDS as readonly string[]).includes(id);

/** Wie gut ein Kunststück gelingt: 0 wackelig, 1 fast, 2 sitzt. */
export type TrickLevel = 0 | 1 | 2;

type Tricks = Pet["tricks"];

const progressOf = (tricks: Tricks, id: TrickId): TrickProgress =>
	tricks?.[id] ?? { days: 0, lastDay: -Infinity };

/** Sitzt das Kunststück? Das Üben merkt es sich; fehlt der Merker, zählen die Übungstage. */
export const isLearned = (tricks: Tricks, id: TrickId): boolean => {
	const progress = progressOf(tricks, id);
	return progress.learned ?? progress.days >= RULES.daysToLearn;
};

/**
 * So viele Übungstage braucht ein Kunststück bei dieser Erziehung: Ein freches Mochipo hört
 * schlechter zu, ein braves lernt schneller.
 */
export function daysToLearnAt(discipline: number): number {
	if (discipline < RULES.cheekyBelow) return RULES.daysToLearnCheeky;
	if (discipline >= RULES.obedientFrom) return RULES.daysToLearnObedient;
	return RULES.daysToLearn;
}

/** Gelernte Kunststücke, in der Reihenfolge von `TRICKS`. */
export const learned = (tricks: Tricks): readonly TrickId[] =>
	TRICK_IDS.filter((id) => isLearned(tricks, id));

/** Gibt es auf dieser Stufe überhaupt etwas zu üben oder zu zeigen? Sonst bleibt die Matte weg. */
export const matHere = (stage: StageId): boolean =>
	TRICKS.some((trick) =>
		offeredAt(activityOf("exercise", trick.id) ?? {}, stage),
	);

/**
 * Das Kunststück, das gerade geübt wird: das erste noch nicht gelernte, das auf dieser
 * Stufe geht. Alles gelernt: `undefined`, dann gibt es auf der Matte die Kür.
 */
export function currentTrick(
	tricks: Tricks,
	state: TrickTime,
): TrickId | undefined {
	return TRICK_IDS.find((id) => trickOpen(id, state) && !isLearned(tricks, id));
}

/**
 * Wie gut es beim Üben gelingt: am ersten Tag wackelig, dann fast, dann sitzt es. Gelernt
 * immer sauber.
 */
export function trickLevel(
	tricks: Tricks,
	id: TrickId,
	days: number = RULES.daysToLearn,
): TrickLevel {
	const done = progressOf(tricks, id).days;
	if (done >= days) return 2;
	// Die Stufen verteilen sich auf die Übungstage: der erste wackelig, der letzte sitzt fast
	const step = Math.floor((done * 3) / days);
	return Math.min(2, step) as TrickLevel;
}

/** Ist für dieses Kunststück heute schon eine Übung gezählt worden? Deckel: eine je Kunststück und Tag. */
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
	need: number = RULES.daysToLearn,
): NonNullable<Tricks> | undefined {
	if (practisedOn(tricks, id, day) || isLearned(tricks, id)) return undefined;
	const days = progressOf(tricks, id).days + 1;
	return { ...tricks, [id]: { days, lastDay: day, learned: days >= need } };
}

/** Zählt die Übung? Ab so vielen Treffern (`hitsToCount`). */
export const counts = (hits: number) => hits >= RULES.hitsToCount;

/** Der richtige Moment: von, bis, in Sekunden nach Beginn des Schwungholens. */
export type Moment = readonly [from: number, to: number];

/** Liegt ein Tipp, so viele Sekunden nach Beginn des Schwungholens, im richtigen Moment? */
export const inTime = (
	seconds: number,
	moment: Moment = RULES.moment,
): boolean => seconds >= moment[0] && seconds <= moment[1];

/**
 * Die Kür dieses Tages aus den gelernten Kunststücken, nie dreimal dasselbe hintereinander.
 * Sie steht für den ganzen Tag fest. Womit sie beginnt, geht reihum: So ist sie nie dieselbe
 * wie gestern, auch wenn Mochipo erst zwei Kunststücke kann.
 */
export function recitalOf(
	known: readonly TrickId[],
	seed: number,
	day: number,
): readonly TrickId[] {
	const [least, most] = RULES.recital.steps;
	const length = Math.min(most, Math.max(least, known.length + 1));
	const first = known[((seed % known.length) + day) % known.length];
	if (first === undefined) return [];
	const steps: TrickId[] = [first];
	while (steps.length < length) {
		const last = steps.at(-1);
		const twice = steps.length > 1 && steps.at(-2) === last;
		const open =
			twice && known.length > 1 ? known.filter((id) => id !== last) : known;
		const next = pickAt(open, rand(seed, day, "recital", steps.length));
		if (next === undefined) break;
		steps.push(next);
	}
	return steps;
}

/** Schritt der Kür (ab 0): wie schnell Mochipo Schwung holt und wann der richtige Moment ist. */
export function recitalStep(step: number): {
	readonly pace: number;
	readonly moment: Moment;
} {
	const { pace: paces, share: shares } = RULES.recital;
	const at = Math.min(step, paces.length - 1);
	const pace = paces[at] ?? 1;
	const [from, to] = RULES.moment;
	const open = from / pace;
	return {
		pace,
		moment: [open, open + ((to - from) * (shares[at] ?? 1)) / pace],
	};
}

/** Ist die Kür geschafft? Einer darf danebengehen (`misses`). */
export const recitalDone = (hits: readonly boolean[]): boolean =>
	hits.filter((hit) => !hit).length <= RULES.recital.misses;

/**
 * Zählt auf der Matte heute noch etwas: eine Übung oder, wenn alles gelernt ist, die Kür? Dann
 * funkelt sie, und Mochipo fragt von sich aus.
 */
export function matOpen(
	pet: Pick<Pet, "tricks" | "recitalDay">,
	state: TrickTime,
	day: number,
): boolean {
	const trick = currentTrick(pet.tricks, state);
	if (trick) return !practisedOn(pet.tricks, trick, day);
	return learned(pet.tricks).length > 0 && pet.recitalDay !== day;
}

/** Ein gelerntes Kunststück zum Vorzeigen, `roll` von 0 bis unter 1. */
export const pickShow = (
	known: readonly TrickId[],
	roll: number,
): TrickId | undefined => pickAt(known, roll);
