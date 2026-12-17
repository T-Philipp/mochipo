/**
 * Regie (M2.4): bringt den Zustand des Kerns auf die Bühne und lässt Mochipo auf jede
 * Pflege reagieren. Das Muster stammt aus der Werkbank (`src/spike/Game.tsx`):
 *
 * - erst die Stimmung, dann die Reaktion darüber – und nie zwei Laute zugleich
 * - ein Stimmungswechsel wartet, bis eine laufende Reaktion vorbei ist
 * - Schlüpfen, neue Form und Reifung werden gefeiert, sobald die Figur da ist
 * - seit M2.7 am Vergleich mit dem, was der Spieler zuletzt gesehen hat (`Pet.shown`):
 *   Geschah es bei geschlossener App, spielt der Moment beim nächsten Öffnen
 *
 * Kennt kein DOM; Zeitgeber und Uhr des Browsers kommen über `performance` und
 * `setTimeout`.
 */
import { type ReadonlySignal, signal } from "@preact/signals";
import { isProud } from "../../core/actions";
import { formOf, stageOf } from "../../core/forms";
import { stageDone } from "../../core/lifespan";
import { traitsOf } from "../../core/traits";
import type {
	CareKind,
	DeathCause,
	FormId,
	Pet,
	PetState,
	Shown,
} from "../../core/types";
import type { CharacterName, Reaction, TouchZone } from "../../scene/character";
import {
	AGED,
	characterFor,
	GROWN,
	HATCHED,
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
	/** Figur und Fassung für die Szene; `undefined`, bis der Spielstand da ist. */
	readonly look: ReadonlySignal<Look | undefined>;
	/** Wann das letzte Schlüpfen gespielt wurde (`performance.now()`), für den Fingerzeig danach. */
	readonly hatchedAt: ReadonlySignal<number>;
	/** Zuletzt gespielte Entwicklung, für den Namen der Form (`at`: `performance.now()`). */
	readonly announced: ReadonlySignal<Announcement | undefined>;
	/** Nach dem Abschied: was die Erinnerungskarte zeigt (M2.7 c). */
	readonly memory: ReadonlySignal<Memory | undefined>;
	/** Beendet die Vorführung des Abschieds. */
	endDemo(): void;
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
	/** Spielt einen Moment vor, ohne den Spielstand zu ändern (Zeitraffer, Q8). */
	demo(moment: DemoMoment): void;
	stop(): void;
}

/** Was zwischen dem Gesehenen und dem Jetzt liegt. */
export type Moment = "none" | "hatch" | Change;
/** Neue Form oder Stufe, eine Reifung, das Altwerden. */
export type Change = "evolved" | "matured" | "aged";
export type DemoMoment = "hatch" | "evolve" | "mature" | "age" | "farewell";

export interface Memory {
	readonly form: FormId;
	readonly livedMinutes: number;
	readonly cause: DeathCause;
	/** Eben gesehen: „Neues Ei“ erst nach ein paar Sekunden. */
	readonly fresh: boolean;
	/** Vorführung: Der Knopf beendet sie, statt ein Ei zu legen. */
	readonly demo: boolean;
}

export interface Announcement {
	readonly kind: Change;
	readonly form: FormId;
	readonly at: number;
}

/**
 * Der Moment zwischen dem, was der Spieler zuletzt gesehen hat, und dem Jetzt. Lagen
 * mehrere Stufen dazwischen, spielt einer: von dort nach hier (Q2). Ohne gemerkte Stufe
 * (Einträge von vor M2.7 b) zählen nur Form und Reifungen.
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

/** Aussehen zu Form und Reifungen, mit dem Fortschritt der Stufe (Risse des Eis). */
function lookOf(state: PetState): Look {
	return lookFor(
		state.form,
		state.stage,
		state.growths,
		stageDone(stageOf(state.stage), state),
	);
}

/** Aussehen dessen, was der Spieler zuletzt gesehen hat. Das Ei kurz vor dem Schlüpfen. */
function lookOfShown(shown: Shown, state: PetState): Look {
	const stage = shown.stage ?? formOf(shown.form, state.stage).stage;
	return lookFor(shown.form, stage, shown.growths, 1);
}

/** So lange steht das Ei mit allen Rissen da, bevor es aufspringt (beim Öffnen). */
const BEFORE_BURST_MS = 700;
/** Nach dem Aufspringen: dann blinzelt das Baby und gibt seinen ersten Laut. */
const AFTER_BURST_MS = 350;

const sameLook = (a: Look | undefined, b: Look | undefined) =>
	JSON.stringify(a) === JSON.stringify(b);

