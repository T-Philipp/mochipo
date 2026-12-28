import { describe, expect, it } from "vitest";
import type { StageId } from "../../core/types";
import { CLIPS, sampleClip } from "../../scene/clips";
import { TRICK_SHOWS } from "../../scene/reactions";
import {
	counts,
	currentTrick,
	daysToLearnAt,
	inTime,
	isLearned,
	learned,
	matHere,
	matOpen,
	pickShow,
	practise,
	practisedOn,
	recitalDone,
	recitalOf,
	recitalStep,
	TRICK_IDS,
	type TrickId,
	trickLevel,
} from "./tricks";

const DAY = 24 * 60;
/** Ein Zustand auf dieser Stufe, so viele gelebte Tage nach ihrem Beginn. */
const at = (stage: StageId, days = 0) => ({
	stage,
	livedMinutes: 100 * DAY + days * DAY,
	stageEnteredAt: 100 * DAY,
});

/** Übt an den genannten Tagen, je Tag einmal. */
function practisedDays(id: TrickId, days: readonly number[]) {
	let tricks: Record<string, { days: number; lastDay: number }> | undefined;
	for (const day of days) tricks = practise(tricks, id, day) ?? tricks;
	return tricks;
}

describe("Kunststücke", () => {
	it("lernt ein Baby noch nichts, ab der Kind-Stufe gibt es die Matte", () => {
		expect(matHere("egg")).toBe(false);
		expect(matHere("baby")).toBe(false);
		expect(matHere("child")).toBe(true);
		expect(matHere("senior")).toBe(true);
		expect(currentTrick(undefined, at("baby"))).toBeUndefined();
	});

	it("übt die Kunststücke der Reihe nach, schwierigere erst später", () => {
		expect(currentTrick(undefined, at("child"))).toBe("roll");
		const roll = practisedDays("roll", [1, 2, 3]);
		expect(currentTrick(roll, at("child"))).toBe("pancake");
		const both = { ...roll, ...practisedDays("pancake", [4, 5, 6]) };
		// Als Kind ist danach nichts mehr dran, als Jugend der Sternsprung
		expect(currentTrick(both, at("child"))).toBeUndefined();
		expect(currentTrick(both, at("teen"))).toBe("star");
	});

	it("bringt als Erwachsener je Woche ein neues Kunststück, als Senior sind alle offen", () => {
		const young = {
			...practisedDays("roll", [1, 2, 3]),
			...practisedDays("pancake", [4, 5, 6]),
			...practisedDays("star", [7, 8, 9]),
		};
		// In der Jugend ist nach dem Stern nichts mehr dran
		expect(currentTrick(young, at("teen", 6))).toBeUndefined();
		expect(currentTrick(young, at("adult", 0))).toBe("tower");
		const tower = { ...young, ...practisedDays("tower", [20, 21, 22]) };
		// Turm gelernt, der Wackeltanz wartet auf die zweite Woche
		expect(currentTrick(tower, at("adult", 6))).toBeUndefined();
		expect(currentTrick(tower, at("adult", 7))).toBe("wobble");
		const wobble = { ...tower, ...practisedDays("wobble", [30, 31, 32]) };
		expect(currentTrick(wobble, at("adult", 13))).toBeUndefined();
		expect(currentTrick(wobble, at("adult", 14))).toBe("double");
		// Ein Urlaub zählt nicht: Die Uhr läuft weiter, die gelebte Zeit nicht
		const afterVacation = { ...at("adult", 1), minute: 130 * DAY };
		expect(currentTrick(tower, afterVacation)).toBeUndefined();
		// Wer erst als Senior übt, findet alle offen
		expect(currentTrick(young, at("senior", 0))).toBe("tower");
		expect(currentTrick(tower, at("senior", 0))).toBe("wobble");
	});

	it("zählt eine Übung je Kunststück und Tag, ein verpasster Tag kostet nichts", () => {
		let tricks = practise(undefined, "roll", 10);
		expect(tricks?.roll).toEqual({ days: 1, lastDay: 10, learned: false });
		expect(practisedOn(tricks, "roll", 10)).toBe(true);
		// Am selben Tag zählt dieses Kunststück nicht noch einmal, ein anderes schon
		expect(practise(tricks, "roll", 10)).toBeUndefined();
		expect(practisedOn(tricks, "pancake", 10)).toBe(false);
		expect(practise(tricks, "pancake", 10)?.pancake?.days).toBe(1);
		// Eine Woche Pause: Es geht dort weiter, wo es war
		tricks = practise(tricks, "roll", 17);
		expect(tricks?.roll).toEqual({ days: 2, lastDay: 17, learned: false });
		expect(isLearned(tricks, "roll")).toBe(false);
		tricks = practise(tricks, "roll", 18);
		expect(isLearned(tricks, "roll")).toBe(true);
		expect(learned(tricks)).toEqual(["roll"]);
		// Gelernt bleibt gelernt; weiteres Üben zählt nicht mehr dafür
		expect(practise(tricks, "roll", 19)).toBeUndefined();
	});

	it("gelingt am ersten Tag wackelig, dann fast, dann sitzt es", () => {
		expect(trickLevel(undefined, "roll")).toBe(0);
		expect(trickLevel(practisedDays("roll", [1]), "roll")).toBe(1);
		expect(trickLevel(practisedDays("roll", [1, 2]), "roll")).toBe(2);
		expect(trickLevel(practisedDays("roll", [1, 2, 3]), "roll")).toBe(2);
		// Mit mehr Übungstagen verteilen sich die Stufen
		const tricks = { roll: { days: 2, lastDay: 2 } };
		expect(trickLevel(tricks, "roll", 6)).toBe(1);
	});

	it("zählt ab zwei Treffern und erkennt den richtigen Moment", () => {
		expect(counts(1)).toBe(false);
		expect(counts(2)).toBe(true);
		expect(inTime(0.5)).toBe(false);
		expect(inTime(0.9)).toBe(true);
		expect(inTime(1.75)).toBe(true);
		expect(inTime(1.8)).toBe(false);
	});

	it("wählt ein gelerntes Kunststück zum Vorzeigen", () => {
		expect(pickShow([], 0.5)).toBeUndefined();
		expect(pickShow(["roll", "star"], 0)).toBe("roll");
		expect(pickShow(["roll", "star"], 0.99)).toBe("star");
	});

	it("hat für jedes Kunststück drei Stufen, die ohne Ruck enden", () => {
		for (const id of TRICK_IDS) {
			const shows = TRICK_SHOWS[id];
			expect(shows).toHaveLength(3);
			for (const show of shows) {
				expect(show.clip).toBeDefined();
				const clip = CLIPS[show.clip ?? "idle"];
				expect(clip.loop).toBe(false);
				// Die Reaktion dauert so lange wie die Bewegung
				expect(show.seconds).toBeGreaterThanOrEqual(clip.duration - 0.01);
				// Am Ende steht Mochipo aufrecht: ganze Umdrehungen, kein Sprung zurück
				const end = sampleClip(clip, clip.duration);
				expect(Math.abs(end.spin - Math.round(end.spin))).toBeLessThan(1e-9);
				expect(end.jump).toBeCloseTo(0);
			}
		}
	});

	it("lernt frech langsamer und brav schneller; was sitzt, bleibt", () => {
		expect(daysToLearnAt(0)).toBe(4);
		expect(daysToLearnAt(24)).toBe(4);
		expect(daysToLearnAt(25)).toBe(3);
		expect(daysToLearnAt(74)).toBe(3);
		expect(daysToLearnAt(75)).toBe(2);
		// Brav: nach zwei Tagen gelernt
		let tricks = practise(undefined, "roll", 1, 2);
		tricks = practise(tricks, "roll", 2, 2);
		expect(isLearned(tricks, "roll")).toBe(true);
		// Frech: nach drei Tagen noch nicht
		let cheeky = practise(undefined, "roll", 1, 4);
		cheeky = practise(cheeky, "roll", 2, 4);
		cheeky = practise(cheeky, "roll", 3, 4);
		expect(isLearned(cheeky, "roll")).toBe(false);
		expect(isLearned(practise(cheeky, "roll", 4, 4), "roll")).toBe(true);
		// Ältere Spielstände ohne Merkmal: Es zählen die Tage wie bisher
		expect(isLearned({ roll: { days: 3, lastDay: 3 } }, "roll")).toBe(true);
		expect(isLearned({ roll: { days: 2, lastDay: 3 } }, "roll")).toBe(false);
	});
});

