import { describe, expect, it } from "vitest";
import { type ActionResult, applyAction } from "./actions";
import { BALANCE, type Balance, DAY } from "./balance";
import { CHANNELS, rand } from "./random";
import { migrate } from "./simulate";
import { initialState } from "./state";
import { tick } from "./tick";
import type { PetState, SimpleCareKind, WhineWish } from "./types";
import {
	arrive,
	noticeWhining,
	refuseChance,
	snackEveryMinutes,
	stillWants,
	whine,
} from "./whining";

const createdAt = Date.UTC(2027, 0, 10, 11, 0);
/** Das Ei erscheint um 12 Uhr mittags Ortszeit (11 Uhr UTC, Abstand 60 Minuten). */
const pet = { createdAt, seed: 1 };
const PETS = Array.from({ length: 300 }, (_, seed) => ({ createdAt, seed }));
/** Uhr-Minute zu einer Uhrzeit am Ort, gezählt ab 12 Uhr mittags; 7 Uhr ist der nächste Morgen. */
const at = (hours: number, minutes = 0) =>
	(hours * 60 + minutes - 12 * 60 + DAY) % DAY;

/**
 * Ein waches, sattes Kind um 7 Uhr morgens, und jemand ist da. Es schläft von 20 bis
 * 6:30 Uhr, müde ist es ab 19 Uhr, das Licht darf ab 17 Uhr aus.
 */
const state = (change: Partial<PetState> = {}): PetState => ({
	...initialState(60, null),
	stage: "child",
	form: "child-lively",
	minute: at(7),
	fullness: 4,
	mood: 4,
	discipline: 50,
	presentUntil: 10 * DAY,
	...change,
});

/** Zahlen, mit denen Mochipo jede Gelegenheit zum Quengeln nutzt, ohne Pause dazwischen. */
const always: Balance = {
	...BALANCE,
	whining: {
		...BALANCE.whining,
		everyMinutesAtNone: 1,
		everyMinutesAtFull: 1,
		refuseAtNone: 1,
		refuseAtFull: 1,
		gapMinutes: 0,
	},
};
/** Zahlen, mit denen Mochipo nie verweigert. */
const never: Balance = {
	...BALANCE,
	whining: { ...BALANCE.whining, refuseAtNone: 0, refuseAtFull: 0 },
};

const SATED = { fullness: 4, mood: 4 } as const;
const until = (
	from: PetState,
	minute: number,
	balance?: Balance,
	keep: Partial<PetState> = SATED,
) => {
	let current = from;
	while (current.minute < minute) {
		current = tick(current, pet, undefined, balance);
		current = { ...current, ...keep };
	}
	return current;
};
const advance = (from: PetState, minutes: number, balance?: Balance) =>
	until(from, from.minute + minutes, balance);

const apply = (
	from: PetState,
	kind: SimpleCareKind,
	balance?: Balance,
): ActionResult => applyAction(from, { at: 0, kind }, pet, undefined, balance);
const act = (from: PetState, kind: SimpleCareKind, balance?: Balance) => {
	const result = apply(from, kind, balance);
	if (!result.ok) throw new Error(`abgelehnt: ${result.reason}`);
	return result.state;
};

const quengelt = (wants: WhineWish, change: Partial<PetState> = {}) =>
	state({
		whining: { wants, since: at(7), seenAt: at(7), seenFor: 0 },
		lastWhineAt: at(7),
		...change,
	});

const { patienceMinutes, ignored, gapMinutes, holdoutMinutes, stayUpMinutes } =
	BALANCE.whining;
const { no, giveIn, proudMinutes } = BALANCE.discipline;

