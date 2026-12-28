import { describe, expect, it } from "vitest";
import { applyAction } from "./actions";
import { BALANCE, DAY, RULES_VERSION } from "./balance";
import type { SimulationEvent } from "./events";
import { CATALOG } from "./forms";
import {
	clockMinute,
	firstSnapshot,
	migrate,
	predict,
	type SimulationResult,
	simulate,
} from "./simulate";
import { initialState, NO_TALLY } from "./state";
import { giftOf, inbornOf } from "./temperament";
import { tick } from "./tick";
import type { CareAction, LogEntry, Pet, PetState, Snapshot } from "./types";

/** Das Ei erscheint um 12 Uhr mittags Ortszeit (11 Uhr UTC, Abstand 60 Minuten). */
const pet: Pet = {
	schema: 1,
	id: "mochi-1",
	seed: 7,
	createdAt: Date.UTC(2027, 0, 10, 11, 0),
	name: null,
};

/** Zeitpunkt in ms: Uhr-Minute des Tiers plus Sekunden darin. */
const ms = (minute: number, seconds = 0) =>
	pet.createdAt + minute * 60_000 + seconds * 1000;
/** Uhr-Minute zu einer Uhrzeit am Ort an Tag `day`, gezählt ab 12 Uhr mittags am Tag 0. */
const local = (day: number, hours: number, minutes = 0) =>
	day * DAY + hours * 60 + minutes - 12 * 60;

const ok = (result: SimulationResult) => {
	if (result.kind !== "ok") throw new Error(`nicht gerechnet: ${result.kind}`);
	return result;
};
const run = (log: readonly LogEntry[], snapshot: Snapshot, minute: number) =>
	ok(simulate(pet, log, snapshot, ms(minute)));
const start = () => firstSnapshot(pet, 60);
/** Nur die abgelehnten Einträge unter den Ereignissen. */
const refusals = (events: readonly SimulationEvent[]) =>
	events.flatMap((event) => (event.kind === "refused" ? [event] : []));
const snapshotOf = (state: PetState, appliedEntries = 0): Snapshot => ({
	schema: 1,
	rules: RULES_VERSION,
	petId: pet.id,
	state,
	appliedEntries,
});

const ticks = (from: PetState, minutes: number) => {
	let current = from;
	for (let i = 0; i < minutes; i++) current = tick(current, pet);
	return current;
};
const tickTo = (from: PetState, minute: number) =>
	ticks(from, minute - from.minute);
const applied = (state: PetState, action: CareAction) => {
	const result = applyAction(state, action, pet);
	const next = result.ok ? result.state : state;
	// Wie der Kern: Wer etwas einträgt, ist für ein paar Minuten da
	return {
		...next,
		presentUntil: Math.max(
			next.presentUntil,
			state.minute + BALANCE.presenceMinutes,
		),
	};
};

/** Ein waches Kind um 14 Uhr am Tag 2; es ist seit einem Tag Kind und schläft von 20 bis 6:30 Uhr. */
const child = (change: Partial<PetState> = {}): PetState => ({
	...initialState(60, pet.seed),
	stage: "child",
	form: "child-lively",
	minute: local(2, 14),
	livedMinutes: local(2, 14),
	stageEnteredAt: DAY,
	fullness: 3,
	mood: 3,
	...change,
});

/**
 * Ein fleißiger Spieler: hilft dem Ei, schaut fünfmal am Tag vorbei und tut jedes Mal
 * alles, was geht – Abgelehntes bleibt im Log und bewirkt nichts. Dazu Sommerzeit
 * und Pausen, damit jede Art von Eintrag vorkommt.
 */
function careLog(days: number): LogEntry[] {
	const log: LogEntry[] = [{ at: ms(0), kind: "utc-offset", minutes: 60 }];
	for (let i = 0; i < 12; i++) log.push({ at: ms(0, 5 + i), kind: "stroke" });
	const visit: CareAction["kind"][] = [
		"clean",
		"medicine",
		"medicine",
		"meal",
		"meal",
		"meal",
		"meal",
		"play",
		"play",
		"praise",
		"scold",
		"stroke",
		"snack",
		"light-off",
	];
	for (let day = 0; day < days; day++)
		for (const [hours, minutes] of [
			[7, 45],
			[12, 30],
			[16, 0],
			[19, 10],
			[22, 40],
		] as const) {
			const minute = local(day, hours, minutes);
			if (minute <= 0) continue;
			if (day === 3 && hours === 12)
				log.push({ at: ms(minute), kind: "utc-offset", minutes: 120 });
			if (day === 5 && hours === 12)
				log.push({ at: ms(minute), kind: "utc-offset", minutes: 60 });
			log.push({ at: ms(minute, 1), kind: "visit" });
			visit.forEach((kind, i) => {
				const at = ms(minute, 2 + i);
				log.push(
					kind === "play"
						? { at, kind, result: i % 2 ? "won" : "lost" }
						: { at, kind },
				);
			});
			if (day === 8 && hours === 16)
				log.push({ at: ms(minute, 50), kind: "vacation-start" });
			if (day === 10 && hours === 7)
				log.push({ at: ms(minute, 50), kind: "vacation-end" });
		}
	return log;
}

