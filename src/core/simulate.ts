/**
 * Simulation mit Snapshots (M1.9): rechnet vom letzten Snapshot bis jetzt und spielt
 * dabei die neuen Log-Einträge der Reihe nach ein. Reine Funktion.
 *
 * Der Snapshot ist die Wahrheit: Das Log wird nie über ihn hinaus neu gerechnet. Er
 * merkt sich, wie viele Einträge schon eingerechnet sind (`appliedEntries`). Das Log
 * wird darum nur angehängt – nie umsortiert, gekürzt oder ersetzt, auch nicht beim
 * Export und Import.
 *
 * Zeit: Uhr-Minute m eines Tiers reicht von `createdAt + m` bis vor `createdAt + m + 1`
 * Minuten. Ein Eintrag wirkt in der Uhr-Minute seines Zeitpunkts, nachdem bis dorthin
 * getaktet ist. Einträge in derselben Minute wirken in der Reihenfolge des Logs.
 *
 * Regeln für Uhren, die nicht stimmen (Platzhalter, mit Philipp am 2026-12-16 abgestimmt):
 * - Ein Eintrag mit einem Zeitpunkt vor dem bisher Gerechneten wirkt „jetzt“, in der
 *   Minute, in der der Zustand steht, statt verloren zu gehen.
 * - Liegt `now` vor dem bisher Gerechneten (Uhr zurückgestellt), wartet die Simulation:
 *   Es wird nichts zurückgerechnet und nicht weitergetaktet.
 * - Ein Eintrag mit einem Zeitpunkt nach `now` wartet samt allen, die ihm im Log folgen,
 *   bis `now` ihn erreicht.
 *
 * Nach dem Tod läuft nur die Uhr; neue Einträge gelten als eingerechnet und bewirken
 * nichts. In der Pause springt die Uhr bis zu ihrem Ende, statt jede Minute zu takten.
 *
 * Was dabei geschah, liefert `simulate` als Ereignisse (`events.ts`): abgelehnte
 * Einträge, besondere Momente, Häufchen, Hunger, Krankheit und mehr – nur seit dem
 * Snapshot, in zeitlicher Reihenfolge. `predict` rechnet ohne neue Einträge voraus.
 *
 * Ist der Snapshot neuer als diese Regeln (eine alte App aus dem Cache trifft auf
 * Daten einer neueren), rechnet `simulate` nicht, sondern meldet `needs-update`: Die
 * Oberfläche lädt dann die neue Version. Ein älterer Snapshot wird ergänzt (`migrate`).
 */
import { type ActionResult, applyAction } from "./actions";
import { BALANCE, type Balance, HOUR, RULES_VERSION } from "./balance";
import { eventsBetween, type SimulationEvent } from "./events";
import { activityOf, CATALOG, TRAIT_IDS } from "./forms";
import { initialState, NO_TALLY } from "./state";
import { inbornOf } from "./temperament";
import { tick } from "./tick";
import { MS_PER_MINUTE } from "./time";
import type { Catalog, LogEntry, Pet, PetState, Snapshot } from "./types";
import { endVacation, startVacation } from "./vacation";
import { normalWeightOf } from "./weight";
import { arrive, noticeWhining } from "./whining";

/** Größter Abstand zu UTC, den es auf der Erde gibt, in Minuten (−12 bis +14 Stunden). */
const OFFSET_RANGE = { min: -12 * HOUR, max: 14 * HOUR } as const;

export type { SimulationEvent } from "./events";

export type SimulationResult =
	| {
			readonly kind: "ok";
			readonly state: PetState;
			readonly snapshot: Snapshot;
			readonly events: readonly SimulationEvent[];
	  }
	/** Der Snapshot stammt von neueren Regeln: Die Oberfläche lädt die neue Version. */
	| { readonly kind: "needs-update"; readonly rules: number };

type Who = Pick<Pet, "createdAt" | "seed">;

/** Uhr-Minute des Tiers, in die ein Zeitpunkt (Unix-Zeit in ms) fällt. */
export const clockMinute = (pet: Pick<Pet, "createdAt">, at: number): number =>
	Math.floor((at - pet.createdAt) / MS_PER_MINUTE);

/** Der erste Snapshot eines frisch gelegten Eis. */
export function firstSnapshot(
	pet: Pick<Pet, "id" | "seed">,
	utcOffsetMinutes: number,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): Snapshot {
	return {
		schema: 1,
		rules: RULES_VERSION,
		petId: pet.id,
		state: initialState(utcOffsetMinutes, pet.seed, catalog, balance),
		appliedEntries: 0,
	};
}

/** Ab dieser Regelversion hat das Gewicht einen Stoffwechsel (M2.18). */
const WEIGHT_WITH_METABOLISM = 9;
/** Ab dieser Regelversion zählen Vorlieben statt Mengen (M3.13). */
const LIKES = 10;

