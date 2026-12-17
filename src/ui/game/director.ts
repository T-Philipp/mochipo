/**
 * Regie (M2.4): bringt den Zustand des Kerns auf die Bühne und lässt Mochipo auf jede
 * Pflege reagieren. Das Muster stammt aus der Werkbank (`src/spike/Game.tsx`):
 *
 * - erst die Stimmung, dann die Reaktion darüber – und nie zwei Laute zugleich
 * - ein Stimmungswechsel wartet, bis eine laufende Reaktion vorbei ist
 * - Schlüpfen, neue Form und Reifung werden gefeiert, sobald die Figur da ist
 *
 * Kennt kein DOM; Zeitgeber und Uhr des Browsers kommen über `performance` und
 * `setTimeout`.
 */
import { type ReadonlySignal, signal } from "@preact/signals";
import { isProud } from "../../core/actions";
import type { SimulationEvent } from "../../core/events";
import { traitsOf } from "../../core/traits";
import type { CareKind, PetState } from "../../core/types";
import type { CharacterName, Reaction, TouchZone } from "../../scene/character";
import {
	characterFor,
	GROWN,
	moodFor,
	type Outcome,
	outcomeOf,
	REACTIONS,
	speaks,
} from "../../scene/expression";
import { type Look, lookFor } from "../../scene/looks";
import type { MoodName } from "../../scene/moods";
import type { Stage } from "../../scene/stage";
import type { Session } from "./session";

export interface Director {
	/** Figur und Fassung für die Szene; `undefined` beim Ei. */
	readonly look: ReadonlySignal<Look | undefined>;
	/** Die Bühne ist da (oder weg, `undefined`). */
	setStage(stage: Stage | undefined): void;
	/** Bringt Figur, Charakter und Stimmung auf den Stand des Kerns. */
	sync(): void;
	/**
	 * Pflege: ins Log schreiben, rechnen, Mochipo reagieren lassen. Liefert das Ergebnis
	 * und wie lange die Reaktion dauert (Sekunden).
	 */
	perform(
		care: CareKind,
		result?: "won" | "lost",
	): { readonly outcome: Outcome; readonly seconds: number };
	/** Antippen von Mochipo. Im stolzen Moment ist das Loben. */
	stroke(zone: TouchZone): boolean;
	/** Eine kurze Reaktion ohne Pflege (Ball im Zimmer). */
	react(reaction: Reaction): void;
	stop(): void;
}

/** Besondere Momente, die die Szene feiert – gemeldet vom Kern (M1.10). */
const isMoment = (event: SimulationEvent) =>
	event.kind === "hatched" ||
	event.kind === "evolved" ||
	event.kind === "matured";

const sameLook = (a: Look | undefined, b: Look | undefined) =>
	JSON.stringify(a) === JSON.stringify(b);

export function createDirector(session: Session): Director {
	const look = signal<Look | undefined>(undefined);
	let stage: Stage | undefined;
	let character: CharacterName | undefined;
	let shownMood: MoodName | undefined;
	/** Solange eine Reaktion läuft, wartet ein Stimmungswechsel. */
	let busyUntil = 0;
	let grownPending = false;
	const timers = new Set<number>();

	function later(action: () => void, milliseconds: number) {
		const id = window.setTimeout(() => {
			timers.delete(id);
			action();
		}, milliseconds);
		timers.add(id);
	}

	function react(reaction: Reaction) {
		busyUntil = performance.now() + reaction.seconds * 1000;
		stage?.react(reaction);
	}

	/** Figur und Charakter passend zum Zustand; ein besonderer Moment wird vorgemerkt. */
	function follow(state: PetState) {
		const shown = lookFor(state.form, state.stage, state.growths);
		if (!sameLook(look.value, shown)) look.value = shown;
		const next = characterFor(traitsOf(state));
		if (character !== next) {
			character = next;
			stage?.setCharacter(next);
		}
		if (session.takeEvents().some(isMoment) && !state.death)
			grownPending = true;
	}

	/**
	 * `quiet`: ohne Stimmungslaut, weil gleich eine Reaktion mit eigenem Laut folgt.
	 * `now`: auch während einer laufenden Reaktion (bei einer neuen Aktion).
	 */
	function sync(quiet = false, now = false) {
		const state = session.state.value;
		const pet = session.pet.value;
		if (!state || !pet) return;
		follow(state);
		if (!stage) return;
		if (grownPending) {
			grownPending = false;
			shownMood = moodFor(state, pet);
			stage.setMood(shownMood, true);
			react(GROWN);
			return;
		}
		const next = moodFor(state, pet);
		if (next === shownMood) return;
		const wait = busyUntil - performance.now();
		if (!now && wait > 0) {
			later(() => sync(), wait + 50);
			return;
		}
		shownMood = next;
		stage.setMood(next, quiet);
	}

	function perform(care: CareKind, result?: "won" | "lost") {
		const refused =
			care === "play"
				? session.write({ kind: care, result: result ?? "won" })
				: session.write({ kind: care } as { kind: Exclude<CareKind, "play"> });
		const outcome = outcomeOf(care, refused !== undefined, result);
		const reaction = REACTIONS[outcome];
		// Erst die Stimmung, dann die Reaktion darüber – und nie zwei Laute zugleich
		sync(speaks(reaction), true);
		if (reaction) react(reaction);
		return { outcome, seconds: reaction?.seconds ?? 0 };
	}

	return {
		look,
		setStage(next) {
			stage = next;
			if (!next) return;
			shownMood = undefined;
			if (character) next.setCharacter(character);
			sync();
		},
		sync: () => sync(),
		perform,
		stroke(zone) {
			const state = session.state.value;
			// Stolzer Moment: Streicheln ist Loben (Philipp, 2026-12-17, I1)
			if (state && isProud(state) && !state.asleep) {
				perform("praise");
				return false;
			}
			const refused = session.write({ kind: "stroke" });
			sync();
			// Am Bauch und an der Seite reagiert Mochipo auch, wenn es nicht als Streicheln zählt
			return refused === undefined || zone !== "head";
		},
		react,
		stop() {
			for (const id of timers) window.clearTimeout(id);
			timers.clear();
		},
	};
}
