/**
 * Übersetzung vom Zustand des Spielkerns in den Ausdruck. Das ist die Grenze aus der
 * Leitlinie „Erweiterbarkeit“: Der Kern liefert nur Zustand und Charakterzüge und kennt
 * keine Animationen; hier, auf der Seite der Szene, wird daraus Aussehen (`lookOf`),
 * Stimmung (`moodFor`), Bewegungs-Charakter (`characterFor`), Hintergrund (`backdropFor`),
 * die Füllstände der Blasen und das Ergebnis einer Aktion. Die Reaktionen selbst stehen in
 * `reactions.ts`. Reine Daten und Funktionen.
 *
 * Platzhalter: Der Charakter der Figur folgt dem stärksten Zug; das Aussehen je Form
 * steht in `looks.ts`.
 */

import { BALANCE, type Balance, DAY } from "../core/balance";
import { CATALOG, sleepOf, stageOf } from "../core/forms";
import { stageDone } from "../core/lifespan";
import { isSleepTime, isTired } from "../core/sleep";
import { isGroggy, isProud, wantsComfort } from "../core/state";
import { inSpan, minuteOfDay } from "../core/time";
import type {
	CareKind,
	Catalog,
	Level,
	Pet,
	PetState,
	Traits,
} from "../core/types";
import type { CharacterName } from "./character";
import type { BackdropName } from "./layout";
import { type Look, lookFor } from "./looks";
import type { MoodName } from "./moods";
import {
	GREET_LOW,
	GREETINGS,
	type GreetSize,
	MURMUR,
	type Reaction,
} from "./reactions";
import type { Sky } from "./sky";

/** Was eine Aktion bewirkt hat – daraus wählt die Szene Mochipos Reaktion. */
export type Outcome =
	| "ate"
	| "snacked"
	| "refused"
	| "played"
	| "lost"
	| "cleaned"
	| "healed"
	| "scolded"
	| "praised"
	/** Nachgegeben: Mochipo schnappt sich, was es wollte – ohne Herz. */
	| "spoilt"
	/** Verweigert einen Handgriff und quengelt. */
	| "balked"
	| "stroked"
	| "sleeps"
	| "wakes";

const OUTCOMES: Readonly<Record<CareKind, Outcome>> = {
	meal: "ate",
	snack: "snacked",
	play: "played",
	clean: "cleaned",
	medicine: "healed",
	scold: "scolded",
	"give-in": "spoilt",
	praise: "praised",
	stroke: "stroked",
	toy: "played",
	// Eine Übung zeigt die Matte selbst; das hier sieht man nie
	exercise: "played",
	wash: "cleaned",
	"light-off": "sleeps",
	"light-on": "wakes",
};

/** Ergebnis einer Pflege: abgelehnt, oder was sie bewirkt hat. */
export function outcomeOf(
	kind: CareKind,
	refused: boolean,
	result?: "won" | "lost",
): Outcome {
	if (refused) return "refused";
	if (kind === "play" && result === "lost") return "lost";
	return OUTCOMES[kind];
}

/** Was vom Zustand die Stimmung und die Füllstände bestimmt. */
type Feeling = Pick<
	PetState,
	| "stage"
	| "form"
	| "minute"
	| "utcOffsetMinutes"
	| "asleep"
	| "lightOn"
	| "death"
	| "health"
	| "whining"
	| "fullness"
	| "mood"
	| "proudUntil"
	| "comfortUntil"
	| "groggyUntil"
	| "vacation"
	| "spots"
>;

type Born = Pick<Pet, "createdAt">;

/**
 * Katalog der Stimmungen: von oben nach unten, die erste passende gilt. Was dringender
 * ist, steht weiter oben. Eine neue Stimmung ist ein neuer Eintrag.
 */
export const MOOD_RULES: readonly {
	readonly mood: MoodName;
	readonly when: (state: Feeling, pet: Born) => boolean;
}[] = [
	// In der Pause (Urlaubs-Modus) ruht Mochipo; Platzhalter: es schläft
	{
		mood: "asleep",
		when: (state) =>
			Boolean(state.death) || state.asleep || Boolean(state.vacation),
	},
	// Kritisch: sehr blass und kraftlos, deutlicher als krank
	{ mood: "critical", when: (state) => state.health === "critical" },
	{ mood: "sick", when: (state) => state.health !== "healthy" },
	// Quengeln: Naschen und Aufbleiben erbettelt es, Baden und Medizin verweigert es trotzig
	{
		mood: "begging",
		when: (state) =>
			state.whining?.wants === "snack" || state.whining?.wants === "stay-up",
	},
	{ mood: "whiny", when: (state) => Boolean(state.whining) },
	{ mood: "proud", when: (state) => isProud(state) },
	// Nach einem verlorenen Spiel will es getröstet werden
	{ mood: "downcast", when: (state) => wantsComfort(state) },
	{ mood: "sad", when: (state) => state.fullness === 0 || state.mood === 0 },
	{ mood: "hungry", when: (state) => isLow(state.fullness) },
	// Müde vor dem Schlafen, und morgens nach einer zu kurzen Nacht
	{
		mood: "tired",
		when: (state, pet) => isTired(state, pet) || isGroggy(state),
	},
	// Schmutzig: etwas unzufrieden, ohne Folgen im Kern
	{
		mood: "awkward",
		when: (state) => state.spots >= BALANCE.moods.awkwardSpots,
	},
	{
		mood: "happy",
		when: (state) =>
			state.mood === BALANCE.maxLevel &&
			state.fullness >= BALANCE.moods.happyFullness,
	},
];

