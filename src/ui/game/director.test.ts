import { describe, expect, it } from "vitest";
import type { Shown } from "../../core/types";
import { momentOf } from "./director";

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