describe("Uhr-Minute", () => {
	it("zählt ab dem Erscheinen des Eis, Sekunden fallen weg", () => {
		expect(clockMinute(pet, pet.createdAt)).toBe(0);
		expect(clockMinute(pet, ms(0, 59))).toBe(0);
		expect(clockMinute(pet, ms(1))).toBe(1);
		expect(clockMinute(pet, ms(-1, 30))).toBe(-1);
	});
});

describe("erster Snapshot", () => {
	it("hält ein frisches Ei mit Temperament, Regelversion und ohne Einträge", () => {
		expect(start()).toEqual({
			schema: 1,
			rules: RULES_VERSION,
			petId: pet.id,
			state: initialState(60, pet.seed),
			appliedEntries: 0,
		});
	});
});

describe("Zeit nachholen", () => {
	it("taktet ohne Einträge Minute für Minute bis jetzt", () => {
		const result = run([], start(), 3 * DAY);
		expect(result.state).toEqual(ticks(initialState(60, pet.seed), 3 * DAY));
		expect(result.snapshot).toEqual(snapshotOf(result.state));
		expect(refusals(result.events)).toEqual([]);
	});

	it("rechnet nicht weiter, wenn jetzt die Minute des Snapshots ist", () => {
		const snapshot = snapshotOf(child());
		expect(run([], snapshot, child().minute).snapshot).toEqual(snapshot);
	});

	it("rechnet mitten in einer Minute nur bis zu ihrem Beginn", () => {
		const result = ok(simulate(pet, [], start(), ms(90, 59)));
		expect(result.state.minute).toBe(90);
	});
});

describe("Einträge einmischen", () => {
	it("wirken in ihrer Minute, nach dem Takt bis dorthin, in der Reihenfolge des Logs", () => {
		const from = child({ fullness: 1 });
		const m = from.minute;
		const log: LogEntry[] = [
			{ at: ms(m + 30, 10), kind: "meal" },
			{ at: ms(m + 30, 20), kind: "snack" },
			{ at: ms(m + 95), kind: "play", result: "won" },
			{ at: ms(m + 95, 30), kind: "praise" },
		];
		const result = run(log, snapshotOf(from), m + 200);

		let expected = tickTo(from, m + 30);
		expected = applied(expected, { at: 0, kind: "meal" });
		expected = applied(expected, { at: 0, kind: "snack" });
		expected = tickTo(expected, m + 95);
		expected = applied(expected, { at: 0, kind: "play", result: "won" });
		expected = applied(expected, { at: 0, kind: "praise" });
		expected = tickTo(expected, m + 200);

		expect(result.state).toEqual(expected);
		expect(result.snapshot.appliedEntries).toBe(4);
		// Der Lob-Eintrag traf den stolzen Moment: Erziehung ist gestiegen.
		expect(result.state.discipline).toBeGreaterThan(from.discipline);
	});

	it("rechnet nur die Einträge nach dem Snapshot ein", () => {
		const from = child({ fullness: 1 });
		const m = from.minute;
		const log: LogEntry[] = [
			{ at: ms(m - 10), kind: "meal" },
			{ at: ms(m - 5), kind: "meal" },
			{ at: ms(m + 10), kind: "meal" },
		];
		const result = run(log, snapshotOf(from, 2), m + 20);
		expect(result.state.fullness).toBe(
			applied(tickTo(from, m + 10), { at: 0, kind: "meal" }).fullness,
		);
		expect(result.snapshot.appliedEntries).toBe(3);
	});

	it("lässt eine abgelehnte Aktion ohne Wirkung, zählt sie aber als eingerechnet", () => {
		const from = child({ poops: 0 });
		const log: LogEntry[] = [{ at: ms(from.minute), kind: "clean" }];
		const result = run(log, snapshotOf(from), from.minute);
		// Wer es versucht, ist da – sonst bleibt alles, wie es war
		expect(result.state).toEqual({
			...from,
			presentUntil: from.minute + BALANCE.presenceMinutes,
		});
		expect(result.snapshot.appliedEntries).toBe(1);
	});

	it("überspringt Einträge unbekannter Art aus einer neueren Version", () => {
		const from = child();
		const log = [
			{ at: ms(from.minute), kind: "dance" },
			{ at: ms(from.minute), kind: "meal" },
		] as unknown as LogEntry[];
		const result = run(log, snapshotOf(from), from.minute);
		expect(result.state).toEqual(applied(from, { at: 0, kind: "meal" }));
		expect(result.snapshot.appliedEntries).toBe(2);
	});

	it("lässt das Ei mit Hilfe sofort schlüpfen", () => {
		const log: LogEntry[] = Array.from({ length: 10 }, (_, i) => ({
			at: ms(0, i),
			kind: "stroke",
		}));
		expect(run(log, start(), 0).state.stage).toBe("baby");
	});
});

