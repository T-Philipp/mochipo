import { describe, expect, it } from "vitest";
import { BALANCE } from "../../core/balance";
import {
	EARLY_FINDS,
	FINDS,
	findSpot,
	LATE_FINDS,
	pickFind,
	SHELF,
	shelfHere,
	shelfSpot,
} from "./finds";

describe("Fundstücke (M2.15 e)", () => {
	it("findet manchmal etwas, nur Neues, und nichts mehr, wenn alles da ist", () => {
		expect(pickFind([], BALANCE.finds.chance, 0)).toBeUndefined();
		expect(pickFind([], 0, 0)).toBe(FINDS[0]);
		expect(pickFind([FINDS[0]], 0, 0)).toBe(FINDS[1]);
		expect(pickFind([...EARLY_FINDS], 0, 0.5)).toBeUndefined();
	});

	it("bringt späte Funde erst als Erwachsener, höchstens alle paar Tage einen (M3.23, BO)", () => {
		const every = BALANCE.finds.lateEveryDays;
		const early = [...EARLY_FINDS];
		// Ohne Zeit, als Kind oder Jugend: nur frühe
		expect(pickFind(early, 0, 0)).toBeUndefined();
		expect(pickFind(early, 0, 0, { stage: "teen", day: 30 })).toBeUndefined();
		// Erwachsen: der erste späte gleich, der nächste erst nach der Pause
		expect(pickFind(early, 0, 0, { stage: "adult", day: 30 })).toBe(
			LATE_FINDS[0],
		);
		const one = [...early, LATE_FINDS[0]];
		const soon = {
			stage: "adult",
			day: 30 + every - 1,
			lateFindDay: 30,
		} as const;
		expect(pickFind(one, 0, 0, soon)).toBeUndefined();
		expect(pickFind(one, 0, 0, { ...soon, day: 30 + every })).toBe(
			LATE_FINDS[1],
		);
		// Fehlen noch frühe, kommen die auch in der Pause
		expect(pickFind([], 0, 0, soon)).toBe(EARLY_FINDS[0]);
		// Als Senior geht es weiter, alles gefunden heißt nichts mehr
		expect(
			pickFind([...FINDS], 0, 0, { stage: "senior", day: 99 }),
		).toBeUndefined();
	});

	it("hängt das Wandbrett ab der Erwachsenenzeit auf, die späten Funde stehen nebeneinander darauf", () => {
		expect(shelfHere("teen")).toBe(false);
		expect(shelfHere("adult")).toBe(true);
		expect(shelfHere("senior")).toBe(true);
		const spots = LATE_FINDS.map((find) => shelfSpot(find, 1));
		expect(new Set(spots.map((spot) => spot.x)).size).toBe(LATE_FINDS.length);
		for (const spot of spots) {
			expect(spot.h).toBeGreaterThan(SHELF.h);
			expect(Math.abs(spot.x - SHELF.x)).toBeLessThanOrEqual(
				SHELF.width / 2 + 1e-9,
			);
		}
	});

	it("legt jedes Fundstück an einen eigenen Platz auf der Bühne, nie in die Mitte", () => {
		const spots = EARLY_FINDS.map((find) => findSpot(find, 1));
		expect(new Set(spots.map((spot) => spot.x)).size).toBe(EARLY_FINDS.length);
		for (const spot of spots) {
			expect(Math.abs(spot.x)).toBeLessThanOrEqual(1);
			expect(Math.abs(spot.x)).toBeGreaterThan(0.5);
		}
	});
});
