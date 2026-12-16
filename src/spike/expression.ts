/**
 * Übersetzung vom Zustand des Spielkerns in den Ausdruck (M0.6, seit M1.12 am echten
 * Kern). Das ist die Grenze aus der Leitlinie „Erweiterbarkeit“: Der Zustand kennt keine
 * Animationen; hier, auf der Seite der Szene, wird aus ihm eine Stimmung und aus dem
 * Ergebnis einer Aktion eine Reaktion. Reine Daten und Funktionen.
 *
 * Platzhalter für die Werkbank: Es gibt nur zwei Figuren (Baby und Groß), das Ei ist
 * ein Bild ohne Figur, und der Charakter der Figur folgt dem stärksten Zug.
 */

import { isSleepTime, isTired } from "../core/sleep";
import type { CareKind, Level, Pet, PetState, Traits } from "../core/types";
import type { CharacterName, Reaction } from "./character";
import type { FormName } from "./figure";
import type { MoodName } from "./moods";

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
	praise: "praised",
	stroke: "stroked",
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

type Shown = Pick<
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
>;

/** Wählt die dringendste Stimmung für einen Zustand. */
export function moodFor(state: Shown, pet: Pick<Pet, "createdAt">): MoodName {
	if (state.death || state.asleep) return "asleep";
	if (state.health !== "healthy") return "sick";
	if (state.whining) return "whiny";
	if (state.fullness === 0 || state.mood === 0) return "sad";
	if (state.fullness <= 1) return "hungry";
	if (isTired(state, pet)) return "tired";
	if (state.mood === 4 && state.fullness >= 3) return "happy";
	return "content";
}

/** Füllstand der Sauberkeit: sinkt mit jedem Häufchen. */
export const cleanliness = (state: Pick<PetState, "poops">): Level =>
	(4 - state.poops) as Level;

/**
 * Füllstand der Schlaf-Blase. Der Kern kennt keine Müdigkeit als Zahl; die Blase ruft,
 * wenn Mochipo müde ist oder im Hellen schläft.
 */
export function restLevel(state: Shown, pet: Pick<Pet, "createdAt">): Level {
	if (state.asleep || isSleepTime(state, pet, state.minute))
		return state.lightOn ? 1 : 4;
	return isTired(state, pet) ? 1 : 4;
}

/** Ein Bedürfnis ruft, wenn sein Füllstand fast leer ist. */
export const isLow = (value: Level) => value <= 1;

/** Welche der beiden Figuren der Werkbank eine Stufe zeigt. */
export const figureFor = (stage: string): FormName =>
	stage === "baby" ? "baby" : "adult";

/** Charakter der Figur nach dem stärksten Zug: verspielt, verschmust, sonst ruhig. */
export function characterFor(traits: Traits): CharacterName {
	if (traits.playful >= 0.5 && traits.playful >= traits.cuddly)
		return "playful";
	if (traits.cuddly >= 0.5) return "cuddly";
	return "calm";
}

/** Mochipos Reaktion je Ergebnis einer Aktion. Streicheln zeigt die Bühne selbst. */
export const REACTIONS: Readonly<Partial<Record<Outcome, Reaction>>> = {
	ate: { seconds: 1.7, mouth: "tiny", clip: "chew" },
	snacked: { seconds: 1.7, eyes: "happy", mouth: "tiny", clip: "chew" },
	refused: { seconds: 1.4, mouth: "flat", clip: "wiggle" },
	played: {
		seconds: 2.8,
		eyes: "happy",
		mouth: "grin",
		effects: ["sparkles"],
		clip: "hop",
		sound: "giggle",
	},
	lost: { seconds: 1.8, eyes: "closed", mouth: "frown", sound: "whimper" },
	cleaned: {
		seconds: 2.2,
		eyes: "closed",
		mouth: "smile",
		// Die Schlaf-Bläschen dienen hier als Seifenblasen
		effects: ["sleep", "sparkles"],
		sound: "hum",
	},
	healed: {
		seconds: 2.2,
		eyes: "closed",
		mouth: "smile",
		effects: ["sparkles"],
		sound: "sigh",
	},
	scolded: { seconds: 1.8, eyes: "closed", mouth: "flat", sound: "whimper" },
	praised: {
		seconds: 2.2,
		eyes: "happy",
		mouth: "smile",
		effects: ["hearts"],
		sound: "coo",
	},
};

/** Reaktion auf einen besonderen Moment: Schlüpfen und jede neue Form. */
export const GROWN: Reaction = {
	seconds: 2.6,
	eyes: "happy",
	mouth: "grin",
	effects: ["sparkles", "hearts"],
	clip: "hop",
	sound: "giggle",
};

/** Bringt die Reaktion einen eigenen Laut mit (direkt oder über ihre Animation)? */
export function speaks(reaction: Reaction | undefined): boolean {
	return Boolean(reaction?.sound || reaction?.clip);
}
