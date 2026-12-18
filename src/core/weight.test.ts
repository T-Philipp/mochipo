import { describe, expect, it } from "vitest";
import { BALANCE, HOUR } from "./balance";
import { initialState } from "./state";
import { tick } from "./tick";
import type { PetState } from "./types";
import {
	changedWeight,
	metabolized,
	rescaled,
	roundness,
	weightBand,
	weightPercent,
} from "./weight";

const NORMAL = BALANCE.stages.child.normalWeight;
const numbers = BALANCE.weight;

const child = (change: Partial<PetState> = {}): PetState => ({
	...initialState(60, null),
	stage: "child",
	form: "child-lively",
	fullness: 3,
	mood: 3,
	weight: NORMAL,
	...change,
});

/** So viele Minuten Stoffwechsel hintereinander. */
function minutes(from: PetState, count: number): number {
	let state = from;
	for (let i = 0; i < count; i++)
		state = { ...state, weight: metabolized(state) };
	return state.weight;
}

describe("Gewicht in Prozent (M2.18)", () => {
	it("misst am Normalgewicht der Stufe", () => {
		expect(weightPercent(child())).toBe(100);
		expect(weightPercent(child({ weight: NORMAL * 1.5 }))).toBeCloseTo(150);
	});

	it("teilt in leicht, gut und rundlich", () => {
		const at = (percent: number) =>
			weightBand(child({ weight: (NORMAL * percent) / 100 }));
		expect(at(numbers.lightBelowPercent - 1)).toBe("light");
		expect(at(100)).toBe("fine");
		expect(at(numbers.roundAbovePercent)).toBe("fine");
		expect(at(numbers.roundAbovePercent + 1)).toBe("round");
	});

	it("zählt „rundlich“ von 0 an der Grenze bis 1 ab dem vollen Wert", () => {
		const at = (percent: number) =>
			roundness(child({ weight: (NORMAL * percent) / 100 }));
		expect(at(100)).toBe(0);
		expect(at(numbers.roundAbovePercent)).toBe(0);
		expect(
			at((numbers.roundAbovePercent + numbers.roundFullPercent) / 2),
		).toBeCloseTo(0.5);
		expect(at(numbers.roundFullPercent)).toBe(1);
		expect(at(numbers.maxPercent)).toBe(1);
	});

	it("wirkt beim Baby wie beim Erwachsenen", () => {
		const baby = changedWeight(
			{ stage: "baby", weight: BALANCE.stages.baby.normalWeight },
			10,
		);
		const adult = changedWeight(
			{ stage: "adult", weight: BALANCE.stages.adult.normalWeight },
			10,
		);
		expect(weightPercent(baby)).toBeCloseTo(110);
		expect(weightPercent(adult)).toBeCloseTo(110);
	});

	it("bleibt in den Grenzen", () => {
		const heavy = changedWeight(child({ weight: NORMAL * 2.4 }), 50);
		expect(weightPercent(heavy)).toBe(numbers.maxPercent);
	});

	it("behält beim Stufenwechsel den Anteil", () => {
		const round = { stage: "child", weight: NORMAL * 1.4 };
		expect(rescaled(round, "teen")).toBeCloseTo(
			BALANCE.stages.teen.normalWeight * 1.4,
		);
	});
});

describe("Stoffwechsel (M2.18, AS1)", () => {
	it("baut wach Übergewicht ab, bis zum Normalgewicht und nicht darunter", () => {
		const round = child({ weight: NORMAL * 1.5 });
		const hourLater = minutes(round, HOUR);
		expect(hourLater).toBeLessThan(round.weight);
		const lost = 100 - (100 * hourLater) / round.weight;
		expect(lost).toBeGreaterThan(0);
		expect(minutes(round, 30 * 24 * HOUR)).toBe(NORMAL);
	});

	it("baut viel Übergewicht schneller ab als wenig", () => {
		const loss = (percent: number) => {
			const from = child({ weight: (NORMAL * percent) / 100 });
			return from.weight - minutes(from, HOUR);
		};
		expect(loss(200)).toBeGreaterThan(loss(120));
	});

	it("ruht im Schlaf", () => {
		const round = child({ weight: NORMAL * 1.5, asleep: true });
		expect(minutes(round, 10 * HOUR)).toBe(round.weight);
		const hungry = child({ fullness: 0, asleep: true });
		expect(minutes(hungry, 10 * HOUR)).toBe(NORMAL);
	});

	it("nimmt bei leerer Sattheit ab, bis zur Untergrenze", () => {
		const hungry = child({ fullness: 0 });
		const hourLater = minutes(hungry, HOUR);
		expect(weightPercent({ ...hungry, weight: hourLater })).toBeCloseTo(
			100 - numbers.hungerPercentPerHour,
		);
		expect(
			weightPercent({ ...hungry, weight: minutes(hungry, 100 * HOUR) }),
		).toBe(numbers.minPercent);
	});

	it("nimmt hungrig nie langsamer ab als satt", () => {
		const heavy = (fullness: 0 | 3) =>
			child({ weight: NORMAL * 2.5, fullness });
		const lost = (fullness: 0 | 3) =>
			heavy(fullness).weight - minutes(heavy(fullness), HOUR);
		expect(lost(0)).toBeGreaterThanOrEqual(lost(3) - 1e-9);
	});

	it("bleibt satt beim Normalgewicht und darunter, wie es ist", () => {
		expect(minutes(child(), 10 * HOUR)).toBe(NORMAL);
		const light = child({ weight: NORMAL * 0.7 });
		expect(minutes(light, 10 * HOUR)).toBe(light.weight);
	});

	it("läuft im Minutentakt mit", () => {
		const pet = { createdAt: 0, seed: 1 };
		const round = child({ weight: NORMAL * 1.5, minute: 600 });
		expect(tick(round, pet).weight).toBeLessThan(round.weight);
	});
});
