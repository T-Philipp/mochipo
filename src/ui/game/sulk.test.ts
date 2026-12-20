import { describe, expect, it } from "vitest";
import { initialState } from "../../core/state";
import type { PetState } from "../../core/types";
import { createSulk } from "./sulk";

const state = (change: Partial<PetState> = {}): PetState => ({
	...initialState(60, null),
	stage: "baby",
	form: "baby",
	presentUntil: 10,
	...change,
});

describe("Beleidigt", () => {
	it("dreht sich weg, wenn der Spieler derweil etwas anderes tut", () => {
		let now = 0;
		const sulk = createSulk(() => now);
		const hungry = state({ fullness: 0 });
		expect(sulk.mood("hungry", hungry)).toBe("hungry");
		now = 30_000;
		sulk.acted(hungry, state({ fullness: 0 }));
		now = 61_000;
		expect(sulk.mood("hungry", hungry)).toBe("sulky");
	});

	it("fängt neu an, wenn sich jemand kümmert", () => {
		let now = 0;
		const sulk = createSulk(() => now);
		const hungry = state({ fullness: 0 });
		sulk.mood("hungry", hungry);
		now = 30_000;
		sulk.acted(hungry, state({ fullness: 1 }));
		now = 61_000;
		expect(sulk.mood("hungry", hungry)).toBe("hungry");
	});

	it("nie, wenn niemand da war", () => {
		let now = 0;
		const sulk = createSulk(() => now);
		const away = state({ fullness: 0, minute: 20, presentUntil: 10 });
		sulk.mood("hungry", away);
		now = 30_000;
		sulk.acted(away, away);
		now = 61_000;
		expect(sulk.mood("hungry", away)).toBe("hungry");
	});
});
