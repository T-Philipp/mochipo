import { describe, expect, it } from "vitest";
import { GALLERY_FORMS, hintFor } from "./gallery";

describe("Galerie", () => {
	it("zeigt alle 15 Formen, ohne das Ei, jede einmal", () => {
		expect(GALLERY_FORMS).toHaveLength(15);
		expect(GALLERY_FORMS).not.toContain("egg");
		expect(new Set(GALLERY_FORMS).size).toBe(15);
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
