import { describe, expect, it } from "vitest";
import { BALANCE } from "../../core/balance";
import { MOODS } from "../../scene/moods";
import {
	FACE_EYES,
	FACE_MOUTHS,
	type Face,
	FEELINGS,
	GRIMACES,
	mirrorResult,
	NEUTRAL,
	planFaces,
	sameFace,
	similar,
	tasteOf,
	turned,
} from "./mirror";
import type { Skill } from "./rounds";

const SKILLS: readonly Skill[] = [0, 1, 2];

/** Immer andere, aber wiederholbare Zufallszahlen. */
function rolls(start: number) {
	let value = start;
	return () => {
		value = (value * 0.618 + 0.377) % 1;
		return value;
	};
}

const plans = (skill: Skill) =>
	Array.from({ length: 200 }, (_, i) => planFaces(rolls(i / 200), skill));

describe("Spiegelspiel", () => {
	it("zeigt nie ein krankes Gesicht und nie das neutrale", () => {
		// Krank hat Spiralaugen und Wellenmund, kritisch den Wellenmund
		expect([MOODS.sick.mouth, MOODS.critical.mouth]).toEqual(["wavy", "wavy"]);
		expect(FACE_EYES).not.toContain("spiral");
		expect(FACE_MOUTHS).not.toContain("wavy");
		for (const face of [...FEELINGS, ...GRIMACES])
			expect(sameFace(face, NEUTRAL)).toBe(false);
	});

	it("macht jede Runde verschiedene Gesichter, mit dem Können mehr Grimassen", () => {
		for (const skill of SKILLS)
			for (const plan of plans(skill)) {
				expect(plan).toHaveLength(BALANCE.mirror.faces[skill]);
				plan.forEach((face, i) => {
					expect(plan.slice(0, i).some((b) => sameFace(face, b))).toBe(false);
				});
				expect(plan.filter((face) => GRIMACES.includes(face))).toHaveLength(
					BALANCE.mirror.grimaces[skill],
				);
			}
	});

	it("lässt eine Grimasse dem Gesicht davor ähneln", () => {
		for (const skill of SKILLS)
			for (const plan of plans(skill))
				plan.forEach((face, i) => {
					const before = plan[i - 1];
					if (before && GRIMACES.includes(face))
						expect(similar(face, before)).toBe(true);
				});
	});

	it("lässt jedes Gesicht durch Tippen erreichen", () => {
		for (const target of [...FEELINGS, ...GRIMACES]) {
			let face: Face = NEUTRAL;
			for (let i = 0; i < FACE_EYES.length && face.eyes !== target.eyes; i++)
				face = turned(face, "eyes");
			for (
				let i = 0;
				i < FACE_MOUTHS.length && face.mouth !== target.mouth;
				i++
			)
				face = turned(face, "mouth");
			expect(sameFace(face, target)).toBe(true);
		}
	});

	it("verzeiht einen Fehler, der zweite beendet die Runde", () => {
		expect(mirrorResult([true], 3)).toBeUndefined();
		expect(mirrorResult([false], 3)).toBeUndefined();
		expect(mirrorResult([false, true, false], 4)).toBe("lost");
		expect(mirrorResult([false, true, true], 3)).toBe("won");
		expect(mirrorResult([true, true, true], 3)).toBe("won");
	});

	it("findet erfundene Gesichter traurig, fröhlich oder albern", () => {
		expect(tasteOf({ eyes: "wet", mouth: "frown" })).toBe("sad");
		expect(tasteOf({ eyes: "happy", mouth: "grin" })).toBe("glad");
		expect(tasteOf({ eyes: "squint", mouth: "round" })).toBe("silly");
	});
});
