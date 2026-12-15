import { describe, expect, it } from "vitest";
import { CLIPS } from "./clips";
import { moodFor, REACTIONS, speaks } from "./expression";
import { START } from "./mock";

describe("moodFor", () => {
	it("wählt die dringendste Stimmung zuerst", () => {
		expect(moodFor(START)).toBe("content");
		expect(moodFor({ ...START, mood: 4 })).toBe("happy");
		expect(moodFor({ ...START, energy: 1 })).toBe("tired");
		expect(moodFor({ ...START, fullness: 1 })).toBe("hungry");
		expect(moodFor({ ...START, fullness: 1, energy: 0 })).toBe("hungry");
		expect(moodFor({ ...START, fullness: 0 })).toBe("sad");
		expect(moodFor({ ...START, whining: true, fullness: 0 })).toBe("whiny");
		expect(moodFor({ ...START, sick: true, whining: true })).toBe("sick");
		expect(moodFor({ ...START, lightOn: false, sick: true })).toBe("asleep");
	});
});

describe("REACTIONS", () => {
	it("nutzen nur einmalige Animationen", () => {
		for (const [outcome, reaction] of Object.entries(REACTIONS)) {
			if (reaction.clip) expect(CLIPS[reaction.clip].loop, outcome).toBe(false);
		}
	});

	it("wissen, ob sie einen eigenen Laut mitbringen", () => {
		expect(speaks(REACTIONS.played)).toBe(true);
		expect(speaks(REACTIONS.ate)).toBe(true);
		expect(speaks({ seconds: 1, eyes: "closed" })).toBe(false);
		expect(speaks(undefined)).toBe(false);
	});
});
