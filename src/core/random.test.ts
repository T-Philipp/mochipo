import { describe, expect, it } from "vitest";
import { CHANNELS, rand } from "./random";

/** So viele Minuten hat ein langes Leben ungefähr (gut neun Wochen). */
const LIFE = 100_000;

const rolls = (seed: number, channel: string, count = LIFE) =>
	Array.from({ length: count }, (_, minute) => rand(seed, minute, channel));

const mean = (values: readonly number[]) =>
	values.reduce((sum, value) => sum + value, 0) / values.length;

/** Zusammenhang zweier Reihen: 0 = keiner, 1 = gleich, −1 = gegenläufig. */
function correlation(a: readonly number[], b: readonly number[]): number {
	const meanA = mean(a);
	const meanB = mean(b);
	let both = 0;
	let spreadA = 0;
	let spreadB = 0;
	for (let i = 0; i < a.length; i++) {
		const da = (a[i] ?? 0) - meanA;
		const db = (b[i] ?? 0) - meanB;
		both += da * db;
		spreadA += da * da;
		spreadB += db * db;
	}
	return both / Math.sqrt(spreadA * spreadB);
}

describe("Deterministischer Zufall", () => {
	it("liefert für gleiche Eingaben immer dasselbe", () => {
		for (const [seed, minute, channel] of [
			[0, 0, CHANNELS.whining],
			[123456789, 1440, CHANNELS.sicknessFromPoop],
			[4294967295, 80640, CHANNELS.sicknessFromSnack],
		] as const)
			expect(rand(seed, minute, channel)).toBe(rand(seed, minute, channel));
	});

	it("hängt nicht davon ab, was vorher gewürfelt wurde", () => {
		const alone = rand(7, 5000, CHANNELS.whining);
		for (let minute = 0; minute < 5000; minute++)
			rand(7, minute, CHANNELS.whining);
		rand(7, 5000, CHANNELS.sicknessFromPoop);
		expect(rand(7, 5000, CHANNELS.whining)).toBe(alone);
	});

	it("bleibt bei festen Werten – eine Änderung der Rechnung ändert das Schicksal lebender Tiere", () => {
		expect(rand(0, 0, "whining")).toBe(0.7192755963187665);
		expect(rand(1, 0, "whining")).toBe(0.3431371906772256);
		expect(rand(123456789, 1440, "sickness-poop")).toBe(0.4128635881934315);
		expect(rand(4294967295, 80640, "sickness-snack")).toBe(0.6587276868522167);
		expect(rand(42, 7, "sickness-hunger")).toBe(0.05709212529473007);
		expect(rand(42, 7, "sickness-snack", 1)).toBe(0.19050102052278817);
		expect(rand(2147483648, 70000, "whining", 3)).toBe(0.07897524884901941);
	});

	it("liegt immer zwischen 0 und 1, die 1 ausgeschlossen", () => {
		for (const value of rolls(3, CHANNELS.whining)) {
			expect(value).toBeGreaterThanOrEqual(0);
			expect(value).toBeLessThan(1);
		}
	});

	it("ändert sich mit Startwert, Minute und Kanal", () => {
		const base = rand(10, 100, CHANNELS.whining);
		expect(rand(11, 100, CHANNELS.whining)).not.toBe(base);
		expect(rand(10, 101, CHANNELS.whining)).not.toBe(base);
		expect(rand(10, 100, CHANNELS.sicknessFromPoop)).not.toBe(base);
		expect(rand(10, 100, CHANNELS.whining, 1)).not.toBe(base);
		expect(rand(10, 100, CHANNELS.whining, 0)).toBe(base);
	});

	it("wiederholt sich innerhalb eines Lebens nie", () => {
		expect(new Set(rolls(7, CHANNELS.whining)).size).toBe(LIFE);
		expect(new Set(rolls(2 ** 31 + 5, CHANNELS.sicknessFromPoop)).size).toBe(
			LIFE,
		);
	});

	it("behandelt Eingaben als ganze Zahlen mit 32 Bit", () => {
		const base = rand(5, 9, CHANNELS.whining);
		expect(rand(5, 9.99, CHANNELS.whining)).toBe(base);
		expect(rand(5.7, 9, CHANNELS.whining)).toBe(base);
		expect(rand(2 ** 32 + 5, 9, CHANNELS.whining)).toBe(base);
		expect(rand(5, Number.NaN, CHANNELS.whining)).toBe(
			rand(5, 0, CHANNELS.whining),
		);
		for (const odd of [-1, 2 ** 40, Number.NaN, Number.POSITIVE_INFINITY]) {
			const value = rand(odd, odd, CHANNELS.whining, odd);
			expect(value).toBeGreaterThanOrEqual(0);
			expect(value).toBeLessThan(1);
		}
	});
});

describe("Mehrere Würfe in derselben Minute", () => {
	it("fallen unabhängig aus: Zwei Snacks über dem Limit machen öfter krank als einer", () => {
		const chance = 0.3;
		let sick = 0;
		const pets = 20_000;
		for (let seed = 0; seed < pets; seed++) {
			const first = rand(seed, 300, CHANNELS.sicknessFromSnack, 0) < chance;
			const second = rand(seed, 300, CHANNELS.sicknessFromSnack, 1) < chance;
			if (first || second) sick++;
		}
		// Unabhängig: 1 − 0,7 · 0,7 = 51 %. Wären die Würfe gleich, blieben es 30 %.
		expect(sick / pets).toBeCloseTo(0.51, 2);
	});

	it("hängen über ein Leben nicht zusammen", () => {
		expect(
			Math.abs(
				correlation(
					rolls(7, CHANNELS.sicknessFromSnack),
					Array.from({ length: LIFE }, (_, minute) =>
						rand(7, minute, CHANNELS.sicknessFromSnack, 1),
					),
				),
			),
		).toBeLessThan(0.02);
	});
});

