import { describe, expect, it } from "vitest";
import { nearestSpot, placeSpots, SPOTS, spotAt, spotMark } from "./spots";

const ALL = [true, true, true];
/** Ein Baby ist breiter als hoch. */
const ASPECT = 0.6;

describe("Flecken: Plätze", () => {
	it("belegt die Plätze von vorn und räumt von hinten", () => {
		expect(placeSpots([], 0, undefined)).toEqual([false, false, false]);
		expect(placeSpots([], 2, undefined)).toEqual([true, true, false]);
		expect(placeSpots(ALL, 2, undefined)).toEqual([true, true, false]);
		expect(placeSpots(ALL, 0, undefined)).toEqual([false, false, false]);
	});

	it("nimmt zuerst den Fleck weg, an dem geschrubbt oder der angetippt wurde", () => {
		expect(placeSpots(ALL, 2, 0)).toEqual([false, true, true]);
		expect(placeSpots(ALL, 2, 1)).toEqual([true, false, true]);
		// Nur der erste geht gezielt, der Rest von hinten
		expect(placeSpots(ALL, 1, 0)).toEqual([false, true, false]);
		// Ein Ziel, das schon weg ist, zählt nicht
		expect(placeSpots([false, true, true], 1, 0)).toEqual([false, true, false]);
	});

	it("füllt eine Lücke wieder auf, wenn ein neuer Fleck kommt", () => {
		expect(placeSpots([false, true, true], 3, undefined)).toEqual(ALL);
		expect(placeSpots([false, true, false], 2, undefined)).toEqual([
			true,
			true,
			false,
		]);
	});

	it("bleibt bei unsinnigen Zahlen in seinen Grenzen", () => {
		expect(placeSpots([], 9, undefined)).toEqual(ALL);
		expect(placeSpots(ALL, -2, undefined)).toEqual([false, false, false]);
		expect(placeSpots(ALL, Number.NaN, undefined)).toEqual([
			false,
			false,
			false,
		]);
	});
});

describe("Flecken: antippen", () => {
	it("trifft jeden Fleck in seiner Mitte", () => {
		for (const [index, spot] of SPOTS.entries())
			expect(spotAt(spot.x, spot.y, ALL, ASPECT), spot.sprite).toBe(index);
	});

	it("trifft auch knapp daneben, aber nicht irgendwo auf dem Körper", () => {
		const [mud] = SPOTS;
		expect(spotAt(mud.x + mud.size * 0.6, mud.y, ALL, ASPECT)).toBe(0);
		// Oben am Kopf sitzt kein Fleck
		expect(spotAt(0, 0.8, ALL, ASPECT)).toBeUndefined();
		expect(
			spotAt(mud.x + mud.size * 1.5, mud.y, [true], ASPECT),
		).toBeUndefined();
	});

	it("trifft nur Flecken, die da sind", () => {
		const [mud, grass] = SPOTS;
		expect(spotAt(mud.x, mud.y, [false, true, true], ASPECT)).not.toBe(0);
		expect(
			spotAt(grass.x, grass.y, [true, false, false], ASPECT),
		).toBeUndefined();
		expect(spotAt(mud.x, mud.y, [], ASPECT)).toBeUndefined();
	});

	it("nimmt zwischen zwei Flecken den näheren", () => {
		const [mud, , crumbs] = SPOTS;
		const between = (mud.x + crumbs.x) / 2;
		expect(spotAt(between - 0.03, mud.y, ALL, ASPECT, 0.3)).toBe(0);
		expect(spotAt(between + 0.03, crumbs.y, ALL, ASPECT, 0.3)).toBe(2);
	});

	it("lässt bei einem kleinen Mochipo mehr Spielraum für den Finger", () => {
		const [mud] = SPOTS;
		const beside = mud.x - mud.size;
		expect(spotAt(beside, mud.y, [true], ASPECT)).toBeUndefined();
		expect(spotAt(beside, mud.y, [true], ASPECT, 0.3)).toBe(0);
	});
});

describe("Flecken: schrubben", () => {
	it("meint den Fleck, der dem Schwamm am nächsten ist", () => {
		const [mud, grass] = SPOTS;
		expect(nearestSpot(mud.x, 0.5, ALL, ASPECT)).toBe(0);
		expect(nearestSpot(grass.x, 0.5, ALL, ASPECT)).toBe(1);
		// Ist er schon ab, den nächsten, der noch da ist – egal wie weit weg
		expect(nearestSpot(mud.x, mud.y, [false, true, false], ASPECT)).toBe(1);
		expect(nearestSpot(0, 0, [], ASPECT)).toBeUndefined();
	});
});

describe("Flecken: wie sie aussehen", () => {
	const rig = { groundX: 0.5, groundY: 0.1, width: 0.4, height: 0.3 };

	it("wachsen beim Einblenden und verblassen beim Schrubben, ohne ganz zu verschwinden", () => {
		const half = spotMark(0, 0.5, 0, rig);
		const full = spotMark(0, 1, 0, rig);
		const worn = spotMark(0, 1, 1, rig);
		expect(full?.sprite).toBe(SPOTS[0].sprite);
		expect(full?.x).toBeCloseTo(rig.groundX + SPOTS[0].x * rig.width);
		expect(half?.half).toBeLessThan(full?.half ?? 0);
		expect(worn?.alpha).toBeLessThan((full?.alpha ?? 0) / 2);
		expect(worn?.alpha).toBeGreaterThan(0);
		expect(spotMark(SPOTS.length, 1, 0, rig)).toBeUndefined();
	});
});
