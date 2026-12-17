import { describe, expect, it } from "vitest";
import { initialState } from "../../core/state";
import type { PetState } from "../../core/types";
import {
	type AwayEvent,
	awayLine,
	GREET_AFTER,
	greetSize,
	planGreeting,
} from "./greeting";

const HOUR = 60;
const MINUTE_MS = 60_000;
const asleep = (minute: number): AwayEvent => ({
	minute,
	kind: "fell-asleep",
});
const awake = (minute: number): AwayEvent => ({ minute, kind: "woke-up" });

describe("greetSize", () => {
	it("begrüßt erst nach einer Pause, und je länger, desto größer", () => {
		expect(greetSize(0)).toBeUndefined();
		expect(greetSize(GREET_AFTER.small - 1)).toBeUndefined();
		expect(greetSize(GREET_AFTER.small)).toBe("small");
		expect(greetSize(GREET_AFTER.big)).toBe("big");
		expect(greetSize(GREET_AFTER.huge)).toBe("huge");
		expect(greetSize(10 * 24 * HOUR)).toBe("huge");
	});
});

describe("awayLine", () => {
	it("sagt, wie lange Mochipo in der Pause geschlafen hat", () => {
		// Weg um 20 Uhr, eingeschlafen um 21, aufgewacht um 6:30, wieder da um 8
		const line = awayLine(
			[asleep(21 * HOUR), awake(30.5 * HOUR)],
			20 * HOUR,
			32 * HOUR,
			false,
			false,
		);
		expect(line).toEqual({ kind: "slept", hours: 10 });
	});

	it("zählt einen Schlaf, der beim Weggehen schon lief, ab dem Weggehen", () => {
		const line = awayLine(
			[awake(30 * HOUR)],
			23 * HOUR,
			31 * HOUR,
			true,
			false,
		);
		expect(line).toEqual({ kind: "slept", hours: 7 });
	});

	it("zählt ein Aufwachen ohne bekannten Beginn nicht (Ereignisse gekappt)", () => {
		expect(
			awayLine([awake(30 * HOUR)], 10 * HOUR, 31 * HOUR, false, false),
		).toBeUndefined();
	});

	it("zählt mehrere Nächte zusammen", () => {
		const line = awayLine(
			[
				asleep(20 * HOUR),
				awake(30 * HOUR),
				asleep(44 * HOUR),
				awake(54 * HOUR),
			],
			18 * HOUR,
			56 * HOUR,
			false,
			false,
		);
		expect(line).toEqual({ kind: "slept", hours: 20 });
	});

	it("sagt, seit wann Mochipo schläft – aber nur, wenn es in der Pause eingeschlafen ist", () => {
		expect(
			awayLine([asleep(21 * HOUR)], 20 * HOUR, 24.5 * HOUR, false, true),
		).toEqual({ kind: "sleeping", hours: 3 });
		// Schon einmal geschlafen, dann wieder eingeschlafen: seit dem letzten Einschlafen
		expect(
			awayLine(
				[awake(6 * HOUR), asleep(21 * HOUR)],
				2 * HOUR,
				23 * HOUR,
				true,
				true,
			),
		).toEqual({ kind: "sleeping", hours: 2 });
		// Schlief es schon beim Weggehen, ist der Beginn unbekannt
		expect(awayLine([], 23 * HOUR, 26 * HOUR, true, true)).toBeUndefined();
	});

	it("sagt nichts, wenn ein Urlaub in der Pause lag", () => {
		expect(
			awayLine(
				[{ minute: 30 * HOUR, kind: "vacation-over" }, awake(30 * HOUR)],
				20 * HOUR,
				31 * HOUR,
				true,
				false,
			),
		).toBeUndefined();
	});

	it("lässt Ereignisse außerhalb der Pause und kurze Nickerchen weg", () => {
		expect(
			awayLine(
				[asleep(1 * HOUR), awake(9 * HOUR)],
				10 * HOUR,
				12 * HOUR,
				false,
				false,
			),
		).toBeUndefined();
		// Ein Ereignis genau beim Weggehen gehört noch zur Zeit davor
		expect(
			awayLine([asleep(10 * HOUR)], 10 * HOUR, 14 * HOUR, false, true),
		).toBeUndefined();
		expect(
			awayLine(
				[asleep(11 * HOUR), awake(11 * HOUR + 20)],
				10 * HOUR,
				12 * HOUR,
				false,
				false,
			),
		).toBeUndefined();
		expect(awayLine([], 10 * HOUR, 12 * HOUR, false, false)).toBeUndefined();
	});
});

describe("planGreeting", () => {
	const createdAt = Date.UTC(2026, 11, 17, 8, 0);
	const baby = (minute: number, change: Partial<PetState> = {}): PetState => ({
		...initialState(60, null),
		stage: "baby",
		form: "baby",
		minute,
		...change,
	});
	const left = (minute: number, sleeping = false) => ({
		createdAt,
		seen: { at: createdAt + minute * MINUTE_MS, asleep: sleeping },
	});

	it("rechnet die Pause in Uhr-Minuten des Tiers", () => {
		expect(planGreeting(baby(100), left(71), [], false)).toBeUndefined();
		expect(planGreeting(baby(100), left(70), [], false)?.size).toBe("small");
		expect(planGreeting(baby(8 * HOUR), left(HOUR), [], false)?.size).toBe(
			"big",
		);
	});

	it("begrüßt nicht ohne Wegsehen, als Ei, nach dem Abschied und wenn ein Moment ansteht", () => {
		expect(planGreeting(baby(500), { createdAt }, [], false)).toBeUndefined();
		const egg = { ...baby(500), stage: "egg", form: "egg" } as PetState;
		expect(planGreeting(egg, left(0), [], false)).toBeUndefined();
		const gone = baby(500, {
			death: { minute: 400, cause: "hunger" },
		} as Partial<PetState>);
		expect(planGreeting(gone, left(0), [], false)).toBeUndefined();
		expect(planGreeting(baby(500), left(0), [], true)).toBeUndefined();
	});

	it("bringt die Zeile mit, aber nicht im Urlaub", () => {
		const events = [awake(9 * HOUR)];
		expect(
			planGreeting(baby(10 * HOUR), left(2 * HOUR, true), events, false)?.line,
		).toEqual({ kind: "slept", hours: 7 });
		const resting = baby(10 * HOUR, { vacation: { since: 3 * HOUR } });
		expect(planGreeting(resting, left(2 * HOUR, true), events, false)).toEqual({
			size: "big",
			line: undefined,
		});
	});
});
