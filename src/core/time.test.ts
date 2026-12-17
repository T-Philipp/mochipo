import { describe, expect, it } from "vitest";
import { DAY } from "./balance";
import { inSpan, localDay, minuteOfDay } from "./time";

/** Das Ei erscheint um 11:00:30 Uhr UTC. */
const pet = { createdAt: Date.UTC(2027, 0, 10, 11, 0, 30) };

describe("Uhrzeit am Ort", () => {
	it("ergibt sich aus Startzeit, Minute und Abstand zu UTC", () => {
		expect(minuteOfDay(pet, 0, 0)).toBe(11 * 60);
		expect(minuteOfDay(pet, 0, 60)).toBe(12 * 60);
		expect(minuteOfDay(pet, 90, 60)).toBe(13 * 60 + 30);
		expect(minuteOfDay(pet, 0, -300)).toBe(6 * 60);
	});

	it("läuft über Mitternacht und über viele Tage", () => {
		expect(minuteOfDay(pet, 13 * 60, 0)).toBe(0);
		expect(minuteOfDay(pet, 13 * 60 - 1, 0)).toBe(23 * 60 + 59);
		expect(minuteOfDay(pet, 56 * 24 * 60 + 5, 60)).toBe(12 * 60 + 5);
	});

	it("bleibt auch westlich von UTC und vor 1970 zwischen 0 und 1439", () => {
		expect(minuteOfDay(pet, 0, -12 * 60)).toBe(23 * 60);
		expect(minuteOfDay({ createdAt: -30_000 }, 0, 0)).toBe(23 * 60 + 59);
		for (const offset of [-720, -1, 0, 1, 840])
			for (const minute of [0, 1, 719, 1439, 100_000]) {
				const time = minuteOfDay(pet, minute, offset);
				expect(time).toBeGreaterThanOrEqual(0);
				expect(time).toBeLessThan(24 * 60);
			}
	});
});

describe("Zeitspanne", () => {
	it("schließt den Anfang ein und das Ende aus", () => {
		expect(inSpan(8 * 60, 8 * 60, 12 * 60)).toBe(true);
		expect(inSpan(12 * 60 - 1, 8 * 60, 12 * 60)).toBe(true);
		expect(inSpan(12 * 60, 8 * 60, 12 * 60)).toBe(false);
		expect(inSpan(7 * 60, 8 * 60, 12 * 60)).toBe(false);
	});

	it("darf über Mitternacht gehen", () => {
		expect(inSpan(19 * 60, 19 * 60, 7 * 60)).toBe(true);
		expect(inSpan(0, 19 * 60, 7 * 60)).toBe(true);
		expect(inSpan(7 * 60 - 1, 19 * 60, 7 * 60)).toBe(true);
		expect(inSpan(7 * 60, 19 * 60, 7 * 60)).toBe(false);
		expect(inSpan(12 * 60, 19 * 60, 7 * 60)).toBe(false);
	});
});

describe("Kalendertag am Ort", () => {
	/** Uhr-Minute, in der es am ersten Tag am Ort (Abstand 60 Minuten) so spät ist. */
	const at = (hours: number, minutes = 0) =>
		(hours * 60 + minutes - 12 * 60 + DAY) % DAY;

	it("wechselt um Mitternacht am Ort", () => {
		const today = localDay(pet, at(23, 59), 60);
		expect(localDay(pet, 0, 60)).toBe(today);
		expect(localDay(pet, at(23, 59) + 1, 60)).toBe(today + 1);
		expect(localDay(pet, at(23, 59) + 1 + DAY, 60)).toBe(today + 2);
	});

	it("hängt vom Abstand zu UTC ab", () => {
		// 12 Uhr am Ort bei +60; bei +780 (UTC+13) ist dort schon der nächste Tag.
		expect(localDay(pet, 0, 780)).toBe(localDay(pet, 0, 60) + 1);
		expect(localDay(pet, 0, -720)).toBe(localDay(pet, 0, 60) - 1);
	});
});
