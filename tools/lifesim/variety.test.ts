import { describe, expect, it } from "vitest";
import { type LifeResult, live } from "./life";
import {
	CHILDREN,
	type Child,
	countBy,
	repeats,
	shift,
	VARIETY_DAYS,
	varietyOf,
} from "./variety";

const counts = (record: Record<string, number>) =>
	new Map(Object.entries(record));

describe("Kennzahlen der Vielfalt", () => {
	it("zählt, wie oft zwei Eier gleich ausfallen", () => {
		expect(repeats(counts({ a: 5 }))).toBe(1);
		expect(repeats(counts({ a: 1, b: 1, c: 1 }))).toBe(0);
		// Vier Eier, sechs Paare, davon zwei gleich
		expect(repeats(counts({ a: 2, b: 2 }))).toBeCloseTo(2 / 6);
		expect(repeats(counts({ a: 1 }))).toBeNaN();
	});

	it("misst, bei wie vielen Eiern sich zwei Verteilungen unterscheiden", () => {
		expect(shift(counts({ a: 3 }), counts({ a: 9 }))).toBe(0);
		expect(shift(counts({ a: 3 }), counts({ b: 3 }))).toBe(1);
		expect(shift(counts({ a: 1, b: 1 }), counts({ a: 2 }))).toBeCloseTo(0.5);
	});

	it("zählt nach einem Merkmal", () => {
		expect(countBy(["ab", "ac", "b"], (word) => word[0] ?? "")).toEqual(
			counts({ a: 2, b: 1 }),
		);
	});
});

describe("Dasselbe Kind, neues Ei", () => {
	it("je Alltag jeder Liebling mit jeder Erziehung, alle verschieden", () => {
		const everyday = new Set(CHILDREN.map((child) => child.everyday.id));
		expect(everyday.size).toBe(4);
		expect(CHILDREN).toHaveLength(everyday.size * 21);
		expect(new Set(CHILDREN.map(({ profile }) => profile.id)).size).toBe(
			CHILDREN.length,
		);
	});

	/** Schulkinder mit und ohne Liebling, lasch und streng erzogen. */
	const some = (everyday: string) =>
		CHILDREN.filter(
			(child: Child) =>
				child.everyday.id === everyday && child.discipline !== 0.5,
		);
	const raise = (children: readonly Child[], eggs: number): LifeResult[][] =>
		children.map(({ profile }) =>
			Array.from({ length: eggs }, (_, i) =>
				live(profile, i + 1, undefined, VARIETY_DAYS),
			),
		);

	it("bekommt meist ein anderes Mochipo, und die Erziehung ist zu spüren", () => {
		const children = some("schulkind");
		const lives = raise(children, 8);
		for (const life of lives.flat()) expect(life.adultForm).not.toBeNull();
		const [result] = varietyOf(children, lives);
		expect(result?.adult).toBeLessThan(0.4);
		expect(result?.teen).toBeLessThan(0.35);
		expect(result?.upbringing).toBeGreaterThan(0.35);
		expect(result?.gift).toBeGreaterThan(0.2);
		// Keine Form beherrscht alle
		const forms = [...(result?.adults.values() ?? [])];
		expect(Math.max(...forms) / lives.flat().length).toBeLessThan(0.35);
		expect(forms.length).toBeGreaterThanOrEqual(8);
		// Viele ganze Leben: auf der CI langsamer
	}, 30_000);

	it("wer viel streichelt, bekommt vor allem das verschmuste, aber nicht immer", () => {
		const children = some("streichler");
		const [result] = varietyOf(children, raise(children, 8));
		const all = [...(result?.adults.values() ?? [])].reduce((a, b) => a + b, 0);
		const cuddly = (result?.adults.get("adult-cuddly") ?? 0) / all;
		expect(cuddly).toBeGreaterThan(0.4);
		expect(cuddly).toBeLessThan(0.8);
	}, 30_000);
});
