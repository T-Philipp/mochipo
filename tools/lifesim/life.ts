/**
 * Ein Leben im Lebenslauf-Simulator: ein Bot besucht Mochipo nach seinem
 * Profil, schreibt Pflege ins Log und lässt den echten Kern rechnen (`simulate`), so wie
 * es das Spiel tut (`src/ui/game/session.ts`). Ausgewertet wird über die Ereignisse des
 * Kerns.
 */
import { BALANCE, DAY, HOUR } from "../../src/core/balance";
import type { SimulationEvent } from "../../src/core/events";
import { hasNeeds, stageOf } from "../../src/core/forms";
import { CARE_MISTAKE_KINDS } from "../../src/core/mistakes";
import { hashText } from "../../src/core/random";
import { firstSnapshot, simulate } from "../../src/core/simulate";
import { MS_PER_MINUTE } from "../../src/core/time";
import type {
	CareKind,
	CareMistakeKind,
	DeathCause,
	FormId,
	LessonKind,
	LogEntry,
	Pet,
	PetState,
	Snapshot,
	StageId,
} from "../../src/core/types";
import { weightBand, weightPercent } from "../../src/core/weight";
import { newMemory, nextAction } from "./bot";
import { dice, type Profile, tasteOf, visits } from "./profiles";

const MS_PER_SECOND = 1000;
const MS_PER_DAY = DAY * MS_PER_MINUTE;
/** Abstand zu UTC der simulierten Spieler (Winterzeit in Deutschland). */
const UTC_OFFSET = HOUR;
/** Montag, 4. Januar 2027, 0 Uhr Ortszeit: Tag 0 der Besuche. */
const MONDAY = Date.UTC(2027, 0, 4) - UTC_OFFSET * MS_PER_MINUTE;
/** Zwischen zwei Handgriffen vergehen so viele Sekunden – auch nach einem Spiel. */
export const ACTION_SECONDS = 10;
/** Nach dem letzten Handgriff bleibt der Bot noch so lange (das Häufchen nach dem Essen). */
export const STAY_MINUTES = 3;
/** Höchstens so viele Handgriffe je Besuch, damit ein Fehler nicht endlos läuft. */
const MAX_STEPS = 80;
/** Lebt Mochipo nach so vielen Tagen noch, endet die Rechnung. */
const MAX_DAYS = 200;

