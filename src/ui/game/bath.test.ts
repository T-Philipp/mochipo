import { describe, expect, it, vi } from "vitest";
import { applyAction } from "../../core/actions";
import { BALANCE, DAY } from "../../core/balance";
import { initialState } from "../../core/state";
import { tick } from "../../core/tick";
import type { PetState } from "../../core/types";
import { startWhining } from "../../core/whining";
import { UNWILLING } from "../../scene/reactions";
import {
	BATH,
	bathingOf,
	bathMood,
	FOAM_EVERY_PX,
	NO_SCRUB,
	type Scrub,
	scrub,
	scrubbedShare,
	washSpot,
	willBalk,
} from "./bath";
import type { Game } from "./game";

const pet = { createdAt: Date.UTC(2027, 0, 10, 11, 0), seed: 1 };

/** Ein waches, sattes Kind am Vormittag mit drei Flecken; jemand ist da. */
const dirty = (change: Partial<PetState> = {}): PetState => ({
	...initialState(60, null),
	stage: "child",
	form: "child-lively",
	minute: 19 * 60,
	fullness: 4,
	mood: 4,
	discipline: 50,
	presentUntil: 10 * DAY,
	spots: 3,
	...change,
});

const stateOf = (result: ReturnType<typeof applyAction>): PetState => {
	if (!result.ok) throw new Error(`abgelehnt: ${result.reason}`);
	return result.state;
};

/** Mochipo quengelt gegen das Baden, und der Spieler gibt nach: Jetzt lässt es sich nicht waschen. */
const spoilt = () =>
	stateOf(
		applyAction(
			startWhining(dirty(), "no-bath", true),
			{ kind: "give-in", at: 0 },
			pet,
		),
	);

/** Lässt Zeit vergehen; satt und gut gelaunt bleibt es dabei. */
function later(from: PetState, minutes: number): PetState {
	let current = from;
	for (let i = 0; i < minutes; i++)
		current = { ...tick(current, pet), fullness: 4, mood: 4 };
	return current;
}

/** Schrubbt Striche dieser Längen (Pixel) über einen Körper von 250 Pixeln und zählt, was abgeht. */
function strokes(lengths: readonly number[], from: Scrub = NO_SCRUB) {
	let current = from;
	let washed = 0;
	let foams = 0;
	// Ein Strich kommt als viele kleine Bewegungen des Fingers an
	for (const length of lengths)
		for (let moved = 0; moved < length; moved += 10) {
			const next = scrub(current, Math.min(10, length - moved), 250);
			current = next.scrub;
			if (next.washed) washed++;
			if (next.foam) foams++;
		}
	return { scrub: current, washed, foams };
}

describe("Schrubben", () => {
	it("zählt kurze Striche zusammen, auch wenn der Finger dazwischen absetzt", () => {
		// Zehn Striche von 150 Pixeln, jedes Mal neu angesetzt: Früher ging so kein Fleck ab
		const short = strokes(Array.from({ length: 10 }, () => 160));
		expect(short.washed).toBe(5);
		// Ein langer Strich bringt dasselbe wie viele kurze von gleicher Länge
		expect(strokes([1600]).washed).toBe(5);
	});

	it("braucht je Fleck zwei, drei kurze Striche", () => {
		// Ein Strich über eine halbe Körperbreite reicht nicht, drei reichen sicher
		expect(strokes([125]).washed).toBe(0);
		expect(strokes([125, 125, 125]).washed).toBe(1);
	});

	it("lässt den Fleck stetig verblassen und beginnt beim nächsten von vorn", () => {
		const first = strokes([100]);
		const second = strokes([100], first.scrub);
		expect(scrubbedShare(NO_SCRUB)).toBe(0);
		expect(scrubbedShare(first.scrub)).toBeGreaterThan(0.2);
		expect(scrubbedShare(second.scrub)).toBeGreaterThan(
			scrubbedShare(first.scrub),
		);
		expect(scrubbedShare(second.scrub)).toBeLessThan(1);
		const done = strokes([100], second.scrub);
		expect(done.washed).toBe(1);
		expect(scrubbedShare(done.scrub)).toBe(0);
	});

	it("schäumt alle paar Pixel", () => {
		const { foams } = strokes([FOAM_EVERY_PX * 10 + 20]);
		expect(foams).toBeGreaterThanOrEqual(8);
		expect(foams).toBeLessThanOrEqual(10);
	});

	it("rührt sich nicht ohne Bewegung oder ohne Körper", () => {
		expect(scrub(NO_SCRUB, 0, 250)).toEqual({
			scrub: NO_SCRUB,
			foam: false,
			washed: false,
		});
		expect(scrub(NO_SCRUB, 50, 0).washed).toBe(false);
		expect(scrub(NO_SCRUB, Number.NaN, 250).scrub).toBe(NO_SCRUB);
	});
});

