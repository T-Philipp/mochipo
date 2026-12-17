import { describe, expect, it } from "vitest";
import { gameTime, startClock, withSpeed } from "./clock";

const HOUR = 3_600_000;

describe("Spieluhr des Zeitraffers", () => {
	it("beginnt mit der echten Zeit und läuft so schnell wie eingestellt", () => {
		const clock = startClock(1000);
		expect(gameTime(clock, 1000)).toBe(1000);
		expect(gameTime(clock, 2000)).toBe(2000);
		expect(gameTime(startClock(0, 3600), 1000)).toBe(HOUR);
	});

	it("springt beim Wechsel der Geschwindigkeit nicht", () => {
		const fast = withSpeed(startClock(0), 60, 1000);
		expect(gameTime(fast, 1000)).toBe(1000);
		expect(gameTime(fast, 2000)).toBe(1000 + 60_000);
		const slow = withSpeed(fast, 1, 2000);
		expect(gameTime(slow, 3000)).toBe(1000 + 60_000 + 1000);
	});

	it("läuft nie rückwärts, auch wenn die echte Uhr zurückspringt", () => {
		const clock = startClock(10_000, 60);
		expect(gameTime(clock, 5000)).toBe(10_000);
	});
});
