import { describe, expect, it } from "vitest";
import { skyAt } from "./sky";

const at = (hour: number, minute = 0) => hour * 60 + minute;

describe("Himmel der Wiese", () => {
	it("färbt sich morgens und abends und bleibt abends rot bis zum Morgen", () => {
		expect(skyAt(at(6, 59), 11)).toBe("dusk");
		expect(skyAt(at(7), 11)).toBe("dawn");
		expect(skyAt(at(9), 11)).toBe("day");
		expect(skyAt(at(15, 59), 11)).toBe("day");
		expect(skyAt(at(16), 11)).toBe("dusk");
		expect(skyAt(at(0), 11)).toBe("dusk");
	});

	it("folgt der Jahreszeit: Im Sommer ist es länger hell", () => {
		expect(skyAt(at(18), 6)).toBe("day");
		expect(skyAt(at(18), 3)).toBe("dusk");
		expect(skyAt(at(18), 0)).toBe("dusk");
		expect(skyAt(at(5, 30), 6)).toBe("dawn");
	});
});
