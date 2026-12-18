import { describe, expect, it } from "vitest";
import { BALANCE } from "../core/balance";
import { HEFT, heftOf, pants, roundOf, slowness } from "./heft";

const NORMAL = BALANCE.stages.adult.normalWeight;
const at = (percent: number) =>
	heftOf({ stage: "adult", weight: (NORMAL * percent) / 100 });

describe("Gewicht in der Szene (M2.18)", () => {
	it("läuft stufenlos von leicht über normal bis rundlich", () => {
		const { minPercent, maxPercent } = BALANCE.weight;
		expect(at(100)).toBe(0);
		expect(at(maxPercent)).toBe(1);
		expect(at(minPercent)).toBe(-1);
		expect(at(400)).toBe(1);
		const steps = [50, 70, 90, 100, 110, 150, 200, 250].map(at);
		expect(steps).toEqual([...steps].sort((a, b) => a - b));
	});

	it("macht nur rundlich langsamer, leicht nicht", () => {
		expect(slowness(0)).toBe(1);
		expect(slowness(-1)).toBe(1);
		expect(slowness(1)).toBeCloseTo(1 + HEFT.slowdown);
		expect(roundOf(-0.5)).toBe(0);
	});

	it("schnauft erst ab einem spürbaren Gewicht", () => {
		expect(pants(at(102))).toBe(false);
		expect(pants(at(BALANCE.weight.maxPercent))).toBe(true);
	});
});