describe("Naschen wollen, obwohl es satt ist", () => {
	it("beginnt in genau der Minute, die der Zufall für dieses Tier vorsieht", () => {
		const from = state();
		const chance = 1 / snackEveryMinutes(from);
		const firstHit = (seed: number) => {
			let minute = from.minute + 1;
			while (rand(seed, minute, CHANNELS.whining) >= chance) minute++;
			return minute;
		};
		// Ein Tier, das noch vor dem Abend zu quengeln beginnt
		const who = PETS.find(
			(candidate) => firstHit(candidate.seed) < at(19) + DAY,
		);
		if (!who) throw new Error("kein passendes Tier");
		const minute = firstHit(who.seed);
		let before = from;
		while (before.minute < minute - 1)
			before = { ...tick(before, who), ...SATED };
		expect(before.whining).toBeNull();
		const started = tick(before, who);
		expect(started.whining).toEqual({
			wants: "snack",
			since: minute,
			seenAt: null,
			seenFor: 0,
		});
		expect(started.lastWhineAt).toBe(minute);
	});

	it("kommt bei einem frechen Mochipo öfter (K1)", () => {
		expect(snackEveryMinutes({ discipline: 0 })).toBe(6 * 60);
		expect(snackEveryMinutes({ discipline: 100 })).toBe(20 * 60);
		expect(snackEveryMinutes({ discipline: 50 })).toBe(13 * 60);
		// Gezählt über viele Tiere: frech quengelt deutlich öfter als brav
		const starts = (discipline: number) =>
			PETS.filter((who) => {
				const from = state({ discipline });
				for (let minute = from.minute + 1; minute < from.minute + 240; minute++)
					if (
						rand(who.seed, minute, CHANNELS.whining) <
						1 / snackEveryMinutes(from)
					)
						return true;
				return false;
			}).length;
		expect(starts(0)).toBeGreaterThan(starts(100) * 2);
	});

	it("nur, wenn es satt ist, wach und gesund", () => {
		const check = (change: Partial<PetState>, keep: Partial<PetState>) =>
			until(state(change), at(8), always, keep).whining;
		expect(check({}, SATED)).not.toBeNull();
		expect(check({ fullness: 2 }, { fullness: 2, mood: 4 })).toBeNull();
		expect(
			check(
				{ illness: { dosesLeft: 1 } },
				{ ...SATED, illness: { dosesLeft: 1 } },
			),
		).toBeNull();
		// Im Schlaf nicht: von 21 Uhr bis kurz vor dem Aufwachen
		expect(until(state({ minute: at(21) }), at(6), always).whining).toBeNull();
	});

	it("nicht im Ei, nicht im Urlaubs-Modus, nicht nach dem Tod", () => {
		const egg = state({ stage: "egg", form: "egg" });
		expect(advance(egg, 1, always).whining).toBeNull();
		const paused = state({ vacation: { since: at(7) } });
		expect(advance(paused, 30, always).whining).toBeNull();
		const dead = state({ death: { cause: "old-age", minute: at(7) } });
		expect(advance(dead, 30, always).whining).toBeNull();
	});

	it("lässt nach dem Beginn eines Quengelns eine Weile Ruhe", () => {
		const calm: Balance = {
			...always,
			whining: { ...always.whining, gapMinutes },
		};
		const first = advance(state(), 1, calm);
		expect(first.whining?.since).toBe(at(7) + 1);
		const answered = act(first, "scold", calm);
		expect(advance(answered, gapMinutes - 1, calm).whining).toBeNull();
		expect(advance(answered, gapMinutes, calm).whining).not.toBeNull();
	});
});

describe("Naschen beim Ankommen (M3.22, BK)", () => {
	const away = (change: Partial<PetState> = {}) =>
		state({ presentUntil: at(7) - 1, ...change });
	const sure: Balance = {
		...BALANCE,
		whining: { ...BALANCE.whining, onArrivalAtNone: 1, onArrivalAtFull: 1 },
	};

	it("kommt jemand nach einer Weile, will ein sattes Mochipo naschen – gleich gesehen", () => {
		expect(arrive(away(), pet, undefined, sure).whining).toEqual({
			wants: "snack",
			since: at(7),
			seenAt: at(7),
			seenFor: 0,
		});
	});

	it("nicht, solange eben noch jemand da war, hungrig, krank, im Schlaf oder kurz nach dem letzten", () => {
		const none = (from: PetState) => arrive(from, pet, undefined, sure).whining;
		expect(none(state())).toBeNull();
		expect(none(away({ fullness: 2 }))).toBeNull();
		expect(
			none(away({ illness: { dosesLeft: 1 }, health: "sick" })),
		).toBeNull();
		expect(none(away({ asleep: true }))).toBeNull();
		expect(none(away({ lastWhineAt: at(7) - 10 }))).toBeNull();
		expect(none(away({ stage: "egg", form: "egg" }))).toBeNull();
		expect(none(away({ vacation: { since: 0 } }))).toBeNull();
		const running = {
			wants: "no-bath" as const,
			since: at(7),
			seenAt: at(7),
			seenFor: 0,
		};
		expect(none(away({ whining: running }))).toEqual(running);
	});

	it("ein freches Mochipo öfter: bei 0 % etwa jeder zweite Besuch, bei 100 % etwa jeder siebte", () => {
		const share = (discipline: number) =>
			PETS.filter((who) => arrive(away({ discipline }), who).whining !== null)
				.length / PETS.length;
		const { onArrivalAtNone, onArrivalAtFull } = BALANCE.whining;
		expect(Math.abs(share(0) - onArrivalAtNone)).toBeLessThan(0.07);
		expect(Math.abs(share(100) - onArrivalAtFull)).toBeLessThan(0.04);
	});
});

