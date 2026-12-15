import { describe, expect, it } from "vitest";
import { act, cleanliness, isAsleep, START, tick } from "./mock";

const advance = (ticks: number, from = START) => {
	let state = from;
	for (let i = 0; i < ticks; i++) state = tick(state);
	return state;
};

describe("tick", () => {
	it("lässt Sattheit, Laune und Kraft reihum sinken", () => {
		const state = advance(3);
		expect(state.fullness).toBe(START.fullness - 1);
		expect(state.mood).toBe(START.mood - 1);
		expect(state.energy).toBe(START.energy - 1);
	});

	it("lässt die Werte nie unter null fallen", () => {
		const state = advance(60);
		expect(state.fullness).toBe(0);
		expect(state.mood).toBe(0);
		expect(state.energy).toBe(0);
	});

	it("macht aus einer Mahlzeit nach zwei Takten ein Häufchen", () => {
		const fed = act(START, "meal").state;
		expect(advance(1, fed).poops).toBe(0);
		expect(advance(2, fed).poops).toBe(1);
		expect(advance(5, fed).poops).toBe(1);
	});

	it("macht krank, wenn zwei Häufchen drei Takte liegen bleiben", () => {
		const dirty = { ...START, poops: 2 as const };
		expect(advance(2, dirty).sick).toBe(false);
		expect(advance(3, dirty).sick).toBe(true);
	});

	it("lädt im Schlaf die Kraft auf und lässt sonst alles ruhen", () => {
		const asleep = { ...START, lightOn: false, energy: 1 as const };
		const rested = advance(3, asleep);
		expect(rested.energy).toBe(4);
		expect(rested.fullness).toBe(START.fullness);
		expect(rested.whining).toBe(false);
	});

	it("lässt Mochipo ab und zu quengeln und von selbst aufhören", () => {
		expect(advance(4).whining).toBe(false);
		expect(advance(5).whining).toBe(true);
		expect(advance(7).whining).toBe(true);
		expect(advance(8).whining).toBe(false);
	});
});

describe("act", () => {
	it("lehnt die Mahlzeit bei voller Sattheit ab, den Snack nicht", () => {
		const full = { ...START, fullness: 4 as const };
		expect(act(full, "meal").outcome).toBe("refused");
		expect(act(full, "meal").state).toBe(full);
		expect(act(full, "snack").outcome).toBe("snacked");
	});

	it("füttert, spielt und macht sauber", () => {
		expect(act(START, "meal").state.fullness).toBe(4);
		expect(act(START, "play").state.mood).toBe(4);
		const dirty = { ...START, poops: 3 as const, dirtyFor: 2 };
		const clean = act(dirty, "clean");
		expect(clean.outcome).toBe("cleaned");
		expect(clean.state.poops).toBe(0);
		expect(act(START, "clean").outcome).toBe("refused");
	});

	it("gibt Medizin nur bei Krankheit; krank frisst und spielt es nicht", () => {
		const sick = { ...START, sick: true };
		expect(act(START, "medicine").outcome).toBe("refused");
		expect(act(sick, "meal").outcome).toBe("refused");
		expect(act(sick, "play").outcome).toBe("refused");
		expect(act(sick, "medicine").state.sick).toBe(false);
	});

	it("lässt Schimpfen nur beim Quengeln gelten", () => {
		expect(act(START, "scold").outcome).toBe("refused");
		const whining = { ...START, whining: true };
		expect(act(whining, "scold").state.whining).toBe(false);
	});

	it("lässt Loben nur als Antwort auf das Quengeln gelten", () => {
		expect(act(START, "praise").outcome).toBe("refused");
		const whining = { ...START, whining: true, mood: 2 as const };
		const praised = act(whining, "praise");
		expect(praised.outcome).toBe("praised");
		expect(praised.state.whining).toBe(false);
		expect(praised.state.mood).toBe(3);
	});

	it("zählt eine zweite Mahlzeit neu und lässt höchstens drei Häufchen liegen", () => {
		const twice = act(
			act({ ...START, fullness: 1 }, "meal").state,
			"meal",
		).state;
		expect(advance(2, twice).poops).toBe(1);
		const dirty = { ...START, poops: 3 as const, digesting: 1 };
		expect(tick(dirty).poops).toBe(3);
	});

	it("lässt ohne Kraft nicht spielen und beendet das Quengeln mit dem Licht", () => {
		expect(act({ ...START, energy: 0 }, "play").outcome).toBe("refused");
		expect(act({ ...START, whining: true }, "light").state.whining).toBe(false);
	});

	it("schaltet mit dem Licht zwischen Schlafen und Wachen", () => {
		const asleep = act(START, "light");
		expect(asleep.outcome).toBe("sleeps");
		expect(isAsleep(asleep.state)).toBe(true);
		expect(act(asleep.state, "meal").outcome).toBe("refused");
		expect(act(asleep.state, "light").outcome).toBe("wakes");
	});
});

describe("cleanliness", () => {
	it("sinkt mit jedem Häufchen", () => {
		expect(cleanliness(START)).toBe(4);
		expect(cleanliness({ ...START, poops: 1 })).toBe(3);
		expect(cleanliness({ ...START, poops: 3 })).toBe(0);
	});
});
