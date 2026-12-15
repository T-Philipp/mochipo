import { describe, expect, it } from "vitest";
import {
	deformPoint,
	REST_POSE,
	rigFromBox,
	type Spring,
	stepSpring,
} from "./deform";

const rig = rigFromBox([0.2, 0.3, 0.8, 0.8]);

function deform(
	x: number,
	y: number,
	pose = REST_POSE,
	grab?: Parameters<typeof deformPoint>[2],
	ripples: Parameters<typeof deformPoint>[3] = [],
) {
	const out = [0, 0];
	deformPoint(rig, pose, grab, ripples, x, y, out);
	return { x: out[0] ?? 0, y: out[1] ?? 0 };
}

describe("rigFromBox", () => {
	it("liest Boden, Breite und Höhe aus dem Umriss", () => {
		expect(rig.groundX).toBeCloseTo(0.5);
		expect(rig.groundY).toBeCloseTo(0.3);
		expect(rig.width).toBeCloseTo(0.6);
		expect(rig.height).toBeCloseTo(0.5);
	});
});

describe("deformPoint", () => {
	it("lässt die Ruheform unverändert", () => {
		for (const [x, y] of [
			[0.5, 0.3],
			[0.3, 0.55],
			[0.7, 0.8],
		] as const) {
			const point = deform(x, y);
			expect(point.x).toBeCloseTo(x);
			expect(point.y).toBeCloseTo(y);
		}
	});

	it("staucht in der Höhe und gleicht in der Breite aus", () => {
		const pose = { ...REST_POSE, squash: 0.7 };
		expect(deform(0.5, 0.8, pose).y).toBeCloseTo(0.3 + 0.5 * 0.7);
		expect(deform(0.8, 0.55, pose).x).toBeGreaterThan(0.8);
		expect(deform(0.2, 0.55, pose).x).toBeLessThan(0.2);
	});

	it("hält den Boden beim Stauchen und Zerfließen auf seiner Höhe", () => {
		expect(deform(0.4, 0.3, { ...REST_POSE, squash: 0.6 }).y).toBeCloseTo(0.3);
		expect(deform(0.4, 0.3, { ...REST_POSE, melt: 1 }).y).toBeCloseTo(0.3);
	});

	it("macht die Figur beim Zerfließen flacher und unten breiter", () => {
		const pose = { ...REST_POSE, melt: 1 };
		expect(deform(0.5, 0.8, pose).y).toBeLessThan(0.8);
		const low = deform(0.8, 0.35, pose).x - 0.8;
		const high = deform(0.8, 0.75, pose).x - 0.8;
		expect(low).toBeGreaterThan(high);
	});

	it("neigt die Kuppe, nicht den Boden", () => {
		const pose = { ...REST_POSE, lean: 0.1 };
		expect(deform(0.5, 0.3, pose).x).toBeCloseTo(0.5);
		expect(deform(0.5, 0.8, pose).x).toBeCloseTo(0.5 + 0.1 * 0.6);
	});

	it("hebt beim Sprung die ganze Figur an", () => {
		const pose = { ...REST_POSE, jump: 0.4 };
		expect(deform(0.5, 0.3, pose).y).toBeCloseTo(0.3 + 0.4 * 0.5);
		expect(deform(0.5, 0.8, pose).y).toBeCloseTo(0.8 + 0.4 * 0.5);
	});

	it("zieht beim Greifen die Umgebung mit, aber nicht den Boden", () => {
		const grab = { x: 0.5, y: 0.7, dx: 0.1, dy: 0, radius: 0.2 };
		const near = deform(0.5, 0.7, REST_POSE, grab).x - 0.5;
		const far = deform(0.25, 0.5, REST_POSE, grab).x - 0.25;
		expect(near).toBeGreaterThan(0.05);
		expect(Math.abs(far)).toBeLessThan(near / 4);
		expect(deform(0.5, 0.3, REST_POSE, grab).x).toBeCloseTo(0.5);
	});

	it("lässt eine Welle abklingen", () => {
		const offset = (age: number) => {
			const point = deform(0.6, 0.6, REST_POSE, undefined, [
				{ x: 0.5, y: 0.55, age, strength: 0.02 },
			]);
			return Math.hypot(point.x - 0.6, point.y - 0.6);
		};
		expect(offset(0.05)).toBeGreaterThan(0);
		expect(offset(3)).toBeLessThan(1e-6);
	});
});

describe("Welle bei kleinen Figuren", () => {
	it("reicht relativ zur Körperbreite gleich weit", () => {
		const big = rigFromBox([0.15, 0.3, 0.85, 0.8]);
		const small = rigFromBox([0.325, 0.3, 0.675, 0.55]);
		const shift = (target: typeof big, fromCenter: number) => {
			const out = [0, 0];
			const x = target.groundX + fromCenter * target.width;
			const y = target.groundY + 0.6 * target.height;
			deformPoint(
				target,
				REST_POSE,
				undefined,
				[
					{
						x: target.groundX,
						y: target.groundY + 0.5 * target.height,
						age: 0.1,
						strength: 0.02 * target.width,
					},
				],
				x,
				y,
				out,
			);
			return Math.hypot((out[0] ?? 0) - x, (out[1] ?? 0) - y) / target.width;
		};
		// Gleiche Stelle im Körper, gleiche Auslenkung in Körperbreiten
		expect(shift(small, 0.3)).toBeCloseTo(shift(big, 0.3), 2);
	});
});

describe("stepSpring", () => {
	it("schwingt über das Ziel hinaus und kommt dort zur Ruhe", () => {
		const spring: Spring = { value: 0, velocity: 0 };
		let highest = 0;
		for (let i = 0; i < 600; i++) {
			stepSpring(spring, 1, 520, 14, 1 / 60);
			highest = Math.max(highest, spring.value);
		}
		expect(highest).toBeGreaterThan(1.05);
		expect(spring.value).toBeCloseTo(1, 3);
		expect(spring.velocity).toBeCloseTo(0, 3);
	});

	it("bleibt bei einem langen Zeitschritt stabil", () => {
		const spring: Spring = { value: 0, velocity: 0 };
		stepSpring(spring, 1, 900, 45, 0.5);
		expect(Math.abs(spring.value - 1)).toBeLessThan(0.1);
	});
});