describe("Verteilung", () => {
	it("ist über ein Leben grob gleichmäßig", () => {
		const buckets = new Array<number>(20).fill(0);
		for (const value of rolls(7, CHANNELS.whining)) {
			const index = Math.floor(value * buckets.length);
			buckets[index] = (buckets[index] ?? 0) + 1;
		}
		const expected = LIFE / buckets.length;
		for (const count of buckets) {
			expect(count).toBeGreaterThan(expected * 0.95);
			expect(count).toBeLessThan(expected * 1.05);
		}
		expect(mean(rolls(7, CHANNELS.whining))).toBeCloseTo(0.5, 2);
	});

	it("trifft eine Wahrscheinlichkeit so oft, wie sie verspricht", () => {
		for (const chance of [0.25, 0.3, 0.5]) {
			const hits = rolls(99, CHANNELS.sicknessFromSnack).filter(
				(value) => value < chance,
			).length;
			expect(hits / LIFE).toBeCloseTo(chance, 2);
		}
	});

	it("trifft auch seltene Ereignisse so oft, wie sie versprechen", () => {
		// Eines von 500 je Minute: im Schnitt 200 Treffer je Leben.
		const pets = 100;
		let hits = 0;
		for (let seed = 0; seed < pets; seed++)
			for (let minute = 0; minute < LIFE; minute++)
				if (rand(seed, minute, CHANNELS.whining) < 0.002) hits++;
		expect(hits / pets).toBeGreaterThan(196);
		expect(hits / pets).toBeLessThan(204);
	});

	it("ist auch über viele Tiere in derselben Minute gleichmäßig", () => {
		const values = Array.from({ length: 10_000 }, (_, seed) =>
			rand(seed, 500, CHANNELS.whining),
		);
		expect(mean(values)).toBeGreaterThan(0.48);
		expect(mean(values)).toBeLessThan(0.52);
	});

	it("ist schon in den ersten Minuten kleiner Startwerte ausgewogen", () => {
		let low = 0;
		for (let seed = 0; seed < 1000; seed++)
			for (let minute = 0; minute < 100; minute++)
				if (rand(seed, minute, CHANNELS.whining) < 0.5) low++;
		expect(low / 100_000).toBeCloseTo(0.5, 2);
	});
});

describe("Unabhängigkeit", () => {
	it("lässt aufeinanderfolgende Minuten nicht zusammenhängen", () => {
		const values = rolls(7, CHANNELS.whining);
		expect(
			Math.abs(correlation(values.slice(0, -1), values.slice(1))),
		).toBeLessThan(0.02);
	});

	it("lässt Kanäle nicht zusammenhängen", () => {
		const whining = rolls(7, CHANNELS.whining);
		for (const channel of [
			CHANNELS.sicknessFromPoop,
			CHANNELS.sicknessFromSnack,
			CHANNELS.sicknessFromHunger,
			"whining-2",
		])
			expect(
				Math.abs(correlation(whining, rolls(7, channel))),
				channel,
			).toBeLessThan(0.02);
	});

	it("lässt Kanäle auch zeitversetzt nicht zusammenhängen", () => {
		const whining = rolls(7, CHANNELS.whining);
		const poop = rolls(7, CHANNELS.sicknessFromPoop);
		for (const shift of [1, 2, 7, 60]) {
			expect(
				Math.abs(correlation(whining.slice(shift), poop.slice(0, -shift))),
				`Versatz ${shift}`,
			).toBeLessThan(0.02);
			expect(
				Math.abs(correlation(whining.slice(0, -shift), poop.slice(shift))),
				`Versatz −${shift}`,
			).toBeLessThan(0.02);
		}
	});

	it("lässt benachbarte Startwerte nicht zusammenhängen", () => {
		expect(
			Math.abs(
				correlation(rolls(1, CHANNELS.whining), rolls(2, CHANNELS.whining)),
			),
		).toBeLessThan(0.02);
	});
});

describe("Kanäle", () => {
	it("haben eindeutige, stabile Namen", () => {
		const names = Object.values(CHANNELS);
		expect(new Set(names).size).toBe(names.length);
		for (const name of names) expect(name).toMatch(/^[a-z]+(-[a-z0-9]+)*$/);
		expect(CHANNELS).toEqual({
			sicknessFromPoop: "sickness-poop",
			sicknessFromSnack: "sickness-snack",
			sicknessFromHunger: "sickness-hunger",
			sicknessSeverity: "sickness-severity",
			poopSpacing: "poop-spacing",
			dirt: "dirt",
			whining: "whining",
			whiningOnArrival: "whining-arrival",
			temperament: "temperament",
			refusal: "refusal",
		});
	});

	it("würfeln in derselben Minute jeder für sich", () => {
		const values = Object.values(CHANNELS).map((channel) =>
			rand(2024, 777, channel),
		);
		expect(new Set(values).size).toBe(values.length);
	});
});
