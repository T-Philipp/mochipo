import { describe, expect, it } from "vitest";
import { BALANCE } from "../../core/balance";
import { initialState } from "../../core/state";
import type { PetState } from "../../core/types";
import {
	beatsRecord,
	FIRST_DROP_MS,
	planDrops,
	resultOf,
	rulesFor,
} from "./blossoms";
import { canPlay, countsForMood } from "./rounds";

const rules = rulesFor(0);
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

describe("Blüten fangen: Stufe des Könnens", () => {
	it("bringt mit jeder Stufe mehr Blüten, die schneller fallen", () => {
		const [easy, middle, hard] = ([0, 1, 2] as const).map((skill) =>
			rulesFor(skill),
		);
		expect(easy).toEqual({
			blossoms: BALANCE.minigame.blossoms[0],
			seconds: BALANCE.minigame.seconds,
			toWin: BALANCE.minigame.toWin[0],
			fallSeconds: BALANCE.minigame.fallSeconds[0],
		});
		expect(middle?.blossoms).toBeGreaterThan(easy?.blossoms ?? 0);
		expect(hard?.blossoms).toBeGreaterThan(middle?.blossoms ?? 0);
		expect(hard?.fallSeconds).toBeLessThan(easy?.fallSeconds ?? 0);
	});

	it("plant auf jeder Stufe so viele Blüten, wie die Regeln sagen", () => {
		for (const skill of [0, 1, 2] as const) {
			const harder = rulesFor(skill);
			expect(planDrops(harder, 1, seeded(5))).toHaveLength(harder.blossoms);
		}
	});
});

describe("Blüten fangen: Rekord", () => {
	it("feiert erst, wenn eine spätere Runde den Rekord übertrifft", () => {
		expect(beatsRecord(6, undefined)).toBe(false);
		expect(beatsRecord(6, 6)).toBe(false);
		expect(beatsRecord(7, 6)).toBe(true);
	});
});

describe("Blüten fangen: Ergebnis", () => {
	it("steht erst fest, wenn alle Blüten unten sind", () => {
		expect(resultOf({ caught: rules.toWin, missed: 0 }, rules)).toBeUndefined();
		expect(
			resultOf(
				{ caught: rules.toWin, missed: rules.blossoms - rules.toWin },
				rules,
			),
		).toBe("won");
		expect(
			resultOf(
				{
					caught: rules.toWin - 1,
					missed: rules.blossoms - rules.toWin + 1,
				},
				rules,
			),
		).toBe("lost");
	});

	it("zählt nur, solange die Laune nicht voll ist", () => {
		expect(countsForMood(state({ mood: 3 }))).toBe(true);
		expect(countsForMood(state({ mood: 4 }))).toBe(false);
	});

	it("startet nicht, wenn Mochipo krank ist, schläft oder noch ein Ei ist", () => {
		expect(canPlay(state())).toBe(true);
		expect(canPlay(state({ illness: { dosesLeft: 2 } }))).toBe(false);
		expect(canPlay(state({ asleep: true }))).toBe(false);
		expect(canPlay(state({ stage: "egg", form: "egg" }))).toBe(false);
	});
});