/** Wählt die dringendste Stimmung für einen Zustand; passt keine, ist Mochipo zufrieden. */
export function moodFor(state: Feeling, pet: Born): MoodName {
	return MOOD_RULES.find((rule) => rule.when(state, pet))?.mood ?? "content";
}

/** Füllstand der Sauberkeit: sinkt mit jedem Häufchen und jedem Fleck (eine Blase, zwei Ursachen). */
export const cleanliness = (state: Pick<PetState, "poops" | "spots">): Level =>
	Math.max(0, BALANCE.maxLevel - state.poops - state.spots) as Level;

/**
 * Füllstand der Schlaf-Blase als Kraft: Sie sinkt tagsüber vom Aufwachen bis zur Müdigkeit
 * vom Höchststand auf 2, steht in der Müdigkeit auf 1 und füllt sich im Schlaf bis zum
 * Aufwachen wieder auf – ob mit oder ohne Licht. Der Kern kennt keine Kraft; sie folgt allein
 * der Uhr und der Schlafzeit der Form. Ob die Blase ruft, sagt `restCalls`.
 */
export function restLevel(
	state: Feeling,
	pet: Born,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): Level {
	const top = balance.maxLevel;
	const sleep = sleepOf(state.form, state.stage, catalog);
	if (sleep === null) return top;
	const now = minuteOfDay(pet, state.minute, state.utcOffsetMinutes);
	const span = (from: number, to: number) => (((to - from) % DAY) + DAY) % DAY;
	const tiredAt = sleep.from - balance.sleep.tiredBeforeMinutes;
	if (state.asleep || inSpan(now, sleep.from, sleep.to)) {
		// Schläft Mochipo noch kurz nach der Weckzeit (der Takt hinkt), ist es ausgeschlafen
		const night = span(sleep.from, sleep.to);
		const slept = span(sleep.from, now);
		const done = night > 0 && slept < night ? slept / night : 1;
		return (1 + Math.round((top - 1) * done)) as Level;
	}
	if (inSpan(now, (tiredAt + DAY) % DAY, sleep.from)) return 1;
	const day = span(sleep.to, tiredAt);
	const used = day > 0 ? span(sleep.to, now) / day : 1;
	return Math.max(2, top - Math.floor((top - 1) * used)) as Level;
}

/**
 * Ruft die Schlaf-Blase? Ja, solange das Licht an ist und Mochipo müde ist oder schläft:
 * Dann ist etwas zu tun. Ist das Licht aus, ruht sie, auch wenn die Kraft noch niedrig ist.
 */
export function restCalls(state: Feeling, pet: Born): boolean {
	if (!state.lightOn || state.death) return false;
	return (
		state.asleep || isSleepTime(state, pet, state.minute) || isTired(state, pet)
	);
}

/** Ein Bedürfnis ruft, wenn sein Füllstand fast leer ist. */
export const isLow = (value: Level) => value <= BALANCE.moods.lowLevel;

/** Orte mit eigenem Hintergrund; jeder hat eine Fassung mit und ohne Licht. */
export type Setting = "room" | "kitchen" | "bath" | "meadow";

/**
 * Hintergrund zu Ort und Licht: Ist das Licht aus, zeigt jeder Ort
 * seine dunkle Fassung. Schläft Mochipo bei Licht, bleibt es hell – das ist der Fehler,
 * den man sehen soll. Auf der Wiese färbt sich der Himmel dazu nach der Uhrzeit (`skyAt`).
 */
export function backdropFor(
	state: Pick<PetState, "lightOn">,
	setting: Setting,
	sky: Sky = "day",
): BackdropName {
	if (!state.lightOn) return `${setting}-dark`;
	return setting === "meadow" && sky !== "day" ? `meadow-${sky}` : setting;
}

/** Ab dieser Stärke prägt ein Zug den Bewegungs-Charakter. */
const MARKED = 0.5;

/** Charakter der Figur nach dem stärksten Zug: verspielt, verschmust, sonst ruhig. */
export function characterFor(traits: Traits): CharacterName {
	// Verspielt wirkt, wer flink oder neugierig ist
	const playful = Math.max(traits.nimble, traits.curious);
	if (playful >= MARKED && playful >= traits.cuddly) return "playful";
	if (traits.cuddly >= MARKED) return "cuddly";
	return "calm";
}

/**
 * Ist Mochipo hungrig, traurig oder krank? Dann fällt die Freude matt aus. Am Zustand
 * gemessen, nicht an der Stimmung: Quengeln oder Stolz verdecken sie sonst.
 */
const feelsLow = (
	state: Pick<PetState, "fullness" | "mood" | "health">,
): boolean =>
	isLow(state.fullness) || state.mood === 0 || state.health !== "healthy";

/** Die Begrüßung zu Größe, Charakter und Zustand. */
export function greetingFor(
	size: GreetSize,
	character: CharacterName,
	state: Pick<PetState, "asleep" | "fullness" | "mood" | "health">,
): Reaction {
	if (state.asleep) return MURMUR;
	if (feelsLow(state)) return GREET_LOW;
	return GREETINGS[size][character];
}

/** Aussehen zu Form und Reifungen, mit dem Fortschritt der Stufe (Risse des Eis). */
export function lookOf(state: PetState): Look {
	return lookFor(
		state.form,
		state.stage,
		state.growths,
		stageDone(stageOf(state.stage), state),
	);
}
