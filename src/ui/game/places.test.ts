import { describe, expect, it } from "vitest";
import atlas from "../../../public/figuren/gegenstaende.json";
import { PREFERENCE_IDS } from "../../core/forms";
import { initialState } from "../../core/state";
import type { PetState } from "../../core/types";
import { BACKDROPS } from "../../scene/layout";
import {
	callsOf,
	HOME,
	ITEMS,
	itemsAt,
	levelOf,
	NEEDS,
	PLACES,
	type PlaceName,
	placeOf,
} from "./places";

const pet = { createdAt: 0 };
const HOUR = 60;

const baby = (change: Partial<PetState> = {}): PetState => ({
	...initialState(60, null),
	stage: "baby",
	form: "baby",
	minute: 14 * HOUR,
	fullness: 2,
	mood: 2,
	...change,
});

describe("Orte", () => {
	it("hat für jede Blase genau einen Ort", () => {
		const needs = Object.values(PLACES).map((place) => place.need);
		expect([...needs].sort()).toEqual([...NEEDS].sort());
		for (const need of NEEDS) expect(PLACES[placeOf(need)].need).toBe(need);
		expect(placeOf("sleep")).toBe(HOME);
	});

	it("zeigt jeden Ort mit einem vorhandenen Hintergrund, mit und ohne Licht", () => {
		for (const place of Object.values(PLACES)) {
			expect(BACKDROPS).toContain(place.setting);
			expect(BACKDROPS).toContain(`${place.setting}-dark`);
		}
	});

	it("legt nur bekannte Gegenstände an die Orte", () => {
		for (const place of Object.values(PLACES))
			for (const item of place.items) expect(ITEMS[item]).toBeDefined();
	});

	it("führt jede Pflege des Kerns über einen Gegenstand", () => {
		const cares = new Set(Object.values(ITEMS).map((item) => item.care));
		for (const care of ["meal", "snack", "medicine", "wash", "toy", "light"])
			expect(cares).toContain(care);
		// Häufchen macht man direkt im Zimmer weg (eigene Knöpfe), Flecken im Bad (AE2)
		expect(PLACES.room.poops).toBe(true);
		// Spielen ist das Minispiel: Der Blütenbaum auf der Wiese startet es (M2.6)
		expect(PLACES.meadow.items).toContain("tree");
	});

	it("findet jedes Bild der Gegenstände im Bild aus Blender", () => {
		const ids = new Set(atlas.sprites.map((sprite) => sprite.id));
		for (const item of Object.values(ITEMS)) {
			if (!("prop" in item)) continue;
			expect(ids, item.prop.sprite).toContain(item.prop.sprite);
			if ("dark" in item.prop) expect(ids).toContain(item.prop.dark);
		}
		// Was die Bühne selbst setzt: Häufchen, Blüten, Glanz der Bälle
		for (const id of [
			"poop",
			"petal",
			"shine",
			"bush",
			"leaf",
			"spot-mud",
			"spot-grass",
			"spot-crumbs",
			"bubble",
			"meal-soup",
			"meal-fruit",
		])
			expect(ids).toContain(id);
	});

	it("nimmt im Minispiel den Ball von der Wiese", () => {
		const state = baby();
		expect(itemsAt("meadow", state)).toContain("ball");
		expect(itemsAt("meadow", state, true)).not.toContain("ball");
		// Beim Kochen (M3.23) stehen in der Küche nur Topf und Zutaten
		expect(itemsAt("kitchen", state)).toContain("meal");
		expect(itemsAt("kitchen", state, true)).toEqual([]);
		expect(itemsAt("meadow", state, true)).toContain("tree");
	});

	it("liest die Füllstände der Blasen aus dem Zustand", () => {
		const state = baby({ fullness: 1, mood: 3, poops: 2 });
		expect(levelOf("hunger", state, pet)).toBe(1);
		expect(levelOf("mood", state, pet)).toBe(3);
		expect(levelOf("clean", state, pet)).toBe(2);
	});

	it("bringt die Medizin bei Krankheit an jeden Ort", () => {
		const sick = baby({ illness: { dosesLeft: 1 } });
		for (const place of Object.keys(PLACES) as PlaceName[]) {
			expect(itemsAt(place, baby())).not.toContain("medicine");
			expect(itemsAt(place, sick)).toContain("medicine");
		}
	});
});

describe("Rufen der Blasen", () => {
	it("Hunger, Laune und Sauberkeit rufen fast leer, die Schlaf-Blase nach dem Licht", () => {
		expect(callsOf("hunger", baby({ fullness: 1 }), pet)).toBe(true);
		expect(callsOf("hunger", baby({ fullness: 2 }), pet)).toBe(false);
		expect(callsOf("clean", baby({ poops: 3 }), pet)).toBe(true);
		// Schlafend bei Licht ruft sie, ohne Licht nicht – die Kraft ist in beiden Fällen gleich
		const night = { minute: 23 * HOUR, asleep: true };
		expect(callsOf("sleep", baby({ ...night, lightOn: true }), pet)).toBe(true);
		expect(callsOf("sleep", baby({ ...night, lightOn: false }), pet)).toBe(
			false,
		);
		expect(levelOf("sleep", baby({ ...night, lightOn: true }), pet)).toBe(
			levelOf("sleep", baby({ ...night, lightOn: false }), pet),
		);
	});
});

describe("Sauberkeit mit zwei Ursachen (M2.15 f, AE2)", () => {
	it("führt zu den Häufchen ins Zimmer, sonst ins Bad", () => {
		expect(placeOf("clean", { poops: 1 })).toBe(HOME);
		expect(placeOf("clean", { poops: 0 })).toBe("bath");
		expect(placeOf("hunger", { poops: 2 })).toBe("kitchen");
	});
});

describe("Andenken (M3.18)", () => {
	it("haben je Vorliebe ein Bild unter den Gegenständen", () => {
		const ids = new Set(atlas.sprites.map((sprite) => sprite.id));
		for (const preference of PREFERENCE_IDS)
			expect(ids, preference).toContain(`keep-${preference}`);
	});
});
