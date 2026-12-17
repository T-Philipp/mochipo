/**
 * Ein Leben am echten Spielkern für die Werkbank (M1.12). Hält Tier, Log und Snapshot
 * nur in der geöffneten Seite; gespeichert wird erst ab M2.2.
 *
 * So, wie es später auch das Spiel tut: Jede Pflege wird mit Zeitpunkt ins Log
 * geschrieben, dann rechnet `simulate` vom letzten Snapshot bis jetzt. „Jetzt“ ist die
 * Spielzeit der Werkbank-Uhr (`clock.ts`), die schneller laufen und springen kann.
 * Der Abstand zu UTC kommt aus dem Browser, für die jeweilige Spielzeit – im Zeitraffer
 * erlebt Mochipo so auch die Zeitumstellung.
 */
import { batch, signal } from "@preact/signals";
import type { Refusal } from "../core/actions";
import { stageOf } from "../core/forms";
import { stageMinutes } from "../core/lifespan";
import {
	firstSnapshot,
	type SimulationEvent,
	simulate,
} from "../core/simulate";
import type { LogEntry, Pet, PetState, Snapshot } from "../core/types";
import {
	type GameClock,
	gameTime,
	jumpTo,
	type Speed,
	startClock,
	withSpeed,
} from "../ui/game/clock";
import { nextCare } from "./keeper";

const MINUTE = 60_000;
/** Geschwindigkeiten des Zeitraffers in der Werkbank. */
export const SPEEDS = [1, 60, 3600] as const;
/** Schrittweite beim Sprung: Der Pfleger schaut so oft vorbei. */
const JUMP_STEP_MINUTES = 30;
/** Längster Sprung, damit ein Fehler die Seite nicht festhält. */
const JUMP_MAX_MINUTES = 60 * 24 * 60;
/** So viele Handgriffe tut der Pfleger höchstens bei einem Besuch. */
const KEEPER_MAX_ACTIONS = 12;

/** Ein Eintrag ohne Zeitpunkt; den setzt die Werkbank. */
type Draft = LogEntry extends infer E
	? E extends LogEntry
		? Omit<E, "at">
		: never
	: never;

interface Life {
	readonly pet: Pet;
	readonly log: readonly LogEntry[];
	readonly snapshot: Snapshot;
}

/** Der Zustand, wie ihn der Kern zuletzt gerechnet hat. */
export const pet = signal<Pet | undefined>(undefined);
export const current = signal<PetState | undefined>(undefined);
export const clock = signal<GameClock>(startClock(Date.now()));
/** Länge des Logs, zum Anzeigen. */
export const entries = signal(0);
/** Was der Kern zuletzt meldete, neueste zuerst – für die Liste unter der Lupe. */
export const recent = signal<readonly SimulationEvent[]>([]);
const RECENT_MAX = 40;
/** Noch nicht abgeholte Ereignisse für die Szene (`takeEvents`). */
let pending: SimulationEvent[] = [];

let life: Life | undefined;
/** Zuletzt ins Log geschriebener Abstand zu UTC. */
let lastOffset: number | undefined;

/** Spielzeit jetzt. */
export const gameNow = () => gameTime(clock.value, Date.now());

/** Abstand der Ortszeit zu UTC in Minuten, wie ihn der Browser zur Zeit `at` kennt. */
const offsetAt = (at: number) => -new Date(at).getTimezoneOffset();

function append(entry: LogEntry): number {
	if (!life) throw new Error("Kein Leben angelegt");
	life = { ...life, log: [...life.log, entry] };
	return life.log.length - 1;
}

