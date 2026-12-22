import { signal } from "@preact/signals";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { initialState } from "../../core/state";
import type { Stage } from "../../scene/stage";
import type { Game } from "./game";
import {
	type Around,
	ballOf,
	LIFE_TIMES,
	pickLifeAct,
	startLife,
	strollTo,
} from "./life";
import { ITEMS, type PlaceName } from "./places";

describe("Mochipo lebt sichtbar", () => {
	it("hüpft zur Seite, spielt mit dem Ball, wenn einer da ist, und döst erst nach langer Ruhe", () => {
		const acts = (around: Partial<Around>, quiet: number) =>
			new Set(
				Array.from({ length: 20 }, (_, i) =>
					pickLifeAct(i / 20, quiet, {
						ball: false,
						lamp: false,
						mat: false,
						...around,
					}),
				),
			);
		expect(acts({}, 0)).toEqual(new Set(["wander"]));
		expect(acts({ ball: true }, 0)).toEqual(new Set(["wander", "ball"]));
		expect(acts({ ball: true }, LIFE_TIMES.dozeAfter)).toEqual(
			new Set(["wander", "ball", "doze"]),
		);
		// Im Zimmer: hinter die Lampe, und gedöst wird auf der Matte
		expect(acts({ lamp: true, mat: true }, 0)).toEqual(
			new Set(["wander", "peek"]),
		);
		expect(acts({ mat: true }, LIFE_TIMES.dozeAfter)).toEqual(
			new Set(["wander", "nap"]),
		);
	});

	it("hüpft im Zimmer weiter herum als in der Küche, auf breiten Bildschirmen begrenzt", () => {
		expect(strollTo(0.5, 0.5, true)).toBeGreaterThan(strollTo(1, 0.5, false));
		expect(strollTo(1, 0.5, true)).toBeLessThan(0.5);
		expect(strollTo(1, 3, true)).toBeLessThan(0.8);
	});

	it("findet den Ball im Zimmer und auf der Wiese, nicht im Bad", () => {
		expect(ballOf("room")).toBe("toy");
		expect(ballOf("meadow")).toBe("ball");
		expect(ballOf("bath")).toBeUndefined();
	});
});

describe("Mochipo kommt zurück in die Mitte", () => {
	beforeEach(() => {
		vi.useFakeTimers({
			toFake: [
				"setTimeout",
				"clearTimeout",
				"setInterval",
				"clearInterval",
				"performance",
			],
		});
		vi.stubGlobal("window", globalThis);
		vi.stubGlobal("document", {
			visibilityState: "visible",
			addEventListener() {},
			removeEventListener() {},
		});
	});
	afterEach(() => {
		vi.useRealTimers();
		vi.unstubAllGlobals();
	});

	/** Ein Spiel ohne Ball am Ort: Mochipos einziger Einfall ist, zur Seite zu hüpfen. */
	function setup(where: PlaceName = "bath") {
		let target = 0;
		const moveTo = vi.fn((x: number) => {
			target = x;
		});
		const setDucked = vi.fn();
		const setBehind = vi.fn();
		const stage = {
			moveTo,
			setDucked,
			setBehind,
			glance: () => {},
			standing: () => target,
			reach: () => 1,
		};
		const acted = signal<unknown>(undefined);
		const idle = vi.fn(() => true);
		const game = {
			stage: signal(stage as unknown as Stage),
			led: signal(false),
			session: {
				pet: signal(undefined),
				state: signal({ ...initialState(60, null), stage: "child" }),
			},
			director: {
				idle,
				settled: () => true,
				acted,
				react: () => {},
			},
		} as unknown as Game;
		const ready = signal(true);
		const place = signal<PlaceName>(where);
		const life = startLife(game, ready, place);
		vi.advanceTimersByTime(LIFE_TIMES.quiet + 1000);
		return {
			game,
			ready,
			place,
			acted,
			idle,
			life,
			moveTo,
			setDucked,
			setBehind,
			at: () => target,
		};
	}

	it("nach einem abgebrochenen Einfall, wenn kein Spiel es hinstellt", () => {
		const { ready, life, at } = setup();
		expect(at()).not.toBe(0);
		ready.value = false;
		expect(at()).toBe(0);
		life.stop();
	});

	it("beim Wechsel des Orts", () => {
		const { place, life, at } = setup();
		expect(at()).not.toBe(0);
		place.value = "kitchen";
		expect(at()).toBe(0);
		life.stop();
	});

	it("döst nach langer Ruhe auf der Matte, auch wenn es zwischendurch Einfälle hatte", () => {
		vi.spyOn(Math, "random").mockReturnValue(0.99);
		const { idle, life, moveTo } = setup("room");
		// Eine eigene Reaktion mitten in der Ruhe
		idle.mockReturnValue(false);
		vi.advanceTimersByTime(2000);
		idle.mockReturnValue(true);
		vi.advanceTimersByTime(LIFE_TIMES.dozeAfter + LIFE_TIMES.every[1]);
		expect(moveTo).toHaveBeenCalledWith(ITEMS.mat.x);
		life.stop();
		vi.restoreAllMocks();
	});

	it("hinter der Lampe hervor: von selbst, ertappt oder abgebrochen", () => {
		// Der Wurf trifft „hinter die Lampe“
		vi.spyOn(Math, "random").mockReturnValue(0.99);
		const begin = () => {
			const all = setup("room");
			expect(all.setBehind).toHaveBeenLastCalledWith("lamp");
			vi.advanceTimersByTime(1000);
			expect(all.setDucked).toHaveBeenLastCalledWith(true);
			return all;
		};
		const ended = ({ setDucked, setBehind, at }: ReturnType<typeof setup>) => {
			expect(setDucked).toHaveBeenLastCalledWith(false);
			expect(setBehind).toHaveBeenLastCalledWith(undefined);
			expect(at()).toBe(0);
		};
		const alone = begin();
		vi.advanceTimersByTime(5000);
		ended(alone);
		alone.life.stop();
		const caught = begin();
		caught.acted.value = { act: "stroke" };
		ended(caught);
		caught.life.stop();
		const stopped = begin();
		stopped.ready.value = false;
		ended(stopped);
		stopped.life.stop();
		vi.restoreAllMocks();
	});

	it("nicht, solange ein Spiel es selbst hinstellt", () => {
		const { game, ready, life, moveTo, at } = setup();
		const aside = at();
		expect(aside).not.toBe(0);
		game.led.value = true;
		ready.value = false;
		expect(at()).toBe(aside);
		expect(moveTo).toHaveBeenCalledTimes(1);
		life.stop();
	});
});
