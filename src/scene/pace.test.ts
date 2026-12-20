import { describe, expect, it } from "vitest";
import {
	createPace,
	isDue,
	lively,
	REST_FPS,
	SETTLE_MS,
	type Stirring,
} from "./pace";

/** Zählt die gezeichneten Bilder einer Sekunde bei dieser Bildrate des Bildschirms. */
function drawnPerSecond(hertz: number, busy: (now: number) => boolean) {
	const pace = createPace();
	let drawn = 0;
	for (let frame = 0; frame < hertz; frame++)
		if (isDue(pace, (frame * 1000) / hertz, busy((frame * 1000) / hertz)))
			drawn++;
	return drawn;
}

describe("Takt der Bühne", () => {
	it("zeichnet in Ruhe höchstens 30 Bilder je Sekunde, bei jeder Bildrate", () => {
		expect(drawnPerSecond(60, () => false)).toBe(30);
		expect(drawnPerSecond(90, () => false)).toBe(30);
		expect(drawnPerSecond(120, () => false)).toBe(30);
		for (const hertz of [100, 144, 165, 240])
			expect(
				drawnPerSecond(hertz, () => false),
				`${hertz} Hz`,
			).toBeLessThanOrEqual(REST_FPS);
		expect(drawnPerSecond(165, () => false)).toBeGreaterThanOrEqual(28);
		// Wer schon langsamer ist, wird nicht noch gebremst
		expect(drawnPerSecond(30, () => false)).toBe(30);
		expect(drawnPerSecond(24, () => false)).toBe(24);
	});

	it("lässt in Ruhe nie mehr als 50 ms zwischen zwei Bildern (Grenze eines Schritts der Bühne)", () => {
		for (const hertz of [50, 60, 75, 90, 120, 144]) {
			const pace = createPace();
			let last = 0;
			let widest = 0;
			for (let frame = 0; frame < hertz * 2; frame++) {
				const now = (frame * 1000) / hertz;
				if (!isDue(pace, now, false)) continue;
				widest = Math.max(widest, now - last);
				last = now;
			}
			expect(widest, `${hertz} Hz`).toBeLessThan(50);
		}
	});

	it("bleibt gleichmäßig, auch wenn die Bilder etwas zu früh oder zu spät kommen", () => {
		const pace = createPace();
		const drawn: number[] = [];
		for (let frame = 0; frame < 120; frame++) {
			const jitter = frame % 3 === 0 ? -1.5 : frame % 3 === 1 ? 1.5 : 0;
			const now = (frame * 1000) / 60 + jitter;
			if (isDue(pace, now, false)) drawn.push(frame);
		}
		// Jedes zweite Bild, nie zwei hintereinander und nie zwei Lücken
		for (let i = 1; i < drawn.length; i++)
			expect((drawn[i] ?? 0) - (drawn[i - 1] ?? 0)).toBe(2);
	});

	it("zeichnet jedes Bild, solange etwas los ist", () => {
		expect(drawnPerSecond(60, () => true)).toBe(60);
		expect(drawnPerSecond(90, () => true)).toBe(90);
	});

	it("wechselt sofort zur vollen Bildrate und erst nach dem Ausschwingen zurück", () => {
		const pace = createPace();
		const step = 1000 / 60;
		// Ruhe: Das zweite Bild fällt aus
		expect(isDue(pace, 0, false)).toBe(true);
		expect(isDue(pace, step, false)).toBe(false);
		// Eine Berührung: gleich das nächste Bild, obwohl gerade erst eines kam
		expect(isDue(pace, 2 * step, false)).toBe(true);
		expect(isDue(pace, 3 * step, true)).toBe(true);
		// Danach noch `SETTLE_MS` lang jedes Bild
		let now = 3 * step;
		while (now + step < 3 * step + SETTLE_MS) {
			now += step;
			expect(isDue(pace, now, false), `${now} ms`).toBe(true);
		}
		// Dann wieder jedes zweite
		const after = [1, 2, 3, 4].map((n) => isDue(pace, now + n * step, false));
		expect(after.filter(Boolean)).toHaveLength(2);
	});
});

describe("lively", () => {
	const still: Stirring = {
		touch: false,
		acting: false,
		glancing: false,
		walking: false,
		moment: false,
		body: false,
		egg: false,
		props: false,
	};

	it("lässt die Haltung allein im ruhigen Takt", () => {
		expect(lively(still)).toBe(false);
	});

	it("braucht jedes Bild, sobald ein Anlass vorliegt", () => {
		for (const reason of Object.keys(still))
			expect(lively({ ...still, [reason]: true }), reason).toBe(true);
	});
});
