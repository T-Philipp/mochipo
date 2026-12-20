import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CLIPS } from "./clips";
import { EFFECT_SPRITES } from "./effects";
import { MOODS } from "./moods";

describe("Bilder aus Blender", () => {
	it("liefern die Effekt-Bilder in der Reihenfolge, die der Code erwartet", () => {
		const meta = JSON.parse(
			readFileSync(
				join(import.meta.dirname, "../../public/figuren/effekte.json"),
				"utf8",
			),
		) as { sprites: string[] };
		expect(meta.sprites).toEqual([...EFFECT_SPRITES]);
	});
});

describe("MOODS", () => {
	it("nutzen als Haltung nur Schleifen", () => {
		for (const [name, mood] of Object.entries(MOODS))
			expect(CLIPS[mood.clip].loop, name).toBe(true);
	});
});
