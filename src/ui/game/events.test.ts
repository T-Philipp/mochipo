import { describe, expect, it } from "vitest";
import {
	type EventContext,
	pickEvent,
	possible,
	secondComes,
	snowsHere,
	variantOf,
} from "./events";

const DECEMBER = 11;
const JULY = 6;
const base: EventContext = {
	place: "room",
	arrival: true,
	slept: false,
	month: JULY,
	last: undefined,
};

describe("Kleine Ereignisse (M2.17 Schritt 2)", () => {
	it("bringt nach einer Nacht zuerst den Traum, sonst nie", () => {
		expect(pickEvent({ ...base, slept: true }, 0.9)).toBe("dream");
		expect(possible("dream", { ...base, arrival: false, slept: true })).toBe(
			false,
		);
		expect(possible("dream", base)).toBe(false);
		expect(possible("dream", { ...base, place: "meadow", slept: true })).toBe(
			false,
		);
	});

	it("setzt den Vogel nur ins Zimmer, den Schmetterling überallhin", () => {
		expect(possible("bird", base)).toBe(true);
		expect(possible("bird", { ...base, place: "kitchen" })).toBe(false);
		for (const place of ["room", "kitchen", "bath", "meadow"] as const)
			expect(possible("butterfly", { ...base, place })).toBe(true);
		expect(pickEvent({ ...base, place: "bath", arrival: false }, 0)).toBe(
			"butterfly",
		);
	});

	it("zeigt nie zweimal hintereinander dasselbe", () => {
		expect(pickEvent({ ...base, last: "bird" }, 0)).toBe("butterfly");
		expect(pickEvent({ ...base, last: "butterfly" }, 0.99)).toBe("bird");
		// In der Küche gibt es nur den Schmetterling: nach ihm kommt dort nichts
		expect(
			pickEvent({ ...base, place: "kitchen", last: "butterfly" }, 0.5),
		).toBeUndefined();
	});

	it("lässt es im Winter einmal je Besuch auf der Wiese schneien", () => {
		expect(snowsHere("meadow", DECEMBER, false)).toBe(true);
		expect(snowsHere("meadow", 0, false)).toBe(true);
		expect(snowsHere("meadow", 1, false)).toBe(true);
		expect(snowsHere("meadow", 2, false)).toBe(false);
		expect(snowsHere("meadow", JULY, false)).toBe(false);
		expect(snowsHere("room", DECEMBER, false)).toBe(false);
		expect(snowsHere("meadow", DECEMBER, true)).toBe(false);
		// Der Schnee wird nie als gewöhnliches Ereignis gewählt
		expect(pickEvent({ ...base, place: "meadow", month: DECEMBER }, 0.99)).toBe(
			"butterfly",
		);
	});

	it("bringt selten ein zweites Ereignis und wählt Fassungen gleichmäßig", () => {
		expect(secondComes(0.1)).toBe(true);
		expect(secondComes(0.5)).toBe(false);
		expect(variantOf(["a", "b", "c"], 0)).toBe("a");
		expect(variantOf(["a", "b", "c"], 0.5)).toBe("b");
		expect(variantOf(["a", "b", "c"], 0.999)).toBe("c");
	});
});
