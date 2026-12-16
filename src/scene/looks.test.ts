import { describe, expect, it } from "vitest";
import { CATALOG } from "../core/forms";
import { FIGURES } from "./figure";
import { lookFor, plainLook, tintColor, tintMatrix } from "./looks";

describe("lookFor", () => {
	it("gibt jeder Form des Kerns eine Figur, nur dem Ei nicht", () => {
		for (const form of CATALOG.forms) {
			const look = lookFor(form.id, form.stage);
			if (form.stage === "egg") expect(look, form.id).toBeUndefined();
			else expect(FIGURES, form.id).toContain(look?.figure);
		}
	});

	it("zeigt das Baby klein und alles danach groß", () => {
		expect(lookFor("baby", "baby")?.figure).toBe("baby");
		expect(lookFor("child-lively", "child")?.figure).toBe("adult");
		expect(lookFor("adult-cuddly", "senior")?.figure).toBe("adult");
	});

	it("färbt die Formen einer Stufe verschieden", () => {
		for (const stage of ["child", "teen", "adult"]) {
			const hues = CATALOG.forms
				.filter((form) => form.stage === stage)
				.map((form) => lookFor(form.id, stage)?.hue);
			expect(new Set(hues).size, stage).toBe(hues.length);
		}
	});

	it("lässt die Farbe im Alter verblassen und behält den Farbton", () => {
		const adult = lookFor("adult-cuddly", "adult");
		const senior = lookFor("adult-cuddly", "senior");
		expect(senior?.hue).toBe(adult?.hue);
		expect(adult?.saturation).toBe(1);
		expect(senior?.saturation).toBeLessThan(1);
	});

	it("fällt bei unbekannter Form oder Stufe auf die große Figur zurück", () => {
		expect(lookFor("gibt-es-nicht", "auch-nicht")).toEqual(plainLook("adult"));
	});
});

describe("tintMatrix", () => {
	const apply = (
		hue: number,
		saturation: number,
		color: [number, number, number],
	) => tintColor(tintMatrix(hue, saturation), color);

	it("lässt ohne Drehung alles, wie es ist", () => {
		const [r, g, b] = apply(0, 1, [120, 180, 240]);
		expect(r).toBeCloseTo(120);
		expect(g).toBeCloseTo(180);
		expect(b).toBeCloseTo(240);
	});

	it("lässt Grau bei jeder Drehung Grau", () => {
		for (const hue of [-175, -45, 65, 125]) {
			const [r, g, b] = apply(hue, 1, [128, 128, 128]);
			expect(r).toBeCloseTo(128, 0);
			expect(g).toBeCloseTo(128, 0);
			expect(b).toBeCloseTo(128, 0);
		}
	});

	it("macht aus Blau mit einer Drittel-Drehung eine andere Grundfarbe", () => {
		const [r, g, b] = apply(120, 1, [40, 60, 220]);
		expect(r).toBeGreaterThan(b);
		expect(r).toBeGreaterThan(g);
	});

	it("nimmt ohne Sättigung alle Farbe", () => {
		const [r, g, b] = apply(0, 0, [40, 60, 220]);
		expect(r).toBeCloseTo(g);
		expect(g).toBeCloseTo(b);
	});

	it("bleibt im gültigen Bereich", () => {
		for (const channel of apply(125, 1, [255, 0, 255])) {
			expect(channel).toBeGreaterThanOrEqual(0);
			expect(channel).toBeLessThanOrEqual(255);
		}
	});
});
