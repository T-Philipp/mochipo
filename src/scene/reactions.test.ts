import { describe, expect, it } from "vitest";
import { CLIPS } from "./clips";
import {
	CLEANED_ASLEEP,
	GREET_LOW,
	GREETINGS,
	GROWN,
	JOYS,
	MURMUR,
	PUSH,
	pickJoy,
	REACTIONS,
	RETURN_CHANCE,
	ROUSED,
	SLEEPY_PET,
	speaks,
	TIRED_ACTS,
	TUCKED_IN,
} from "./reactions";

describe("REACTIONS", () => {
	it("nutzen nur einmalige Animationen", () => {
		for (const [outcome, reaction] of Object.entries({
			...REACTIONS,
			GROWN,
		})) {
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

describe("Begrüßung", () => {
	const all = [
		...Object.values(GREETINGS).flatMap((byCharacter) =>
			Object.values(byCharacter),
		),
		GREET_LOW,
		MURMUR,
		ROUSED,
	];

	it("macht im Schlaf leise sauber: ohne Laut, Bewegung und offene Augen", () => {
		expect(speaks(CLEANED_ASLEEP)).toBe(false);
		expect(CLEANED_ASLEEP.eyes).toBeUndefined();
	});

	it("nutzt nur einmalige Animationen und bringt immer einen Laut mit", () => {
		for (const reaction of all) {
			if (reaction.clip) expect(CLIPS[reaction.clip].loop).toBe(false);
			expect(speaks(reaction)).toBe(true);
		}
	});

	it("wird mit der Pause größer: am größten mit Hüpfer und Herzen", () => {
		for (const character of ["calm", "playful", "cuddly"] as const) {
			const small = GREETINGS.small[character];
			const huge = GREETINGS.huge[character];
			expect(small.clip).toBeUndefined();
			expect(huge.clip).toBe("hop");
			expect(huge.effects).toContain("hearts");
			expect(huge.seconds).toBeGreaterThan(small.seconds);
		}
	});
});

describe("Freude beim Spielen", () => {
	it("hat je Charakter mehrere Freuden, alle mit Laut und ohne Endlos-Animation", () => {
		for (const joys of Object.values(JOYS)) {
			expect(joys.length).toBeGreaterThanOrEqual(3);
			for (const joy of joys) {
				expect(speaks(joy)).toBe(true);
				if (joy.clip) expect(CLIPS[joy.clip].loop).toBe(false);
			}
		}
		if (PUSH.clip) expect(CLIPS[PUSH.clip].loop).toBe(false);
	});

	it("wiederholt nie dieselbe Freude direkt hintereinander und erreicht jede", () => {
		for (const character of ["calm", "playful", "cuddly"] as const) {
			const seen = new Set<number>();
			let previous: number | undefined;
			for (let i = 0; i < 200; i++) {
				const { index } = pickJoy(character, (i * 0.37) % 1, previous);
				if (previous !== undefined) expect(index).not.toBe(previous);
				expect(index).toBeGreaterThanOrEqual(0);
				expect(index).toBeLessThan(JOYS[character].length);
				seen.add(index);
				previous = index;
			}
			expect(seen.size).toBe(JOYS[character].length);
		}
	});

	it("lässt verspielte Mochipos den Ball am öftesten zurückschubsen", () => {
		expect(RETURN_CHANCE.playful).toBeGreaterThan(RETURN_CHANCE.cuddly);
		expect(RETURN_CHANCE.cuddly).toBeGreaterThan(RETURN_CHANCE.calm);
	});
});

describe("Müde, aber lebendig, und ins Bett bringen", () => {
	it("hat mehrere müde Einfälle, Kuscheln und Zudecken, alle mit Laut", () => {
		expect(TIRED_ACTS.length).toBeGreaterThanOrEqual(3);
		for (const reaction of [...TIRED_ACTS, SLEEPY_PET, TUCKED_IN]) {
			expect(speaks(reaction)).toBe(true);
			if (reaction.clip) expect(CLIPS[reaction.clip].loop).toBe(false);
		}
		expect(TUCKED_IN.sound).toBe("yawn");
		expect(SLEEPY_PET.eyes).toBe("closed");
	});
});
