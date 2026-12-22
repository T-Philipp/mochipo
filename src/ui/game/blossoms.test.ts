import { describe, expect, it } from "vitest";
import { BALANCE } from "../../core/balance";
import { initialState } from "../../core/state";
import type { PetState } from "../../core/types";
import { FEEL } from "../../scene/feel";
import {
	beatsRecord,
	type Drop,
	FIRST_DROP_MS,
	paceAt,
	planDrops,
	pointsOf,
	resultOf,
} from "./blossoms";
import { canPlay, countsForMood } from "./rounds";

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

const SEEDS = [1, 7, 42, 99, 1234];
const { golden, lives, seconds, toWin } = BALANCE.minigame;
const landing = (drop: Drop) => drop.at / 1000 + drop.fall;

describe("Blüten fangen: Planung", () => {
	it("endet von selbst: Alle Blüten landen nacheinander in der Spielzeit und auf der Bühne", () => {
		for (const seed of SEEDS)
			for (const skill of [0, 1, 2] as const) {
				const drops = planDrops(skill, 1.2, seeded(seed));
				const landings = drops.map(landing);
				for (let i = 1; i < landings.length; i++)
					expect(landings[i]).toBeGreaterThan(landings[i - 1] ?? 0);
				expect(landings.at(-1)).toBeLessThanOrEqual(seconds + 0.01);
				expect(landings.at(-1)).toBeGreaterThan(seconds - 2);
				for (const drop of drops) {
					expect(drop.at).toBeGreaterThanOrEqual(FIRST_DROP_MS - 1);
					expect(Math.abs(drop.x)).toBeLessThan(1.2);
				}
			}
	});

	it("wird immer schneller, und wer gut ist, beginnt schneller", () => {
		expect(paceAt(0)).toEqual({
			gap: BALANCE.minigame.gapSeconds[0],
			fall: BALANCE.minigame.fallSeconds[0],
		});
		expect(paceAt(20).gap).toBeLessThan(paceAt(5).gap);
		expect(paceAt(20).fall).toBeLessThan(paceAt(5).fall);
		const [easy, , hard] = ([0, 1, 2] as const).map((skill) =>
			planDrops(skill, 1, seeded(5)),
		);
		expect(hard?.[0]?.fall).toBeLessThan(easy?.[0]?.fall ?? 0);
		expect(hard?.length).toBeGreaterThan(easy?.length ?? 0);
	});

	it("bleibt fair: Mochipo kann jede Blüte erreichen", () => {
		for (const seed of SEEDS) {
			const drops = planDrops(2, 1, seeded(seed));
			for (let i = 1; i < drops.length; i++) {
				const [before, drop] = [drops[i - 1], drops[i]];
				if (!before || !drop) continue;
				const time = landing(drop) - landing(before);
				const way = Math.abs(drop.x - before.x);
				// In einem Schub liegen sie so dicht, dass Mochipos Breite reicht
				if (way > 0.23)
					expect(way).toBeLessThanOrEqual((2 / FEEL.crossSeconds) * time);
			}
		}
	});

	it("streut goldene ein, die schneller fallen und mehr zählen", () => {
		for (const seed of SEEDS) {
			const drops = planDrops(0, 1, seeded(seed));
			const gold = drops.filter((drop) => drop.golden);
			expect(gold.length).toBeGreaterThanOrEqual(2);
			expect(gold.length).toBeLessThan(drops.length / 5);
			for (const drop of gold)
				expect(drop.fall).toBeLessThan(
					drops[drops.indexOf(drop) - 1]?.fall ?? 0,
				);
		}
		expect(pointsOf({ golden: true })).toBe(golden.points);
		expect(pointsOf({ golden: false })).toBe(1);
	});

	it("gibt jeder Blüte einen eigenen Namen, auch über Runden hinweg", () => {
		const names = [
			...planDrops(0, 1, seeded(3), 0),
			...planDrops(0, 1, seeded(3), 1),
		].map((drop) => drop.name);
		expect(new Set(names).size).toBe(names.length);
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
	it("steht fest, wenn die Herzen weg sind oder alle Blüten unten", () => {
		const running = { points: toWin, missed: lives - 1, left: 1 };
		expect(resultOf(running)).toBeUndefined();
		expect(resultOf({ ...running, left: 0 })).toBe("won");
		expect(resultOf({ ...running, missed: lives })).toBe("won");
		expect(resultOf({ ...running, missed: lives, points: toWin - 1 })).toBe(
			"lost",
		);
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
