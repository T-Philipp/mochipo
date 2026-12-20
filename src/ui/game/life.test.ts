import { signal } from "@preact/signals";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Stage } from "../../scene/stage";
import type { Game } from "./game";
import { ballOf, LIFE_TIMES, pickLifeAct, startLife } from "./life";
import type { PlaceName } from "./places";

describe("Mochipo lebt sichtbar", () => {
	it("hüpft zur Seite, spielt mit dem Ball, wenn einer da ist, und döst erst nach langer Ruhe", () => {
		const acts = (ball: boolean, quiet: number) =>
			new Set(
				Array.from({ length: 20 }, (_, i) => pickLifeAct(i / 20, quiet, ball)),
			);
		expect(acts(false, 0)).toEqual(new Set(["wander"]));
		expect(acts(true, 0)).toEqual(new Set(["wander", "ball"]));
		expect(acts(true, LIFE_TIMES.dozeAfter)).toEqual(
			new Set(["wander", "ball", "doze"]),
		);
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
	function setup() {
		let target = 0;
		const moveTo = vi.fn((x: number) => {
			target = x;
		});
		const stage = { moveTo, standing: () => target, reach: () => 1 };
		const game = {
			stage: signal(stage as unknown as Stage),
			led: signal(false),
			session: { pet: signal(undefined) },
			director: {
				idle: () => true,
				settled: () => true,
				acted: signal(undefined),
				react: () => {},
			},
		} as unknown as Game;
		const ready = signal(true);
		const life = startLife(game, ready, signal<PlaceName>("bath"));
		vi.advanceTimersByTime(LIFE_TIMES.quiet + 1000);
		return { game, ready, life, moveTo, at: () => target };
	}

	it("nach einem abgebrochenen Einfall, wenn kein Spiel es hinstellt", () => {
		const { ready, life, at } = setup();
		expect(at()).not.toBe(0);
		ready.value = false;
		expect(at()).toBe(0);
		life.stop();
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
