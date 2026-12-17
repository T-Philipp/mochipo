import { describe, expect, it } from "vitest";
import { applyAction } from "./actions";
import { BALANCE, type Balance, DAY } from "./balance";
import { CATALOG } from "./forms";
import { CHANNELS, rand } from "./random";
import { initialState } from "./state";
import { tick } from "./tick";
import type { Catalog, PetState, SimpleCareKind } from "./types";
import { noticeWhining, whine } from "./whining";

const createdAt = Date.UTC(2027, 0, 10, 11, 0);
/** Das Ei erscheint um 12 Uhr mittags Ortszeit (11 Uhr UTC, Abstand 60 Minuten). */
const pet = { createdAt, seed: 1 };
const PETS = Array.from({ length: 300 }, (_, seed) => ({ createdAt, seed }));
/** Uhr-Minute zu einer Uhrzeit am Ort, gezählt ab 12 Uhr mittags; 7 Uhr ist der nächste Morgen. */
const at = (hours: number, minutes = 0) =>
	(hours * 60 + minutes - 12 * 60 + DAY) % DAY;

/** Ein waches, zufriedenes Kind um 7 Uhr morgens. Es schläft von 20 bis 6:30 Uhr. */
const state = (change: Partial<PetState> = {}): PetState => ({
	...initialState(60, null),
	stage: "child",
	form: "child-lively",
	minute: at(7),
	fullness: 4,
	mood: 4,
	...change,
});

const SATED = { fullness: 4, mood: 4 } as const;
interface Options {
	keep?: Partial<PetState>;
	balance?: Balance | undefined;
	who?: typeof pet;
}
const until = (from: PetState, minute: number, options: Options = {}) => {
	let current = from;
	while (current.minute < minute) {
		current = tick(current, options.who ?? pet, undefined, options.balance);
		current = { ...current, ...(options.keep ?? SATED) };
	}
	return current;
};
const advance = (from: PetState, minutes: number, options: Options = {}) =>
	until(from, from.minute + minutes, options);

const act = (from: PetState, kind: SimpleCareKind): PetState => {
	const result = applyAction(from, { at: 0, kind }, pet);
	if (!result.ok) throw new Error(`abgelehnt: ${result.reason}`);
	return result.state;
};

const { everyMinutesOnAverage, patienceMinutes, ignored } = BALANCE.whining;
const chance = 1 / everyMinutesOnAverage;
/** Zahlen, mit denen Mochipo in jeder passenden Minute quengelt. */
const always: Balance = {
	...BALANCE,
	whining: { ...BALANCE.whining, everyMinutesOnAverage: 1 },
};
const whining = (change: Partial<PetState> = {}) =>
	state({
		whining: { since: at(7), seenAt: null, seenFor: 0 },
		discipline: 50,
		...change,
	});

describe("Quengeln beginnt", () => {
	it("in genau der Minute, die der Zufall für dieses Tier vorsieht", () => {
		for (const who of PETS.slice(0, 80)) {
			// Der wache Tag des Kindes: 7 bis 20 Uhr.
			let expected: number | null = null;
			for (let minute = at(7) + 1; minute < at(20) + DAY; minute++)
				if (rand(who.seed, minute, CHANNELS.whining) < chance) {
					expected = minute;
					break;
				}
			const evening = until(state(), at(20) + DAY - 1, { who });
			expect(evening.whining?.since ?? null, `Startwert ${who.seed}`).toBe(
				expected,
			);
		}
	});

	it("im Schnitt so oft, wie die Zahl verspricht", () => {
		// 780 wache Minuten: Mit 1/600 je Minute quengeln rund 73 % der Tiere an einem Tag.
		const share =
			PETS.filter((who) => until(state(), at(20) + DAY - 1, { who }).whining)
				.length / PETS.length;
		expect(share).toBeGreaterThan(0.65);
		expect(share).toBeLessThan(0.81);
	});

	it("nur im Wachzustand", () => {
		const night = state({ minute: at(20) + DAY, asleep: true, lightOn: false });
		const morning = until(night, at(6, 30) + DAY, { balance: always });
		expect(morning.asleep).toBe(false);
		expect(morning.whining).toBeNull();
		expect(advance(morning, 1, { balance: always }).whining).toEqual({
			since: at(6, 30) + DAY + 1,
			seenAt: null,
			seenFor: 0,
		});
	});

	it("nur ohne Grund: nicht hungrig, nicht traurig, nicht krank", () => {
		const run = (change: Partial<PetState>) =>
			advance(state(change), 5, { balance: always, keep: change }).whining;
		expect(run({ fullness: 0 })).toBeNull();
		expect(run({ mood: 0 })).toBeNull();
		expect(run({ illness: { dosesLeft: 1 }, health: "sick" })).toBeNull();
		expect(run({ fullness: 1, mood: 1 })).not.toBeNull();
	});

	it("nicht im Ei, nicht im Urlaubs-Modus, nicht nach dem Tod", () => {
		const egg = { ...initialState(60, null), minute: at(7) };
		expect(advance(egg, 5, { balance: always, keep: {} }).whining).toBeNull();
		const paused = state({ vacation: { since: 0 } });
		expect(advance(paused, 5, { balance: always }).whining).toBeNull();
		const gone = state({ death: { cause: "old-age", minute: 0 } });
		expect(advance(gone, 5, { balance: always }).whining).toBeNull();
	});

	it("nicht noch einmal, solange Mochipo schon quengelt", () => {
		const later = advance(whining(), 300, { balance: always });
		expect(later.whining).toEqual({ since: at(7), seenAt: null, seenFor: 0 });
	});
});

