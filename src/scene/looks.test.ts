import { describe, expect, it } from "vitest";
import { CATALOG } from "../core/forms";
import { FIGURES } from "./figure";
import { cracksFor, type Look, lookFor } from "./looks";

/** Die Figur, wie sie gerendert wurde. */
const plain = (figure: string): Look => ({
	figure,
	hue: 0,
	saturation: 1,
	scale: 1,
	choices: {},
});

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
			expect(lookFor(form, stage)).toEqual(plain(form));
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
		expect(lookFor("gibt-es-nicht", "adult")).toEqual(plain("adult-balanced"));
		expect(FIGURES).toContain(lookFor("gibt-es-nicht", "adult")?.figure);
	});
});
