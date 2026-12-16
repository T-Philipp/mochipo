import { describe, expect, it } from "vitest";
import {
	EYE_SLIT,
	EYE_SWAP,
	type EyeMotion,
	type EyeRest,
	eyeOpening,
	eyeQuad,
	type Place,
	stepEyes,
} from "./eyes";

const open: EyeMotion = { shown: "open", swap: 0 };

describe("stepEyes", () => {
	it("bleibt, wie es ist, solange der Zustand passt", () => {
		expect(stepEyes(open, "open", 0.016)).toBe(open);
	});

	it("beginnt einen Wechsel, zeigt aber zuerst noch das alte Bild", () => {
		expect(stepEyes(open, "happy", 0.016)).toEqual({
			shown: "open",
			swap: EYE_SWAP,
		});
	});

	it("tauscht das Bild genau in der Mitte und ist danach fertig", () => {
		let eyes = stepEyes(open, "happy", 0.016);
		const seen: string[] = [];
		for (let i = 0; i < 20 && eyes.swap > 0; i++) {
			eyes = stepEyes(eyes, "happy", 0.02);
			seen.push(eyes.shown);
		}
		expect(eyes).toEqual({ shown: "happy", swap: 0 });
		// Erst alt, dann neu – ohne Hin und Her
		expect(seen.join(",")).toMatch(/^(open,)+(happy,?)+$/);
	});

	it("tauscht auch, wenn ein einziger langer Schritt den ganzen Wechsel überspringt", () => {
		const started = stepEyes(open, "closed", 0.016);
		expect(stepEyes(started, "closed", 1)).toEqual({
			shown: "closed",
			swap: 0,
		});
	});

	it("nimmt das Ziel, das in der Mitte des Wechsels gilt", () => {
		const started = stepEyes(open, "happy", 0.016);
		const swapped = stepEyes(started, "spiral", EYE_SWAP / 2);
		expect(swapped.shown).toBe("spiral");
	});
});

describe("eyeOpening", () => {
	it("ist ganz offen in Ruhe", () => {
		expect(eyeOpening(open, true, 1, false)).toBe(1);
	});

	it("folgt den Lidern nur bei Zuständen, die blinzeln", () => {
		expect(eyeOpening(open, true, 0.5, false)).toBeCloseTo(0.5);
		expect(eyeOpening({ shown: "happy", swap: 0 }, false, 0.5, false)).toBe(1);
	});

	it("schließt beim Blinzeln bis auf einen Strich", () => {
		expect(eyeOpening(open, true, 1, true)).toBeCloseTo(EYE_SLIT);
		expect(eyeOpening({ shown: "happy", swap: 0 }, false, 1, true)).toBe(1);
	});

	it("geht beim Wechsel zu und wieder auf, nie ganz zu", () => {
		const at = (swap: number) =>
			eyeOpening({ shown: "open", swap }, false, 1, false);
		expect(at(EYE_SWAP)).toBeCloseTo(1);
		expect(at(EYE_SWAP / 2)).toBeCloseTo(EYE_SLIT);
		expect(at(EYE_SWAP / 4)).toBeCloseTo(0.5);
		expect(at(EYE_SWAP * 0.75)).toBeCloseTo(0.5);
	});
});

describe("eyeQuad", () => {
	const eye: EyeRest = {
		x: 0.4,
		y: 0.5,
		left: -0.05,
		right: 0.05,
		bottom: -0.04,
		top: 0.06,
	};
	const still: Place = (x, y, out, offset = 0) => {
		out[offset] = x;
		out[offset + 1] = y;
	};
	const quad = (place: Place, opening = 1, gazeX = 0, gazeY = 0) => {
		const out = new Array<number>(8).fill(0);
		eyeQuad(place, eye, opening, gazeX, gazeY, out);
		return out;
	};

	it("liegt in Ruhe genau auf seinem Ausschnitt", () => {
		const expected = [0.35, 0.46, 0.45, 0.46, 0.35, 0.56, 0.45, 0.56];
		quad(still).forEach((value, i) => {
			expect(value).toBeCloseTo(expected[i] ?? 0);
		});
	});

	it("staucht sich beim Schließen um seine Mitte", () => {
		const half = quad(still, 0.5);
		expect(half[1]).toBeCloseTo(0.48);
		expect(half[5]).toBeCloseTo(0.53);
		// Die Breite bleibt
		expect(half[0]).toBeCloseTo(0.35);
		expect(half[2]).toBeCloseTo(0.45);
	});

	it("wandert mit dem Körper ganz mit und verschiebt sich mit dem Blick", () => {
		const moved: Place = (x, y, out, offset = 0) => {
			out[offset] = x + 0.1;
			out[offset + 1] = y - 0.2;
		};
		const out = quad(moved, 1, 0.01, 0.02);
		expect(out[0]).toBeCloseTo(0.35 + 0.1 + 0.01);
		expect(out[1]).toBeCloseTo(0.46 - 0.2 + 0.02);
	});

	it("übernimmt eine Streckung des Körpers nur zum Teil", () => {
		const stretched: Place = (x, y, out, offset = 0) => {
			out[offset] = x * 2;
			out[offset + 1] = y;
		};
		const out = quad(stretched);
		const width = (out[2] ?? 0) - (out[0] ?? 0);
		expect(width).toBeGreaterThan(0.1);
		expect(width).toBeLessThan(0.2);
		// Die Mitte sitzt dort, wo der Körper sie hinträgt
		expect(((out[0] ?? 0) + (out[2] ?? 0)) / 2).toBeCloseTo(0.8);
	});
});
