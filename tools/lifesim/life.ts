/**
 * Ein Leben im Lebenslauf-Simulator (M1.11): ein Bot besucht Mochipo nach seinem
 * Profil, schreibt Pflege ins Log und lässt den echten Kern rechnen (`simulate`), so wie
 * es später das Spiel tut. Ausgewertet wird über die Ereignisse des Kerns.
 */
import { DAY } from "../../src/core/balance";
import {
	firstSnapshot,
	type SimulationEvent,
	simulate,
} from "../../src/core/simulate";
import type {
	CareAction,
	CareMistakeKind,
	DeathCause,
	FormId,
	LogEntry,
	Pet,
	PetState,
	Snapshot,
	StageId,
} from "../../src/core/types";
import { newMemory, nextAction } from "./bot";
import { dice, type Profile, visits } from "./profiles";

const SECOND = 1000;
const MINUTE = 60 * SECOND;
/** Abstand zu UTC der simulierten Spieler (Winterzeit in Deutschland). */
const UTC_OFFSET = 60;
/** Montag, 4. Januar 2027, 0 Uhr Ortszeit: Tag 0 der Besuche. */
const MONDAY = Date.UTC(2027, 0, 4) - UTC_OFFSET * MINUTE;
/** Zwischen zwei Handgriffen vergehen so viele Sekunden. */
const ACTION_SECONDS = 10;
/** Nach dem letzten Handgriff bleibt der Bot noch so lange (das Häufchen nach dem Essen). */
const STAY_MINUTES = 3;
/** Höchstens so viele Handgriffe je Besuch, damit ein Fehler nicht endlos läuft. */
const MAX_STEPS = 60;
/** Lebt Mochipo nach so vielen Tagen noch, endet die Rechnung. */
export const MAX_DAYS = 200;

/** Handgriffe, die als „etwas zu tun“ zählen. Streicheln geht immer und zählt nicht. */
const USEFUL: ReadonlySet<CareAction["kind"]> = new Set([
	"meal",
	"snack",
	"play",
	"clean",
	"medicine",
	"light-off",
	"praise",
	"scold",
]);

export interface StageVisits {
	/** Besuche, bei denen Mochipo wach war. */
	visits: number;
	/** Angenommene Handgriffe aus `USEFUL`. */
	useful: number;
	/** Wache Besuche ohne einen solchen Handgriff. */
	empty: number;
	/** Summe der Minuten vom Ankommen bis zum letzten solchen Handgriff. */
	busyMinutes: number;
}

export interface LifeResult {
	readonly profile: string;
	readonly seed: number;
	/** Ursache des Todes; `null`, wenn Mochipo nach `MAX_DAYS` noch lebt. */
	readonly died: DeathCause | null;
	/** Gelebte Tage (ohne Pause) und Kalendertage. */
	readonly livedDays: number;
	readonly calendarDays: number;
	readonly adultForm: FormId | null;
	/** Alle Formen, die Mochipo hatte, vom Schlüpfen an, jede einmal. */
	readonly forms: readonly FormId[];
	readonly bloom: boolean;
	readonly mistakes: Readonly<Record<CareMistakeKind, number>>;
	readonly sick: number;
	readonly visits: Readonly<Partial<Record<StageId, StageVisits>>>;
	/** Abgelehnte Einträge des Bots nach Grund; sollte leer sein, sonst irrt der Bot. */
	readonly refused: Readonly<Record<string, number>>;
}

