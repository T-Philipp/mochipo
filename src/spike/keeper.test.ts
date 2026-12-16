import { describe, expect, it } from "vitest";
import { DAY } from "../core/balance";
import { initialState } from "../core/state";
import type { PetState } from "../core/types";
import { nextCare } from "./keeper";

/** Das Ei erscheint um 12 Uhr mittags Ortszeit (11 Uhr UTC, Abstand 60 Minuten). */
const pet = { createdAt: Date.UTC(2027, 0, 10, 11, 0) };
const at = (hours: number) => 2 * DAY + hours * 60 - 12 * 60;

/** Ein waches, zufriedenes Kind um 14 Uhr; es schläft von 20 bis 7 Uhr. */
const child = (change: Partial<PetState> = {}): PetState => ({
	...initialState(60, null),
	stage: "child",
	form: "child-lively",
	minute: at(14),
	fullness: 4,
	mood: 4,
	...change,
});

describe("Grundpflege im Sprung", () => {
	it("tut nichts, wenn alles gut ist, und nichts für Ei, Pause und Tod", () => {
		expect(nextCare(child(), pet)).toBeNull();
		expect(nextCare(child({ stage: "egg", fullness: 0 }), pet)).toBeNull();
		expect(nextCare(child({ vacation: { since: 0 }, fullness: 0 }), pet)).toBe(
			null,
		);
		const death = { cause: "hunger" as const, minute: 0 };
		expect(nextCare(child({ death, fullness: 0 }), pet)).toBeNull();
	});

	it("macht nachts das Licht aus und lässt Mochipo sonst schlafen", () => {
		expect(nextCare(child({ asleep: true, fullness: 0 }), pet)).toEqual({
			kind: "light-off",
		});
		expect(nextCare(child({ minute: at(20) }), pet)).toEqual({
			kind: "light-off",
		});
		expect(
			nextCare(child({ asleep: true, lightOn: false, fullness: 0 }), pet),
		).toBeNull();
	});

	it("erst Medizin, dann sauber machen, dann füttern, dann spielen", () => {
		const needy = child({
			illness: { dosesLeft: 1 },
			poops: 2,
			fullness: 1,
			mood: 1,
		});
		expect(nextCare(needy, pet)?.kind).toBe("medicine");
		expect(nextCare({ ...needy, illness: null }, pet)?.kind).toBe("clean");
		expect(nextCare({ ...needy, illness: null, poops: 0 }, pet)?.kind).toBe(
			"meal",
		);
		expect(
			nextCare({ ...needy, illness: null, poops: 0, fullness: 4 }, pet),
		).toEqual({ kind: "play", result: "won" });
	});

	it("füllt erst auf, wenn es knapp wird – dann aber bis oben", () => {
		expect(nextCare(child({ fullness: 3 }), pet)).toBeNull();
		expect(nextCare(child({ fullness: 2 }), pet)?.kind).toBe("meal");
		expect(nextCare(child({ fullness: 3 }), pet, true)?.kind).toBe("meal");
		expect(nextCare(child({ mood: 3 }), pet, true)?.kind).toBe("play");
	});
});
