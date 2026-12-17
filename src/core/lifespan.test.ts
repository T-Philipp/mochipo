import { describe, expect, it } from "vitest";
import { BALANCE } from "./balance";
import { CATALOG, stageOf } from "./forms";
import { stageDone } from "./lifespan";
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
