import { describe, expect, it } from "vitest";
import { eventsBetween } from "./events";
import { initialState } from "./state";
import type { PetState } from "./types";

/** Ein waches, gesundes Kind ohne Häufchen. */
const child = (change: Partial<PetState> = {}): PetState => ({
	...initialState(60, 7),
	stage: "child",
	form: "child-lively",
	minute: 3000,
	livedMinutes: 3000,
	fullness: 3,
	mood: 3,
	poops: 0,
	...change,
});

/** Ereignisse eines Takts von `before` nach `before` mit Änderungen, eine Minute später. */
const step = (before: PetState, change: Partial<PetState>, byTime = true) =>
	eventsBetween(
		before,
		{ ...before, minute: before.minute + 1, ...change },
		byTime,
	);
const kinds = (before: PetState, change: Partial<PetState>, byTime = true) =>
	step(before, change, byTime).map((event) => event.kind);

describe("Ereignisse zwischen zwei Zuständen", () => {
	it("Ohne Änderung geschieht nichts", () => {
		const state = child();
		expect(eventsBetween(state, state, true)).toEqual([]);
		expect(kinds(state, {})).toEqual([]);
	});

	it("tragen die Minute des neuen Zustands", () => {
		expect(step(child(), { poops: 1 })).toEqual([
			{ minute: 3001, kind: "pooped", count: 1 },
		]);
	});

	it("Häufchen: nur neue, mit ihrer Zahl; Saubermachen ist kein Ereignis", () => {
		expect(step(child({ poops: 1 }), { poops: 3 })).toEqual([
			{ minute: 3001, kind: "pooped", count: 2 },
		]);
		expect(kinds(child({ poops: 2 }), { poops: 0 })).toEqual([]);
	});

	it("Hunger und Traurigkeit melden sich, wenn der Wert auf 0 fällt – nicht, solange er dort bleibt", () => {
		expect(kinds(child({ fullness: 1 }), { fullness: 0 })).toEqual(["hungry"]);
		expect(kinds(child({ fullness: 0 }), { fullness: 0 })).toEqual([]);
		expect(kinds(child({ mood: 1 }), { mood: 0 })).toEqual(["sad"]);
		expect(kinds(child({ mood: 0 }), { mood: 1 })).toEqual([]);
	});

	it("Krankheit: krank, kritisch, wieder gesund", () => {
		const sick = { illness: { dosesLeft: 2 }, health: "sick" } as const;
		expect(kinds(child(), sick)).toEqual(["sick"]);
		expect(kinds(child(sick), { health: "critical" })).toEqual(["critical"]);
		expect(kinds(child(), { health: "critical" })).toEqual(["critical"]);
		expect(kinds(child(sick), { illness: null, health: "healthy" })).toEqual([
			"recovered",
		]);
		expect(kinds(child({ health: "critical" }), { health: "sick" })).toEqual(
			[],
		);
	});

	it("Schlüpfen und neue Stufe, mit der gewählten Form", () => {
		const egg = { ...child(), stage: "egg", form: "egg" };
		expect(step(egg, { stage: "baby", form: "baby" })).toEqual([
			{ minute: 3001, kind: "hatched", stage: "baby", form: "baby" },
		]);
		expect(step(child(), { stage: "teen", form: "teen-wild" })).toEqual([
			{ minute: 3001, kind: "evolved", stage: "teen", form: "teen-wild" },
		]);
	});

	it("Reifung: jede neue einmal", () => {
		const grown = child({ stage: "adult", growths: ["bloom"] });
		expect(step(child({ stage: "adult" }), { growths: ["bloom"] })).toEqual([
			{ minute: 3001, kind: "matured", growth: "bloom" },
		]);
		expect(kinds(grown, { growths: ["bloom"] })).toEqual([]);
	});

	it("Pflegefehler: wenn er gezählt wird, auch am nächsten Tag wieder", () => {
		const once = child({ mistakeDays: { hunger: { day: 2, count: 1 } } });
		expect(
			step(child(), { mistakeDays: { hunger: { day: 2, count: 1 } } }),
		).toEqual([{ minute: 3001, kind: "care-mistake", mistake: "hunger" }]);
		expect(
			kinds(once, { mistakeDays: { hunger: { day: 2, count: 2 } } }),
		).toEqual(["care-mistake"]);
		expect(
			kinds(once, { mistakeDays: { hunger: { day: 3, count: 1 } } }),
		).toEqual(["care-mistake"]);
		expect(
			kinds(once, { mistakeDays: { hunger: { day: 2, count: 1 } } }),
		).toEqual([]);
	});

	it("Quengeln, Einschlafen, Aufwachen", () => {
		const whining = {
			wants: "snack" as const,
			since: 3001,
			seenAt: null,
			seenFor: 0,
		};
		expect(kinds(child(), { whining })).toEqual(["whining"]);
		expect(kinds(child({ whining }), { whining: null })).toEqual([]);
		expect(kinds(child(), { asleep: true })).toEqual(["fell-asleep"]);
		expect(kinds(child({ asleep: true }), { asleep: false })).toEqual([
			"woke-up",
		]);
	});

	it("Ein Zustand, der bleibt, meldet sich nicht noch einmal", () => {
		const whining = {
			wants: "snack" as const,
			since: 3000,
			seenAt: null,
			seenFor: 0,
		};
		expect(
			kinds(child({ whining }), { whining: { ...whining, seenAt: 3001 } }),
		).toEqual([]);
		expect(kinds(child({ asleep: true }), { asleep: true })).toEqual([]);
		expect(kinds(child({ mood: 0 }), { mood: 0 })).toEqual([]);
		expect(
			kinds(child({ health: "critical" }), { health: "critical" }),
		).toEqual([]);
		const sick = { illness: { dosesLeft: 2 }, health: "sick" } as const;
		expect(kinds(child(sick), sick)).toEqual([]);
	});

	it("Wieder gesund meldet sich auch aus dem kritischen Zustand", () => {
		expect(kinds(child({ health: "critical" }), { health: "healthy" })).toEqual(
			["recovered"],
		);
	});

	it("Die Pause endet nur dann von selbst, wenn die Zeit sie beendet", () => {
		const paused = child({ vacation: { since: 100 } });
		expect(kinds(paused, { vacation: null })).toEqual(["vacation-over"]);
		expect(kinds(paused, { vacation: null }, false)).toEqual([]);
	});

	it("Der Abschied verdrängt alles andere; danach geschieht nichts mehr", () => {
		const death = { minute: 3001, cause: "hunger" } as const;
		expect(
			step(child(), { death, health: "dead", poops: 2, asleep: true }),
		).toEqual([{ minute: 3001, kind: "died", cause: "hunger" }]);
		expect(kinds(child({ death, health: "dead" }), { poops: 3 })).toEqual([]);
	});

	it("Mehreres in einer Minute kommt in fester Reihenfolge", () => {
		expect(
			kinds(child({ fullness: 1 }), {
				stage: "teen",
				poops: 1,
				fullness: 0,
				asleep: true,
			}),
		).toEqual(["evolved", "pooped", "hungry", "fell-asleep"]);
	});

	it("Die Reihenfolge gilt für alle Arten", () => {
		const before = child({
			stage: "adult",
			form: "adult-balanced",
			fullness: 1,
			mood: 1,
			vacation: { since: 100 },
		});
		expect(
			kinds(before, {
				vacation: null,
				stage: "senior",
				growths: ["bloom"],
				poops: 1,
				fullness: 0,
				mood: 0,
				illness: { dosesLeft: 1 },
				health: "critical",
				mistakeDays: { hunger: { day: 2, count: 1 } },
				whining: {
					wants: "snack" as const,
					since: 3001,
					seenAt: null,
					seenFor: 0,
				},
				asleep: true,
			}),
		).toEqual([
			"vacation-over",
			"evolved",
			"matured",
			"pooped",
			"hungry",
			"sad",
			"sick",
			"critical",
			"care-mistake",
			"whining",
			"fell-asleep",
		]);
		const ill = child({
			illness: { dosesLeft: 1 },
			health: "sick",
			asleep: true,
		});
		expect(
			kinds(ill, { illness: null, health: "healthy", asleep: false }),
		).toEqual(["recovered", "woke-up"]);
	});
});
