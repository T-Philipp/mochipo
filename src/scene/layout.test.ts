import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BACKDROPS, FIGURE_PER_HEIGHT, GROUND, isDark } from "./layout";

const css = readFileSync(join(import.meta.dirname, "scene.css"), "utf8");

describe("Maße der Szene", () => {
	it("stimmen in Bühne und Stylesheet überein", () => {
		// Sonst steht die Figur neben dem Teppich
		expect(css).toContain(`--ground: ${GROUND * 100}%;`);
		expect(css).toContain(`--unit: min(100vw, 100dvh * ${FIGURE_PER_HEIGHT});`);
	});

	it("haben zu jedem Hintergrund ein Bild und die Farben dahinter", () => {
		for (const name of BACKDROPS) {
			expect(css).toContain(`.scene[data-backdrop="${name}"]`);
			expect(() =>
				readFileSync(join(import.meta.dirname, `backdrops/${name}.svg`)),
			).not.toThrow();
		}
	});
});

describe("Hintergründe", () => {
	it("erkennen den Ort ohne Licht an seinem Namen", () => {
		expect(BACKDROPS.filter(isDark)).toEqual([
			"room-dark",
			"kitchen-dark",
			"bath-dark",
			"meadow-dark",
		]);
	});
});
