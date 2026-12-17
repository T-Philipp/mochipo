import { describe, expect, it } from "vitest";
import { BALANCE } from "../../core/balance";
import { initialState } from "../../core/state";
import type { PetState } from "../../core/types";
import {
	canPlay,
	counts,
	FIRST_DROP_MS,
	planDrops,
	resultOf,
} from "./blossoms";

const rules = BALANCE.minigame;
const state = (change: Partial<PetState> = {}): PetState => ({
	...initialState(60, null),
	stage: "baby",
	form: "baby",
	...change,
});

/** Vorhersagbarer Zufall für die Tests. */
function seeded(seed: number) {
	let value = seed;
	return () => {
		value = (value * 1103515245 + 12345) % 2147483648;
		return value / 2147483648;
	};
}

describe("Blüten fangen: Planung", () => {
	it("lässt alle Blüten in der Spielzeit fallen, nacheinander und innerhalb der Bühne", () => {
		for (const seed of [1, 7, 42, 99]) {
			const drops = planDrops(rules, 1.2, seeded(seed));
			expect(drops).toHaveLength(rules.blossoms);
			expect(drops[0]?.at).toBe(FIRST_DROP_MS);
			const times = drops.map((drop) => drop.at);
			expect([...times].sort((a, b) => a - b)).toEqual(times);
			const last = times.at(-1) ?? 0;
			// Die letzte ist nach rund `seconds` am Boden
			expect(last + rules.fallSeconds * 1000).toBeLessThanOrEqual(
				rules.seconds * 1000 + FIRST_DROP_MS,
			);
			for (const drop of drops) expect(Math.abs(drop.x)).toBeLessThan(1.2);
		}
	});

	it("schickt Mochipo hin und her: nie zweimal an dieselbe Stelle", () => {
		const drops = planDrops(rules, 1, () => 0.5);
		for (let i = 1; i < drops.length; i++)
			expect(
				Math.abs((drops[i]?.x ?? 0) - (drops[i - 1]?.x ?? 0)),
			).toBeGreaterThan(0.29);
	});

	it("gibt jeder Blüte einen eigenen Namen, auch über Runden hinweg", () => {
		const names = [
			...planDrops(rules, 1, seeded(3), 0),
			...planDrops(rules, 1, seeded(3), 1),
		].map((drop) => drop.name);
		expect(new Set(names).size).toBe(names.length);
	});
});

describe("Blüten fangen: Ergebnis", () => {
	it("steht erst fest, wenn alle Blüten unten sind", () => {
		expect(resultOf({ caught: rules.toWin, missed: 0 })).toBeUndefined();
		expect(
			resultOf({ caught: rules.toWin, missed: rules.blossoms - rules.toWin }),
		).toBe("won");
		expect(
			resultOf({
				caught: rules.toWin - 1,
				missed: rules.blossoms - rules.toWin + 1,
			}),
		).toBe("lost");
	});

	it("zählt nur, solange die Laune nicht voll ist", () => {
		expect(counts(state({ mood: 3 }))).toBe(true);
		expect(counts(state({ mood: 4 }))).toBe(false);
	});

	it("startet nicht, wenn Mochipo krank ist, schläft oder noch ein Ei ist", () => {
		expect(canPlay(state())).toBe(true);
		expect(canPlay(state({ illness: { dosesLeft: 2 } }))).toBe(false);
		expect(canPlay(state({ asleep: true }))).toBe(false);
		expect(canPlay(state({ stage: "egg", form: "egg" }))).toBe(false);
	});
});
