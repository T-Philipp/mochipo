/**
 * Was alle Spiele teilen: Stufe des Könnens, Ergebnis einer Runde, wann gespielt werden darf
 * und wann eine Runde zählt, dazu das Gerüst einer Runde (`useRound`). Den Ablauf bestimmt
 * jedes Spiel selbst: Blüten und Seifenblasen laufen nach der Uhr, Kunststücke in Schritten,
 * Verstecken und das Rezept beides.
 */
import { useEffect, useRef, useState } from "preact/hooks";
import { BALANCE } from "../../core/balance";
import type { Pet, PetState } from "../../core/types";
import type { Stage } from "../../scene/stage";
import type { Game } from "./game";
import { type Timers, useTimers } from "./timers";

/** Stufe des Könnens, 0 bis 2: Wer gewinnt, steigt auf, wer verliert, ab. */
export type Skill = 0 | 1 | 2;

/** Ausgang einer fertigen Runde. */
export type Result = "won" | "lost";

/** Gewonnen: eine Stufe schwerer; verloren: eine leichter. */
export function nextSkill(skill: Skill, result: Result): Skill {
	if (result === "won") return Math.min(2, skill + 1) as Skill;
	return Math.max(0, skill - 1) as Skill;
}

/** Spiele, deren Stufe des Könnens sich Mochipo merkt (`Pet.skills`). */
export type SkilledGame = "blossoms" | "hide" | "bubbles" | "recipe" | "mirror";

/** Gemerkte Stufe in diesem Spiel; ohne oder mit unbrauchbarem Wert die leichteste. */
export function skillOf(
	pet: Pick<Pet, "skills"> | undefined,
	game: SkilledGame,
): Skill {
	const skill = pet?.skills?.[game];
	return skill === 1 || skill === 2 ? skill : 0;
}

/** Nach einer fertigen Runde: Die neue Stufe gilt ab der nächsten und bleibt gespeichert. */
export function settleSkill(game: Game, which: SkilledGame, result: Result) {
	const skill = skillOf(game.session.pet.value, which);
	game.session.noteSkill(which, nextSkill(skill, result));
}

/** Spielen geht nur wach, gesund, ohne Pause und nicht als Ei. */
export const canPlay = (state: PetState) =>
	!state.death &&
	!state.asleep &&
	!state.vacation &&
	!state.illness &&
	state.stage !== "egg";

/** Zählt eine Runde im Spiel? Ist die Laune voll, spielt Mochipo nur zum Spaß: kein Eintrag. */
export const countsForMood = (state: PetState) => state.mood < BALANCE.maxLevel;

export interface Round<R> {
	/** Die Runde, wie sie zu sehen ist; `undefined`, solange keine läuft. */
	readonly round: R | undefined;
	/** Die Runde, wie sie gerade ist: für Zeitgeber und Eingaben zwischen zwei Bildern. */
	current(): R | undefined;
	set(next: R | undefined): void;
	/** Ändert die laufende Runde; läuft keine, geschieht nichts. */
	update(change: (now: R) => R): void;
	/** Zeitgeber der Runde; was beim Verlassen noch aussteht, verfällt. */
	readonly timers: Timers;
	/** Bühne und Zustand, wenn jetzt eine Runde beginnen darf. */
	ready(): { readonly stage: Stage; readonly state: PetState } | undefined;
	/** Abbruch ohne Eintrag: Zeitgeber und Runde weg, dann `onStop`. */
	stop(): void;
}

/**
 * Gerüst einer Runde. `active`: Das Spiel geht hier gerade (am Ort, Mochipo kann spielen);
 * wird es falsch, bricht die Runde ohne Eintrag ab. `leads`: Das Spiel stellt Mochipo selbst
 * hin (`Game.led`). `timed`: Die Runde läuft nach der Uhr; geht die App in den Hintergrund,
 * bricht sie ab, statt im Verborgenen verloren zu gehen. `onStop`: was nach einem Abbruch noch
 * zu tun ist.
 */
export function useRound<R>(
	game: Game,
	active: boolean,
	options: {
		readonly leads?: boolean;
		readonly timed?: boolean;
		readonly onStop?: () => void;
	} = {},
): Round<R> {
	const [round, setRound] = useState<R | undefined>(undefined);
	const now = useRef<R | undefined>(undefined);
	const timers = useTimers();
	const { leads = false, timed = false, onStop } = options;

	function set(next: R | undefined) {
		now.current = next;
		if (leads) game.led.value = next !== undefined;
		setRound(() => next);
	}

	function stop() {
		timers.clear();
		set(undefined);
		onStop?.();
	}

	// Ort verlassen, eingeschlafen, krank geworden, Entwicklung: Abbruch ohne Eintrag
	useEffect(() => {
		if (!active && round) stop();
	}, [active, round !== undefined]);
	const running = round !== undefined;
	useEffect(() => {
		if (!timed || !running) return;
		const onHidden = () => {
			if (document.visibilityState === "hidden") stop();
		};
		document.addEventListener("visibilitychange", onHidden);
		return () => document.removeEventListener("visibilitychange", onHidden);
	}, [running]);
	useEffect(
		() => () => {
			if (leads && now.current !== undefined) game.led.value = false;
		},
		[],
	);

	return {
		round,
		current: () => now.current,
		set,
		update(change) {
			if (now.current !== undefined) set(change(now.current));
		},
		timers,
		ready() {
			const stage = game.stage.value;
			const state = game.session.state.value;
			if (!stage || !state || now.current !== undefined || !canPlay(state))
				return undefined;
			return { stage, state };
		},
		stop,
	};
}
