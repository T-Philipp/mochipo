/**
 * Übersetzung vom Zustand in den Ausdruck (M0.6). Das ist die Grenze aus der Leitlinie
 * „Erweiterbarkeit“: Der Zustand kennt keine Animationen; hier, auf der Seite der Szene,
 * wird aus ihm eine Stimmung und aus dem Ergebnis einer Aktion eine Reaktion.
 * Reine Daten und Funktionen.
 */
import type { Reaction } from "./character";
import { isAsleep, type MockState, type Outcome } from "./mock";
import type { MoodName } from "./moods";

/** Wählt die dringendste Stimmung für einen Zustand. */
export function moodFor(state: MockState): MoodName {
	if (isAsleep(state)) return "asleep";
	if (state.sick) return "sick";
	if (state.whining) return "whiny";
	if (state.fullness === 0 || state.mood === 0) return "sad";
	if (state.fullness <= 1) return "hungry";
	if (state.energy <= 1) return "tired";
	if (state.mood === 4 && state.fullness >= 3) return "happy";
	return "content";
}

/** Mochipos Reaktion je Ergebnis einer Aktion. */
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

/** Bringt die Reaktion einen eigenen Laut mit (direkt oder über ihre Animation)? */
export function speaks(reaction: Reaction | undefined): boolean {
	return Boolean(reaction?.sound || reaction?.clip);
}
