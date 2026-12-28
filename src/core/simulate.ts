/**
 * Simulation mit Snapshots: rechnet vom letzten Snapshot bis jetzt und spielt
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
 * Regeln für Uhren, die nicht stimmen:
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
import { activityOf, CATALOG, stageOf, TRAIT_IDS } from "./forms";
import { strokeCounts } from "./likes";
import { initialState, NO_TALLY } from "./state";
import { giftOf, inbornOf } from "./temperament";
import { tick } from "./tick";
import { MS_PER_MINUTE } from "./time";
import type {
	Born,
	Catalog,
	LogEntry,
	Pet,
	PetState,
	Seeded,
	Snapshot,
	Who,
} from "./types";
import { endVacation, startVacation, vacationEnd } from "./vacation";
import { normalWeightOf } from "./weight";
import { arrive, noticeWhining } from "./whining";

/** Größter Abstand zu UTC, den es auf der Erde gibt, in Minuten (−12 bis +14 Stunden). */
const OFFSET_RANGE = { min: -12 * HOUR, max: 14 * HOUR } as const;

/** Gerechnet: der Zustand und was auf dem Weg dorthin geschah. */
interface Computed {
	readonly kind: "ok";
	readonly state: PetState;
	readonly events: readonly SimulationEvent[];
}

/** Der Snapshot stammt von neueren Regeln: Die Oberfläche lädt die neue Version. */
interface NeedsUpdate {
	readonly kind: "needs-update";
	readonly rules: number;
}

export type SimulationResult =
	(Computed & { readonly snapshot: Snapshot }) | NeedsUpdate;

/** Uhr-Minute des Tiers, in die ein Zeitpunkt (Unix-Zeit in ms) fällt. */
export const clockMinute = (pet: Born, at: number): number =>
	Math.floor((at - pet.createdAt) / MS_PER_MINUTE);

/** Ein Snapshot dieses Zustands, nach den Regeln von jetzt. */
const snapshotOf = (
	pet: Pick<Pet, "id">,
	state: PetState,
	appliedEntries: number,
): Snapshot => ({
	schema: 1,
	rules: RULES_VERSION,
	petId: pet.id,
	state,
	appliedEntries,
});

/** Der erste Snapshot eines frisch gelegten Eis. */
export function firstSnapshot(
	pet: Pick<Pet, "id" | "seed">,
	utcOffsetMinutes: number,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): Snapshot {
	return snapshotOf(
		pet,
		initialState(utcOffsetMinutes, pet.seed, catalog, balance),
		0,
	);
}

/** Ab dieser Regelversion hat das Gewicht einen Stoffwechsel. */
const WEIGHT_WITH_METABOLISM = 9;
/** Ab dieser Regelversion zählen Vorlieben statt Mengen. */
const LIKES = 10;
/** Ab dieser Regelversion prägt der Ball nur noch schwach und höchstens einmal je Stunde. */
const FAINT_BALL = 18;
/** Ab dieser Regelversion prägt auch weiteres Streicheln innerhalb der Stunde. */
const MORE_STROKES = 19;
/** Ab dieser Regelversion bringt jedes Mochipo eine Begabung mit. */
const GIFT = 19;
/** So viel zählte ein Punkt Ballspiel davor. */
const OLD_BALL_LIKE = 1;

/**
 * Vorlieben für einen Zustand, der noch Mengen zählte, aus seinen Zählern: Ein Spiel
 * zahlte dort auf „verspielt“ ein, das als flink und neugierig weiterlebt; Streicheln auf
 * verschmust, Kuchen auf „verfressen“, den Genießer. Das angeborene Temperament wandert
 * mit.
 */