describe("Ereignisse", () => {
	it("meldet abgelehnte Einträge mit Minute, Stelle im Log und Grund", () => {
		const from = child({ fullness: 4, poops: 0 });
		const m = from.minute;
		const log: LogEntry[] = [
			{ at: ms(m - 30), kind: "meal" },
			{ at: ms(m + 5), kind: "meal" },
			{ at: ms(m + 5, 10), kind: "clean" },
			{ at: ms(m + 6), kind: "vacation-end" },
			{ at: ms(m + 7), kind: "visit" },
			{ at: ms(m + 8), kind: "utc-offset", minutes: 99_999 },
		];
		const result = run(log, snapshotOf(from, 1), m + 10);
		expect(result.events).toEqual([
			{
				kind: "refused",
				minute: m + 5,
				entry: 1,
				action: "meal",
				reason: "full",
			},
			{
				kind: "refused",
				minute: m + 5,
				entry: 2,
				action: "clean",
				reason: "nothing-to-clean",
			},
			{
				kind: "refused",
				minute: m + 6,
				entry: 3,
				action: "vacation-end",
				reason: "not-paused",
			},
		]);
	});

	it("meldet nur, was seit dem Snapshot geschah", () => {
		const from = child({ poops: 0 });
		const log: LogEntry[] = [{ at: ms(from.minute + 1), kind: "clean" }];
		const first = run(log, snapshotOf(from), from.minute + 2);
		expect(first.events).toHaveLength(1);
		expect(run(log, first.snapshot, from.minute + 3).events).toEqual([]);
	});

	it("meldet Schlaf, Pause und Ei als Grund", () => {
		const m = local(2, 23);
		const asleep = child({ minute: m, asleep: true, lightOn: false });
		const log: LogEntry[] = [
			{ at: ms(m), kind: "meal" },
			{ at: ms(m), kind: "vacation-start" },
			{ at: ms(m), kind: "play", result: "won" },
		];
		expect(
			refusals(run(log, snapshotOf(asleep), m).events).map(
				(event) => event.reason,
			),
		).toEqual(["asleep", "paused"]);
		const egg: LogEntry[] = [{ at: ms(1), kind: "meal" }];
		expect(refusals(run(egg, start(), 1).events)[0]?.reason).toBe("unhatched");
	});

	it("Ein angenommener Eintrag erscheint nicht", () => {
		const from = child({ fullness: 1 });
		const log: LogEntry[] = [{ at: ms(from.minute), kind: "meal" }];
		expect(run(log, snapshotOf(from), from.minute).events).toEqual([]);
	});
});

describe("Ereignisse beim Nachholen", () => {
	const life = run(careLog(12), start(), 12 * DAY);
	const kindsOf = (events: readonly SimulationEvent[]) =>
		events.map((event) => event.kind);

	it("kommen in zeitlicher Reihenfolge", () => {
		const minutes = life.events.map((event) => event.minute);
		expect(minutes).toEqual([...minutes].sort((a, b) => a - b));
	});

	it("Ein Leben mit Pflege: geschlüpft und gewachsen, je Stufe einmal", () => {
		const kinds = kindsOf(life.events);
		expect(kinds.filter((kind) => kind === "hatched")).toHaveLength(1);
		const stages = life.events.flatMap((event) =>
			event.kind === "hatched" || event.kind === "evolved" ? [event.stage] : [],
		);
		expect(stages[0]).toBe("baby");
		expect(new Set(stages).size).toBe(stages.length);
		expect(stages.at(-1)).toBe(life.state.stage);
		expect(kinds).toContain("pooped");
		expect(kinds).toContain("fell-asleep");
		expect(kinds).toContain("woke-up");
		expect(kinds).not.toContain("died");
	});

	it("Die Pause, die der Spieler beendet, endet nicht von selbst", () => {
		expect(kindsOf(life.events)).not.toContain("vacation-over");
	});

	it("Eine Pause über die Höchstdauer endet von selbst – einmal, in ihrer letzten Minute", () => {
		const from = child();
		const log: LogEntry[] = [
			{ at: ms(from.minute + 1), kind: "vacation-start" },
		];
		const max = BALANCE.vacation.maxMinutes;
		const result = run(log, snapshotOf(from), from.minute + max + 10);
		const over = result.events.filter((e) => e.kind === "vacation-over");
		expect(over).toEqual([
			{ minute: from.minute + 1 + max, kind: "vacation-over" },
		]);
	});

	it("Ohne Pflege: Hunger, Pflegefehler und am Ende der Abschied als letztes Ereignis", () => {
		const alone = run([], snapshotOf(child()), local(30, 12));
		const kinds = kindsOf(alone.events);
		expect(kinds).toContain("hungry");
		expect(kinds).toContain("care-mistake");
		expect(alone.events.at(-1)).toEqual({
			minute: alone.state.death?.minute,
			kind: "died",
			cause: alone.state.death?.cause,
		});
		expect(kinds.filter((kind) => kind === "died")).toHaveLength(1);
	});

	it("Pflege, die etwas ändert, meldet es in der Minute des Eintrags; Saubermachen ist kein Ereignis", () => {
		const from = child({
			illness: { dosesLeft: 1 },
			health: "sick",
			poops: 2,
		});
		const log: LogEntry[] = [
			{ at: ms(from.minute), kind: "medicine" },
			{ at: ms(from.minute), kind: "clean" },
		];
		expect(run(log, snapshotOf(from), from.minute).events).toEqual([
			{ minute: from.minute, kind: "recovered" },
		]);
	});
});

