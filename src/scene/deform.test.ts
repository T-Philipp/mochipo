import { describe, expect, it } from "vitest";
import {
	bodyBox,
	deformPoint,
	GIRTH,
	girthScale,
	halt,
	type Place,
	REST_POSE,
	rigFromBox,
	rigidQuad,
	type Spring,
	spinPoint,
	stepSpring,
	touches,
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

describe("rigidQuad", () => {
	const box = [0.4, 0.7, 0.6, 0.8] as const;
	const anchor = [0.5, 0.7] as const;
	const quad = (place: Place) => {
		const out = new Array<number>(8).fill(0);
		rigidQuad(place, anchor, box, out);
		return out;
	};
	const size = (out: number[]) => ({
		width: Math.hypot(
			(out[2] ?? 0) - (out[0] ?? 0),
			(out[3] ?? 0) - (out[1] ?? 0),
		),
		height: Math.hypot(
			(out[4] ?? 0) - (out[0] ?? 0),
			(out[5] ?? 0) - (out[1] ?? 0),
		),
	});

	it("liegt in Ruhe genau auf seinem Ausschnitt", () => {
		const out = quad((x, y, target) => {
			target[0] = x;
			target[1] = y;
		});
		const expected = [0.4, 0.7, 0.6, 0.7, 0.4, 0.8, 0.6, 0.8];
		out.forEach((value, i) => {
			expect(value).toBeCloseTo(expected[i] ?? 0);
		});
	});

	it("wandert mit dem Ankerpunkt, ohne sich zu dehnen", () => {
		// Der Körper streckt sich auf das Doppelte und springt
		const out = quad((x, y, target) => {
			target[0] = x * 2;
			target[1] = y * 2 + 0.1;
		});
		expect(size(out).width).toBeCloseTo(0.2);
		expect(size(out).height).toBeCloseTo(0.1);
		// Unten in der Mitte sitzt der Ankerpunkt
		expect(((out[0] ?? 0) + (out[2] ?? 0)) / 2).toBeCloseTo(1);
		expect(out[1]).toBeCloseTo(1.5);
	});

	it("neigt sich mit dem Körper", () => {
		// Drehung um 90 Grad gegen den Uhrzeigersinn
		const out = quad((x, y, target) => {
			target[0] = -y;
			target[1] = x;
		});
		expect(size(out).width).toBeCloseTo(0.2);
		expect(size(out).height).toBeCloseTo(0.1);
		// Die untere Kante steht jetzt senkrecht
		expect(out[0]).toBeCloseTo(out[2] ?? 0);
		expect((out[3] ?? 0) - (out[1] ?? 0)).toBeCloseTo(0.2);
	});

	it("bleibt aufrecht, wenn die Stelle in sich zusammenfällt", () => {
		const out = quad((_x, _y, target) => {
			target[0] = 0.5;
			target[1] = 0.5;
		});
		expect(out.every(Number.isFinite)).toBe(true);
		expect(size(out).width).toBeCloseTo(0.2);
	});
});

describe("Drehung (Purzelbaum)", () => {
	const rig = { groundX: 0.5, groundY: 0.1, width: 0.6, height: 0.6 };
	const at = (spin: number, x: number, y: number) => {
		const out = [0, 0];
		deformPoint(rig, { ...REST_POSE, spin }, undefined, [], x, y, out);
		return out;
	};

	it("ändert ohne Drehung nichts, eine ganze Umdrehung landet wieder am Anfang", () => {
		const [x, y] = at(0, 0.5, 0.7);
		expect(x).toBeCloseTo(0.5);
		expect(y).toBeCloseTo(0.7);
		const [fx, fy] = at(1, 0.5, 0.7);
		expect(fx).toBeCloseTo(0.5);
		expect(fy).toBeCloseTo(0.7);
	});

	it("dreht um die Mitte des Körpers: nach einer halben Umdrehung steht die Kuppe unten", () => {
		// Mitte bei y = 0.1 + 0.3 = 0.4; die Kuppe (0.7) wandert nach 0.1
		const [x, y] = at(0.5, 0.5, 0.7);
		expect(x).toBeCloseTo(0.5);
		expect(y).toBeCloseTo(0.1);
	});

	it("dreht einen aufrecht verformten Punkt genauso wie die Verformung selbst (Augen)", () => {
		const pose = { ...REST_POSE, spin: 0.3, squash: 0.8, jump: 0.2 };
		const direct = [0, 0];
		deformPoint(rig, pose, undefined, [], 0.6, 0.5, direct);
		const upright = [0, 0];
		deformPoint(rig, { ...pose, spin: 0 }, undefined, [], 0.6, 0.5, upright);
		spinPoint(rig, pose, upright);
		expect(upright[0]).toBeCloseTo(direct[0] ?? 0);
		expect(upright[1]).toBeCloseTo(direct[1] ?? 0);
	});

	it("kippelt auf der Unterseite: die Spitze zur Seite, der Boden bleibt am Boden", () => {
		const rocking = { ...REST_POSE, rock: 0.2 };
		const top = [0, 0];
		deformPoint(rig, rocking, undefined, [], 0.5, 0.7, top);
		expect(top[0]).toBeGreaterThan(0.55);
		// Der tiefste Punkt der Rundung hebt kaum ab
		const bottom = [0, 0];
		deformPoint(rig, rocking, undefined, [], 0.5, 0.1, bottom);
		expect(Math.abs((bottom[1] ?? 0) - 0.1)).toBeLessThan(0.01);
		// Nach links genauso weit
		const mirrored = [0, 0];
		deformPoint(
			rig,
			{ ...REST_POSE, rock: -0.2 },
			undefined,
			[],
			0.5,
			0.7,
			mirrored,
		);
		expect((top[0] ?? 0) - 0.5).toBeCloseTo(0.5 - (mirrored[0] ?? 0));
	});

	it("rollt im Uhrzeigersinn: nach einer Vierteldrehung zeigt die Kuppe nach rechts", () => {
		const [x, y] = at(0.25, 0.5, 0.7);
		expect(x).toBeCloseTo(0.8);
		expect(y).toBeCloseTo(0.4);
	});
});

describe("Gestalt nach Gewicht", () => {
	const at = (girth: number, x: number, y: number) =>
		deform(x, y, { ...REST_POSE, girth });

	it("lässt Mochipo bei Normalgewicht, wie es ist", () => {
		expect(at(0, 0.7, 0.5)).toEqual(deform(0.7, 0.5));
	});

	it("macht rundlich breiter und niedriger, leicht schmaler und höher", () => {
		const side = (girth: number) => at(girth, 0.8, 0.45).x - rig.groundX;
		const top = (girth: number) => at(girth, 0.5, 0.8).y;
		expect(side(1)).toBeGreaterThan(side(0));
		expect(top(1)).toBeLessThan(top(0));
		expect(side(-1)).toBeLessThan(side(0));
		expect(top(-1)).toBeGreaterThan(top(0));
	});

	it("macht rundlich unten breiter als oben", () => {
		const widen = (y: number) => {
			const shown = at(1, 0.8, y).x - rig.groundX;
			const rest = deform(0.8, y).x - rig.groundX;
			return shown / rest;
		};
		expect(widen(0.35)).toBeGreaterThan(widen(0.75));
		expect(girthScale(1, 0.2).width).toBeGreaterThan(1 + GIRTH.roundWidth / 2);
	});

	it("lässt den Boden, wo er ist", () => {
		expect(at(1, 0.5, rig.groundY).y).toBeCloseTo(rig.groundY);
		expect(at(-1, 0.5, rig.groundY).y).toBeCloseTo(rig.groundY);
	});
});

describe("Tippfläche und Umriss", () => {
	const rig = rigFromBox([0.3, 0.1, 0.7, 0.45]);

	it("trifft den Körper in der Mitte, nicht daneben und nicht darüber", () => {
		expect(touches(rig, 0, 0.5, 0.25)).toBe(true);
		expect(touches(rig, 0, 0.3, 0.25)).toBe(true);
		expect(touches(rig, 0, 0.75, 0.25)).toBe(false);
		expect(touches(rig, 0, 0.5, 0.5)).toBe(false);
	});

	it("wird rundlich breiter und niedriger", () => {
		expect(touches(rig, 0, 0.715, 0.2)).toBe(false);
		expect(touches(rig, 1, 0.715, 0.2)).toBe(true);
		const plain = bodyBox(rig, 0);
		const round = bodyBox(rig, 1);
		expect(plain.left).toBeCloseTo(0.3);
		expect(plain.right).toBeCloseTo(0.7);
		expect(plain.bottom).toBeCloseTo(0.1);
		expect(plain.top).toBeCloseTo(0.45);
		expect(round.right - round.left).toBeGreaterThan(0.4);
		expect(round.top).toBeLessThan(plain.top);
	});

	it("hält eine Feder an", () => {
		const spring: Spring = { value: 0.3, velocity: 2 };
		halt(spring);
		expect(spring).toEqual({ value: 0, velocity: 0 });
		halt(spring, 0.5);
		expect(spring.value).toBe(0.5);
	});
});