export function createDirector(session: Session): Director {
	const look = signal<Look | undefined>(undefined);
	let stage: Stage | undefined;
	let character: CharacterName | undefined;
	let shownMood: MoodName | undefined;
	/** Solange eine Reaktion läuft, wartet ein Stimmungswechsel. */
	let busyUntil = 0;
	/** Ein Moment läuft (Schlüpfen): Bis er vorbei ist, bleibt die Figur, wie sie ist. */
	let playing = false;
	/** Form beim letzten Abgleich: War es eben noch ein Ei, schlüpft es vor den Augen des Spielers. */
	let lastForm: string | undefined;
	let hatchedLive = false;
	const hatchedAt = signal(0);
	const announced = signal<Announcement | undefined>(undefined);
	const memory = signal<Memory | undefined>(undefined);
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

	function show(next: Look) {
		if (!sameLook(look.value, next)) look.value = next;
	}

	/**
	 * Figur und Charakter passend zum Zustand. Weicht er von dem ab, was der Spieler
	 * zuletzt gesehen hat, spielt der Moment dazwischen: Schlüpfen, Entwicklung, Reifung
	 * oder Altwerden. Erst danach gilt das Jetzt als gesehen.
	 */
	function follow(state: PetState, pet: Pet) {
		session.takeEvents();
		const next = characterFor(traitsOf(state));
		if (character !== next) {
			character = next;
			stage?.setCharacter(next);
		}
		if (lastForm === "egg" && state.form !== "egg") hatchedLive = true;
		lastForm = state.form;
		if (playing) return;
		if (state.death) {
			farewell(state, pet);
			return;
		}
		// Ein neues Ei nach dem Abschied
		if (memory.value) {
			memory.value = undefined;
			stage?.restore();
		}
		const now: Shown = {
			form: state.form,
			stage: state.stage,
			growths: state.growths,
		};
		const seen = pet.shown ?? now;
		const moment = momentOf(seen, now);
		if (moment === "none") {
			show(lookOf(state));
			// Auch ohne Moment: die Stufe nachtragen, die ältere Einträge nicht kennen
			if (!pet.shown || moment !== "none" || seen.stage === undefined)
				session.markShown(now);
			return;
		}
		// Bis die Bühne da ist, steht das Gesehene (das Ei mit allen Rissen)
		const from = lookOfShown(seen, state);
		show(from);
		if (!stage) return;
		const seenNow = () => session.markShown(now);
		if (moment === "hatch") {
			const live = hatchedLive;
			hatchedLive = false;
			void hatch(stage, lookOf(state), live, seenNow);
		} else void change(stage, from, lookOf(state), moment, state.form, seenNow);
	}

	/**
	 * Abschied (M2.7 c): Mochipo schläft ein, wird hell und steigt als Licht auf; danach die
	 * Erinnerungskarte. War er schon zu sehen (`shown.gone`), gleich die Karte.
	 */
	function farewell(state: PetState, pet: Pet) {
		show(lookOf(state));
		const death = state.death;
		if (!death || !stage || memory.value) return;
		const card = (fresh: boolean): Memory => ({
			form: state.form,
			livedMinutes: state.livedMinutes,
			cause: death.cause,
			fresh,
			demo: false,
		});
		if (pet.shown?.gone) {
			void stage.fadeAway(false);
			memory.value = card(false);
			return;
		}
		const on = stage;
		const last = lookOf(state);
		playing = true;
		// Erst muss die Figur zu sehen sein, dann schläft sie ein und wird zum Licht
		void on
			.prepare([last.figure])
			.catch((error: unknown) => console.error(error))
			.then(() => {
				on.setLook(last);
				on.setMood("asleep", true);
				return on.fadeAway(true);
			})
			.then(() => {
				playing = false;
				if (stage !== on) return;
				session.markShown({
					form: state.form,
					stage: state.stage,
					growths: state.growths,
					gone: true,
				});
				memory.value = card(true);
			});
	}

	/**
	 * Entwicklung (M2.7 b): Mochipo hellt zur Silhouette auf, die Form wechselt auf dem
	 * hellsten Punkt, dann Freudenhüpfer und der Name der Form. Reifung und Altwerden in
	 * der kurzen Fassung. Ohne `onSwap` ist es eine Vorführung.
	 */
	async function change(
		on: Stage,
		from: Look,
		to: Look,
		kind: Change,
		form: FormId,
		onSwap?: () => void,
	) {
		playing = true;
		try {
			await on.prepare([...new Set([from.figure, to.figure])]);
		} catch (error) {
			console.error(error);
		}
		if (stage !== on) {
			playing = false;
			return;
		}
		look.value = from;
		on.setLook(from);
		await on.transform(() => {
			look.value = to;
			on.setLook(to);
			onSwap?.();
		}, kind !== "evolved");
		const demo = onSwap === undefined;
		const reaction = kind === "aged" ? AGED : GROWN;
		// Eine Vorführung hält die Figur, bis die Freude vorbei ist; dann zeigt sie, was ist
		playing = demo && stage === on;
		if (playing)
			later(() => {
				playing = false;
				sync();
			}, reaction.seconds * 1000);
		if (stage !== on) return;
		announced.value = { kind, form, at: performance.now() };
		const current = session.state.value;
		const pet = session.pet.value;
		if (current && pet) {
			shownMood = moodFor(current, pet);
			on.setMood(shownMood, true);
		}
		react(reaction);
	}

	/** Schlüpfen (M2.7): Das Ei springt auf, das Baby blinzelt und gibt seinen ersten Laut. */
	async function hatch(
		on: Stage,
		baby: Look,
		live: boolean,
		onBurst?: () => void,
	) {
		playing = true;
		try {
			await on.prepare(["egg", baby.figure]);
		} catch (error) {
			console.error(error);
		}
		if (stage !== on) {
			playing = false;
			return;
		}
		// Schlüpft es vor den Augen des Spielers, springt es gleich auf; sonst erst ein Blick aufs Ei
		const now = live && on.showing() === "egg";
		const egg = lookFor("egg", "egg", [], 1);
		look.value = egg;
		on.setLook(egg);
		later(
			() => {
				if (stage !== on) {
					playing = false;
					return;
				}
				on.burst();
				look.value = baby;
				on.setLook(baby);
				onBurst?.();
				later(() => {
					// Eine Vorführung hält die Figur, bis die Freude vorbei ist; dann zeigt sie, was ist
					const demo = onBurst === undefined;
					playing = demo;
					if (demo)
						later(() => {
							playing = false;
							sync();
						}, HATCHED.seconds * 1000);
					hatchedAt.value = performance.now();
					const current = session.state.value;
					const pet = session.pet.value;
					if (!current || !pet) return;
					shownMood = moodFor(current, pet);
					on.setMood(shownMood, true);
					react(HATCHED);
				}, AFTER_BURST_MS);
			},
			now ? 0 : BEFORE_BURST_MS,
		);
	}

	/**
	 * `quiet`: ohne Stimmungslaut, weil gleich eine Reaktion mit eigenem Laut folgt.
	 * `now`: auch während einer laufenden Reaktion (bei einer neuen Aktion).
	 */
	function sync(quiet = false, now = false) {
		const state = session.state.value;
		const pet = session.pet.value;
		if (!state || !pet) return;
		follow(state, pet);
		if (!stage || playing) return;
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
		hatchedAt,
		announced,
		memory,
		endDemo() {
			if (!memory.value?.demo) return;
			memory.value = undefined;
			stage?.restore();
			playing = false;
			shownMood = undefined;
			sync();
		},
		setStage(next) {
			stage = next;
			if (!next) return;
			shownMood = undefined;
			if (character) next.setCharacter(character);
			sync();
		},
		sync: () => sync(),
		perform,
		demo(moment) {
			if (!stage || playing) return;
			const state = session.state.value;
			// Vorführung (Q8): ohne Folgen für den Spielstand
			if (moment === "hatch") {
				// Im Ei schlüpft ein Baby
				const target =
					state && state.stage !== "egg" && !state.death
						? lookOf(state)
						: lookFor("baby", "baby");
				void hatch(stage, target, false);
				return;
			}
			if (moment === "farewell") {
				if (!state || state.death) return;
				const on = stage;
				playing = true;
				on.setMood("asleep", true);
				void on.fadeAway(true).then(() => {
					if (stage !== on) {
						playing = false;
						return;
					}
					memory.value = {
						form: state.form,
						livedMinutes: state.livedMinutes,
						cause: "old-age",
						fresh: true,
						demo: true,
					};
				});
				return;
			}
			if (moment === "evolve") {
				const form = "child-lively";
				void change(
					stage,
					lookFor("baby", "baby"),
					lookFor(form, "child"),
					"evolved",
					form,
				);
				return;
			}
			// Reifung und Altwerden an der eigenen Erwachsenenform, sonst an der ausgeglichenen
			const form =
				state && (state.stage === "adult" || state.stage === "senior")
					? state.form
					: "adult-balanced";
			if (moment === "mature")
				void change(
					stage,
					lookFor(form, "adult"),
					lookFor(form, "adult", ["bloom"]),
					"matured",
					form,
				);
			else
				void change(
					stage,
					lookFor(form, "adult", ["bloom"]),
					lookFor(form, "senior", ["bloom"]),
					"aged",
					form,
				);
		},
		stroke(zone) {
			if (playing) return false;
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
