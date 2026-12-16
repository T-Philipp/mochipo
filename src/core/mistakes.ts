/**
 * Pflegefehler (M1.5). Reine Funktion, aufgerufen vom Minutentakt.
 *
 * Für die vergangene Minute laufen vier Fristen weiter:
 * - Hunger und Traurigkeit: wache Minuten, in denen Sattheit oder Laune auf 0 stand.
 *   Jeder volle Block ist ein Fehler.
 * - Schmutz: wache Minuten, in denen ein Häufchen lag. Jeder volle Block ist ein Fehler.
 * - Licht: Minuten im Nachtschlaf mit Licht an. Ein Fehler je Nacht, sobald die Frist
 *   voll ist – macht man das Licht aus und wieder an, beginnt sie neu.
 *
 * Im Schlaf läuft nur die Frist für das Licht. Der Deckel („ohne Besuch passiert
 * wenig“) begrenzt, wie viele Fehler einer Art an einem Kalendertag am Ort zählen.
 *
 * Nach einem Stufenwechsel beginnen die Blöcke neu (`hungryBlockFrom` und Geschwister):
 * Was die alte Stufe angesammelt hat, fällt der neuen nicht als Fehler zu.
 *
 * Platzhalter, nicht entschieden: Der Deckel gilt je Kalendertag, nicht je Abwesenheit.
 * Ein liegengebliebenes Häufchen zählt wie Hunger in Blöcken, nicht nur einmal.
 */
import { BALANCE, type Balance } from "./balance";
import { CATALOG, stageOf } from "./forms";
import { tallyOf } from "./state";
import { localDay } from "./time";
import type { CareMistakeKind, Catalog, Pet, PetState } from "./types";

interface Neglect extends Pick<PetState, "timers" | "tallies" | "mistakeDays"> {
	/** Arten, deren Frist in dieser Minute voll wurde – auch wenn der Deckel sie nicht zählt. */
	readonly due: readonly CareMistakeKind[];
	/** Davon gezählt. */
	readonly counted: readonly CareMistakeKind[];
}

/** Ist seit dem Beginn der Zählung gerade wieder ein ganzer Block voll geworden? */
const blockIsFull = (minutes: number, from: number, block: number) =>
	minutes > from && (minutes - from) % block === 0;

/**
 * Zählt die Fristen für die vergangene Minute weiter und trägt fällige Pflegefehler ein.
 *
 * @param state der Zustand vor dem Takt – er beschreibt die vergangene Minute
 * @param minute die Uhr-Minute, die der Takt gerade erreicht
 */
export function neglect(
	state: PetState,
	pet: Pick<Pet, "createdAt">,
	minute: number,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): Neglect {
	const { emptyMinutes, poopMinutes, lightMinutes, maxPerKindAndDay } =
		balance.careMistakes;
	const stage = stageOf(state.stage, catalog);
	const awake = !state.asleep;
	// Eine Stufe ohne Hunger oder ohne Laune (das Ei) kann daran nichts falsch machen.
	const hungry =
		awake && state.fullness === 0 && stage.fullnessEveryMinutes !== null;
	const sad = awake && state.mood === 0 && stage.moodEveryMinutes !== null;
	const dirty = awake && state.poops > 0;
	const lit = state.asleep && state.lightOn;

	const timers = {
		...state.timers,
		hungryMinutes: state.timers.hungryMinutes + (hungry ? 1 : 0),
		sadMinutes: state.timers.sadMinutes + (sad ? 1 : 0),
		dirtyMinutes: state.timers.dirtyMinutes + (dirty ? 1 : 0),
		lightOnAsleepMinutes: state.timers.lightOnAsleepMinutes + (lit ? 1 : 0),
	};

	const due: CareMistakeKind[] = [];
	if (
		hungry &&
		blockIsFull(timers.hungryMinutes, timers.hungryBlockFrom, emptyMinutes)
	)
		due.push("hunger");
	if (sad && blockIsFull(timers.sadMinutes, timers.sadBlockFrom, emptyMinutes))
		due.push("mood");
	if (
		dirty &&
		blockIsFull(timers.dirtyMinutes, timers.dirtyBlockFrom, poopMinutes)
	)
		due.push("poop");
	if (lit && timers.lightOnAsleepMinutes === lightMinutes) due.push("light");
	const counted: CareMistakeKind[] = [];
	if (due.length === 0) {
		const { tallies, mistakeDays } = state;
		return { timers, tallies, mistakeDays, due, counted };
	}

	const day = localDay(pet, minute, state.utcOffsetMinutes);
	let { tallies, mistakeDays } = state;
	for (const kind of due) {
		const last = mistakeDays[kind];
		// Springt der Tag durch eine Zeitumstellung zurück, gilt er als derselbe.
		const sameDay = last !== undefined && day <= last.day;
		const count = sameDay ? last.count : 0;
		if (count >= maxPerKindAndDay) continue;
		mistakeDays = {
			...mistakeDays,
			[kind]: { day: sameDay ? last.day : day, count: count + 1 },
		};
		// Gezählt wird unter der ID, die im Zustand steht – wie bei der Zuwendung.
		const tally = tallyOf({ tallies }, state.stage);
		tallies = {
			...tallies,
			[state.stage]: { ...tally, careMistakes: tally.careMistakes + 1 },
		};
		counted.push(kind);
	}
	return { timers, tallies, mistakeDays, due, counted };
}
