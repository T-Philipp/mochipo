import { describe, expect, it } from "vitest";
import { initialState } from "../../core/state";
import type { PetState } from "../../core/types";
import { EARLY_FINDS, LATE_FINDS } from "./finds";
import { dishesOf } from "./meals";
import { dishOn, findProps, itemProps, POOP_SPOTS, poopProps } from "./onStage";
import { ITEMS } from "./places";

const baby = (change: Partial<PetState> = {}): PetState => ({
	...initialState(60, null),
	stage: "baby",
	form: "baby",
	...change,
});

describe("Was auf der Bühne liegt", () => {
	it("zeigt auf den Tellern die zwei Gerichte zur Wahl", () => {
		const [right, left] = dishesOf(3);
		expect(dishOn("meal", 3)).toBe(right);
		expect(dishOn("meal-2", 3)).toBe(left);
		expect(dishOn("snack", 3)).toBeUndefined();
		const kitchen = itemProps(
			"kitchen",
			baby({ style: { ...baby().style, meals: 3 } }),
			false,
		);
		expect(kitchen.map((prop) => prop.sprite).slice(0, 2)).toEqual([
			right,
			left,
		]);
	});

	it("zeigt die Lampe bei Licht aus mit ihrem dunklen Bild", () => {
		const lamp = ITEMS.lamp.prop;
		const lit = itemProps("room", baby({ lightOn: true }), false);
		const dark = itemProps("room", baby({ lightOn: false }), false);
		expect(lit.find((prop) => prop.name === "lamp")?.sprite).toBe(lamp.sprite);
		expect(dark.find((prop) => prop.name === "lamp")?.sprite).toBe(lamp.dark);
	});

	it("legt Häufchen nur im Zimmer hin, so viele, wie es gibt", () => {
		expect(poopProps("room", 2).map((prop) => prop.name)).toEqual([
			"poop-0",
			"poop-1",
		]);
		expect(poopProps("room", 2)[1]).toMatchObject({
			x: POOP_SPOTS[1].x,
			z: POOP_SPOTS[1].row,
		});
		expect(poopProps("kitchen", 2)).toEqual([]);
	});

	it("legt frühe Funde vorn hin, späte aufs Wandbrett, Unbekanntes nicht", () => {
		const early = EARLY_FINDS[0];
		const late = LATE_FINDS[0];
		const teen = findProps([early, "find-nothing"], "teen", 0.6);
		expect(teen.map((prop) => prop.name)).toEqual([early]);
		expect(teen[0]?.kind).toBe("thing");
		const adult = findProps([early, late], "adult", 0.6);
		expect(adult.map((prop) => prop.name)).toEqual(["shelf", early, late]);
		expect(adult[2]?.kind).toBe("fixed");
	});
});