describe("Verweigern (K3)", () => {
	it("kommt bei einem frechen Mochipo öfter, bei einem braven nie", () => {
		expect(refuseChance({ discipline: 0 })).toBe(BALANCE.whining.refuseAtNone);
		expect(refuseChance({ discipline: 100 })).toBe(0);
		expect(refuseChance({ discipline: 50 })).toBeCloseTo(
			BALANCE.whining.refuseAtNone / 2,
		);
	});

	it("beim Waschen: Es will nicht baden, der Fleck bleibt", () => {
		const dirty = state({ spots: 2 });
		const refused = act(dirty, "wash", always);
		expect(refused).toMatchObject({
			spots: 2,
			whining: { wants: "no-bath", since: at(7), seenAt: at(7), seenFor: 0 },
			lastWhineAt: at(7),
		});
		// Nichts ist geschehen, das Freude macht oder als Pflege zählt
		expect(refused.likes).toEqual(dirty.likes);
		expect(refused.style).toEqual(dirty.style);
	});

	it("bei der Medizin: Es will keine, krank bleibt es", () => {
		const sick = state({ illness: { dosesLeft: 1 }, health: "sick" });
		expect(act(sick, "medicine", always)).toMatchObject({
			illness: { dosesLeft: 1 },
			whining: { wants: "no-medicine" },
			proudUntil: null,
		});
	});

	it("beim Licht aus, wenn es müde ist: Es will weiterspielen", () => {
		const tired = state({ minute: at(19, 30) });
		expect(act(tired, "light-off", always)).toMatchObject({
			lightOn: true,
			whining: { wants: "stay-up" },
		});
		// Vor der Müdigkeit bringt man es ohne Theater ins Bett
		const early = state({ minute: at(17, 30) });
		expect(act(early, "light-off", always)).toMatchObject({
			lightOn: false,
			whining: null,
		});
	});

	it("würfelt je Handgriff und Minute", () => {
		const dirty = state({ spots: 1, discipline: 0 });
		const chance = refuseChance(dirty);
		let minute = at(7);
		while (rand(pet.seed, minute, `${CHANNELS.refusal}-no-bath`) >= chance)
			minute++;
		expect(act({ ...dirty, minute }, "wash").whining?.wants).toBe("no-bath");
		let calm = at(7);
		while (rand(pet.seed, calm, `${CHANNELS.refusal}-no-bath`) < chance) calm++;
		expect(act({ ...dirty, minute: calm }, "wash").spots).toBe(0);
	});

	it("nicht, solange es schon quengelt oder gerade gequengelt hat", () => {
		const calm: Balance = {
			...always,
			whining: { ...always.whining, gapMinutes },
		};
		const dirty = state({ spots: 1, lastWhineAt: at(7) - gapMinutes + 1 });
		expect(act(dirty, "wash", calm).spots).toBe(0);
		const snacky = quengelt("snack", { spots: 1 });
		expect(act(snacky, "wash", always)).toMatchObject({
			spots: 0,
			whining: { wants: "snack" },
		});
	});
});

