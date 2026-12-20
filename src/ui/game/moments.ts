/**
 * Große Momente, rein: Was liegt zwischen dem, was der Spieler zuletzt gesehen hat
 * (`Pet.shown`), und dem Jetzt – Schlüpfen, Entwicklung, Reifung, Altwerden? Geschah es bei
 * geschlossener App, spielt die Regie den Moment beim nächsten Öffnen (`director.ts`). Dazu
 * die Vorboten einer Entwicklung.
 */
import { formOf, stageOf } from "../../core/forms";
import { stageMinutesLeft } from "../../core/lifespan";
import type { Pet, PetState, Shown, StageId } from "../../core/types";
import { type Look, lookFor } from "../../scene/looks";
import type { ChangeStyle } from "../../scene/moments";

/** Was zwischen dem Gesehenen und dem Jetzt liegt. */
export type Moment = "none" | "hatch" | Change;
/** Neue Form oder Stufe, eine Reifung, das Altwerden. */
export type Change = "evolved" | "matured" | "aged";

/** Art des Ablaufs je Wechsel: neue Form, Reifeform mit Blüten, Altwerden ruhig. */
export const STYLES: Readonly<Record<Change, ChangeStyle>> = {
	evolved: "evolve",
	matured: "bloom",
	aged: "age",
};

/**
 * Der Moment zwischen dem, was der Spieler zuletzt gesehen hat, und dem Jetzt. Lagen
 * mehrere Stufen dazwischen, spielt einer: von dort nach hier. Ohne gemerkte Stufe (ältere
 * Spielstände) zählen nur Form und Reifungen.
 */
export function momentOf(seen: Shown, now: Shown): Moment {
	const staged = seen.stage !== undefined && seen.stage !== now.stage;
	if (seen.form === now.form && !staged) {
		return seen.growths.join() === now.growths.join() ? "none" : "matured";
	}
	if (seen.form === "egg") return "hatch";
	if (now.stage === "senior" && seen.form === now.form) return "aged";
	return "evolved";
}

/** Was jetzt zu sehen ist, so, wie es `Pet.shown` sich merkt. */
export const shownOf = (state: PetState): Shown => ({
	form: state.form,
	stage: state.stage,
	growths: state.growths,
});

/** Steht ein Moment an? Ohne Gemerktes gilt das Jetzt als gesehen. */
export const pendingMoment = (
	state: PetState,
	pet: Pick<Pet, "shown">,
): Moment => {
	const now = shownOf(state);
	return momentOf(pet.shown ?? now, now);
};

/** Aussehen dessen, was der Spieler zuletzt gesehen hat. Das Ei kurz vor dem Schlüpfen. */
export function lookOfShown(shown: Shown, state: PetState): Look {
	const stage = shown.stage ?? formOf(shown.form, state.stage).stage;
	return lookFor(shown.form, stage, shown.growths, 1);
}

/**
 * Vorboten: So viele Minuten vor einer Entwicklung schimmert das Blättchen und Mochipo ist
 * zappelig. Platzhalter.
 */
const FOREWARN_MINUTES = 6 * 60;
/** Stufen, nach denen eine neue Form kommt; das Ei schlüpft, der Senior altert nicht weiter. */
const EVOLVING: readonly StageId[] = ["baby", "child", "teen"];

/**
 * Steht eine Entwicklung bald an? Auch, wenn ihre Zeit schon um ist und sie nur noch wartet,
 * bis Mochipo aufwacht (der Kern wechselt die Stufe nur wach).
 */
export function evolvesSoon(state: PetState): boolean {
	if (state.death || !EVOLVING.includes(state.stage)) return false;
	return stageMinutesLeft(stageOf(state.stage), state) <= FOREWARN_MINUTES;
}
