import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BACKDROPS } from "../src/scene/layout.ts";
import { CSS, OUT, renderAll, withEdgeColors } from "./backdrops.ts";

describe("Hintergründe", () => {
	const all = renderAll();

	it("gibt es für jeden Ort der Szene, mit und ohne Licht, die Wiese auch morgens und abends", () => {
		expect([...all.keys()].sort()).toEqual([...BACKDROPS].sort());
	});

	it("stimmen mit dem Generator überein (nicht von Hand ändern, `npm run backdrops`)", () => {
		for (const [file, svg] of all)
			expect(readFileSync(join(OUT, `${file}.svg`), "utf8")).toBe(svg);
		const sheet = readFileSync(CSS, "utf8");
		expect(withEdgeColors(sheet)).toBe(sheet);
	});

	it("bleiben klein und laden nichts von außen", () => {
		for (const svg of all.values()) {
			expect(svg.length).toBeLessThan(16_000);
			expect(svg).not.toMatch(/href="(https?:)?\/\//);
		}
	});

	it("haben eindeutige IDs je Bild", () => {
		for (const svg of all.values()) {
			const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);
			expect(new Set(ids).size).toBe(ids.length);
		}
	});
});
