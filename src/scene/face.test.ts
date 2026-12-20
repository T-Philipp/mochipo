import { describe, expect, it } from "vitest";
import type { Place } from "./deform";
import {
	buildMouth,
	MOUTHS,
	mixMouth,
	mouthAnchorFromBox,
	mouthCurves,
} from "./face";

const anchor = mouthAnchorFromBox([0.46, 0.41, 0.54, 0.45]);
const identity: Place = (x, y, out, offset = 0) => {
	out[offset] = x;
	out[offset + 1] = y;
};
const ys = (points: number[]) => points.filter((_, i) => i % 2 === 1);
const middle = (points: number[]) =>
	ys(points)[Math.floor(ys(points).length / 2)] ?? 0;

describe("mouthAnchorFromBox", () => {
	it("liest Mitte und halbe Breite", () => {
		expect(anchor.x).toBeCloseTo(0.5);
		expect(anchor.y).toBeCloseTo(0.43);
		expect(anchor.halfWidth).toBeCloseTo(0.04);
	});
});

describe("mouthCurves", () => {
	it("lässt beim Lächeln die Mitte durchhängen und beim Schmollen aufsteigen", () => {
		const smile = mouthCurves(MOUTHS.smile, anchor).upper;
		const frown = mouthCurves(MOUTHS.frown, anchor).upper;
		expect(middle(smile)).toBeLessThan(ys(smile)[0] ?? 0);
		expect(middle(frown)).toBeGreaterThan(ys(frown)[0] ?? 0);
	});

	it("legt beim geschlossenen Mund Ober- und Unterlippe aufeinander", () => {
		const { upper, lower } = mouthCurves(MOUTHS.smile, anchor);
		expect(upper).toEqual(lower);
	});

	it("öffnet den Mund in der Mitte, nicht an den Mundwinkeln", () => {
		const { upper, lower } = mouthCurves(MOUTHS.grin, anchor);
		expect(middle(upper) - middle(lower)).toBeGreaterThan(0.01);
		expect((ys(upper)[0] ?? 0) - (ys(lower)[0] ?? 0)).toBeCloseTo(0);
	});

	it("richtet die Breite nach der Form", () => {
		const { upper } = mouthCurves(MOUTHS.round, anchor);
		expect((upper.at(-2) ?? 0) - (upper[0] ?? 0)).toBeCloseTo(
			2 * anchor.halfWidth * MOUTHS.round.width,
		);
	});
});

describe("mixMouth", () => {
	it("überblendet stufenlos", () => {
		const half = mixMouth(MOUTHS.smile, MOUTHS.frown, 0.5);
		expect(half.curve).toBeCloseTo(
			(MOUTHS.smile.curve + MOUTHS.frown.curve) / 2,
		);
		expect(mixMouth(MOUTHS.smile, MOUTHS.grin, 0)).toEqual(MOUTHS.smile);
		expect(mixMouth(MOUTHS.smile, MOUTHS.grin, 1)).toEqual(MOUTHS.grin);
	});
});

describe("buildMouth", () => {
	it("zeichnet den geschlossenen Mund nur als Linie", () => {
		const mouth = buildMouth(MOUTHS.smile, anchor, 0.01, identity);
		expect(mouth.outline.length).toBeGreaterThan(0);
		expect(mouth.interior).toHaveLength(0);
		expect(mouth.tongue).toHaveLength(0);
	});

	it("füllt den offenen Mund und zeigt die Zunge", () => {
		const mouth = buildMouth(MOUTHS.grin, anchor, 0.01, identity);
		expect(mouth.interior.length).toBeGreaterThan(0);
		expect(mouth.tongue.length).toBeGreaterThan(0);
	});

	it("liefert für jede Form und jede Überblendung gültige Zahlen", () => {
		for (const shape of Object.values(MOUTHS)) {
			for (const each of [shape, mixMouth(shape, MOUTHS.round, 0.37)]) {
				const mouth = buildMouth(each, anchor, 0.01, identity);
				for (const part of [mouth.interior, mouth.tongue, mouth.outline])
					expect(part.every(Number.isFinite)).toBe(true);
			}
		}
	});

	it("gibt jeder Ecke von Lippenlinie und Zunge einen Randwert für die Kantenglättung", () => {
		for (const shape of [MOUTHS.smile, MOUTHS.grin, MOUTHS.round]) {
			const mouth = buildMouth(shape, anchor, 0.01, identity);
			expect(mouth.outlineEdges).toHaveLength(mouth.outline.length / 2);
			expect(mouth.tongueEdges).toHaveLength(mouth.tongue.length / 2);
			for (const edge of [...mouth.outlineEdges, ...mouth.tongueEdges])
				expect(Math.abs(edge) === 1 || edge === 0).toBe(true);
		}
		// Jedes Dreieck der Linie reicht bis an den Rand, sonst bliebe die Kante hart
		const { outlineEdges } = buildMouth(MOUTHS.smile, anchor, 0.01, identity);
		for (let i = 0; i < outlineEdges.length; i += 3)
			expect(
				outlineEdges.slice(i, i + 3).some((edge) => Math.abs(edge) === 1),
			).toBe(true);
	});

	it("schickt jeden Punkt durch die Verformung", () => {
		const shifted: Place = (x, y, out, offset = 0) => {
			out[offset] = x + 1;
			out[offset + 1] = y;
		};
		const mouth = buildMouth(MOUTHS.grin, anchor, 0.01, shifted);
		const xs = [...mouth.interior, ...mouth.tongue].filter(
			(_, i) => i % 2 === 0,
		);
		expect(Math.min(...xs)).toBeGreaterThan(1);
	});
});