describe("Was der Schwamm bewirkt", () => {
	it("schrubbt, wenn ein Fleck da ist, und sonst nicht", () => {
		expect(bathingOf(dirty())).toBe("scrub");
		expect(bathingOf(dirty({ spots: 0 }))).toBe("clean");
		expect(bathingOf(dirty({ asleep: true }))).toBe("asleep");
	});

	it("Sperre: Nach dem Nachgeben lässt sich Mochipo nicht waschen, und man sieht es vorher", () => {
		const state = spoilt();
		expect(state.spots).toBe(3);
		expect(bathingOf(state)).toBe("unwilling");
		// Der Kern lehnt ab – genau das, was der Schwamm jetzt vorher zeigt
		expect(applyAction(state, { kind: "wash", at: 0 }, pet)).toEqual({
			ok: false,
			reason: "refuses",
		});
		const almost = later(state, BALANCE.whining.holdoutMinutes.wash - 1);
		expect(bathingOf(almost)).toBe("unwilling");
	});

	it("Ablauf der Sperre: Danach geht das Waschen wieder, Fleck für Fleck", () => {
		const free = later(spoilt(), BALANCE.whining.holdoutMinutes.wash);
		expect(bathingOf(free)).toBe("scrub");
		const washed = stateOf(applyAction(free, { kind: "wash", at: 0 }, pet));
		expect(washed.spots).toBe(2);
		expect(washed.whining).toBeNull();
	});

	it("zeigt den Trotz im Bad, solange sonst nichts fehlt", () => {
		const state = spoilt();
		expect(bathMood("content", state, BATH)).toBe("sulky");
		expect(bathMood("awkward", state, BATH)).toBe("sulky");
		// Woanders nicht, und Dringenderes geht vor
		expect(bathMood("awkward", state, "room")).toBe("awkward");
		expect(bathMood("hungry", state, BATH)).toBe("hungry");
		expect(bathMood("content", dirty(), BATH)).toBe("content");
	});
});

describe("Antippen eines Flecks", () => {
	function gameWith(state: PetState, place = BATH) {
		const calls = {
			foam: vi.fn(),
			rinse: vi.fn(),
			sound: vi.fn(),
			react: vi.fn(),
			perform: vi.fn(),
		};
		const game = {
			place: { value: place },
			session: { state: { value: state } },
			stage: { value: { addFoam: calls.foam, rinseFoam: calls.rinse } },
			sound: { world: calls.sound },
			director: { react: calls.react, perform: calls.perform },
		} as unknown as Game;
		return { game, calls };
	}
	const at = { x: 120, y: 400 };

	it("wäscht ihn im Bad ab, mit einem Tupfer Schaum an der Stelle", () => {
		const { game, calls } = gameWith(dirty());
		expect(washSpot(game, at)).toBe(true);
		expect(calls.perform).toHaveBeenCalledExactlyOnceWith("wash");
		expect(calls.foam).toHaveBeenCalledWith(at);
		expect(calls.rinse).toHaveBeenCalled();
		expect(calls.sound).toHaveBeenCalledWith("rub");
	});

	it("zeigt während der Sperre das Nein, ohne Schaum und ohne Waschen", () => {
		const { game, calls } = gameWith(spoilt());
		expect(washSpot(game, at)).toBe(true);
		expect(calls.react).toHaveBeenCalledExactlyOnceWith(UNWILLING);
		expect(calls.perform).not.toHaveBeenCalled();
		expect(calls.foam).not.toHaveBeenCalled();
	});

	it("bleibt ein gewöhnlicher Tipp außerhalb des Bads und im Schlaf", () => {
		for (const { game, calls } of [
			gameWith(dirty(), "room"),
			gameWith(dirty({ asleep: true })),
		]) {
			expect(washSpot(game, at)).toBe(false);
			expect(calls.perform).not.toHaveBeenCalled();
			expect(calls.react).not.toHaveBeenCalled();
		}
	});
});

describe("Sträuben vorhersehen", () => {
	it("sagt bei der ersten Berührung dasselbe wie der Kern beim Handgriff", () => {
		let balked = 0;
		for (let minute = 19 * 60; minute < 21 * 60; minute++) {
			const state = dirty({ minute, discipline: 0 });
			const after = stateOf(applyAction(state, { kind: "wash", at: 0 }, pet));
			const refused = after.whining?.wants === "no-bath";
			expect(willBalk(state, pet), String(minute)).toBe(refused);
			if (refused) balked++;
		}
		// Beides kommt vor, sonst prüfte der Test nichts
		expect(balked).toBeGreaterThan(0);
		expect(balked).toBeLessThan(120);
	});

	it("gilt nicht ohne Fleck und nicht im Schlaf", () => {
		for (let minute = 19 * 60; minute < 21 * 60; minute++) {
			expect(willBalk(dirty({ minute, spots: 0 }), pet)).toBe(false);
			expect(willBalk(dirty({ minute, asleep: true }), pet)).toBe(false);
		}
	});
});