describe("Quengeln wartet auf den Besuch", () => {
	it("und kostet in der Abwesenheit nichts – auch über Tage und Nächte", () => {
		const later = advance(whining(), 3 * DAY);
		expect(later.whining).toEqual({ since: at(7), seenAt: null, seenFor: 0 });
		expect(later.discipline).toBe(50);
	});

	it("gilt als gesehen, sobald der Spieler vorbeischaut", () => {
		const seen = noticeWhining(advance(whining(), 90));
		expect(seen.whining).toEqual({
			since: at(7),
			seenAt: at(8, 30),
			seenFor: 0,
		});
		expect(noticeWhining(seen)).toBe(seen);
		expect(noticeWhining(state())).toEqual(state());
	});

	it("gilt im Urlaubs-Modus nicht als gesehen: Dort könnte niemand schimpfen", () => {
		const paused = whining({ vacation: { since: at(7) } });
		expect(noticeWhining(paused)).toBe(paused);
	});

	it("gilt als gesehen, sobald der Spieler irgendetwas tut", () => {
		const stroked = act(advance(whining(), 30), "stroke");
		expect(stroked.whining?.seenAt).toBe(at(7, 30));
		const praised = act(advance(whining(), 30), "praise");
		expect(praised.whining?.seenAt).toBe(at(7, 30));
	});
});

describe("Nach dem Sehen", () => {
	const seen = () =>
		whining({ whining: { since: at(7), seenAt: at(7), seenFor: 0 } });

	it("hat man kurz Zeit zu schimpfen – danach hört es auf und die Erziehung sinkt", () => {
		const waiting = advance(seen(), patienceMinutes - 1);
		expect(waiting.whining).not.toBeNull();
		expect(waiting.discipline).toBe(50);
		const over = advance(waiting, 1);
		expect(over.whining).toBeNull();
		expect(over.discipline).toBe(50 + ignored);
	});

	it("wächst die Erziehung, wenn man rechtzeitig schimpft – ohne späteren Abzug", () => {
		const scolded = act(advance(seen(), patienceMinutes - 1), "scold");
		expect(scolded).toMatchObject({ whining: null, discipline: 75 });
		expect(advance(scolded, 30).discipline).toBe(75);
	});

	it("zählt Schimpfen auch, wenn es das Erste ist, was man tut", () => {
		const scolded = act(advance(whining(), 500), "scold");
		expect(scolded).toMatchObject({ whining: null, discipline: 75 });
	});

	it("beendet Loben, Füttern oder Streicheln das Quengeln nicht", () => {
		let current = seen();
		for (const kind of ["praise", "stroke", "snack"] as const)
			current = act(current, kind);
		expect(current.whining).not.toBeNull();
		expect(advance(current, patienceMinutes).discipline).toBe(50 + ignored);
	});

	it("fällt die Erziehung nicht unter null", () => {
		const low = advance({ ...seen(), discipline: 4 }, patienceMinutes);
		expect(low.discipline).toBe(0);
	});

	it("zählt die Frist ab dem Sehen, nicht ab dem Beginn des Quengelns", () => {
		// Quengelt seit 7 Uhr, gesehen erst um 8:30 Uhr.
		const late = noticeWhining(advance(whining(), 90));
		expect(advance(late, patienceMinutes - 1)).toMatchObject({
			discipline: 50,
		});
		expect(advance(late, patienceMinutes - 1).whining).not.toBeNull();
		expect(advance(late, patienceMinutes)).toMatchObject({
			whining: null,
			discipline: 50 + ignored,
		});
	});

	it("hält die Frist im Schlaf an: Niemand verliert Erziehung, ohne schimpfen zu können", () => {
		// Gesehen um 19:58 Uhr, um 20 Uhr schläft das Kind ein: zwei Minuten sind verbraucht.
		const evening = whining({
			minute: at(19, 58) + DAY,
			whining: { since: at(19) + DAY, seenAt: at(19, 58) + DAY, seenFor: 0 },
			lightOn: false,
		});
		// Ohne Zubettgehzeit, damit Licht aus Mochipo nicht schon um 19:58 schlafen lässt (M2.15 f)
		const late = {
			...BALANCE,
			sleep: { ...BALANCE.sleep, bedtimeBeforeMinutes: 0 },
		};
		const morning = until(evening, at(6, 30) + DAY, { balance: late });
		expect(morning).toMatchObject({ asleep: false, discipline: 50 });
		expect(morning.whining?.seenFor).toBe(2);
		// Am Morgen laufen die restlichen acht Minuten.
		expect(advance(morning, patienceMinutes - 3).discipline).toBe(50);
		expect(advance(morning, patienceMinutes - 2)).toMatchObject({
			whining: null,
			discipline: 50 + ignored,
		});
		expect(act(morning, "scold")).toMatchObject({
			whining: null,
			discipline: 75,
		});
	});

	it("hält die Frist im Urlaubs-Modus an", () => {
		const paused = { ...seen(), vacation: { since: at(7) } };
		const later = advance(paused, 3 * DAY, { keep: {} });
		expect(later.whining).toEqual(paused.whining);
		expect(later.discipline).toBe(50);
	});

	it("richtet sich nach den Zahlen, die man hereingibt", () => {
		const strict: Balance = {
			...BALANCE,
			whining: { ...BALANCE.whining, patienceMinutes: 3, ignored: -30 },
		};
		expect(advance(seen(), 2, { balance: strict }).whining).not.toBeNull();
		expect(advance(seen(), 3, { balance: strict })).toMatchObject({
			whining: null,
			discipline: 20,
		});
	});
});

