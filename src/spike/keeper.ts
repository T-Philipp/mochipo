/**
 * Grundpflege für den Sprung zur nächsten Stufe in der Werkbank (M1.12). Reine Funktion.
 *
 * Ohne Pflege verhungert Mochipo auf einem Sprung über mehrere Tage. Der Pfleger hält
 * es darum am Leben: Er schreibt echte Pflege ins Log, die genauso zählt wie die des
 * Spielers – auch für Charakterzüge und Formwahl. Platzhalter: Er macht das Licht aus,
 * gibt Medizin, macht sauber, füttert Mahlzeiten und spielt (gewonnen), bis Sattheit
 * und Laune voll sind. Er lobt und schimpft nie und streichelt nicht.
 */
import { isSleepTime } from "../core/sleep";
import type { CareAction, Pet, PetState } from "../core/types";

/** Ab hier füllt der Pfleger auf. */
const LOW = 2;
const FULL = 4;

type Care =
	| { readonly kind: Exclude<CareAction["kind"], "play"> }
	| { readonly kind: "play"; readonly result: "won" };

/** Die nächste Pflege, die gerade nötig ist; `null`, wenn nichts zu tun ist. */
export function nextCare(
	state: PetState,
	pet: Pick<Pet, "createdAt">,
	topUp = false,
): Care | null {
	if (state.death || state.vacation || state.stage === "egg") return null;
	if (state.asleep || isSleepTime(state, pet, state.minute))
		return state.lightOn ? { kind: "light-off" } : null;
	if (state.illness) return { kind: "medicine" };
	if (state.poops > 0) return { kind: "clean" };
	const limit = topUp ? FULL : LOW + 1;
	if (state.fullness < limit) return { kind: "meal" };
	if (state.mood < limit) return { kind: "play", result: "won" };
	return null;
}