describe("Vorausschau", () => {
	const from = child({ fullness: 2, poops: 0 });
	const at = ms(from.minute + 30);

	it("rechnet ohne neue Einträge weiter und meldet nur, was nach `from` geschieht", () => {
		const log: LogEntry[] = [
			{ at: ms(from.minute + 10), kind: "meal" },
			{ at: ms(from.minute + 60), kind: "meal" },
		];
		const ahead = predict(pet, log, snapshotOf(from), at, DAY * 60_000);
		if (ahead.kind !== "ok") throw new Error(ahead.kind);
		const plain = run(
			log.slice(0, 1),
			snapshotOf(from),
			from.minute + 30 + DAY,
		);
		expect(ahead.state).toEqual(plain.state);
		const later = plain.events.filter((e) => e.minute > from.minute + 30);
		expect(ahead.events).toEqual(later);
		expect(ahead.events.every((e) => e.kind !== "refused")).toBe(true);
	});

	it("Ein negativer Horizont rechnet nur bis `from`", () => {
		const ahead = predict(pet, [], snapshotOf(from), at, -5);
		if (ahead.kind !== "ok") throw new Error(ahead.kind);
		expect(ahead.state).toEqual(
			run([], snapshotOf(from), from.minute + 30).state,
		);
		expect(ahead.events).toEqual([]);
	});

	it("Neuere Regeln: Die Oberfläche lädt neu, statt vorauszurechnen", () => {
		const newer = { ...snapshotOf(from), rules: RULES_VERSION + 1 };
		expect(predict(pet, [], newer, at, 60_000)).toEqual({
			kind: "needs-update",
			rules: RULES_VERSION + 1,
		});
	});
});

describe("Uhren, die nicht stimmen", () => {
	it("Ein Eintrag aus der Vergangenheit wirkt jetzt, statt verloren zu gehen", () => {
		const from = child({ fullness: 1 });
		const log: LogEntry[] = [{ at: ms(from.minute - 120), kind: "meal" }];
		const result = run(log, snapshotOf(from), from.minute + 10);
		expect(result.state).toEqual(
			tickTo(applied(from, { at: 0, kind: "meal" }), from.minute + 10),
		);
	});

	it("Uhr zurückgestellt: kein Rückwärtsrechnen, die Simulation wartet", () => {
		const from = child({ fullness: 1 });
		const back = from.minute - 180;
		const log: LogEntry[] = [{ at: ms(back), kind: "meal" }];
		const result = run(log, snapshotOf(from), back);
		// Die Aktion wirkt in der Minute des Snapshots, die Uhr läuft nicht zurück.
		expect(result.state).toEqual(applied(from, { at: 0, kind: "meal" }));
		expect(result.snapshot.appliedEntries).toBe(1);

		// Holt die Uhr wieder auf, geht es dort weiter, wo der Snapshot stand.
		const later = run(log, result.snapshot, from.minute + 30);
		expect(later.state).toEqual(tickTo(result.state, from.minute + 30));
	});

	it("Ein Eintrag aus der Zukunft wartet samt allen, die ihm im Log folgen", () => {
		const from = child({ fullness: 1 });
		const m = from.minute;
		const log: LogEntry[] = [
			{ at: ms(m + 5), kind: "meal" },
			{ at: ms(m + 300), kind: "meal" },
			{ at: ms(m + 10), kind: "meal" },
		];
		const waiting = run(log, snapshotOf(from), m + 100);
		expect(waiting.snapshot.appliedEntries).toBe(1);
		expect(waiting.state.minute).toBe(m + 100);

		const done = run(log, waiting.snapshot, m + 300);
		expect(done.snapshot.appliedEntries).toBe(3);
		// Der dritte Eintrag kam aus der Vergangenheit und wirkte mit dem zweiten.
		let expected = applied(tickTo(from, m + 5), { at: 0, kind: "meal" });
		expected = applied(tickTo(expected, m + 300), { at: 0, kind: "meal" });
		expected = applied(expected, { at: 0, kind: "meal" });
		expect(done.state).toEqual(expected);
	});
});

