import { describe, expect, it } from "vitest";
import {
	crackStage,
	EGG,
	eggStirring,
	HATCH,
	HATCH_BURST,
	hatchFrame,
	insideOf,
	rockDelay,
	rockKick,
	SHELL,
	shardThrow,
	tapKick,
} from "./egg";

describe("Das Ei", () => {
	it("liest die Rissstufe aus der Wahl der Ebene", () => {
		expect(crackStage(undefined)).toBe(0);
		expect(crackStage("none")).toBe(0);
		expect(crackStage("1")).toBe(1);
		expect(crackStage("3")).toBe(3);
	});

	it("kippelt mit mehr Rissen öfter und kräftiger", () => {
		expect(rockDelay(3, 0.5)).toBeLessThan(rockDelay(0, 0.5));
		expect(Math.abs(rockKick(3, 0.9))).toBeGreaterThan(
			Math.abs(rockKick(0, 0.9)),
		);
		// Die Seite würfelt der Zufall
		expect(Math.sign(rockKick(1, 0.2))).toBe(-1);
		expect(Math.sign(rockKick(1, 0.8))).toBe(1);
	});

	it("kippelt beim Antippen weg von der Hand", () => {
		// Links getippt: Die Spitze kippt nach rechts (positiv)
		expect(tapKick(-0.1)).toBeGreaterThan(0);
		expect(tapKick(0.1)).toBeLessThan(0);
	});

	it("lässt das Baby schlafen, kurz herausschauen und ab dem zweiten Riss wach sein", () => {
		expect(insideOf(0, 10, 0, 0)).toBe("asleep");
		expect(insideOf(1, 10, 11, 0)).toBe("awake");
		expect(insideOf(EGG.awakeFrom, 10, 0, 0)).toBe("awake");
		expect(insideOf(EGG.awakeFrom, 10, 0, 10.5)).toBe("push");
	});
});

describe("Schlüpfen", () => {
	it("rüttelt immer heftiger und leuchtet dabei auf", () => {
		const peak = (from: number, to: number) => {
			let most = 0;
			for (let age = from; age < to; age += 0.01)
				most = Math.max(most, Math.abs(hatchFrame(age).rock));
			return most;
		};
		expect(peak(2, HATCH.rattle)).toBeGreaterThan(peak(0, 0.6) * 2);
		expect(hatchFrame(0.2).light).toBe(0);
		// Es pulsiert langsam zwischen 70 und 100 Prozent
		expect(hatchFrame(HATCH.rattle - 0.01).light).toBeGreaterThan(0.65);
	});

	it("ist vor dem Aufspringen fast still und hell", () => {
		const hush = hatchFrame(HATCH_BURST - 0.05);
		expect(Math.abs(hush.rock)).toBeLessThan(0.02);
		expect(hush.light).toBe(1);
		expect(hush.bright).toBeGreaterThan(HATCH.bright * 0.9);
		expect(hush.inside).toBe("push");
	});

	it("rüttelt bei „Bewegung reduzieren“ schwächer, das Baby wechselt nicht hin und her", () => {
		expect(Math.abs(hatchFrame(2.3, 0.5).rock)).toBeCloseTo(
			Math.abs(hatchFrame(2.3).rock) / 2,
		);
		for (let age = 0; age < HATCH.rattle; age += 0.1)
			expect(hatchFrame(age, 0.5).inside).toBe("push");
	});

	it("flackert nicht: Das Licht pulsiert höchstens zweimal je Sekunde", () => {
		// Zählt Umkehrpunkte der Helligkeit im voll erleuchteten Teil
		let turns = 0;
		let last = hatchFrame(1.6).light;
		let rising: boolean | undefined;
		for (let age = 1.61; age < 2.6; age += 0.01) {
			const now = hatchFrame(age).light;
			const up = now > last;
			if (rising !== undefined && up !== rising) turns++;
			rising = up;
			last = now;
		}
		expect(turns / 2).toBeLessThanOrEqual(2);
	});
});

describe("Regt sich das Ei?", () => {
	const still = { value: 0, velocity: 0 };

	it("steht still, solange es nicht kippelt und das Baby ruht", () => {
		expect(eggStirring(still, 5, 0, 0)).toBe(false);
		expect(eggStirring({ value: 0.002, velocity: 0.01 }, 5, 0, 0)).toBe(false);
	});

	it("regt sich, wenn es kippelt oder das Baby schaut oder drückt", () => {
		expect(eggStirring({ value: 0.05, velocity: 0 }, 5, 0, 0)).toBe(true);
		expect(eggStirring({ value: 0, velocity: -0.5 }, 5, 0, 0)).toBe(true);
		expect(eggStirring(still, 5, 6, 0)).toBe(true);
		expect(eggStirring(still, 5, 0, 6)).toBe(true);
	});
});

describe("Splitter und Schale", () => {
	it("werfen Splitter zur Seite des Würfels, ruhig halb so kräftig", () => {
		const left = shardThrow(-1, 0.5, 0.5, 0.5, 1);
		const right = shardThrow(1, 0.5, 0.5, 0.5, 1);
		expect(left.vx).toBeLessThan(0);
		expect(right.vx).toBeCloseTo(-left.vx);
		expect(left.spin).toBeCloseTo(-right.spin);
		expect(right.vh).toBeGreaterThan(0);
		const calm = shardThrow(1, 0.5, 0.5, 0.5, 0);
		expect(calm.vh).toBeCloseTo(right.vh / 2);
	});

	it("lassen die Hälften der Schale auseinanderfliegen, die obere höher", () => {
		const [top, bottom] = SHELL.halves;
		expect(Math.sign(top.vx)).toBe(-Math.sign(bottom.vx));
		expect(top.vh).toBeGreaterThan(bottom.vh);
	});
});
