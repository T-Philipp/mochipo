import { describe, expect, it } from "vitest";
import { BALANCE, DAY } from "./balance";
import { isBedtime, isSleepTime, isTired } from "./sleep";
import { initialState } from "./state";
import { tick } from "./tick";
import type { PetState } from "./types";

/** Das Ei erscheint um 12 Uhr mittags Ortszeit (11 Uhr UTC, Abstand 60 Minuten). */
const pet = { createdAt: Date.UTC(2027, 0, 10, 11, 0) };
const at = (hours: number, minutes = 0) =>
	(hours * 60 + minutes - 12 * 60 + DAY) % DAY;

const child = (minute: number, change: Partial<PetState> = {}): PetState => ({
	...initialState(60, null),
	stage: "child",
	form: "child-gentle",
	minute,
	...change,
});

describe("Schlafzeit", () => {
	it("beginnt und endet auf die Minute", () => {
		const who = child(0);
		expect(isSleepTime(who, pet, at(19, 59))).toBe(false);
		expect(isSleepTime(who, pet, at(20))).toBe(true);
		expect(isSleepTime(who, pet, at(6, 29))).toBe(true);
		expect(isSleepTime(who, pet, at(6, 30))).toBe(false);
	});

	it("gibt es für das Ei nicht", () => {
		expect(isSleepTime(initialState(60, null), pet, at(23))).toBe(false);
	});
});

describe("Müdigkeit", () => {
	it("beginnt eine Stunde vor der Schlafzeit und endet mit ihr (AE1 b)", () => {
		expect(isTired(child(at(18, 59)), pet)).toBe(false);
		expect(isTired(child(at(19)), pet)).toBe(true);
		expect(isTired(child(at(19, 59)), pet)).toBe(true);
		expect(isTired(child(at(20)), pet)).toBe(false);
		expect(isTired(child(at(9)), pet)).toBe(false);
	});

	it("richtet sich nach der Form", () => {
		const moon = { stage: "adult", form: "secret-moon" };
		expect(isTired(child(at(21, 59), moon), pet)).toBe(false);
		expect(isTired(child(at(22), moon), pet)).toBe(true);
	});

	it("reicht über Mitternacht zurück, wenn die Schlafzeit früh am Tag beginnt", () => {
		const early = {
			...BALANCE,
			sleep: { ...BALANCE.sleep, tiredBeforeMinutes: 21 * 60 },
		};
		// Schlaf ab 20 Uhr, müde schon ab 23 Uhr des Vortags.
		expect(isTired(child(at(22, 59)), pet, undefined, early)).toBe(false);
		expect(isTired(child(at(23)), pet, undefined, early)).toBe(true);
		expect(isTired(child(at(7)), pet, undefined, early)).toBe(true);
		expect(isTired(child(at(19)), pet, undefined, early)).toBe(true);
	});

	it("kennt das Ei nicht", () => {
		expect(isTired({ ...initialState(60, null), minute: at(18) }, pet)).toBe(
			false,
		);
	});
});

describe("Zubettgehzeit (M2.15 f, AE1 a)", () => {
	const who = { ...pet, seed: 7 };
	it("beginnt drei Stunden vor der Schlafzeit und endet mit ihr", () => {
		expect(isBedtime(child(at(16, 59)), pet)).toBe(false);
		expect(isBedtime(child(at(17)), pet)).toBe(true);
		expect(isBedtime(child(at(19, 59)), pet)).toBe(true);
		expect(isBedtime(child(at(20)), pet)).toBe(false);
	});

	it("lässt Mochipo im Dunkeln einschlafen und mit Licht wieder aufwachen", () => {
		const dark = { ...child(at(18)), lightOn: false };
		const asleep = tick(dark, who);
		expect(asleep.asleep).toBe(true);
		// Bleibt bis zur Schlafzeit und durch die Nacht liegen
		let night = asleep;
		while (night.minute < at(21)) night = tick(night, who);
		expect(night.asleep).toBe(true);
		// Licht wieder an vor der Schlafzeit: wach
		const lit = tick({ ...asleep, lightOn: true }, who);
		expect(lit.asleep).toBe(false);
	});

	it("schläft vor der Zubettgehzeit nicht ein, auch im Dunkeln", () => {
		const afternoon = { ...child(at(15)), lightOn: false };
		expect(tick(afternoon, who).asleep).toBe(false);
	});
});