describe("Einträge der Oberfläche", () => {
	it("Ein neuer Abstand zu UTC wirkt ab dem nächsten Takt", () => {
		// 19:58 Uhr: Mit einer Stunde mehr ist es nach dem nächsten Takt 20:59 Uhr – Schlafenszeit.
		const from = child({ minute: local(2, 19, 58) });
		const log: LogEntry[] = [
			{ at: ms(from.minute), kind: "utc-offset", minutes: 120 },
		];
		const now = run(log, snapshotOf(from), from.minute);
		expect(now.state).toEqual({ ...from, utcOffsetMinutes: 120 });
		expect(run(log, snapshotOf(from), from.minute + 1).state.asleep).toBe(true);
		expect(run([], snapshotOf(from), from.minute + 1).state.asleep).toBe(false);
	});

	it("übergeht einen unmöglichen Abstand zu UTC", () => {
		const from = child();
		for (const minutes of [15 * 60, -13 * 60, 30.5, Number.NaN]) {
			const log: LogEntry[] = [
				{ at: ms(from.minute), kind: "utc-offset", minutes },
			];
			expect(run(log, snapshotOf(from), from.minute).state).toEqual(from);
		}
	});

	it("Ein Besuch sieht das Quengeln", () => {
		const from = child({
			whining: { wants: "snack" as const, since: 0, seenAt: null, seenFor: 0 },
		});
		const log: LogEntry[] = [{ at: ms(from.minute), kind: "visit" }];
		expect(run(log, snapshotOf(from), from.minute).state.whining).toEqual({
			wants: "snack",
			since: 0,
			seenAt: from.minute,
			seenFor: 0,
		});
	});

	it("Ein Besuch nach einer Weile: Ein sattes Mochipo will manchmal naschen", () => {
		const sure = {
			...BALANCE,
			whining: { ...BALANCE.whining, onArrivalAtNone: 1, onArrivalAtFull: 1 },
		};
		const at = (from: PetState) =>
			ok(
				simulate(
					pet,
					[{ at: ms(from.minute), kind: "visit" }],
					snapshotOf(from),
					ms(from.minute),
					CATALOG,
					sure,
				),
			).state.whining;
		const away = child({ fullness: 4, presentUntil: 0 });
		expect(at(away)).toMatchObject({
			wants: "snack",
			seenAt: away.minute,
		});
		// Wer eben noch da war, kommt nicht an
		expect(at({ ...away, presentUntil: away.minute + 1 })).toBeNull();
	});

	it("Pause an und aus über das Log", () => {
		const from = child();
		const m = from.minute;
		const log: LogEntry[] = [
			{ at: ms(m + 10), kind: "vacation-start" },
			{ at: ms(m + 10 + 3 * DAY), kind: "vacation-end" },
		];
		const paused = run(log.slice(0, 1), snapshotOf(from), m + DAY);
		expect(paused.state.vacation).toEqual({ since: m + 10 });
		expect(paused.state.livedMinutes).toBe(from.livedMinutes + 10);

		const back = run(log, snapshotOf(from), m + 3 * DAY + 20);
		expect(back.state.vacation).toBeNull();
		expect(back.state.livedMinutes).toBe(from.livedMinutes + 20);
	});

	it("Ein Besuch in der Pause sieht kein Quengeln: Nach der Pause kostet es keine Erziehung", () => {
		const from = child({
			fullness: 4,
			mood: 4,
			discipline: 50,
			whining: {
				wants: "snack" as const,
				since: local(2, 13),
				seenAt: null,
				seenFor: 0,
			},
		});
		const m = from.minute;
		const log: LogEntry[] = [
			{ at: ms(m), kind: "vacation-start" },
			{ at: ms(m + 60), kind: "visit" },
		];
		const paused = run(log, snapshotOf(from), m + 120);
		expect(paused.state.whining?.seenAt).toBeNull();

		// Die Pause endet nach ihrer Höchstdauer von selbst, zur selben Uhrzeit, wach.
		const over = m + BALANCE.vacation.maxMinutes;
		const after = run(log, snapshotOf(from), over + 3 * 60);
		expect(after.state.vacation).toBeNull();
		expect(after.state.discipline).toBe(50);
	});

	it("Ein abgelehnter Eintrag aus der Vergangenheit trägt die Minute, in der er wirkt", () => {
		const from = child({ fullness: 4 });
		const m = from.minute;
		const log: LogEntry[] = [{ at: ms(m - 30), kind: "meal" }];
		expect(run(log, snapshotOf(from), m + 5).events).toEqual([
			{ kind: "refused", minute: m, entry: 0, action: "meal", reason: "full" },
		]);
	});

	it("übergeht ein Pausen-Ende ohne Pause und eine zweite Pause", () => {
		const from = child();
		const m = from.minute;
		const end: LogEntry[] = [{ at: ms(m), kind: "vacation-end" }];
		expect(run(end, snapshotOf(from), m).state).toEqual({
			...from,
			presentUntil: m + BALANCE.presenceMinutes,
		});
		const twice: LogEntry[] = [
			{ at: ms(m), kind: "vacation-start" },
			{ at: ms(m + 5), kind: "vacation-start" },
		];
		expect(run(twice, snapshotOf(from), m + 10).state.vacation).toEqual({
			since: m,
		});
	});
});

describe("Abkürzungen ändern nichts am Ergebnis", () => {
	it("Eine lange Pause springt bis zu ihrem Ende und lebt dann weiter wie im Takt", () => {
		const from = child({ vacation: { since: local(2, 14) } });
		const until = from.minute + BALANCE.vacation.maxMinutes + 2 * DAY;
		expect(run([], snapshotOf(from), until).state).toEqual(tickTo(from, until));
		// Auch, wenn mitten in der Pause angehalten wird.
		const middle = run([], snapshotOf(from), from.minute + 5 * DAY);
		expect(middle.state).toEqual(tickTo(from, from.minute + 5 * DAY));
		expect(run([], middle.snapshot, until).state).toEqual(tickTo(from, until));
	});

	it("Nach dem Tod läuft nur die Uhr; neue Einträge bewirken nichts", () => {
		// Ein Ei, um das sich niemand kümmert: Das Baby verhungert.
		const until = 20 * DAY;
		const alone = run([], start(), until);
		expect(alone.state.death?.cause).toBe("hunger");
		expect(alone.state).toEqual(ticks(initialState(60, pet.seed), until));

		const log: LogEntry[] = [
			{ at: ms(until + 5), kind: "meal" },
			{ at: ms(until + 6), kind: "vacation-start" },
			{ at: ms(until + 7), kind: "utc-offset", minutes: 120 },
		];
		const later = run(log, alone.snapshot, until + DAY);
		expect(later.state).toEqual({ ...alone.state, minute: until + DAY });
		expect(later.snapshot.appliedEntries).toBe(3);
		expect(
			refusals(later.events).map((event) => [event.action, event.reason]),
		).toEqual([
			["meal", "dead"],
			["vacation-start", "dead"],
		]);
	});
});