function likesFromStyle(
	state: PetState,
	catalog: Catalog,
	balance: Balance,
): Pick<PetState, "likes" | "likesAt" | "temperament"> {
	const { plays, strokes, snacks } = state.style;
	// So, wie die allgemeinen Beschäftigungen laut Katalog einzahlen (Streicheln etwa schwächer)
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
	// Das Angeborene: die alten Namen auf die gültigen, höchstens so stark, wie gewürfelt wird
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
 * einmalig das Normalgewicht der Stufe.
 */
export function migrate(
	state: PetState,
	pet: Seeded,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
	rules: number = RULES_VERSION,
): PetState {
	// Ein älterer Zustand kann Felder vermissen, die der Typ verlangt.
	const old = state as Partial<PetState>;
	const fresh = initialState(old.utcOffsetMinutes ?? 0, null, catalog, balance);
	// Fehlt nichts, bleibt der Zustand, wie er ist – der Normalfall bei jedem Aufruf
	if (rules >= LIKES && isComplete(state, fresh)) return state;
	const weight =
		rules < WEIGHT_WITH_METABOLISM && old.stage !== undefined
			? normalWeightOf(old.stage, catalog)
			: (old.weight ?? fresh.weight);
	const completed: PetState = {
		...fresh,
		...state,
		// Ein Quengeln ohne Lage stammt aus einem älteren Zustand: Es war grundlos, also naschen
		whining: old.whining
			? { ...old.whining, wants: old.whining.wants ?? "snack" }
			: null,
		weight,
		temperament: old.temperament ?? inbornOf(pet.seed, balance).temperament,
		timers: { ...fresh.timers, ...old.timers },
		style: { ...fresh.style, ...old.style },
		// Zähler je Stufe: Felder, die ein älterer Zustand nicht kennt (etwa `strokes`), mit 0
		tallies: Object.fromEntries(
			Object.entries(old.tallies ?? {}).map(([stage, tally]) => [
				stage,
				{ ...NO_TALLY, ...tally },
			]),
		),
	};
	if (rules >= LIKES) return completed;
	const { temperament, ...likes } = likesFromStyle(completed, catalog, balance);
	return {
		...completed,
		...likes,
		// Eben erst aus dem Startwert gewürfelt, ist es schon das heutige, samt Begabung
		temperament: old.temperament ? temperament : completed.temperament,
	};
}

/**
 * Nimmt aus einem Zustand der Regeln 10 bis 17 heraus, was der Ball damals zu viel auf die
 * Vorlieben einzahlte: Sonst prägte er ein laufendes Mochipo noch tagelang weiter. Das Log
 * kennt jeden Treffer mit seiner Zeit, das Verblassen ist dasselbe wie in `likes.ts`.
 *
 * Eine Näherung, zugunsten des Alten: Pausen zählen hier als vergangene Zeit, darum bleibt
 * nach einem Urlaub etwas mehr vom Ball übrig. Abgelehnte Treffer (krank, im Schlaf) stehen
 * auch im Log; weniger als nach den neuen Regeln bleibt aber nie.
 */
function withFaintBall(
	state: PetState,
	log: readonly LogEntry[],
	pet: Born,
	catalog: Catalog,
	balance: Balance,
): PetState {
	const { halfLifeMinutes, toyEveryMinutes } = balance.likes;
	const readAt = state.minute - (state.livedMinutes - state.likesAt);
	const before: Record<string, number> = {};
	const now: Record<string, number> = {};
	let hits = 0;
	let last: number | null = null;
	for (const entry of log) {
		if (entry.kind !== "toy") continue;
		hits++;
		if (hits % balance.care.toy.hitsPerMood !== 0) continue;
		const minute = clockMinute(pet, entry.at);
		const left = 0.5 ** (Math.max(0, readAt - minute) / halfLifeMinutes);
		const counts = last === null || minute - last >= toyEveryMinutes;
		if (counts) last = minute;
		const feeds = activityOf("toy", entry.activity, catalog)?.feeds ?? {};
		for (const [id, weight] of Object.entries(feeds)) {
			before[id] = (before[id] ?? 0) + OLD_BALL_LIKE * left;
			if (counts) now[id] = (now[id] ?? 0) + (weight ?? 0) * left;
		}
	}
	const likes: Record<string, number> = { ...state.likes };
	for (const [id, old] of Object.entries(before)) {
		const faint = now[id] ?? 0;
		likes[id] = Math.max(faint, (likes[id] ?? 0) - old + faint);
	}
	return { ...state, likes, lastToyLikeAt: last };
}

/**
 * Rechnet einem Zustand der Regeln 10 bis 18 das Streicheln an, das damals nicht zählte:
 * alles, was innerhalb der Stunde auf das erste folgte. Näherung wie bei `withFaintBall`;
 * was der Kern ablehnte (etwa im Schlaf), steht auch im Log, und eine Pause gilt als gelebte
 * Zeit. Mehr als der Deckel je Stunde kommt nie dazu, und es verblasst in ein paar Tagen.
 */
function withMoreStrokes(
	state: PetState,
	log: readonly LogEntry[],
	pet: Born,
	catalog: Catalog,
	balance: Balance,
): PetState {
	const { halfLifeMinutes, stroke, strokeMore } = balance.likes;
	const readAt = state.minute - (state.livedMinutes - state.likesAt);
	let missed = 0;
	let more = 0;
	let last: number | null = null;
	for (const entry of log) {
		if (entry.kind !== "stroke") continue;
		const minute = clockMinute(pet, entry.at);
		if (
			last === null ||
			minute - last >= balance.care.stroke.bonusEveryMinutes
		) {
			last = minute;
			more = 0;
		} else {
			if (strokeCounts(more, balance))
				missed += 0.5 ** (Math.max(0, readAt - minute) / halfLifeMinutes);
			more++;
		}
	}
	if (missed === 0) return { ...state, strokesMore: more };
	const feeds = activityOf("stroke", undefined, catalog)?.feeds ?? {};
	const likes: Record<string, number> = { ...state.likes };
	for (const [id, weight] of Object.entries(feeds))
		likes[id] =
			(likes[id] ?? 0) + ((weight ?? 0) * missed * strokeMore) / stroke;
	return { ...state, likes, strokesMore: more };
}

/**
 * Gibt einem Mochipo aus der Zeit vor der Begabung die seines Startwerts, solange seine
 * Erwachsenenform noch offen ist. Ohne sie gewänne bei ihm meist die Erziehung.
 */
function withGift(
	state: PetState,
	pet: Seeded,
	catalog: Catalog,
	balance: Balance,
): PetState {
	const { next } = stageOf(state.stage, catalog);
	if (next === null || stageOf(next, catalog).keepsForm) return state;
	const { temperament } = inbornOf(pet.seed, balance);
	const gift = giftOf({ temperament }, balance);
	return gift
		? {
				...state,
				temperament: { ...state.temperament, [gift]: temperament[gift] },
			}
		: state;
}

/** Hat der Zustand alle Felder, die ein neuer hat, auch in seinen Teilen? */
function isComplete(state: PetState, fresh: PetState): boolean {
	const has = (whole: object, part: object) =>
		Object.keys(whole).every((key) => Object.hasOwn(part, key));
	const old = state as Partial<PetState>;
	return (
		has(fresh, state) &&
		old.temperament !== undefined &&
		(state.whining === null || state.whining.wants !== undefined) &&
		has(fresh.timers, state.timers) &&
		has(fresh.style, state.style) &&
		Object.values(state.tallies).every((tally) => has(NO_TALLY, tally))
	);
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
			const skipTo = Math.min(to, vacationEnd(current.vacation, balance) - 1);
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
			// manchmal naschen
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
	// Felder ab, die ein Zustand derselben Regelversion noch nicht kennt.
	let state = migrate(snapshot.state, pet, catalog, balance, snapshot.rules);
	const until = clockMinute(pet, now);
	let applied = snapshot.appliedEntries;
	if (snapshot.rules >= LIKES && snapshot.rules < MORE_STROKES) {
		const known = log.slice(0, applied);
		if (snapshot.rules < FAINT_BALL)
			state = withFaintBall(state, known, pet, catalog, balance);
		state = withMoreStrokes(state, known, pet, catalog, balance);
	}
	if (snapshot.rules < GIFT) state = withGift(state, pet, catalog, balance);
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
		// Wer etwas ins Log schreibt, ist da; der Abstand zu UTC zählt nicht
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
		snapshot: snapshotOf(pet, state, applied),
		events,
	};
}

/**
 * Vorausschau: Was geschieht bis `from + horizon` (ms), wenn niemand etwas tut?
 * Rechnet erst bis `from` wie `simulate`, dann ohne weitere Einträge weiter; Einträge
 * nach `from` bleiben unbeachtet. Grundlage für Push-Nachrichten; das Spiel selbst ruft
 * sie noch nicht auf.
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
): Computed | NeedsUpdate {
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
