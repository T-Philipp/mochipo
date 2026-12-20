import { useEffect, useRef, useState } from "preact/hooks";
import { dayOf } from "../../core/time";
import { FOUND } from "../../scene/reactions";
import type { Found } from "./Callouts";
import { isLate, pickFind } from "./finds";
import type { Game } from "./game";
import { useTimers } from "./timers";

/** So lange nach dem Sieg zeigt Mochipo seinen Fund: Erst freut es sich über den Sieg (ms). */
const FIND_AFTER_MS = 3000;

/**
 * Fundstücke: Nach einer gewonnenen Runde findet Mochipo manchmal etwas Neues. Späte Funde
 * gibt es nur als Erwachsener und höchstens alle paar Tage (`pickFind`). Gibt den letzten Fund
 * zurück, für die Zeile über Mochipo.
 */
export function useFinds(game: Game): Found | undefined {
	const { session, director } = game;
	const [found, setFound] = useState<Found | undefined>(undefined);
	const acted = director.acted.value;
	const timers = useTimers();
	const pending = useRef<number | undefined>(undefined);
	useEffect(() => {
		if (acted?.act !== "won") return;
		// Erst nach der Freude über den Sieg; eine Berührung dazwischen hebt den Fund nicht auf
		timers.cancel(pending.current);
		pending.current = timers.later(() => {
			const pet = session.pet.value;
			const state = session.state.value;
			if (!pet || !state) return;
			const day = dayOf(state, pet);
			const find = pickFind(pet.finds ?? [], Math.random(), Math.random(), {
				stage: state.stage,
				day,
				lateFindDay: pet.lateFindDay,
			});
			if (!find) return;
			session.addFind(find, isLate(find) ? day : undefined);
			director.react(FOUND);
			setFound({ find, at: performance.now() });
		}, FIND_AFTER_MS);
	}, [acted]);
	return found;
}