describe("in Teilschritten nachholen", () => {
	it("ergibt dasselbe wie in einem Rutsch, egal wie oft dazwischen gerechnet wird", () => {
		const days = 12;
		const log = careLog(days);
		const end = days * DAY;
		const whole = ok(simulate(pet, log, start(), ms(end)));

		// Die Oberfläche rechnet bei jedem Eintrag und zwischendurch; sie kennt dabei
		// nur die Einträge, die bis dahin geschrieben sind.
		const moments = [
			...new Set([
				...log.map((entry) => entry.at),
				...Array.from({ length: end / 97 }, (_, i) => ms(i * 97, 30)),
				ms(end),
			]),
		].sort((a, b) => a - b);
		let snapshot = start();
		const events: SimulationEvent[] = [];
		for (const now of moments) {
			const written = log.filter((entry) => entry.at <= now);
			const step = ok(simulate(pet, written, snapshot, now));
			snapshot = step.snapshot;
			events.push(...step.events);
		}
		expect(snapshot).toEqual(whole.snapshot);
		// Die Ereignisse auch: jedes genau einmal, egal wie oft gerechnet wird.
		expect(events).toEqual(whole.events);

		// Und mit wenigen großen Schritten.
		let few = start();
		for (const now of [ms(5), ms(3 * DAY + 17), ms(9 * DAY), ms(end)])
			few = ok(
				simulate(
					pet,
					log.filter((entry) => entry.at <= now),
					few,
					now,
				),
			).snapshot;
		expect(few).toEqual(whole.snapshot);
	});

	it("Der Spieler im Test kommt durch alle Arten von Einträgen und lebt", () => {
		const result = run(careLog(12), start(), 12 * DAY);
		expect(result.state.death).toBeNull();
		expect(["egg", "baby"]).not.toContain(result.state.stage);
		expect(result.state.vacation).toBeNull();
		// Zwei Tage Pause: gelebt ist weniger als die Uhr zeigt.
		expect(result.state.livedMinutes).toBeLessThan(result.state.minute);
	});
});

