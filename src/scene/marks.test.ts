import { describe, expect, it } from "vitest";
import { rigFromBox } from "./deform";
import {
	BITE,
	BLANKET,
	biteColor,
	biteMark,
	blanketPoint,
	causticColor,
	FOAM,
	type Foam,
	foamMark,
	keepsakeMark,
	shadowOf,
	spawnFoam,
	stepFoams,
} from "./marks";

const rig = rigFromBox([0.3, 0.1, 0.7, 0.45]);

describe("Schatten", () => {
	const resting = { squash: 1, melt: 0, puff: 0, jump: 0 };

	it("wird schmaler, wenn sich Mochipo klein macht, sonst verriete er das Versteck", () => {
		const still = shadowOf(rig, 1, resting, 1, 0);
		const small = shadowOf(rig, 1, { ...resting, puff: -3 }, 1, 0);
		expect(small.shadow.halfWidth).toBeCloseTo(still.shadow.halfWidth * 0.7);
	});

	it("liegt unter Mochipo, der Schimmer etwas davor und blasser", () => {
		const { shadow, caustic } = shadowOf(rig, 1, resting, 1, 0);
		expect(shadow.x).toBe(rig.groundX);
		expect(shadow.y).toBeGreaterThan(rig.groundY);
		expect(caustic.y).toBeLessThan(shadow.y);
		expect(caustic.halfWidth).toBeLessThan(shadow.halfWidth);
		expect(caustic.alpha).toBeLessThan(shadow.alpha);
	});

	it("wird beim Sprung kleiner und blasser, zerflossen breiter, im Dunkeln schimmert es weniger", () => {
		const still = shadowOf(rig, 1, resting, 1, 0);
		const lifted = shadowOf(rig, 1, { ...resting, jump: 1 }, 1, 0);
		expect(lifted.shadow.halfWidth).toBeLessThan(still.shadow.halfWidth);
		expect(lifted.shadow.alpha).toBeLessThan(still.shadow.alpha);
		const melted = shadowOf(rig, 1, { ...resting, melt: 1 }, 1, 0);
		expect(melted.shadow.halfWidth).toBeGreaterThan(still.shadow.halfWidth);
		const dark = shadowOf(rig, 1, resting, 1, 1);
		expect(dark.caustic.alpha).toBeCloseTo(still.caustic.alpha / 2);
	});

	it("schimmert in der aufgehellten Kontur", () => {
		const [r, g, b] = causticColor([0, 100, 255]);
		expect(r).toBeGreaterThan(0.5);
		expect(g).toBeGreaterThan(100 / 255);
		expect(b).toBe(1);
	});
});

describe("Schaum", () => {
	it("bleibt auf dem Körper und lässt das älteste Häufchen platzen, wenn es zu viele sind", () => {
		const foams: Foam[] = [];
		spawnFoam(foams, 5, -1, 0);
		expect(foams[0]).toMatchObject({
			x: FOAM.aside,
			y: FOAM.low,
			size: FOAM.size[0],
		});
		for (let i = 0; i < FOAM.most; i++) spawnFoam(foams, 0, 0.5, 1);
		expect(foams[0]?.rinse).toBe(0);
		expect(foams.filter((foam) => foam.rinse === undefined)).toHaveLength(
			FOAM.most,
		);
	});

	it("wächst, bleibt, vergeht und zerplatzt beim Abspülen", () => {
		const foams: Foam[] = [];
		spawnFoam(foams, 0, 0.5, 0.5);
		const foam = foams[0] as Foam;
		expect(foamMark(foam, rig).half).toBe(0);
		stepFoams(foams, FOAM.grow);
		expect(foamMark(foam, rig).alpha).toBe(1);
		foam.rinse = 0;
		stepFoams(foams, FOAM.pop / 2);
		expect(foamMark(foam, rig).alpha).toBeCloseTo(0.5);
		stepFoams(foams, FOAM.pop);
		expect(foams).toEqual([]);
		spawnFoam(foams, 0, 0.5, 0.5);
		stepFoams(foams, FOAM.stay + FOAM.fade);
		expect(foams).toEqual([]);
	});
});

describe("Bissen", () => {
	it("sinkt vom Mund zur Mitte, aber nicht unter den Boden, und löst sich auf", () => {
		const bite = { x: 0.6, y: 0.35, age: 0, color: biteColor("snack") };
		const start = biteMark(bite, rig);
		expect(start).toMatchObject({ x: 0.6, y: 0.35, alpha: 0 });
		bite.age = BITE.seconds;
		const end = biteMark(bite, rig);
		expect(end.x).toBeCloseTo(rig.groundX);
		expect(end.y).toBeGreaterThanOrEqual(rig.groundY);
		expect(end.y).toBeLessThan(0.35);
		expect(end.alpha).toBeCloseTo(0);
		expect(end.half).toBeLessThan(start.half);
		bite.age = BITE.seconds / 3;
		expect(biteMark(bite, rig).alpha).toBeGreaterThan(0.5);
	});

	it("nimmt die Farbe des Essens, sonst die der Mahlzeit", () => {
		expect(biteColor("unbekannt")).toEqual(biteColor("meal"));
		expect(biteColor("medicine")).not.toEqual(biteColor("meal"));
	});
});

describe("Decke", () => {
	it("liegt unten breit über dem Körper, oben schmaler und an den Seiten tiefer", () => {
		const left = blanketPoint(rig, 0, 0);
		const right = blanketPoint(rig, 0, BLANKET.columns);
		expect(left.x).toBeLessThan(rig.groundX - rig.width * 0.5);
		expect(right.x - rig.groundX).toBeCloseTo(rig.groundX - left.x);
		const topMiddle = blanketPoint(rig, BLANKET.rows, BLANKET.columns / 2);
		const topSide = blanketPoint(rig, BLANKET.rows, 0);
		expect(topSide.y).toBeLessThan(topMiddle.y);
		expect(topMiddle.y).toBeLessThan(rig.groundY + rig.height / 2);
	});
});

describe("Andenken", () => {
	const anchors = {
		brow: [0.6, 0.38],
		"cheek-left": [0.42, 0.22],
		"cheek-right": [0.58, 0.22],
	} as const;

	it("sitzen an beiden Seiten des Kopfes, dann an den Wangen", () => {
		const first = keepsakeMark(0, anchors, rig);
		const second = keepsakeMark(1, anchors, rig);
		expect(first?.x).toBeGreaterThan(rig.groundX);
		// Am Kopf gespiegelt: links so weit wie rechts
		expect((second?.x ?? 0) - rig.groundX).toBeCloseTo(
			rig.groundX - (first?.x ?? 0),
		);
		expect(keepsakeMark(3, anchors, rig)?.x).toBeLessThan(rig.groundX);
	});

	it("fehlt ohne Platz oder Ankerpunkt", () => {
		expect(keepsakeMark(4, anchors, rig)).toBeUndefined();
		expect(keepsakeMark(0, {}, rig)).toBeUndefined();
	});
});
