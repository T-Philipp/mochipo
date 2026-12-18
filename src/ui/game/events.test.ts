import { describe, expect, it } from "vitest";
import { BALANCE } from "../../core/balance";
import {
	type EventContext,
	jubileeOn,
	pickEvent,
	possible,
	secondComes,
	variantOf,
	weatherHere,
} from "./events";

const DECEMBER = 11;
const JULY = 6;
const OCTOBER = 9;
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
		// Seit M3.23 kommt im Zimmer auch der Marienkäfer
		expect(pickEvent({ ...base, last: "butterfly" }, 0)).toBe("bird");
		expect(pickEvent({ ...base, last: "butterfly" }, 0.99)).toBe("ladybug");
		// In der Küche gibt es nur den Schmetterling: nach ihm kommt dort nichts
		expect(
			pickEvent({ ...base, place: "kitchen", last: "butterfly" }, 0.5),
		).toBeUndefined();
	});

	it("lässt es im Winter einmal je Besuch auf der Wiese schneien", () => {
		expect(weatherHere("meadow", DECEMBER, false, 0.9)).toBe("snow");
		expect(weatherHere("meadow", 0, false, 0)).toBe("snow");
		expect(weatherHere("meadow", 1, false, 0.9)).toBe("snow");
		expect(weatherHere("meadow", 2, false, 0.9)).toBeUndefined();
		expect(weatherHere("meadow", JULY, false, 0.9)).toBeUndefined();
		expect(weatherHere("room", DECEMBER, false, 0)).toBeUndefined();
		expect(weatherHere("meadow", DECEMBER, true, 0)).toBeUndefined();
		// Das Wetter wird nie als gewöhnliches Ereignis gewählt
		for (const roll of [0, 0.5, 0.99])
			expect(["butterfly", "ladybug"]).toContain(
				pickEvent({ ...base, place: "meadow", month: DECEMBER }, roll),
			);
	});

	it("bringt manchmal einen Schauer, nie im Winter, und im Herbst sonst Blätter (M3.23)", () => {
		const chance = BALANCE.events.rainChance;
		expect(weatherHere("meadow", JULY, false, chance - 0.01)).toBe("rain");
		expect(weatherHere("meadow", JULY, false, chance)).toBeUndefined();
		expect(weatherHere("meadow", OCTOBER, false, chance - 0.01)).toBe("rain");
		expect(weatherHere("meadow", OCTOBER, false, 0.9)).toBe("leaves");
		expect(weatherHere("meadow", DECEMBER, false, 0)).toBe("snow");
		expect(weatherHere("kitchen", JULY, false, 0)).toBeUndefined();
		expect(weatherHere("meadow", JULY, true, 0)).toBeUndefined();
	});

	it("setzt den Marienkäfer ins Zimmer und auf die Wiese (M3.23)", () => {
		expect(possible("ladybug", base)).toBe(true);
		expect(possible("ladybug", { ...base, place: "meadow" })).toBe(true);
		expect(possible("ladybug", { ...base, place: "bath" })).toBe(false);
	});

	it("jubelt an runden Lebenstagen zuerst, sonst nie (M3.23)", () => {
		expect(BALANCE.events.jubileeDays.every((day) => jubileeOn(day))).toBe(
			true,
		);
		expect(jubileeOn(9)).toBe(false);
		expect(jubileeOn(60)).toBe(false);
		// Vor dem Traum, nur bei der Ankunft im Zimmer
		expect(pickEvent({ ...base, slept: true, jubilee: true }, 0.5)).toBe(
			"jubilee",
		);
		expect(possible("jubilee", { ...base, jubilee: false })).toBe(false);
		expect(
			possible("jubilee", { ...base, arrival: false, jubilee: true }),
		).toBe(false);
		// Kein gewöhnliches Ereignis
		for (const roll of [0, 0.5, 0.99])
			expect(pickEvent(base, roll)).not.toBe("jubilee");
	});

	it("bringt selten ein zweites Ereignis und wählt Fassungen gleichmäßig", () => {
		expect(secondComes(0.1)).toBe(true);
		expect(secondComes(0.5)).toBe(false);
		expect(variantOf(["a", "b", "c"], 0)).toBe("a");
		expect(variantOf(["a", "b", "c"], 0.5)).toBe("b");
		expect(variantOf(["a", "b", "c"], 0.999)).toBe("c");
	});
});