describe("Regelversion", () => {
	it("trägt die aktuelle Regelversion in den neuen Snapshot", () => {
		const old = { ...start(), rules: 0 };
		expect(run([], old, 10).snapshot.rules).toBe(RULES_VERSION);
	});

	it("rechnet nicht mit einem Snapshot neuerer Regeln, sondern verlangt ein Update", () => {
		const newer = { ...start(), rules: RULES_VERSION + 1 };
		expect(simulate(pet, [], newer, ms(10))).toEqual({
			kind: "needs-update",
			rules: RULES_VERSION + 1,
		});
		const schema = { ...start(), schema: 2 } as unknown as Snapshot;
		expect(simulate(pet, [], schema, ms(10)).kind).toBe("needs-update");
	});

	it("weist den Snapshot eines anderen Tiers zurück", () => {
		expect(() =>
			simulate({ ...pet, id: "anderes" }, [], start(), ms(10)),
		).toThrow();
	});

	it("weist eine ungültige Zeit zurück, statt einen Snapshot zu schreiben", () => {
		for (const now of [Number.NaN, Number.POSITIVE_INFINITY])
			expect(() => simulate(pet, [], start(), now)).toThrow();
	});

	describe("nimmt beim Wechsel auf Version 18 den alten Ball aus den Vorlieben", () => {
		// So zählte der Ball bis Version 17: voll und ohne Stundengrenze
		const oldBalance = {
			...BALANCE,
			likes: { ...BALANCE.likes, toyEveryMinutes: 0 },
		};
		const oldCatalog = {
			...CATALOG,
			activities: CATALOG.activities.map((activity) =>
				activity.kind === "toy"
					? { ...activity, feeds: { nimble: 1 } }
					: activity,
			),
		};
		const from = snapshotOf(child({ mood: 0 }));
		const begin = from.state.minute;
		/** Je Stunde drei Punkte Ballspiel, dazu zwei Spiele. */
		const log: LogEntry[] = [0, 60, 120].flatMap((hour) =>
			Array.from(
				{ length: 3 * BALANCE.care.toy.hitsPerMood },
				(_, i): LogEntry => ({
					at: ms(begin + hour, i),
					kind: "toy",
					activity: i % 2 ? "ball" : "toy",
				}),
			),
		);
		for (const [i, activity] of ["blossoms", "hide"].entries())
			log.push({
				at: ms(begin + 130 + i),
				kind: "play",
				result: "won",
				activity,
			});
		const oldRun = (entries: readonly LogEntry[], minute: number) => {
			const { snapshot } = ok(
				simulate(pet, entries, from, ms(minute), oldCatalog, oldBalance),
			);
			const { lastToyLikeAt: _new, ...state } = snapshot.state;
			return { ...snapshot, rules: 17, state } as unknown as Snapshot;
		};
		const end = begin + 180;

		it("bis auf Rundung wie von Anfang an nach den neuen Regeln", () => {
			const old = oldRun(log, end);
			const fresh = run(log, from, end).state;
			expect(old.state.likes.nimble ?? 0).toBeGreaterThan(9);
			const moved = run(log, old, end);
			expect(moved.state.likes.nimble).toBeCloseTo(
				fresh.likes.nimble ?? Number.NaN,
				6,
			);
			expect(moved.state.likes.curious).toBe(old.state.likes.curious);
			expect(moved.state.lastToyLikeAt).toBe(fresh.lastToyLikeAt);
		});

		it("nur einmal: Danach trägt der Snapshot die neue Version", () => {
			const moved = run(log, oldRun(log, end), end);
			expect(moved.snapshot.rules).toBe(RULES_VERSION);
			expect(run(log, moved.snapshot, end).state).toEqual(moved.state);
		});

		it("ohne Ball bleiben die Vorlieben, wie sie waren", () => {
			const games = log.filter((entry) => entry.kind === "play");
			const old = oldRun(games, end);
			expect(run(games, old, end).state.likes).toEqual(old.state.likes);
		});

		it("nie unter das, was der Ball nach den neuen Regeln wert ist", () => {
			// Abgelehnte Treffer stehen im Log, zahlten aber nie ein
			const old = oldRun(log, end);
			const empty = { ...old, state: { ...old.state, likes: {} } };
			const { nimble } = run(log, empty, end).state.likes;
			expect(nimble ?? 0).toBeGreaterThan(0);
			expect(nimble ?? 0).toBeLessThanOrEqual(3 * BALANCE.likes.little);
		});
	});

	describe("rechnet beim Wechsel auf Version 19 das weitere Streicheln an", () => {
		// Bis Version 18 zählte in jeder Stunde nur das erste Mal
		const oldBalance = {
			...BALANCE,
			likes: { ...BALANCE.likes, strokeMore: 0 },
		};
		const from = snapshotOf(child({ mood: 0 }));
		const begin = from.state.minute;
		/** Drei Stunden lang je `times`-mal hintereinander gestreichelt. */
		const strokes = (times: number): LogEntry[] =>
			[0, 60, 120].flatMap((hour) =>
				Array.from(
					{ length: times },
					(_, i): LogEntry => ({ at: ms(begin + hour, i), kind: "stroke" }),
				),
			);
		const end = begin + 180;
		const oldRun = (log: readonly LogEntry[], rules = 18) => {
			const { snapshot } = ok(
				simulate(pet, log, from, ms(end), CATALOG, oldBalance),
			);
			const { strokesMore: _more, formGift: _gift, ...state } = snapshot.state;
			return { ...snapshot, rules, state } as unknown as Snapshot;
		};

		it("bis auf Rundung wie von Anfang an nach den neuen Regeln", () => {
			const log = strokes(20);
			const old = oldRun(log);
			const fresh = run(log, from, end).state;
			const moved = run(log, old, end).state;
			expect(moved.likes.cuddly ?? 0).toBeGreaterThan(
				(old.state.likes.cuddly ?? 0) * 1.5,
			);
			expect(moved.likes.cuddly).toBeCloseTo(
				fresh.likes.cuddly ?? Number.NaN,
				3,
			);
			expect(moved.strokesMore).toBe(fresh.strokesMore);
			expect(moved.formGift).toBeNull();
		});

		it("nur einmal, und nicht für beiläufiges Antippen", () => {
			const log = strokes(20);
			const moved = run(log, oldRun(log), end);
			expect(run(log, moved.snapshot, end).state).toEqual(moved.state);
			const few = strokes(1 + BALANCE.likes.strokesAside);
			const old = oldRun(few);
			expect(run(few, old, end).state.likes).toEqual(old.state.likes);
		});

		it("nicht, wenn die Vorlieben selbst erst entstehen", () => {
			const log = strokes(20);
			const old = oldRun(log, 9);
			const moved = run(log, old, end).state.likes.cuddly ?? 0;
			expect(moved).toBeCloseTo(3 * BALANCE.likes.stroke);
		});
	});

	describe("gibt beim Wechsel auf Version 19 die Begabung des Startwerts mit", () => {
		const small = { nimble: 0.05, cuddly: 0.1 };
		const born = inbornOf(pet.seed, BALANCE).temperament;
		const gift = giftOf({ temperament: born }) ?? "nimble";
		const moved = (state: PetState, rules: number) =>
			run([], { ...snapshotOf(state), rules }, state.minute).state;

		it("solange die Erwachsenenform offen ist; der Rest bleibt", () => {
			for (const rules of [9, 17, 18])
				expect(moved(child({ temperament: small }), rules).temperament).toEqual(
					{
						...small,
						[gift]: born[gift],
					},
				);
		});

		it("Erwachsenen und Mochipos mit den heutigen Regeln nicht", () => {
			const adult = child({
				stage: "adult",
				form: "adult-playful",
				temperament: small,
			});
			expect(moved(adult, 18).temperament).toEqual(small);
			expect(
				moved(child({ temperament: small }), RULES_VERSION).temperament,
			).toEqual(small);
		});
	});

	it("reicht einen vollständigen Zustand unverändert durch, ohne ihn zu kopieren", () => {
		const complete = child({ fullness: 1 });
		expect(migrate(complete, pet)).toBe(complete);
		// Mit einem Zähler je Stufe und einem Quengeln ebenso
		const busy = child({
			tallies: { child: { ...NO_TALLY, strokes: 3 } },
		});
		expect(migrate(busy, pet)).toBe(busy);
		// Fehlt auch nur ein Feld in einem Teil, wird ergänzt
		const { careEvening: _e, ...style } = complete.style;
		const partial = { ...complete, style } as unknown as PetState;
		expect(migrate(partial, pet)).not.toBe(partial);
		expect(migrate(partial, pet)).toEqual(complete);
	});

	it("ergänzt fehlende Felder eines älteren Zustands; das Temperament kommt aus dem Startwert", () => {
		const {
			temperament: _t,
			stageCredit: _c,
			...rest
		} = child({ fullness: 1 });
		const { criticalMinutes: _m, ...timers } = rest.timers;
		const { careEvening: _e, ...style } = rest.style;
		const older = { ...rest, timers, style } as unknown as PetState;

		const migrated = migrate(older, pet);
		expect(migrated).toEqual({
			...child({ fullness: 1 }),
			temperament: inbornOf(pet.seed, BALANCE).temperament,
		});
		const result = run(
			[],
			{ ...snapshotOf(older), rules: RULES_VERSION },
			rest.minute + 5,
		);
		expect(result.state).toEqual(tickTo(migrated, rest.minute + 5));
		// Auch bei gleicher Regelversion: Felder können während der Entwicklung dazukommen.
		expect(run([], snapshotOf(older), rest.minute + 5).state).toEqual(
			result.state,
		);
	});

	it("ergänzt auch bei einer alten Regelversion die fehlenden Felder und setzt das Gewicht", () => {
		const {
			temperament: _t,
			stageCredit: _c,
			...rest
		} = child({ fullness: 1, weight: 25 });
		const older = { ...rest } as unknown as PetState;
		const migrated = migrate(older, pet, CATALOG, BALANCE, 0);
		expect(migrated.temperament).toEqual(
			inbornOf(pet.seed, BALANCE).temperament,
		);
		expect(migrated.stageCredit).toBe(0);
		expect(migrated.weight).toBe(BALANCE.stages.child.normalWeight);
		const result = run([], { ...snapshotOf(older), rules: 0 }, rest.minute + 5);
		expect(result.state).toEqual(tickTo(migrated, rest.minute + 5));
	});

	it("setzt das Gewicht beim Wechsel von einer Regelversion vor 9 einmalig aufs Normalgewicht", () => {
		const round = child({ weight: 25 });
		const normal = BALANCE.stages.child.normalWeight;
		expect(migrate(round, pet, CATALOG, BALANCE, 8).weight).toBe(normal);
		expect(migrate(round, pet, CATALOG, BALANCE, 9).weight).toBe(25);
		const later = run([], { ...snapshotOf(round), rules: 8 }, round.minute);
		expect(later.state.weight).toBe(normal);
		expect(later.snapshot.rules).toBe(RULES_VERSION);
	});

	it("übernimmt beim Wechsel auf Regelversion 10 die alten Zähler als Vorlieben", () => {
		const old = {
			...child(),
			style: { ...child().style, plays: 40, strokes: 30, snacks: 6 },
			temperament: { playful: 0.27, gourmand: 0.05, cuddly: 0.2 },
			likes: {},
		} as unknown as PetState;
		const migrated = migrate(old, pet, CATALOG, BALANCE, 9);
		expect(migrated.likes).toEqual({
			nimble: 20,
			curious: 20,
			cuddly: 30 * BALANCE.likes.stroke,
			// Mit dem Gewicht, das der Katalog dem Kuchen gibt
			gourmet: 6 * BALANCE.likes.snack,
		});
		expect(migrated.likesAt).toBe(old.livedMinutes);
		const most = BALANCE.temperament.maxTrait;
		expect(migrated.temperament).toEqual({
			nimble: most,
			curious: most,
			gourmet: 0.05,
			cuddly: most,
		});
		// Ab Version 10 bleibt alles, wie es ist
		expect(migrate(migrated, pet, CATALOG, BALANCE, 10)).toEqual(migrated);
	});

	it("lässt einen vollständigen Zustand unverändert", () => {
		expect(migrate(child(), pet)).toEqual(child());
	});

	it("ergänzt in den Zählern je Stufe das gezählte Streicheln mit 0", () => {
		const older = child({
			tallies: {
				teen: { careMistakes: 2, affectionDays: 5 },
			} as unknown as PetState["tallies"],
		});
		expect(migrate(older, pet).tallies).toEqual({
			teen: { careMistakes: 2, affectionDays: 5, strokes: 0 },
		});
	});
});

describe("Laufzeit", () => {
	it("holt acht Wochen mit fleißiger Pflege schnell genug nach", () => {
		const days = 56;
		const log = careLog(days);
		const begin = performance.now();
		const result = run(log, start(), days * DAY);
		const took = performance.now() - begin;
		expect(result.snapshot.appliedEntries).toBe(log.length);
		// Zielwert am Rechner: unter 100 ms (docs/stand.md). Großzügig für langsame CI.
		expect(took).toBeLessThan(1000);
	});
});