export function live(profile: Profile, seed: number): LifeResult {
	const roll = dice(seed * 7919 + profile.id.length * 104_729);
	const schedule = visits(profile, roll);
	const first = schedule.next().value;
	if (!first) throw new Error("Profil ohne Besuche");
	const visitAt = (day: number, time: number) =>
		MONDAY + day * DAY * MINUTE + time * MINUTE;

	const pet: Pet = {
		schema: 1,
		id: `${profile.id}-${seed}`,
		seed,
		createdAt: visitAt(first.day, first.time),
		name: null,
	};
	const log: LogEntry[] = [];
	const events: SimulationEvent[] = [];
	let snapshot: Snapshot = firstSnapshot(pet, UTC_OFFSET);
	let state: PetState = snapshot.state;
	const refused: Record<string, number> = {};
	const stageVisits: Partial<Record<StageId, StageVisits>> = {};

	/** Rechnet bis `at` und sammelt die Ereignisse. */
	const step = (at: number): readonly SimulationEvent[] => {
		const result = simulate(pet, log, snapshot, at);
		if (result.kind !== "ok") throw new Error("Regelversion passt nicht");
		snapshot = result.snapshot;
		state = result.state;
		events.push(...result.events);
		return result.events;
	};
	/** Schreibt einen Eintrag und rechnet; `false`, wenn der Kern ihn ablehnt. */
	const write = (entry: LogEntry): boolean => {
		log.push(entry);
		const index = log.length - 1;
		for (const event of step(entry.at))
			if (event.kind === "refused" && event.entry === index) {
				const key = `${event.action}: ${event.reason}`;
				refused[key] = (refused[key] ?? 0) + 1;
				return false;
			}
		return true;
	};

	let now = pet.createdAt;
	const end = pet.createdAt + MAX_DAYS * DAY * MINUTE;
	for (let visit = first; ; ) {
		now = Math.max(visitAt(visit.day, visit.time), now + MINUTE);
		if (now > end) break;
		step(now);
		if (state.death) break;

		write({ at: now, kind: "visit" });
		if (visit.pause === "end") write({ at: now, kind: "vacation-end" });
		const stage = state.stage;
		const awake = !state.asleep && stage !== "egg" && !state.vacation;
		const memory = newMemory();
		let useful = 0;
		const arrived = now;
		let busyUntil = now;
		let leaveAt = now + STAY_MINUTES * MINUTE;
		now += ACTION_SECONDS * SECOND;
		for (let n = 0; n < MAX_STEPS && !state.death; n++) {
			const action = nextAction(state, pet, profile, memory, roll);
			if (action) {
				if (write({ ...action, at: now }) && USEFUL.has(action.kind)) {
					useful++;
					busyUntil = now;
				}
				leaveAt = now + STAY_MINUTES * MINUTE;
				now += ACTION_SECONDS * SECOND;
				continue;
			}
			// Nichts zu tun: noch kurz bleiben, ob etwas kommt
			now += MINUTE;
			if (now > leaveAt) break;
			step(now);
		}
		if (visit.pause === "start") write({ at: now, kind: "vacation-start" });
		if (awake) {
			const tally = stageVisits[stage] ?? {
				visits: 0,
				useful: 0,
				empty: 0,
				busyMinutes: 0,
			};
			stageVisits[stage] = tally;
			tally.visits++;
			tally.useful += useful;
			tally.busyMinutes += (busyUntil - arrived) / MINUTE;
			if (useful === 0) tally.empty++;
		}

		const next = schedule.next().value;
		if (!next || state.death) break;
		visit = next;
	}

	const mistakes: Record<CareMistakeKind, number> = {
		hunger: 0,
		mood: 0,
		poop: 0,
		light: 0,
	};
	let adultForm: FormId | null = null;
	const forms: FormId[] = [];
	let bloom = false;
	let sick = 0;
	for (const event of events) {
		if (event.kind === "care-mistake") mistakes[event.mistake]++;
		else if (event.kind === "sick") sick++;
		else if (event.kind === "matured" && event.growth === "bloom") bloom = true;
		else if (event.kind === "hatched" || event.kind === "evolved") {
			if (!forms.includes(event.form)) forms.push(event.form);
			if (event.stage === "adult") adultForm = event.form;
		}
	}

	return {
		profile: profile.id,
		seed,
		died: state.death?.cause ?? null,
		livedDays: state.livedMinutes / DAY,
		calendarDays: (state.death?.minute ?? state.minute) / DAY,
		adultForm,
		forms,
		bloom,
		mistakes,
		sick,
		visits: stageVisits,
		refused,
	};
}
