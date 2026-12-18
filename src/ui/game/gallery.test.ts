import { describe, expect, it } from "vitest";
import { GALLERY_FORMS, hintFor } from "./gallery";

describe("Galerie", () => {
	it("zeigt alle Formen ohne das Ei, jede einmal (seit M3.14 23)", () => {
		expect(GALLERY_FORMS).toHaveLength(23);
		expect(GALLERY_FORMS).not.toContain("egg");
		expect(new Set(GALLERY_FORMS).size).toBe(23);
	});

	it("gibt Geheimformen einen eigenen Hinweis, den übrigen ihre Stufe", () => {
		expect(hintFor("secret-moon")).toEqual({
			kind: "secret",
			form: "secret-moon",
		});
		expect(hintFor("child-gentle")).toEqual({ kind: "stage", stage: "child" });
		expect(hintFor("adult-cuddly")).toEqual({ kind: "stage", stage: "adult" });
	});
});
