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
 * nichts. Abgelehnte Einträge meldet `simulate` als Ereignis (`events`). In der Pause springt die Uhr bis zu ihrem Ende, statt jede Minute zu takten.
 *
 * Ist der Snapshot neuer als diese Regeln (eine alte App aus dem Cache trifft auf
 * Daten einer neueren), rechnet `simulate` nicht, sondern meldet `needs-update`: Die
 * Oberfläche lädt dann die neue Version. Ein älterer Snapshot wird ergänzt (`migrate`).
 */
import { type ActionResult, applyAction, type Refusal } from "./actions";
import { BALANCE, type Balance, RULES_VERSION } from "./balance";
import { CATALOG } from "./forms";
import { initialState } from "./state";
import { inbornOf } from "./temperament";
import { tick } from "./tick";
import type { Catalog, LogEntry, Pet, PetState, Snapshot } from "./types";
import { endVacation, startVacation } from "./vacation";
import { noticeWhining } from "./whining";

const MS_PER_MINUTE = 60_000;

/** Größter Abstand zu UTC, den es auf der Erde gibt, in Minuten (−12 bis +14 Stunden). */
const OFFSET_RANGE = { min: -12 * 60, max: 14 * 60 } as const;

/**
 * Was beim Nachrechnen geschah, in zeitlicher Reihenfolge – nur seit dem Snapshot,
 * mit dem gerechnet wurde.
 *
 * Bisher nur abgelehnte Einträge (vorgezogen aus M1.10, mit Philipp am 2026-12-16
 * abgestimmt): Die Szene zeigt daran, dass Mochipo etwa satt ist oder schläft. Die
 * übrigen Ereignisse für „Während du weg warst“ und die besonderen Momente folgen in M1.10.
 */
export type SimulationEvent = {
	readonly kind: "refused";
	/** Uhr-Minute, in der der Eintrag wirkte. */
	readonly minute: number;
	/** Stelle des Eintrags im Log. */
	readonly entry: number;
	readonly action: LogEntry["kind"];
	readonly reason: Refusal;
};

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

/**
 * Ergänzt Felder, die ein älterer Zustand noch nicht kannte, mit den Werten eines
 * frischen Eis; das Temperament kommt aus dem Startwert des Tiers. Was da ist, bleibt.
 */
export function migrate(
	state: PetState,
	pet: Pick<Pet, "seed">,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): PetState {
	// Ein älterer Zustand kann Felder vermissen, die der Typ verlangt.
	const old = state as Partial<PetState>;
	const fresh = initialState(old.utcOffsetMinutes ?? 0, null, catalog, balance);
	return {
		...fresh,
		...state,
		temperament: old.temperament ?? inbornOf(pet.seed, balance).temperament,
		timers: { ...fresh.timers, ...old.timers },
		style: { ...fresh.style, ...old.style },
	};
}

/** Rechnet bis zur genannten Uhr-Minute; nie zurück. */
function advance(
	state: PetState,
	to: number,
	pet: Who,
	catalog: Catalog,
	balance: Balance,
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
		current = tick(current, pet, catalog, balance);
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
			return { ok: true, state: noticeWhining(state) };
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
	let state = migrate(snapshot.state, pet, catalog, balance);
	const until = clockMinute(pet, now);
	let applied = snapshot.appliedEntries;
	const events: SimulationEvent[] = [];

	for (const entry of log.slice(applied)) {
		const minute = clockMinute(pet, entry.at);
		// Ein Eintrag aus der Zukunft wartet, und mit ihm alle, die folgen.
		if (minute > until) break;
		// Ein Eintrag aus der Vergangenheit wirkt jetzt.
		state = advance(state, minute, pet, catalog, balance);
		const result = enter(state, entry, pet, catalog, balance);
		if (result.ok) state = result.state;
		else
			events.push({
				kind: "refused",
				minute: state.minute,
				entry: applied,
				action: entry.kind,
				reason: result.reason,
			});
		applied++;
	}
	state = advance(state, until, pet, catalog, balance);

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
