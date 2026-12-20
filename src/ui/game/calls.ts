import { useEffect, useRef } from "preact/hooks";
import type { Pet, PetState } from "../../core/types";
import type { Game } from "./game";
import { callsOf, NEEDS } from "./places";

/** Kurze Vibration, wenn eine Blase neu ruft: zweimal 40 ms (Platzhalter). */
export const CALL_VIBRATION = [40, 60, 40];

/**
 * Ruft eine Blase neu, meldet sich Mochipo selbst mit seinem Laut, und das Handy vibriert
 * kurz. Nur bei offener App und eingeschalteter Vibration, nicht mitten in ein Spiel hinein
 * und nicht, wenn eine Blase schon beim Laden ruft.
 */
export function useCalls(
	game: Game,
	state: PetState | undefined,
	pet: Pet | undefined,
	playing: boolean,
): void {
	// `undefined`, solange der Spielstand lädt: Was beim Laden schon ruft, ist kein neuer Ruf
	const calling =
		!state || !pet
			? undefined
			: !state.death && !state.vacation
				? NEEDS.filter((need) => callsOf(need, state, pet)).join(" ")
				: "";
	const calledBefore = useRef<string | undefined>(undefined);
	useEffect(() => {
		if (calling === undefined) return;
		const before = calledBefore.current;
		calledBefore.current = calling;
		if (before === undefined) return;
		const known = before.split(" ");
		const now = calling.split(" ");
		const fresh = NEEDS.find(
			(need) => now.includes(need) && !known.includes(need),
		);
		if (!fresh || document.visibilityState !== "visible") return;
		if (!playing) game.director.call(fresh);
		// Vor der ersten Berührung lässt der Browser keine Vibration zu
		const touched = navigator.userActivation?.hasBeenActive ?? true;
		if (game.settings.value.vibration && touched)
			navigator.vibrate?.(CALL_VIBRATION);
	}, [calling]);
}