describe("Im Schlaf", () => {
	const night = () =>
		whining({ minute: at(22) + DAY, asleep: true, lightOn: true });

	it("gilt Quengeln nicht als gesehen – auch nicht, wenn man das Licht ausmacht", () => {
		expect(noticeWhining(night())).toEqual(night());
		const dark = act(night(), "light-off");
		expect(dark.whining?.seenAt).toBeNull();
		const morning = until(dark, at(8) + DAY);
		expect(morning.discipline).toBe(50);
		expect(morning.whining).not.toBeNull();
	});
});

describe("Ein echter Grund", () => {
	it("beendet das Quengeln ohne Folgen: Hunger, Traurigkeit oder Krankheit", () => {
		for (const reason of [
			{ fullness: 0 },
			{ mood: 0 },
			{ illness: { dosesLeft: 1 } },
		] as const) {
			const later = advance(whining(reason), 1, { keep: reason });
			expect(later.whining).toBeNull();
			expect(later.discipline).toBe(50);
		}
	});

	it("gilt auch, wenn man es schon gesehen hat", () => {
		const hungry = whining({
			fullness: 0,
			whining: { since: at(7), seenAt: at(7), seenFor: 9 },
		});
		expect(advance(hungry, 1, { keep: { fullness: 0 } })).toMatchObject({
			whining: null,
			discipline: 50,
		});
	});
});

describe("Reihenfolge", () => {
	it("lässt nach einer abgelaufenen Frist erst in der nächsten Minute neu würfeln", () => {
		const last = whining({
			whining: { since: at(7), seenAt: at(7), seenFor: patienceMinutes - 1 },
		});
		const over = advance(last, 1, { balance: always });
		expect(over.whining).toBeNull();
		expect(advance(over, 1, { balance: always }).whining).not.toBeNull();
	});

	it("lässt in der Minute des Einschlafens nicht mehr würfeln", () => {
		const evening = state({ minute: at(20) + DAY - 2 });
		const run = (minutes: number) =>
			advance({ ...evening, whining: null }, minutes, {
				balance: { ...always, whining: { ...always.whining } },
			});
		// Vorletzte wache Minute: würfelt. Wir räumen es weg und gehen zur Einschlaf-Minute.
		const before = { ...run(1), whining: null };
		const asleep = advance(before, 1, { balance: always });
		expect(asleep.asleep).toBe(true);
		expect(asleep.whining).toBeNull();
	});

	it("lässt ein sterbendes Mochipo nicht mehr quengeln", () => {
		const dying = whining({
			stage: "senior",
			form: "adult-cuddly",
			livedMinutes: 5 * DAY - 1,
			stageEnteredAt: 0,
		});
		const gone = advance(dying, 1, { balance: always });
		expect(gone.death?.cause).toBe("old-age");
		expect(gone.whining).toBeNull();
		const fresh = advance({ ...dying, whining: null }, 1, { balance: always });
		expect(fresh.whining).toBeNull();
	});

	it("fragt den Katalog: Eine Stufe ohne Bedürfnisse quengelt nicht", () => {
		const catalog: Catalog = {
			...CATALOG,
			stages: CATALOG.stages.map((stage) =>
				stage.id === "child"
					? { ...stage, fullnessEveryMinutes: null, moodEveryMinutes: null }
					: stage,
			),
		};
		let current = state();
		for (let i = 0; i < 5; i++) current = tick(current, pet, catalog, always);
		expect(current.whining).toBeNull();
	});
});

describe("Baustein", () => {
	it("würfelt nicht, wenn die vergangene Minute geschlafen wurde", () => {
		const awake = state({ minute: at(9) });
		expect(
			whine(awake, { asleep: true }, pet, undefined, always).whining,
		).toBeNull();
		expect(
			whine(awake, { asleep: false }, pet, undefined, always).whining,
		).toEqual({ since: at(9), seenAt: null, seenFor: 0 });
	});
});