/** Rechnet bis `now`. Liefert, was dabei geschah. */
function run(now: number): readonly SimulationEvent[] {
	if (!life) return [];
	// Zeitumstellung oder Reise: neuer Abstand zu UTC, bevor gerechnet wird.
	const offset = offsetAt(now);
	if (offset !== lastOffset) {
		lastOffset = offset;
		append({ at: now, kind: "utc-offset", minutes: offset });
	}
	const result = simulate(life.pet, life.log, life.snapshot, now);
	if (result.kind !== "ok")
		throw new Error(`Regelversion ${result.rules} ist neuer als die Werkbank`);
	life = { ...life, snapshot: result.snapshot };
	const { events } = result;
	if (events.length > 0) pending = [...pending, ...events].slice(-RECENT_MAX);
	batch(() => {
		current.value = result.state;
		entries.value = life?.log.length ?? 0;
		if (events.length > 0)
			recent.value = [...events]
				.reverse()
				.concat(recent.value)
				.slice(0, RECENT_MAX);
	});
	return events;
}

/** Holt die Ereignisse ab, die seit dem letzten Aufruf dazukamen (für die Szene). */
export function takeEvents(): readonly SimulationEvent[] {
	const taken = pending;
	pending = [];
	return taken;
}

/** Legt ein neues Ei an, jetzt in Spielzeit. */
export function newEgg(): void {
	const now = gameNow();
	const seed = crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
	const created: Pet = {
		schema: 1,
		id: crypto.randomUUID(),
		seed,
		createdAt: now,
		name: null,
	};
	lastOffset = undefined;
	pending = [];
	recent.value = [];
	life = {
		pet: created,
		log: [],
		snapshot: firstSnapshot(created, offsetAt(now)),
	};
	pet.value = created;
	run(now);
}

/** Rechnet bis jetzt. `present`: Der Spieler sieht hin – Quengeln gilt dann als gesehen. */
export function refresh(present: boolean): void {
	run(gameNow());
	const state = current.value;
	if (present && state?.whining && state.whining.seenAt === null)
		if (!state.asleep) write({ kind: "visit" });
}

/** Schreibt einen Eintrag ins Log und rechnet. Liefert den Grund, falls abgelehnt. */
export function write(draft: Draft, at = gameNow()): Refusal | undefined {
	const index = append({ ...draft, at } as LogEntry);
	const events = run(at);
	for (const event of events)
		if (event.kind === "refused" && event.entry === index) return event.reason;
	return undefined;
}

export function setSpeed(speed: Speed): void {
	clock.value = withSpeed(clock.value, speed, Date.now());
}

/** Lässt den Pfleger einmal vorbeischauen: alles Nötige auf einmal, bis es voll ist. */
function keep(at: number): void {
	const state = current.value;
	if (!state || !life) return;
	if (!nextCare(state, life.pet)) return;
	for (let i = 0; i < KEEPER_MAX_ACTIONS; i++) {
		const now = current.value;
		const care = now && nextCare(now, life.pet, true);
		if (!care) return;
		if (write({ ...care, helper: true }, at)) return;
	}
}

/** Gelebte Minuten bis zum Ende der aktuellen Stufe. */
export function minutesLeft(state: PetState): number {
	const stage = stageOf(state.stage);
	const spent = state.livedMinutes - state.stageEnteredAt + state.stageCredit;
	return Math.max(0, stageMinutes(stage, state) - spent);
}

/**
 * Springt bis zur nächsten Stufe (beim Senior: bis zum Abschied). Unterwegs schaut der
 * Pfleger alle halbe Stunde vorbei (`keeper.ts`). Ein fälliger Stufenwechsel wartet,
 * bis Mochipo wach ist – dann springt die Uhr bis zum Morgen.
 */
export function jump(): void {
	const start = current.value;
	if (!start || start.death || start.vacation) return;
	let at = gameNow();
	for (let spent = 0; spent < JUMP_MAX_MINUTES; ) {
		const state = current.value;
		if (!state || state.death || state.stage !== start.stage) break;
		const step = Math.max(1, Math.min(JUMP_STEP_MINUTES, minutesLeft(state)));
		at += step * MINUTE;
		spent += step;
		run(at);
		keep(at);
	}
	clock.value = jumpTo(clock.value, at, Date.now());
}

/** Schaltet die Pause ein oder aus. */
export function toggleVacation(): Refusal | undefined {
	return write({
		kind: current.value?.vacation ? "vacation-end" : "vacation-start",
	});
}
