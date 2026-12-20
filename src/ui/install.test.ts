import { describe, expect, it } from "vitest";
import { fateOf, hintFor } from "./install";

describe("Einmaliger Hinweis aufs Installieren (CO)", () => {
	it("kommt auf iPhone und iPad nur, solange das Ei daliegt", () => {
		expect(hintFor("ios", false, true)).toBe("ios");
		// Wer später installiert, beginnt in der App neu: dann lieber kein Hinweis
		expect(hintFor("ios", false, false)).toBeUndefined();
	});

	it("kommt auf Android, sobald der Browser den Dialog anbietet, auch mitten im Leben", () => {
		expect(hintFor("prompt", true, true)).toBe("prompt");
		expect(hintFor("prompt", true, false)).toBe("prompt");
	});

	it("kommt am Desktop nicht, auch wenn der Browser den Dialog anbietet", () => {
		expect(hintFor("prompt", false, true)).toBeUndefined();
		expect(hintFor("prompt", false, false)).toBeUndefined();
	});

	it("kommt nicht, wenn die App installiert ist oder es keinen Weg gibt", () => {
		expect(hintFor("none", true, true)).toBeUndefined();
		expect(hintFor("none", false, true)).toBeUndefined();
	});
});

describe("Offene Karte, wenn sich die Lage ändert (CO)", () => {
	it("bleibt, solange der Hinweis noch passt", () => {
		expect(fateOf("ios", "ios")).toBe("stays");
		expect(fateOf("prompt", "prompt")).toBe("stays");
		expect(fateOf(undefined, "ios")).toBe("stays");
	});

	it("gilt auf Android als beantwortet, wenn der Dialog anderswo benutzt oder die App installiert ist", () => {
		expect(fateOf("prompt", undefined)).toBe("answered");
	});

	it("tritt auf dem iPhone nur ab, wenn das Ei geschlüpft ist, und kommt beim nächsten Ei wieder", () => {
		expect(fateOf("ios", undefined)).toBe("later");
	});
});
