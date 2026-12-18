import { describe, expect, it } from "vitest";
import { BALANCE } from "./balance";
import { CATALOG, stageOf } from "./forms";
import { stageDone, stageIsOver, stageMinutesLeft } from "./lifespan";
import { initialState } from "./state";

describe("stageDone", () => {
	const egg = stageOf("egg", CATALOG);
	const fresh = initialState(60, null);
	const minutes = (BALANCE.stages.egg.duration as { minutes: number }).minutes;

	it("zählt gelebte Zeit und Hilfe des Spielers", () => {
		expect(stageDone(egg, fresh)).toBe(0);
		expect(stageDone(egg, { ...fresh, livedMinutes: minutes / 2 })).toBe(0.5);
		expect(
			stageDone(egg, {
				...fresh,
				livedMinutes: minutes / 4,
				stageCredit: minutes / 4,
			}),
		).toBe(0.5);
	});

	it("bleibt zwischen 0 und 1", () => {
		expect(stageDone(egg, { ...fresh, livedMinutes: minutes * 3 })).toBe(1);
		expect(stageDone(egg, { ...fresh, stageEnteredAt: 5 })).toBe(0);
	});
});

describe("stageMinutesLeft (M3.19)", () => {
	const baby = {
		...initialState(60, null),
		stage: "baby" as const,
		stageEnteredAt: 100,
		stageCredit: 0,
	};
	const stage = stageOf("baby", CATALOG);
	const day = BALANCE.stages.baby.duration;

	it("zählt die gelebten Minuten bis zum Ende der Stufe, Hilfe eingerechnet", () => {
		if (day.kind !== "fixed") throw new Error("Das Baby hat eine feste Dauer");
		expect(stageMinutesLeft(stage, { ...baby, livedMinutes: 100 })).toBe(
			day.minutes,
		);
		expect(
			stageMinutesLeft(stage, { ...baby, livedMinutes: 160, stageCredit: 40 }),
		).toBe(day.minutes - 100);
	});

	it("wird null oder kleiner, wenn die Stufe um ist – wie stageIsOver", () => {
		if (day.kind !== "fixed") throw new Error("Das Baby hat eine feste Dauer");
		const over = { ...baby, livedMinutes: 100 + day.minutes + 30 };
		expect(stageMinutesLeft(stage, over)).toBe(-30);
		expect(stageIsOver(stage, over)).toBe(true);
		expect(stageIsOver(stage, { ...baby, livedMinutes: 101 })).toBe(false);
	});
});