/** Handgriffe, die als „etwas zu tun“ zählen. Streicheln geht immer und zählt nicht. */
const USEFUL: ReadonlySet<CareKind> = new Set([
	"meal",
	"snack",
	"play",
	"clean",
	"wash",
	"medicine",
	"light-off",
	"praise",
	"scold",
	"give-in",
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
	/** Summe des Gewichts beim Ankommen, in Prozent vom Normalgewicht. */
	weightPercent: number;
	/** Wache Besuche, bei denen Mochipo beim Ankommen rundlich oder leicht war. */
	round: number;
	light: number;
}

/** Ein Zähler, in dem noch kein Besuch steht. */
export const noVisits = (): StageVisits => ({
	visits: 0,
	useful: 0,
	empty: 0,
	busyMinutes: 0,
	weightPercent: 0,
	round: 0,
	light: 0,
});

export interface LifeResult {
	readonly profile: string;
	readonly seed: number;
	/** Ursache des Todes; `null`, wenn Mochipo am Ende der Rechnung noch lebt. */
	readonly died: DeathCause | null;
	/** Gelebte Tage (ohne Pause) und Kalendertage. */
	readonly livedDays: number;
	readonly calendarDays: number;
	readonly adultForm: FormId | null;
	/** Alle Formen, die Mochipo hatte, vom Schlüpfen an, jede einmal. */
	readonly forms: readonly FormId[];
	/** Das Spiel nennt die Begabung als Grund der Erwachsenenform. */
	readonly byGift: boolean;
	readonly bloom: boolean;
	readonly mistakes: Readonly<Record<CareMistakeKind, number>>;
	readonly sick: number;
	readonly visits: Readonly<Partial<Record<StageId, StageVisits>>>;
	/** Besuche nach dem Schlüpfen, bei denen Mochipo schlief; sie fehlen in `visits`. */
	readonly asleepVisits: number;
	/** Abgelehnte Einträge des Bots nach Grund; sollte leer sein, sonst irrt der Bot. */
	readonly refused: Readonly<Record<string, number>>;
	readonly upbringing: Upbringing;
}

/**
 * Gelebte Tage, an denen die Erziehung gemessen wird: beim ersten Besuch ab diesem Tag.
 * Sie folgen den Stufendauern in `balance.ts`: Kind ab Tag 1, Jugend ab Tag 4, erwachsen
 * ab Tag 11.
 */
export const UPBRINGING_DAYS = [2, 5, 8, 11, 20] as const;

/** Woher die Erziehung kam: die Faktoren, das Loben und das Nachgeben. */
export type UpbringingSource = LessonKind | "praise" | "give-in";
export const UPBRINGING_SOURCES: readonly UpbringingSource[] = [
	"no",
	"praise",
	"bedtime",
	"trick",
	"comfort",
	"meal",
	"give-in",
];

/** Erziehung im Lauf eines Lebens, gemessen beim Ankommen. */
interface Upbringing {
	/** Angeboren, beim Anlegen des Eis. */
	readonly start: number;
	/** Je Tag aus `UPBRINGING_DAYS`; fehlt, wenn Mochipo den Tag nicht erlebt. */
	readonly byDay: Readonly<Partial<Record<number, number>>>;
	/** Beim letzten Besuch in der Jugend, also kurz vor dem Wechsel zum Erwachsenen. */
	readonly teenEnd: number | null;
	/** Gelebte Tage bis zum ersten Besuch mit voller Erziehung; `null`: nie. */
	readonly fullDay: number | null;
	/** Wie oft jeder Faktor zählte. */
	readonly sources: Readonly<Record<UpbringingSource, number>>;
}

/** Was die Ereignisse eines Lebens ergeben. */
interface EventTally {
	readonly adultForm: FormId | null;
	readonly forms: readonly FormId[];
	readonly bloom: boolean;
	readonly mistakes: Readonly<Record<CareMistakeKind, number>>;
	readonly sick: number;
}

/** Wertet die Ereignisse des Kerns aus: Pflegefehler nach Art, Krankheiten, Formen. */
export function tally(events: readonly SimulationEvent[]): EventTally {
	const mistakes = Object.fromEntries(
		CARE_MISTAKE_KINDS.map((kind) => [kind, 0]),
	) as Record<CareMistakeKind, number>;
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
	return { adultForm, forms, bloom, mistakes, sick };
}

/** Eine Primzahl: Sie streut die Startwerte der Tiere über die Würfel der Bots. */
const SEED_SPREAD = 7919;

/**
 * Startwert für den Würfel eines Bots: eigener je Profil und Startwert des Tiers. Die ID
 * des Profils geht als Zahl ein, damit jedes Profil für sich würfelt, auch bei gleich
 * langen IDs.
 */
export const diceSeed = (profile: Pick<Profile, "id">, seed: number) =>
	(Math.imul(seed, SEED_SPREAD) + hashText(profile.id)) >>> 0;

/**
 * Spielt ein Leben. `inspect` bekommt Tier und Log, wie sie am Ende stehen – für Tests,
 * die nachsehen, was der Bot wirklich geschrieben hat. `days`: Wer nur den Anfang braucht,
 * hört früher auf.
 */
export function live(
	profile: Profile,
	seed: number,
	inspect?: (trace: { pet: Pet; log: readonly LogEntry[] }) => void,
	days = MAX_DAYS,
): LifeResult {
	const roll = dice(diceSeed(profile, seed));
	const taste = tasteOf(profile, roll);
	const schedule = visits(profile, roll);
	const first = schedule.next().value;
	if (!first) throw new Error("Profil ohne Besuche");
	const visitAt = (day: number, time: number) =>
		MONDAY + day * MS_PER_DAY + time * MS_PER_MINUTE;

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
	const start = state.discipline;
	const byDay: Partial<Record<number, number>> = {};
	let teenEnd: number | null = null;
	let fullDay: number | null = null;
	const sources = Object.fromEntries(
		UPBRINGING_SOURCES.map((source) => [source, 0]),
	) as Record<UpbringingSource, number>;
	const stageVisits: Partial<Record<StageId, StageVisits>> = {};
	let asleepVisits = 0;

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
		const before = state;
		for (const event of step(entry.at))
			if (event.kind === "refused" && event.entry === index) {
				const key = `${event.action}: ${event.reason}`;
				refused[key] = (refused[key] ?? 0) + 1;
				return false;
			}
		if (state.lesson && state.lesson !== before.lesson)
			sources[state.lesson.kind]++;
		// Nur das Loben selbst: Das Ende einer Pause verschiebt `lastPraiseAt` auch
		if (entry.kind === "praise" && state.lastPraiseAt !== before.lastPraiseAt)
			sources.praise++;
		if (entry.kind === "give-in") sources["give-in"]++;
		return true;
	};

	let now = pet.createdAt;
	const end = pet.createdAt + days * MS_PER_DAY;
	for (let visit = first; ; ) {
		now = Math.max(visitAt(visit.day, visit.time), now + MS_PER_MINUTE);
		if (now > end) break;
		step(now);
		if (state.death) break;

		const lived = state.livedMinutes / DAY;
		for (const day of UPBRINGING_DAYS)
			if (byDay[day] === undefined && lived >= day)
				byDay[day] = state.discipline;
		write({ at: now, kind: "visit" });
		if (visit.pause === "end") write({ at: now, kind: "vacation-end" });
		const stage = state.stage;
		// Gezählt wird nach dem Schlüpfen und außerhalb der Pause
		const counts = hasNeeds(stageOf(stage)) && !state.vacation;
		const awake = counts && !state.asleep;
		const weighed = { percent: weightPercent(state), band: weightBand(state) };
		if (counts && state.asleep) asleepVisits++;
		const memory = newMemory();
		let useful = 0;
		const arrived = now;
		let busyUntil = now;
		let leaveAt = now + STAY_MINUTES * MS_PER_MINUTE;
		now += ACTION_SECONDS * MS_PER_SECOND;
		for (let n = 0; n < MAX_STEPS && !state.death; n++) {
			const action = nextAction(state, pet, profile, memory, roll, taste);
			if (action) {
				if (write({ ...action, at: now }) && USEFUL.has(action.kind)) {
					useful++;
					busyUntil = now;
				}
				leaveAt = now + STAY_MINUTES * MS_PER_MINUTE;
				now += ACTION_SECONDS * MS_PER_SECOND;
				continue;
			}
			// Nichts zu tun: noch kurz bleiben, ob etwas kommt
			now += MS_PER_MINUTE;
			if (now > leaveAt) break;
			step(now);
		}
		if (visit.pause === "start") write({ at: now, kind: "vacation-start" });
		if (state.stage === "teen") teenEnd = state.discipline;
		if (fullDay === null && state.discipline >= BALANCE.discipline.max)
			fullDay = state.livedMinutes / DAY;
		if (awake) {
			const tally = stageVisits[stage] ?? noVisits();
			stageVisits[stage] = tally;
			tally.visits++;
			tally.useful += useful;
			tally.busyMinutes += (busyUntil - arrived) / MS_PER_MINUTE;
			if (useful === 0) tally.empty++;
			tally.weightPercent += weighed.percent;
			if (weighed.band === "round") tally.round++;
			if (weighed.band === "light") tally.light++;
		}

		const next = schedule.next().value;
		if (!next || state.death) break;
		visit = next;
	}

	inspect?.({ pet, log });
	return {
		profile: profile.id,
		seed,
		died: state.death?.cause ?? null,
		livedDays: state.livedMinutes / DAY,
		calendarDays: (state.death?.minute ?? state.minute) / DAY,
		...tally(events),
		byGift: state.formGift !== null,
		visits: stageVisits,
		asleepVisits,
		refused,
		upbringing: { start, byDay, teenEnd, fullDay, sources },
	};
}
