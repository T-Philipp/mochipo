import { describe, expect, it } from "vitest";
import { DAY } from "../core/balance";
import { PREFERENCE_IDS, TRAIT_IDS } from "../core/forms";
import type { Traits } from "../core/types";
import { CLIPS } from "./clips";
import { EFFECTS } from "./effects";
import {
	habitChance,
	LIKE_ACTS,
	NO_QUIRKS,
	pickQuirkAct,
	quirksOf,
	VIGOR_LEAST,
	vigorOf,
} from "./quirks";
import { BOW, GOOD_NIGHT, TIDY } from "./reactions";

/** Alle Züge bei 0. */
const NONE = Object.fromEntries(TRAIT_IDS.map((id) => [id, 0])) as Traits;

describe("Eigenheiten", () => {
	it("ohne deutliche Vorliebe: wie sonst", () => {
		expect(quirksOf(NONE)).toEqual(NO_QUIRKS);
		expect(quirksOf({ ...NONE, nimble: 0.3, gourmet: 0.2 })).toEqual(NO_QUIRKS);
	});

	it("jede Vorliebe zeigt sich, je stärker, desto deutlicher", () => {
		const some = quirksOf({ ...NONE, gourmet: 0.6 });
		const full = quirksOf({ ...NONE, gourmet: 1 });
		expect(some.blush).toBeGreaterThan(0);
		expect(full.blush).toBeGreaterThan(some.blush);
		expect(quirksOf({ ...NONE, nimble: 1 }).bounce).toBeGreaterThan(1);
		expect(quirksOf({ ...NONE, cuddly: 1 }).softness).toBeGreaterThan(1);
		expect(quirksOf({ ...NONE, diligent: 1 }).upright).toBeGreaterThan(0);
		expect(quirksOf({ ...NONE, curious: 1 }).blinkEvery).toBeGreaterThan(1);
		expect(quirksOf({ ...NONE, waterbaby: 1 }).effects).toEqual({
			glisten: 1,
			drip: 1,
		});
	});

	it("Züge mischen sich: Einfälle mehrerer Vorlieben, zusammen höchstens 60 %", () => {
		const both = quirksOf({ ...NONE, curious: 1, gourmet: 1 });
		expect(both.acts.map((act) => act.reaction)).toEqual([
			LIKE_ACTS.curious,
			LIKE_ACTS.gourmet,
		]);
		const all = quirksOf(
			Object.fromEntries(
				PREFERENCE_IDS.map((id) => [id, 1]),
			) as unknown as Traits,
		);
		const share = all.acts.reduce((sum, act) => sum + act.weight, 0);
		expect(share).toBeCloseTo(0.6);
	});

	it("wählt Einfälle nach Gewicht, sonst einen eigenen", () => {
		const quirks = quirksOf({ ...NONE, curious: 1 });
		const weight = quirks.acts[0]?.weight ?? 0;
		expect(pickQuirkAct(quirks, weight - 0.01)).toBe(LIKE_ACTS.curious);
		expect(pickQuirkAct(quirks, weight + 0.01)).toBeUndefined();
		expect(pickQuirkAct(NO_QUIRKS, 0)).toBeUndefined();
	});

	it("der Senior wird mit jedem Tag ruhiger, bis zu einer Grenze", () => {
		const senior = (days: number) =>
			vigorOf({
				stage: "senior",
				stageEnteredAt: 10 * DAY,
				livedMinutes: 10 * DAY + days * DAY,
			});
		expect(
			vigorOf({ stage: "adult", stageEnteredAt: 0, livedMinutes: DAY }),
		).toBe(1);
		expect(senior(0)).toBe(1);
		expect(senior(2)).toBeLessThan(senior(1));
		expect(senior(30)).toBe(VIGOR_LEAST);
		const calm = quirksOf(NONE, senior(5));
		expect(calm.tempo).toBeLessThan(1);
		expect(calm.idleEvery).toBeGreaterThan(1);
	});

	it("brave Gewohnheiten erst ab 50 % Erziehung, mit steigender öfter", () => {
		expect(habitChance(0)).toBe(0);
		expect(habitChance(49)).toBe(0);
		expect(habitChance(50)).toBe(0);
		expect(habitChance(75)).toBeGreaterThan(0);
		expect(habitChance(100)).toBeGreaterThan(habitChance(75));
		expect(habitChance(100)).toBeLessThanOrEqual(1);
	});

	it("nennt nur Bewegungen und Effekte, die es gibt – für jede Form dieselben", () => {
		const reactions = [...Object.values(LIKE_ACTS), BOW, GOOD_NIGHT, TIDY];
		for (const reaction of reactions) {
			if (reaction.clip) expect(CLIPS).toHaveProperty(reaction.clip);
			for (const effect of reaction.effects ?? [])
				expect(EFFECTS).toHaveProperty(effect);
		}
	});
});
