import { describe, expect, it } from "vitest";
import { initialState } from "../../core/state";
import type { Shown } from "../../core/types";
import { evolvesSoon, momentOf } from "./director";

const seen = (
	form: string,
	stage: string | undefined,
	growths: string[] = [],
): Shown => ({ form, stage, growths }) as Shown;

describe("momentOf", () => {
	it("spielt nichts, wenn alles gesehen ist", () => {
		expect(momentOf(seen("baby", "baby"), seen("baby", "baby"))).toBe("none");
	});

	it("lässt das Ei schlüpfen, auch wenn seitdem mehr geschah", () => {
		expect(momentOf(seen("egg", "egg"), seen("baby", "baby"))).toBe("hatch");
		expect(momentOf(seen("egg", "egg"), seen("child-lively", "child"))).toBe(
			"hatch",
		);
	});

	it("zeigt eine neue Form als Entwicklung, über mehrere Stufen nur einmal", () => {
		expect(momentOf(seen("baby", "baby"), seen("child-gentle", "child"))).toBe(
			"evolved",
		);
		expect(
			momentOf(seen("baby", "baby"), seen("adult-cuddly", "adult", ["bloom"])),
		).toBe("evolved");
	});

	it("erkennt Reifung und Altwerden, bei denen die Form bleibt", () => {
		expect(
			momentOf(
				seen("adult-cuddly", "adult"),
				seen("adult-cuddly", "adult", ["bloom"]),
			),
		).toBe("matured");
		expect(
			momentOf(
				seen("adult-cuddly", "adult", ["bloom"]),
				seen("adult-cuddly", "senior", ["bloom"]),
			),
		).toBe("aged");
	});

	it("vergleicht ohne gemerkte Stufe nur Form und Reifungen", () => {
		expect(
			momentOf(seen("adult-cuddly", undefined), seen("adult-cuddly", "senior")),
		).toBe("none");
		expect(
			momentOf(seen("baby", undefined), seen("child-gentle", "child")),
		).toBe("evolved");
	});
});

describe("evolvesSoon (M3.19, CC1)", () => {
	const baby = {
		...initialState(60, null),
		stage: "baby" as const,
		form: "baby" as const,
		stageEnteredAt: 0,
		stageCredit: 0,
	};

	it("kündigt eine Entwicklung in den letzten Stunden davor an", () => {
		// Das Baby lebt einen Tag
		expect(evolvesSoon({ ...baby, livedMinutes: 60 })).toBe(false);
		expect(evolvesSoon({ ...baby, livedMinutes: 24 * 60 - 120 })).toBe(true);
		// Ist die Zeit um, wartet die Entwicklung, bis Mochipo wach ist: weiter ankündigen
		expect(evolvesSoon({ ...baby, livedMinutes: 24 * 60 + 90 })).toBe(true);
	});

	it("nicht im Ei und nicht im Alter", () => {
		expect(
			evolvesSoon({ ...baby, stage: "egg", form: "egg", livedMinutes: 9 }),
		).toBe(false);
		expect(
			evolvesSoon({ ...baby, stage: "senior", livedMinutes: 24 * 60 - 60 }),
		).toBe(false);
	});
});
