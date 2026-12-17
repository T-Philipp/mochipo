import { describe, expect, it } from "vitest";
import { CATALOG } from "../core/forms";
import { FIGURES } from "./figure";
import { cracksFor, lookFor, plainLook, tintColor, tintMatrix } from "./looks";

describe("lookFor", () => {
	it("gibt jeder Form des Kerns ihre eigene Figur, auch dem Ei", () => {
		for (const form of CATALOG.forms)
			expect(lookFor(form.id, form.stage).figure, form.id).toBe(form.id);
	});

	it("zeigt am Ei mit dem Fortschritt mehr Risse", () => {
		expect(cracksFor(0)).toBe("none");
		expect(cracksFor(0.24)).toBe("none");
		expect(cracksFor(0.25)).toBe("1");
		expect(cracksFor(0.6)).toBe("2");
		expect(cracksFor(0.75)).toBe("3");
		expect(cracksFor(1)).toBe("3");
		expect(lookFor("egg", "egg", [], 0.5).choices).toEqual({ cracks: "2" });
	});

	it("hat für jede Figur eine Form im Kern", () => {
		const forms = CATALOG.forms.map((form) => form.id);
		for (const figure of FIGURES) expect(forms, figure).toContain(figure);
	});

	it("zeigt die Figur, wie sie gerendert wurde, solange Mochipo nicht alt ist", () => {
		for (const [form, stage] of [
			["baby", "baby"],
			["teen-wild", "teen"],
			["adult-cuddly", "adult"],
		] as const)
			expect(lookFor(form, stage)).toEqual(plainLook(form));
	});

	it("lässt die Knospe der Reifeform aufblühen", () => {
		expect(lookFor("adult-cuddly", "adult", ["bloom"])?.choices).toEqual({
			sprout: "bloom",
		});
		expect(lookFor("adult-cuddly", "adult", ["unbekannt"])).toEqual(
			lookFor("adult-cuddly", "adult"),
		);
	});

	it("macht Senioren zur verblassten Pusteblume, auch nach der Reifeform", () => {
		for (const growths of [[], ["bloom"]]) {
			const look = lookFor("adult-cuddly", "senior", growths);
			expect(look?.figure).toBe("adult-cuddly");
			expect(look?.choices).toEqual({ sprout: "seed" });
			expect(look?.saturation).toBeLessThan(1);
		}
	});

	it("fällt bei unbekannter Form auf die ausgeglichene Figur zurück", () => {
		expect(lookFor("gibt-es-nicht", "adult")).toEqual(
			plainLook("adult-balanced"),
		);
		expect(FIGURES).toContain(lookFor("gibt-es-nicht", "adult")?.figure);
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