describe("Nein", () => {
	it("mit dem ✕ beim Baden: Erziehung wächst, der Fleck kommt doch ab, Mochipo ist stolz", () => {
		const said = act(quengelt("no-bath", { spots: 2 }), "scold", always);
		expect(said).toMatchObject({
			discipline: 50 + no,
			spots: 1,
			whining: null,
			proudUntil: at(7) + proudMinutes,
		});
	});

	it("ist auch, den Handgriff noch einmal zu versuchen", () => {
		const whiny = quengelt("no-bath", { spots: 2 });
		expect(act(whiny, "wash", always)).toEqual(act(whiny, "scold", always));
	});

	it("bei der Medizin: Sie wird doch genommen", () => {
		const sick = quengelt("no-medicine", {
			illness: { dosesLeft: 1 },
			health: "sick",
		});
		expect(act(sick, "medicine", always)).toMatchObject({
			discipline: 50 + no,
			illness: null,
			whining: null,
		});
	});

	it("beim Weiterspielen: Das Licht geht aus, Mochipo schläft ein", () => {
		const said = act(
			quengelt("stay-up", { minute: at(19, 30) }),
			"scold",
			always,
		);
		expect(said).toMatchObject({ lightOn: false, whining: null });
		expect(advance(said, 1, always).asleep).toBe(true);
	});

	it("beim Naschen: nur die Erziehung, kein Snack", () => {
		const said = act(quengelt("snack"), "scold");
		expect(said).toMatchObject({ discipline: 50 + no, whining: null });
		expect(said.style.snacks).toBe(0);
	});

	it("geht nicht über 100 Prozent", () => {
		expect(act(quengelt("snack", { discipline: 99 }), "scold").discipline).toBe(
			100,
		);
	});
});

describe("Nachgeben", () => {
	it("ohne Quengeln: ändert nichts", () => {
		const result = apply(state(), "give-in");
		expect(result.ok ? "angenommen" : result.reason).toBe("no-change");
	});

	it("beim Naschen: Es bekommt den Snack, mit Gewicht, und wird frecher", () => {
		const whiny = quengelt("snack");
		const spoilt = act(whiny, "give-in");
		expect(spoilt).toMatchObject({ discipline: 50 + giveIn, whining: null });
		expect(spoilt.style.snacks).toBe(1);
		expect(spoilt.weight).toBeGreaterThan(whiny.weight);
		// Kein stolzer Moment
		expect(spoilt.proudUntil).toBeNull();
	});

	it("beim Baden: Der Fleck bleibt, und eine Weile lässt es sich nicht waschen", () => {
		const spoilt = act(quengelt("no-bath", { spots: 1 }), "give-in", never);
		expect(spoilt).toMatchObject({ spots: 1, discipline: 50 + giveIn });
		const soon = { ...spoilt, minute: at(7) + holdoutMinutes.wash - 1 };
		const result = apply(soon, "wash", never);
		expect(result.ok ? "angenommen" : result.reason).toBe("refuses");
		const later = { ...spoilt, minute: at(7) + holdoutMinutes.wash };
		expect(act(later, "wash", never).spots).toBe(0);
	});

	it("bei der Medizin: Es bleibt länger krank", () => {
		const sick = quengelt("no-medicine", {
			illness: { dosesLeft: 1 },
			health: "sick",
		});
		const spoilt = act(sick, "give-in", never);
		expect(spoilt.illness).toEqual({ dosesLeft: 1 });
		const soon = { ...spoilt, minute: at(7) + holdoutMinutes.medicine - 1 };
		const result = apply(soon, "medicine", never);
		expect(result.ok ? "angenommen" : result.reason).toBe("refuses");
		const later = { ...spoilt, minute: at(7) + holdoutMinutes.medicine };
		expect(act(later, "medicine", never).illness).toBeNull();
	});

	it("beim Weiterspielen: Es schläft später ein und ist morgens müde und schlechter gelaunt", () => {
		const evening = quengelt("stay-up", { minute: at(19, 30) });
		const spoilt = act(evening, "give-in", never);
		expect(spoilt).toMatchObject({
			lightOn: true,
			stayUpUntil: at(19, 30) + stayUpMinutes,
		});
		// Die Schlafzeit beginnt um 20 Uhr – es bleibt trotzdem wach
		const keep = { fullness: 4 as const };
		const atEight = until(spoilt, at(20, 1), never, keep);
		expect(atEight).toMatchObject({ asleep: false, lightOn: true });
		expect(until(atEight, at(20, 29), never, keep).asleep).toBe(false);
		// Danach geht das Licht von selbst aus: Es schläft im Dunkeln ein, ohne Pflegefehler
		const asleep = until(atEight, at(20, 31), never, keep);
		expect(asleep).toMatchObject({ asleep: true, lightOn: false });
		// Morgens: eine Stufe schlechtere Laune, eine Weile müde
		const night = until(asleep, at(6, 29), never, keep);
		expect(night.asleep).toBe(true);
		expect(night.tallies.child?.careMistakes ?? 0).toBe(0);
		const morning = tick(night, pet);
		expect(morning.asleep).toBe(false);
		expect(morning.mood).toBe(Math.max(0, night.mood - 1));
		expect(morning).toMatchObject({
			stayUpUntil: null,
			groggyUntil: morning.minute + BALANCE.whining.groggyMinutes,
		});
		// Die nächste Nacht ist wieder normal
		const next = until(morning, at(6, 29) + DAY, never, keep);
		expect(tick(next, pet).mood).toBe(next.mood);
	});
});

