import { describe, expect, it } from "vitest";
import {
	CLIPS,
	type Clip,
	overlayClip,
	REST_TARGETS,
	sampleClip,
} from "./clips";

const clip: Clip = {
	duration: 2,
	loop: true,
	keys: [
		{ at: 0, values: { squash: 1, jump: 0 } },
		{ at: 1, values: { squash: 0.5 } },
		{ at: 2, values: { squash: 1, jump: 1 } },
	],
};

describe("sampleClip", () => {
	it("liefert für nicht genannte Größen die Ruhewerte", () => {
		const targets = sampleClip(clip, 0.5);
		expect(targets.lean).toBe(REST_TARGETS.lean);
		expect(targets.eyes).toBe(REST_TARGETS.eyes);
	});

	it("verläuft zwischen den Stützpunkten einer Größe", () => {
		expect(sampleClip(clip, 0.5).squash).toBeCloseTo(0.75);
		// jump hat bei 1 s keinen Stützpunkt und läuft von 0 bis 2 s durch
		expect(sampleClip(clip, 1).jump).toBeCloseTo(0.5);
	});

	it("beginnt in einer Schleife von vorn", () => {
		expect(sampleClip(clip, 2.5).squash).toBeCloseTo(0.75);
	});

	it("bleibt ohne Schleife am Ende stehen", () => {
		const once = { ...clip, loop: false };
		expect(sampleClip(once, 5).squash).toBeCloseTo(1);
		expect(sampleClip(once, 5).jump).toBeCloseTo(1);
	});

	it("formt den Verlauf nach der Angabe am Ziel-Stützpunkt", () => {
		const eased: Clip = {
			duration: 1,
			loop: false,
			keys: [
				{ at: 0, values: { jump: 0 } },
				{ at: 1, ease: "out", values: { jump: 1 } },
			],
		};
		expect(sampleClip(eased, 0.5).jump).toBeCloseTo(0.75);
	});
});

describe("overlayClip", () => {
	const drooping = sampleClip(CLIPS.droop, 1);

	it("überschreibt nur die Größen, die die einmalige Animation selbst bewegt", () => {
		const hopping = overlayClip(drooping, CLIPS.hop, 0.58);
		expect(hopping.jump).toBeCloseTo(0.42);
		expect(hopping.squash).toBeCloseTo(1.04);
		// Ein trauriges Mochipo bleibt beim Hüpfen zerflossen, die Augen bleiben halb zu
		expect(hopping.melt).toBeCloseTo(drooping.melt);
		expect(hopping.eyes).toBeCloseTo(drooping.eyes);
	});

	it("lässt die Neigung der Stimmung stehen, wenn die Animation keine hat", () => {
		const swaying = sampleClip(CLIPS.sway, 1.2);
		expect(overlayClip(swaying, CLIPS.hop, 0.5).lean).toBeCloseTo(swaying.lean);
	});
});

describe("CLIPS", () => {
	it("hat sortierte Stützpunkte innerhalb der Dauer", () => {
		for (const [name, entry] of Object.entries(CLIPS)) {
			const times = entry.keys.map((key) => key.at);
			expect(times, name).toEqual([...times].sort((a, b) => a - b));
			expect(Math.max(...times), name).toBeLessThanOrEqual(entry.duration);
		}
	});

	it("schließt jede Schleife ohne Sprung", () => {
		for (const [name, entry] of Object.entries(CLIPS)) {
			if (!entry.loop) continue;
			const start = sampleClip(entry, 0);
			const end = sampleClip(entry, entry.duration - 1e-6);
			for (const channel of Object.keys(start) as (keyof typeof start)[])
				expect(end[channel], `${name}.${channel}`).toBeCloseTo(
					start[channel],
					2,
				);
		}
	});

	it("lässt einmalige Animationen in der Ruhe am Boden enden", () => {
		for (const clip of [CLIPS.hop, CLIPS.wiggle, CLIPS.chew]) {
			const end = sampleClip(clip, clip.duration);
			expect(end.squash).toBeCloseTo(1);
			expect(end.jump).toBeCloseTo(0);
			expect(end.lean).toBeCloseTo(0);
		}
	});
});
