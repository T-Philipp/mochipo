import { describe, expect, it } from "vitest";
import { ballOf, LIFE_TIMES, pickLifeAct } from "./life";

describe("Mochipo lebt sichtbar (M2.15 d)", () => {
	it("hüpft zur Seite, spielt mit dem Ball, wenn einer da ist, und döst erst nach langer Ruhe", () => {
		const acts = (ball: boolean, quiet: number) =>
			new Set(
				Array.from({ length: 20 }, (_, i) => pickLifeAct(i / 20, quiet, ball)),
			);
		expect(acts(false, 0)).toEqual(new Set(["wander"]));
		expect(acts(true, 0)).toEqual(new Set(["wander", "ball"]));
		expect(acts(true, LIFE_TIMES.dozeAfter)).toEqual(
			new Set(["wander", "ball", "doze"]),
		);
	});

	it("findet den Ball im Zimmer und auf der Wiese, nicht im Bad", () => {
		expect(ballOf("room")).toBe("toy");
		expect(ballOf("meadow")).toBe("ball");
		expect(ballOf("bath")).toBeUndefined();
	});
});