describe("Kür des Tages", () => {
	const days = Array.from({ length: 60 }, (_, day) => day);
	const sets: readonly (readonly TrickId[])[] = [
		["roll", "pancake"],
		["roll", "pancake", "star"],
		TRICK_IDS,
	];

	it("besteht aus gelernten Kunststücken und wird mit ihnen länger", () => {
		for (const known of sets)
			for (const day of days)
				for (const id of recitalOf(known, 4711, day))
					expect(known).toContain(id);
		expect(sets.map((known) => recitalOf(known, 1, 1).length)).toEqual([
			3, 4, 5,
		]);
		expect(recitalOf([], 1, 1)).toEqual([]);
		expect(recitalOf(["roll"], 1, 1)).toEqual(["roll", "roll", "roll"]);
	});

	it("bleibt den ganzen Tag gleich und ist nie dieselbe wie gestern", () => {
		for (const known of sets)
			for (const seed of [0, 1, 4711, 2 ** 32 - 1])
				for (const day of days) {
					const today = recitalOf(known, seed, day);
					expect(recitalOf(known, seed, day)).toEqual(today);
					expect(recitalOf(known, seed, day + 1)).not.toEqual(today);
				}
	});

	it("turnt nie dreimal dasselbe hintereinander", () => {
		for (const known of sets)
			for (const day of days) {
				const steps = recitalOf(known, 99, day);
				steps.forEach((id, i) => {
					expect(i > 1 && steps[i - 1] === id && steps[i - 2] === id).toBe(
						false,
					);
				});
			}
	});

	it("wird von Schritt zu Schritt schneller und das Fenster enger", () => {
		const windows = [0, 1, 2, 3, 4].map((step) => recitalStep(step));
		windows.forEach((step, i) => {
			const before = windows[i - 1];
			if (!before) return;
			expect(step.pace).toBeGreaterThan(before.pace);
			expect(step.moment[0]).toBeLessThan(before.moment[0]);
			expect(step.moment[1] - step.moment[0]).toBeLessThan(
				before.moment[1] - before.moment[0],
			);
		});
		// Machbar bleibt es: mindestens eine Viertelsekunde
		const last = recitalStep(4).moment;
		expect(last[1] - last[0]).toBeGreaterThan(0.25);
		expect(inTime(last[0] + 0.1, last)).toBe(true);
		expect(inTime(last[1] + 0.1, last)).toBe(false);
	});

	it("verzeiht einen Fehler", () => {
		expect(recitalDone([true, true, true])).toBe(true);
		expect(recitalDone([true, false, true, true])).toBe(true);
		expect(recitalDone([false, true, false, true])).toBe(false);
	});

	it("hält die Matte offen, solange Übung oder Kür heute noch zählt", () => {
		const both = {
			...practisedDays("roll", [1, 2, 3]),
			...practisedDays("pancake", [4, 5, 6]),
		};
		const child = at("child");
		expect(matOpen({}, at("baby"), 7)).toBe(false);
		expect(matOpen({}, child, 7)).toBe(true);
		expect(matOpen({ tricks: practise(undefined, "roll", 7) }, child, 7)).toBe(
			false,
		);
		// Alles gelernt: Jetzt zählt die Kür, einmal am Tag
		expect(matOpen({ tricks: both }, child, 7)).toBe(true);
		expect(matOpen({ tricks: both, recitalDay: 7 }, child, 7)).toBe(false);
		expect(matOpen({ tricks: both, recitalDay: 7 }, child, 8)).toBe(true);
	});
});