describe("Übergehen", () => {
	it("kostet etwas Erziehung, wenn man da ist und nichts tut", () => {
		const whiny = quengelt("snack");
		const waited = advance(whiny, patienceMinutes - 1);
		expect(waited.whining?.seenFor).toBe(patienceMinutes - 1);
		const over = advance(waited, 1);
		expect(over).toMatchObject({ whining: null, discipline: 50 + ignored });
	});

	it("kostet nichts, solange niemand da ist – auch über Tage", () => {
		const away = quengelt("snack", { presentUntil: at(7) });
		const later = advance(away, 2 * DAY);
		expect(later.discipline).toBe(50);
	});

	it("wartet auf den Besuch, wenn es ohne Zuschauer begann", () => {
		const unseen = state({
			whining: { wants: "snack", since: at(7), seenAt: null, seenFor: 0 },
		});
		expect(advance(unseen, 3 * patienceMinutes).whining?.seenFor).toBe(0);
		const seen = noticeWhining(unseen);
		expect(seen.whining?.seenAt).toBe(at(7));
		expect(
			noticeWhining({ ...unseen, asleep: true }).whining?.seenAt,
		).toBeNull();
		expect(
			noticeWhining({ ...unseen, vacation: { since: 0 } }).whining?.seenAt,
		).toBeNull();
	});
});

describe("Die Lage fällt weg", () => {
	it("dann endet das Quengeln ohne Folgen", () => {
		const cases: [WhineWish, Partial<PetState>][] = [
			["snack", { fullness: 2 }],
			["snack", { illness: { dosesLeft: 1 } }],
			["no-bath", { spots: 0 }],
			["no-medicine", { illness: null }],
			// Im Schlaf hört jedes Quengeln auf
			["stay-up", { asleep: true }],
			["snack", { asleep: true }],
			["no-bath", { asleep: true }],
			["no-medicine", { asleep: true }],
		];
		for (const [wants, change] of cases) {
			const whiny = quengelt(wants, { spots: 1, illness: { dosesLeft: 1 } });
			const gone = { ...whiny, ...change };
			expect(stillWants(gone, wants), wants).toBe(false);
			const after = whine(gone, { asleep: false }, pet);
			expect(after, wants).toMatchObject({ whining: null, discipline: 50 });
		}
	});
});

describe("Im Schlaf", () => {
	it("ist ein Handgriff kein Nein: Waschen am schlafenden Mochipo zählt nicht", () => {
		const sleeping = quengelt("no-bath", { spots: 1, asleep: true });
		const result = apply(sleeping, "wash", always);
		expect(result.ok ? "angenommen" : result.reason).toBe("asleep");
	});
});

describe("Ältere Spielstände", () => {
	it("bekommen für ein laufendes Quengeln die Lage „naschen“", () => {
		const old = {
			...state(),
			whining: { since: 3, seenAt: null, seenFor: 0 },
		} as unknown as PetState;
		expect(migrate(old, pet).whining).toEqual({
			wants: "snack",
			since: 3,
			seenAt: null,
			seenFor: 0,
		});
	});
});