/**
 * Vorlieben aus den Zählern von früher (M3.13, AX8): Ein Spiel zahlte auf „verspielt“ ein,
 * das heute flink und neugierig heißt; Streicheln auf verschmust, Kuchen auf Genießer.
 * Das angeborene Temperament wandert mit.
 */
function likesFromStyle(
	state: PetState,
	catalog: Catalog,
	balance: Balance,
): Pick<PetState, "likes" | "likesAt" | "temperament"> {
	const { plays, strokes, snacks } = state.style;
	// Wie die allgemeinen Beschäftigungen heute einzahlen (Streicheln etwa nur halb)
	const likes: Record<string, number> = {};
	for (const [kind, count] of [
		["play", plays],
		["stroke", strokes],
		["snack", snacks],
	] as const)
		for (const [id, weight] of Object.entries(
			activityOf(kind, undefined, catalog)?.feeds ?? {},
		))
			likes[id] = (likes[id] ?? 0) + count * (weight ?? 0);
	// Das Angeborene: alte Namen auf die neuen, höchstens so stark wie heute gewürfelt
	const old = state.temperament as Readonly<Record<string, number | undefined>>;
	const most = balance.temperament.maxTrait;
	const temperament: Record<string, number> = {};
	const keep = (id: string, value: number | undefined) => {
		if (value !== undefined) temperament[id] = Math.min(most, value);
	};
	for (const [id, value] of Object.entries(old))
		if ((TRAIT_IDS as readonly string[]).includes(id)) keep(id, value);
	keep("nimble", old.playful);
	keep("curious", old.playful);
	keep("gourmet", old.gourmand);
	return { likes, likesAt: state.livedMinutes, temperament };
}

/**
 * Ergänzt Felder, die ein älterer Zustand noch nicht kannte, mit den Werten eines
 * frischen Eis; das Temperament kommt aus dem Startwert des Tiers. Was da ist, bleibt.
 *
 * `rules` ist die Regelversion, mit der der Zustand berechnet wurde. Vor Version 9 sagte
 * das Gewicht nichts über die Pflege (jedes Mochipo wurde rundlich); beim Wechsel gilt
 * einmalig das Normalgewicht der Stufe (M2.18, AT2).
 */
export function migrate(
	state: PetState,
	pet: Pick<Pet, "seed">,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
	rules: number = RULES_VERSION,
): PetState {
	// Ein älterer Zustand kann Felder vermissen, die der Typ verlangt.
	const old = state as Partial<PetState>;
	const fresh = initialState(old.utcOffsetMinutes ?? 0, null, catalog, balance);
	const weight =
		rules < WEIGHT_WITH_METABOLISM && old.stage !== undefined
			? normalWeightOf(old.stage, catalog)
			: (old.weight ?? fresh.weight);
	const completed: PetState = {
		...fresh,
		...state,
		// Seit M3.15 hat Quengeln eine Lage; vorher war es immer grundlos, also naschen
		whining: old.whining
			? { ...old.whining, wants: old.whining.wants ?? "snack" }
			: null,
		weight,
		temperament: old.temperament ?? inbornOf(pet.seed, balance).temperament,
		timers: { ...fresh.timers, ...old.timers },
		style: { ...fresh.style, ...old.style },
		// Zähler je Stufe: Felder, die später dazukamen (etwa `strokes`), mit 0
		tallies: Object.fromEntries(
			Object.entries(old.tallies ?? {}).map(([stage, tally]) => [
				stage,
				{ ...NO_TALLY, ...tally },
			]),
		),
	};
	return rules < LIKES
		? { ...completed, ...likesFromStyle(completed, catalog, balance) }
		: completed;
}

/**
 * Rechnet bis zur genannten Uhr-Minute; nie zurück. Was in den Minuten geschah, hängt
 * es an `events` an. Übersprungene Minuten (tot, Pause) haben keine Ereignisse.
 */
function advance(
	state: PetState,
	to: number,
	pet: Who,
	catalog: Catalog,
	balance: Balance,
	events: SimulationEvent[],
): PetState {
	let current = state;
	while (current.minute < to) {
		// Tot läuft nur die Uhr.
		if (current.death) return { ...current, minute: to };
		// In der Pause auch – bis zu ihrem Ende, das der Takt selbst einläutet.
		if (current.vacation) {
			const ends = current.vacation.since + balance.vacation.maxMinutes;
			const skipTo = Math.min(to, ends - 1);
			if (skipTo > current.minute) current = { ...current, minute: skipTo };
			if (current.minute >= to) return current;
		}
		const next = tick(current, pet, catalog, balance);
		events.push(...eventsBetween(current, next, true, catalog));
		current = next;
	}
	return current;
}

const isUtcOffset = (minutes: unknown): minutes is number =>
	Number.isInteger(minutes) &&
	(minutes as number) >= OFFSET_RANGE.min &&
	(minutes as number) <= OFFSET_RANGE.max;

