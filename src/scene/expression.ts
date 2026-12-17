/**
 * Übersetzung vom Zustand des Spielkerns in den Ausdruck (M0.6, seit M1.12 am echten
 * Kern, seit M2.3 in der Szene). Das ist die Grenze aus der Leitlinie „Erweiterbarkeit“:
 * Der Kern liefert nur Zustand und Charakterzüge und kennt keine Animationen; hier, auf
 * der Seite der Szene, wird daraus, was zu sehen ist (`viewOf`), und aus dem Ergebnis
 * einer Aktion eine Reaktion. Reine Daten und Funktionen.
 *
 * Platzhalter: Der Charakter der Figur folgt dem stärksten Zug; das Aussehen je Form
 * steht in `looks.ts`.
 */

import { isProud } from "../core/actions";
import { isSleepTime, isTired } from "../core/sleep";
import { traitsOf } from "../core/traits";
import type { CareKind, Level, Pet, PetState, Traits } from "../core/types";
import type { CharacterName, Reaction } from "./character";
import type { BackdropName } from "./layout";
import { type Look, lookFor } from "./looks";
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
	| "proudUntil"
>;

type Born = Pick<Pet, "createdAt">;

/**
 * Katalog der Stimmungen: von oben nach unten, die erste passende gilt. Was dringender
 * ist, steht weiter oben. Eine neue Stimmung ist ein neuer Eintrag.
 */
export const MOOD_RULES: readonly {
	readonly mood: MoodName;
	readonly when: (state: Shown, pet: Born) => boolean;
}[] = [
	{ mood: "asleep", when: (state) => Boolean(state.death) || state.asleep },
	{ mood: "sick", when: (state) => state.health !== "healthy" },
	{ mood: "whiny", when: (state) => Boolean(state.whining) },
	{ mood: "proud", when: (state) => isProud(state) },
	{ mood: "sad", when: (state) => state.fullness === 0 || state.mood === 0 },
	{ mood: "hungry", when: (state) => state.fullness <= 1 },
	{ mood: "tired", when: (state, pet) => isTired(state, pet) },
	{ mood: "happy", when: (state) => state.mood === 4 && state.fullness >= 3 },
];

/** Wählt die dringendste Stimmung für einen Zustand; passt keine, ist Mochipo zufrieden. */
export function moodFor(state: Shown, pet: Born): MoodName {
	return MOOD_RULES.find((rule) => rule.when(state, pet))?.mood ?? "content";
}

/** Füllstand der Sauberkeit: sinkt mit jedem Häufchen. */
export const cleanliness = (state: Pick<PetState, "poops">): Level =>
	(4 - state.poops) as Level;

/**
 * Füllstand der Schlaf-Blase. Der Kern kennt keine Müdigkeit als Zahl; die Blase ruft,
 * wenn Mochipo müde ist oder im Hellen schläft. Ist das Licht schon aus, ist alles getan –
 * auch wenn Mochipo noch nicht eingeschlafen ist (M2.4).
 */
export function restLevel(state: Shown, pet: Pick<Pet, "createdAt">): Level {
	if (!state.lightOn) return 4;
	if (state.asleep || isSleepTime(state, pet, state.minute)) return 1;
	return isTired(state, pet) ? 1 : 4;
}

/** Ein Bedürfnis ruft, wenn sein Füllstand fast leer ist. */
export const isLow = (value: Level) => value <= 1;

/** Orte mit eigenem Hintergrund; jeder hat eine Fassung mit und ohne Licht. */
export type Setting = "room" | "kitchen" | "bath" | "meadow";

/**
 * Hintergrund zu Ort und Licht (Philipp, 2026-12-17): Ist das Licht aus, zeigt jeder Ort
 * seine dunkle Fassung. Schläft Mochipo bei Licht, bleibt es hell – das ist der Fehler,
 * den man sehen soll.
 */
export const backdropFor = (
	state: Pick<PetState, "lightOn">,
	setting: Setting = "room",
): BackdropName => (state.lightOn ? setting : `${setting}-dark`);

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

/** Was die Szene zu einem Zustand zeigt. */
export interface View {
	/** Figur, Fassung des Blättchens und Färbung; `undefined`: keine Figur (Ei). */
	readonly look: Look | undefined;
	readonly mood: MoodName;
	readonly character: CharacterName;
	readonly backdrop: BackdropName;
}

/** Zustand des Kerns → was zu sehen ist. Der einzige Weg vom Kern in die Szene. */
export function viewOf(state: PetState, pet: Born): View {
	return {
		look: lookFor(state.form, state.stage, state.growths),
		mood: moodFor(state, pet),
		character: characterFor(traitsOf(state)),
		backdrop: backdropFor(state),
	};
}