/**
 * Spielt einen Eintrag in der Minute ein, in der der Zustand steht. Zeitzone und Besuch
 * werden nie abgelehnt; ein unmöglicher Abstand zu UTC wird still übergangen.
 */
function enter(
	state: PetState,
	entry: LogEntry,
	pet: Who,
	catalog: Catalog,
	balance: Balance,
): ActionResult {
	switch (entry.kind) {
		case "utc-offset":
			// Wirkt ab dem nächsten Takt. Nach dem Tod ändert sich nichts mehr.
			return {
				ok: true,
				state:
					isUtcOffset(entry.minutes) && !state.death
						? { ...state, utcOffsetMinutes: entry.minutes }
						: state,
			};
		case "visit":
			// Ein laufendes Quengeln sieht der Spieler jetzt; sonst will es beim Ankommen
			// manchmal naschen (M3.22, BK)
			return {
				ok: true,
				state: arrive(noticeWhining(state), pet, catalog, balance),
			};
		case "vacation-start":
			return startVacation(state);
		case "vacation-end":
			return endVacation(state, pet, catalog);
		default:
			// Pflege; eine unbekannte Art aus einer neueren Version lehnt `applyAction` ab.
			return applyAction(state, entry, pet, catalog, balance);
	}
}

/**
 * Rechnet vom Snapshot bis `now` (Unix-Zeit in ms) und spielt die neuen Einträge des
 * Logs ein. Das Ergebnis ist dasselbe, egal in wie vielen Schritten nachgeholt wird.
 */
export function simulate(
	pet: Pet,
	log: readonly LogEntry[],
	snapshot: Snapshot,
	now: number,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): SimulationResult {
	if (snapshot.schema > 1 || snapshot.rules > RULES_VERSION)
		return { kind: "needs-update", rules: snapshot.rules };
	if (snapshot.petId !== pet.id)
		throw new Error(`Snapshot gehört zu ${snapshot.petId}, nicht zu ${pet.id}`);
	if (!Number.isFinite(now)) throw new Error(`Ungültige Zeit: ${now}`);

	// Immer ergänzen, auch bei gleicher Regelversion: Das kostet fast nichts und fängt
	// Felder ab, die während der Entwicklung dazukamen.
	let state = migrate(snapshot.state, pet, catalog, balance, snapshot.rules);
	const until = clockMinute(pet, now);
	let applied = snapshot.appliedEntries;
	const events: SimulationEvent[] = [];

	for (const entry of log.slice(applied)) {
		const minute = clockMinute(pet, entry.at);
		// Ein Eintrag aus der Zukunft wartet, und mit ihm alle, die folgen.
		if (minute > until) break;
		// Ein Eintrag aus der Vergangenheit wirkt jetzt.
		state = advance(state, minute, pet, catalog, balance, events);
		const result = enter(state, entry, pet, catalog, balance);
		if (result.ok) {
			events.push(...eventsBetween(state, result.state, false, catalog));
			state = result.state;
		} else
			events.push({
				kind: "refused",
				minute: state.minute,
				entry: applied,
				action: entry.kind,
				reason: result.reason,
			});
		// Wer etwas ins Log schreibt, ist da (AE3 a); der Abstand zu UTC zählt nicht
		if (!state.death && entry.kind !== "utc-offset")
			state = {
				...state,
				presentUntil: Math.max(
					state.presentUntil,
					state.minute + balance.presenceMinutes,
				),
			};
		applied++;
	}
	state = advance(state, until, pet, catalog, balance, events);

	return {
		kind: "ok",
		state,
		snapshot: {
			schema: 1,
			rules: RULES_VERSION,
			petId: pet.id,
			state,
			appliedEntries: applied,
		},
		events,
	};
}

/**
 * Vorausschau (M1.10): Was geschieht bis `from + horizon` (ms), wenn niemand etwas tut?
 * Rechnet erst bis `from` wie `simulate`, dann ohne weitere Einträge weiter; Einträge
 * nach `from` bleiben unbeachtet. Grundlage für spätere Push-Nachrichten (M5.2).
 *
 * Liefert den Zustand am Ende und nur die Ereignisse nach `from`. Der Snapshot des
 * Aufrufers bleibt unberührt: Eine Vorausschau ist nie die Wahrheit.
 */
export function predict(
	pet: Pet,
	log: readonly LogEntry[],
	snapshot: Snapshot,
	from: number,
	horizon: number,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
):
	| {
			readonly kind: "ok";
			readonly state: PetState;
			readonly events: readonly SimulationEvent[];
	  }
	| { readonly kind: "needs-update"; readonly rules: number } {
	const now = simulate(pet, log, snapshot, from, catalog, balance);
	if (now.kind !== "ok") return now;
	const ahead = simulate(
		pet,
		[],
		{ ...now.snapshot, appliedEntries: 0 },
		from + Math.max(0, horizon),
		catalog,
		balance,
	);
	if (ahead.kind !== "ok") return ahead;
	return { kind: "ok", state: ahead.state, events: ahead.events };
}
