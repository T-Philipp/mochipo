import { describe, expect, it } from "vitest";
import { applyAction } from "./actions";
import { BALANCE, type Balance, DAY, HOUR } from "./balance";
import { CATALOG } from "./forms";
import { causeOfDeath, healthOf, maybeSick } from "./health";
import { stageIsOver, stageMinutes } from "./lifespan";
import { CHANNELS, rand } from "./random";
import { initialState } from "./state";
import { tick } from "./tick";
import type { Catalog, PetState, SimpleCareKind } from "./types";

/** Frist für einen Pflegefehler bei leerer Anzeige, aus den echten Zahlen. */
const EMPTY = BALANCE.careMistakes.emptyMinutes;
/** Abbau gleich schnell, ob jemand da ist oder nicht (M2.15 c prüft `tick.test.ts`). */
const NEUTRAL: Balance = {
	...BALANCE,
	decayWhilePresentPercent: 100,
	decayWhileAwayPercent: 100,
};
/** So viele Snacks in 24 Stunden sind gefahrlos; jeder weitere würfelt mit `SNACK_CHANCE`. */
const SNACK_LIMIT = BALANCE.sickness.snackLimit;
const SNACK_CHANCE = BALANCE.sickness.chancePerSnackOverLimit;

const createdAt = Date.UTC(2027, 0, 10, 11, 0);
/** Das Ei erscheint um 12 Uhr mittags Ortszeit (11 Uhr UTC, Abstand 60 Minuten). */
const pet = { createdAt, seed: 1 };
/** Viele Tiere, um Wahrscheinlichkeiten zu sehen. */
const PETS = Array.from({ length: 400 }, (_, seed) => ({ createdAt, seed }));
/** Uhr-Minute zu einer Uhrzeit am Ort, gezählt ab 12 Uhr mittags; 7 Uhr ist der nächste Morgen. */
const at = (hours: number, minutes = 0) =>
	(hours * 60 + minutes - 12 * 60 + DAY) % DAY;

/** Ein waches Kind um 12 Uhr mittags mit vollen Anzeigen. Es schläft von 20 bis 6:30 Uhr. */
const state = (change: Partial<PetState> = {}): PetState => ({
	...initialState(60, null),
	stage: "child",
	form: "child-lively",
	fullness: 4,
	mood: 4,
	...change,
});
const timers = (change: Partial<PetState["timers"]>) => ({
	...initialState(60, null).timers,
	...change,
});

interface Options {
	keep?: Partial<PetState>;
	balance?: Balance | undefined;
	who?: typeof pet;
}
const SATED = { fullness: 4, mood: 4 } as const;
const until = (from: PetState, minute: number, options: Options = {}) => {
	let current = from;
	while (current.minute < minute) {
		current = tick(
			current,
			options.who ?? pet,
			undefined,
			options.balance ?? NEUTRAL,
		);
		if (options.keep) current = { ...current, ...options.keep };
	}
	return current;
};
const advance = (from: PetState, minutes: number, options: Options = {}) =>
	until(from, from.minute + minutes, options);

const act = (from: PetState, kind: SimpleCareKind, who = pet): PetState => {
	const result = applyAction(from, { at: 0, kind }, who);
	if (!result.ok) throw new Error(`abgelehnt: ${result.reason}`);
	return result.state;
};

const share = (hits: number) => hits / PETS.length;
const { afterSickMinutes, afterHungryMinutes, deathAfterMinutes } =
	BALANCE.critical;

describe("Gesundheit", () => {
	const base = initialState(60, null);

	it("ist gesund ohne Krankheit und krank mit", () => {
		expect(healthOf(base)).toBe("healthy");
		expect(healthOf({ ...base, illness: { dosesLeft: 1 } })).toBe("sick");
	});

	it("wird nach zwölf wachen Stunden Krankheit kritisch", () => {
		const sick = { ...base, illness: { dosesLeft: 1 } };
		expect(
			healthOf({
				...sick,
				timers: timers({ sickMinutes: afterSickMinutes - 1 }),
			}),
		).toBe("sick");
		expect(
			healthOf({ ...sick, timers: timers({ sickMinutes: afterSickMinutes }) }),
		).toBe("critical");
	});

	it("wird nach zwölf wachen Stunden Hunger kritisch", () => {
		expect(
			healthOf({
				...base,
				timers: timers({ hungryMinutes: afterHungryMinutes - 1 }),
			}),
		).toBe("healthy");
		expect(
			healthOf({
				...base,
				timers: timers({ hungryMinutes: afterHungryMinutes }),
			}),
		).toBe("critical");
	});

	it("zählt alte Krankheits-Minuten nicht, wenn die Krankheit vorbei ist", () => {
		expect(healthOf({ ...base, timers: timers({ sickMinutes: 5000 }) })).toBe(
			"healthy",
		);
	});

	it("ist tot, sobald ein Tod eingetragen ist", () => {
		expect(healthOf({ ...base, death: { cause: "old-age", minute: 9 } })).toBe(
			"dead",
		);
	});
});

describe("Krank werden", () => {
	it("würfelt für jedes Tier gleich, egal wie oft man fragt", () => {
		const a = maybeSick(state(), pet, 500, CHANNELS.sicknessFromPoop, 0.5);
		const b = maybeSick(state(), pet, 500, CHANNELS.sicknessFromPoop, 0.5);
		expect(a).toEqual(b);
	});

	it("trifft so oft, wie die Wahrscheinlichkeit verspricht", () => {
		const sick = (chance: number) =>
			share(
				PETS.filter(
					(who) =>
						maybeSick(state(), who, 500, CHANNELS.sicknessFromPoop, chance)
							.illness,
				).length,
			);
		expect(sick(0)).toBe(0);
		expect(sick(1)).toBe(1);
		expect(sick(0.5)).toBeGreaterThan(0.42);
		expect(sick(0.5)).toBeLessThan(0.58);
	});

	it("macht jede zweite Krankheit schwer: eine oder zwei Dosen", () => {
		const doses = PETS.map(
			(who) =>
				maybeSick(state(), who, 500, CHANNELS.sicknessFromPoop, 1).illness
					?.dosesLeft,
		);
		expect(new Set(doses)).toEqual(new Set([1, 2]));
		const severe = share(doses.filter((d) => d === 2).length);
		expect(severe).toBeGreaterThan(0.42);
		expect(severe).toBeLessThan(0.58);
	});

	it("beginnt die Frist bei null", () => {
		const stale = state({ timers: timers({ sickMinutes: 300 }) });
		const sick = maybeSick(stale, pet, 500, CHANNELS.sicknessFromPoop, 1);
		expect(sick.timers.sickMinutes).toBe(0);
	});

	it("lässt ein krankes Mochipo, wie es ist", () => {
		const ill = state({
			illness: { dosesLeft: 1 },
			timers: timers({ sickMinutes: 300 }),
		});
		expect(maybeSick(ill, pet, 500, CHANNELS.sicknessFromPoop, 1)).toBe(ill);
	});
});

describe("Jeder Auslöser würfelt für sich", () => {
	/** Was der Zufall für dieses Tier in dieser Minute auf diesem Kanal vorsieht. */
	const fate = (
		who: typeof pet,
		minute: number,
		channel: string,
		chance: number,
		index = 0,
	) => {
		if (rand(who.seed, minute, channel, index) >= chance) return null;
		const severe =
			rand(who.seed, minute, CHANNELS.sicknessSeverity, index) <
			BALANCE.sickness.chanceOfSevere;
		return { dosesLeft: severe ? 2 : 1 };
	};

	it("Häufchen: eigener Kanal, Minute des Pflegefehlers, Schwere als eigener Wurf", () => {
		for (const who of PETS) {
			const later = advance(state({ poops: 1 }), 240, { keep: SATED, who });
			expect(later.illness, `Startwert ${who.seed}`).toEqual(
				fate(who, 240, CHANNELS.sicknessFromPoop, 0.5),
			);
		}
	});

	it("Hunger: eigener Kanal, Minute des Pflegefehlers", () => {
		for (const who of PETS) {
			const later = advance(state({ fullness: 0 }), EMPTY, {
				keep: { mood: 4 },
				who,
			});
			expect(later.illness, `Startwert ${who.seed}`).toEqual(
				fate(who, EMPTY, CHANNELS.sicknessFromHunger, 0.25),
			);
		}
	});

	it("Snack: eigener Kanal, Minute des Snacks, laufende Nummer in der Minute", () => {
		for (const who of PETS) {
			// Einer über dem Limit, alle in Minute 30: Er hat die laufende Nummer `SNACK_LIMIT`.
			let current = state({ minute: 30 });
			for (let i = 0; i <= SNACK_LIMIT; i++)
				current = act(current, "snack", who);
			expect(current.illness, `Startwert ${who.seed}`).toEqual(
				fate(who, 30, CHANNELS.sicknessFromSnack, SNACK_CHANCE, SNACK_LIMIT),
			);
		}
	});

	it("Häufchen und Hunger in derselben Minute hängen nicht zusammen", () => {
		// Beide Fristen auf 240 Minuten: Fehler in derselben Minute. 1 − 0,5 · 0,75 = 62,5 %.
		const balance = {
			...BALANCE,
			careMistakes: { ...BALANCE.careMistakes, emptyMinutes: 240 },
		};
		const sick = share(
			PETS.filter(
				(who) =>
					advance(state({ fullness: 0, poops: 1 }), 240, {
						keep: { mood: 4 },
						who,
						balance,
					}).illness,
			).length,
		);
		expect(sick).toBeGreaterThan(0.55);
		expect(sick).toBeLessThan(0.7);
	});

	it("die Schwere folgt der Zahl, die man hereingibt", () => {
		const doses = (chanceOfSevere: number) =>
			new Set(
				PETS.map(
					(who) =>
						maybeSick(state(), who, 9, CHANNELS.sicknessFromPoop, 1, 0, {
							...BALANCE,
							sickness: { ...BALANCE.sickness, chanceOfSevere },
						}).illness?.dosesLeft,
				),
			);
		expect(doses(0)).toEqual(new Set([1]));
		expect(doses(1)).toEqual(new Set([2]));
	});

	it("die Schwere hängt nicht am Wurf des Auslösers", () => {
		// Nur wer unter 0,5 würfelt, wird krank. Hinge die Schwere am selben Wurf,
		// wären alle Kranken schwer krank.
		const ill = PETS.map(
			(who) =>
				maybeSick(state(), who, 9, CHANNELS.sicknessFromPoop, 0.5).illness,
		).filter((illness) => illness !== null);
		const severe = ill.filter((illness) => illness.dosesLeft === 2).length;
		expect(severe / ill.length).toBeGreaterThan(0.35);
		expect(severe / ill.length).toBeLessThan(0.65);
	});
});

describe("Auslöser: liegengebliebenes Häufchen", () => {
	const dirty = state({ poops: 1 });
	const everyPet = (minutes: number, balance?: Balance) =>
		PETS.map((who) => advance(dirty, minutes, { keep: SATED, who, balance }));

	it("macht in der Hälfte der Fälle krank – in der Minute des Pflegefehlers", () => {
		expect(everyPet(239).filter((s) => s.illness)).toHaveLength(0);
		const sick = share(everyPet(240).filter((s) => s.illness).length);
		expect(sick).toBeGreaterThan(0.42);
		expect(sick).toBeLessThan(0.58);
		for (const s of everyPet(240))
			expect(s.health).toBe(s.illness ? "sick" : "healthy");
	});

	it("würfelt nur, wenn der Deckel den Fehler zählt", () => {
		const closed = {
			...BALANCE,
			careMistakes: { ...BALANCE.careMistakes, maxPerKindAndDay: 0 },
		};
		expect(everyPet(6 * HOUR, closed).filter((s) => s.illness)).toHaveLength(0);
		// Mit Deckel 1: Der zweite Block am selben Tag würfelt nicht noch einmal.
		const once = share(everyPet(7 * HOUR + 59).filter((s) => s.illness).length);
		expect(once).toBeLessThan(0.58);
	});

	it("richtet sich nach der Zahl, die man hereingibt", () => {
		const always = {
			...BALANCE,
			sickness: { ...BALANCE.sickness, chanceFromPoop: 1 },
		};
		expect(everyPet(240, always).every((s) => s.illness)).toBe(true);
	});
});

describe("Auslöser: Pflegefehler bei Hunger", () => {
	const empty = state({ fullness: 0 });

	it("macht in einem Viertel der Fälle krank", () => {
		const before = PETS.map((who) =>
			advance(empty, EMPTY - 1, { keep: { mood: 4 }, who }),
		);
		expect(before.filter((s) => s.illness)).toHaveLength(0);
		const later = PETS.map((who) =>
			advance(empty, EMPTY, { keep: { mood: 4 }, who }),
		);
		const sick = share(later.filter((s) => s.illness).length);
		expect(sick).toBeGreaterThan(0.18);
		expect(sick).toBeLessThan(0.32);
	});

	it("würfelt nur, wenn der Deckel den Fehler zählt", () => {
		const closed = {
			...BALANCE,
			careMistakes: { ...BALANCE.careMistakes, maxPerKindAndDay: 0 },
		};
		const later = PETS.map((who) =>
			advance(empty, 400, { keep: { mood: 4 }, who, balance: closed }),
		);
		expect(later.filter((s) => s.illness)).toHaveLength(0);
	});

	it("gilt nicht für einen Pflegefehler bei schlechter Laune", () => {
		const sad = state({ mood: 0 });
		const later = PETS.map((who) =>
			advance(sad, 400, { keep: { fullness: 4 }, who }),
		);
		expect(later.filter((s) => s.illness)).toHaveLength(0);
	});
});

describe("Auslöser: zu viele Snacks", () => {
	const snacks = (from: PetState, count: number, who = pet) => {
		let current = from;
		for (let i = 0; i < count; i++) current = act(current, "snack", who);
		return current;
	};

	it("ist bis zum Limit in 24 Stunden gefahrlos", () => {
		for (const who of PETS)
			expect(snacks(state(), SNACK_LIMIT, who).illness).toBeNull();
	});

	it("macht jenseits des Limits mit der Wahrscheinlichkeit aus den Zahlen krank", () => {
		const full = snacks(state(), SNACK_LIMIT);
		const later = { ...full, minute: full.minute + 30 };
		const sick = share(
			PETS.filter((who) => act(later, "snack", who).illness).length,
		);
		expect(sick).toBeGreaterThan(SNACK_CHANCE - 0.07);
		expect(sick).toBeLessThan(SNACK_CHANCE + 0.07);
	});

	it("würfelt für jeden weiteren Snack neu, auch in derselben Minute", () => {
		// Zwei Snacks über dem Limit in einer Minute: 1 − (1 − p)².
		const expected = 1 - (1 - SNACK_CHANCE) ** 2;
		const sick = share(
			PETS.filter((who) => {
				const first = act(snacks(state(), SNACK_LIMIT), "snack", who);
				if (first.illness) return true;
				return act(first, "snack", who).illness !== null;
			}).length,
		);
		expect(sick).toBeGreaterThan(expected - 0.08);
		expect(sick).toBeLessThan(expected + 0.08);
	});

	it("verträgt rundlich weniger Kuchen (M2.18, AS4 a)", () => {
		const { snackLimitWhenRound } = BALANCE.sickness;
		const always = {
			...BALANCE,
			sickness: { ...BALANCE.sickness, chancePerSnackOverLimit: 1 },
		};
		const normal = BALANCE.stages.child.normalWeight;
		const recentSnacks = Array.from(
			{ length: snackLimitWhenRound },
			(_, i) => at(9) + i,
		);
		const next = (weight: number) => {
			const result = applyAction(
				state({ minute: at(14), weight, recentSnacks }),
				{ at: 0, kind: "snack" },
				pet,
				undefined,
				always,
			);
			return result.ok ? result.state.health : "abgelehnt";
		};
		const roundAbove = BALANCE.weight.roundAbovePercent;
		expect(next((normal * (roundAbove + 10)) / 100)).toBe("sick");
		expect(next((normal * roundAbove) / 100)).toBe("healthy");
		expect(next(normal)).toBe("healthy");
	});

	it("vergisst Snacks, die 24 Stunden oder länger her sind", () => {
		const five = snacks(state(), SNACK_LIMIT);
		const nextDay = { ...five, minute: five.minute + DAY };
		for (const who of PETS)
			expect(act(nextDay, "snack", who).illness).toBeNull();
	});

	it("lässt ein krankes Mochipo keine Snacks mehr nehmen", () => {
		const always = {
			...BALANCE,
			sickness: { ...BALANCE.sickness, chancePerSnackOverLimit: 1 },
		};
		const six = applyAction(
			snacks(state(), SNACK_LIMIT),
			{ at: 0, kind: "snack" },
			pet,
			undefined,
			always,
		);
		expect(six.ok && six.state.health).toBe("sick");
		expect(
			six.ok && applyAction(six.state, { at: 0, kind: "snack" }, pet),
		).toEqual({ ok: false, reason: "sick" });
	});
});

describe("Krank", () => {
	const ill = (change: Partial<PetState> = {}) =>
		state({
			minute: at(7),
			illness: { dosesLeft: 1 },
			health: "sick",
			...change,
		});

	it("wird nach zwölf wachen Stunden ohne Medizin kritisch", () => {
		expect(advance(ill(), afterSickMinutes - 1, { keep: SATED }).health).toBe(
			"sick",
		);
		expect(advance(ill(), afterSickMinutes, { keep: SATED }).health).toBe(
			"critical",
		);
	});

	it("lässt die Frist im Schlaf ruhen", () => {
		// Krank ab 19 Uhr: eine wache Stunde, die Nacht, dann elf wache Stunden.
		// Ohne Zubettgehzeit, damit Licht aus am Abend nicht früher schlafen lässt (M2.15 f)
		const late = {
			...BALANCE,
			sleep: { ...BALANCE.sleep, bedtimeBeforeMinutes: 0 },
		};
		const evening = ill({ minute: at(19), lightOn: false });
		const morning = until(evening, at(6, 30), { keep: SATED, balance: late });
		expect(morning.timers.sickMinutes).toBe(60);
		expect(
			until(morning, at(17, 29) + DAY, { keep: SATED, balance: late }).health,
		).toBe("sick");
		expect(
			until(morning, at(17, 30) + DAY, { keep: SATED, balance: late }).health,
		).toBe("critical");
	});

	it("wird mit Medizin gesund, bevor es kritisch wird", () => {
		const later = advance(ill(), 600, { keep: SATED });
		const cured = act(later, "medicine");
		expect(cured).toMatchObject({ health: "healthy", illness: null });
		expect(advance(cured, 600, { keep: SATED }).health).toBe("healthy");
	});
});

describe("Kritisch", () => {
	/** Seit 7 Uhr kritisch durch Krankheit. */
	const critical = (change: Partial<PetState> = {}) =>
		state({
			minute: at(7),
			illness: { dosesLeft: 1 },
			health: "critical",
			timers: timers({ sickMinutes: afterSickMinutes }),
			...change,
		});

	it("führt nach der Frist zum Tod – mit Ursache und Zeitpunkt", () => {
		// Fast die ganze Frist kritisch: Die letzte Stunde läuft am Vormittag ab.
		const late = critical({
			timers: timers({
				sickMinutes: afterSickMinutes + deathAfterMinutes - 60,
				criticalMinutes: deathAfterMinutes - 60,
			}),
		});
		const almost = advance(late, 59, { keep: SATED });
		expect(almost).toMatchObject({ health: "critical", death: null });
		const gone = advance(almost, 1, { keep: SATED });
		expect(gone.health).toBe("dead");
		expect(gone.death).toEqual({ cause: "sickness", minute: at(8) });
	});

	it("lässt die Frist im Schlaf ruhen", () => {
		// 30 wache Stunden: 13 bis 20 Uhr, die Nacht, 13,5 am nächsten Tag (ab 6:30),
		// die Nacht, dann noch 3,5 – Tod am dritten Morgen um 10 Uhr.
		const night = until(critical(), at(6, 30) + DAY, { keep: SATED });
		expect(night.timers.criticalMinutes).toBe(13 * HOUR);
		expect(until(night, at(9, 59) + 2 * DAY, { keep: SATED }).death).toBeNull();
		expect(until(night, at(10) + 2 * DAY, { keep: SATED }).death).toMatchObject(
			{
				cause: "sickness",
				minute: at(10) + 2 * DAY,
			},
		);
	});

	it("endet mit Medizin, wenn die Krankheit die Ursache war", () => {
		const later = advance(critical(), 10 * HOUR, { keep: SATED });
		const cured = act(later, "medicine");
		expect(cured.health).toBe("healthy");
		expect(cured.timers.criticalMinutes).toBe(0);
		expect(advance(cured, 2 * DAY, { keep: SATED }).death).toBeNull();
	});

	it("endet mit einer Mahlzeit, wenn der Hunger die Ursache war", () => {
		const starving = state({
			minute: at(7),
			fullness: 0,
			health: "critical",
			timers: timers({ hungryMinutes: afterHungryMinutes }),
		});
		const later = advance(starving, 10 * HOUR, { keep: { mood: 4 } });
		expect(later.health).toBe("critical");
		const fed = act({ ...later, illness: null }, "meal");
		expect(fed.health).toBe("healthy");
		expect(fed.timers.criticalMinutes).toBe(0);
	});

	it("nennt den Hunger als Ursache, wenn er dabei war", () => {
		const hungry = { timers: timers({ hungryMinutes: afterHungryMinutes }) };
		const sickOnly = { timers: timers({ sickMinutes: afterSickMinutes }) };
		const both = {
			timers: timers({
				hungryMinutes: afterHungryMinutes,
				sickMinutes: afterSickMinutes,
			}),
		};
		expect(causeOfDeath(hungry)).toBe("hunger");
		expect(causeOfDeath(sickOnly)).toBe("sickness");
		expect(causeOfDeath(both)).toBe("hunger");
	});

	it("nimmt die Todesursache aus dem Zustand der Todesminute", () => {
		// Kritisch durch Krankheit; in der letzten Minute wird auch der Hunger kritisch.
		const both = critical({
			fullness: 0,
			timers: timers({
				sickMinutes: afterSickMinutes,
				hungryMinutes: afterHungryMinutes - 1,
				criticalMinutes: deathAfterMinutes - 1,
			}),
		});
		expect(advance(both, 1, { keep: { mood: 4 } }).death?.cause).toBe("hunger");
	});

	it("stirbt und wird nicht in derselben Minute noch krank", () => {
		const always = {
			...BALANCE,
			sickness: { ...BALANCE.sickness, chanceFromHungerMistake: 1 },
		};
		const starving = state({
			minute: at(7),
			fullness: 0,
			health: "critical",
			timers: timers({
				hungryMinutes: 6 * 180 - 1,
				criticalMinutes: deathAfterMinutes - 1,
			}),
		});
		const gone = advance(starving, 1, { keep: { mood: 4 }, balance: always });
		expect(gone.death?.cause).toBe("hunger");
		expect(gone.illness).toBeNull();
	});

	it("richtet sich nach den Zahlen, die man hereingibt", () => {
		const quick = {
			...BALANCE,
			critical: { ...BALANCE.critical, deathAfterMinutes: 30 },
		};
		const run = (minutes: number) =>
			advance(critical(), minutes, { keep: SATED, balance: quick }).death;
		expect(run(29)).toBeNull();
		expect(run(30)).not.toBeNull();
	});
});

describe("Ohne Pflege", () => {
	/** Satt und froh um 7 Uhr morgens, danach kümmert sich niemand. */
	const morning = () => state({ minute: at(7) });

	it("übersteht Mochipo einen Arbeitstag – und auch einen ganzen Tag", () => {
		for (const who of PETS.slice(0, 60)) {
			const evening = until(morning(), at(19) + DAY, { who });
			expect(evening.death).toBeNull();
			expect(evening.health).not.toBe("critical");
			const nextMorning = until(evening, at(7) + DAY, { who });
			expect(nextMorning.death).toBeNull();
			expect(nextMorning.health).not.toBe("critical");
		}
	});

	it("vergehen vom ersten Problem bis zum Tod gut drei Tage", () => {
		// Leer ist die Sattheit um 12 Uhr. Von da an 42 wache Stunden.
		const emptyAt = at(12) + DAY;
		for (const who of PETS.slice(0, 40)) {
			const gone = until(morning(), at(7) + 5 * DAY, { who });
			expect(gone.health).toBe("dead");
			const hours = ((gone.death?.minute ?? 0) - emptyAt) / 60;
			// Leer um 12 Uhr, wach bis 20 Uhr (8), zwei Tage zu je 13,5 (6:30 bis 20 Uhr),
			// dann noch 7: tot drei Tage später um 13:30 Uhr, nach 73,5 Stunden.
			expect(hours).toBe(73.5);
			expect(gone.death?.cause).toBe("hunger");
		}
	});

	it("bleibt nach dem Tod alles, wie es war", () => {
		const gone = until(morning(), at(7) + 4 * DAY);
		const later = advance(gone, 3 * DAY);
		expect(later).toEqual({ ...gone, minute: gone.minute + 3 * DAY });
	});
});

describe("Lebensende", () => {
	const senior = (change: Partial<PetState> = {}) =>
		state({
			stage: "senior",
			form: "adult-cuddly",
			livedMinutes: 40 * DAY,
			stageEnteredAt: 40 * DAY,
			...change,
		});
	const five = BALANCE.stages.senior.duration.minutes;

	it("kommt als Senior nach fünf Tagen, auch bei bester Pflege", () => {
		const almost = advance(senior(), five - 1, { keep: SATED });
		expect(almost).toMatchObject({ health: "healthy", death: null });
		const gone = advance(almost, 1, { keep: SATED });
		expect(gone.health).toBe("dead");
		expect(gone.death).toEqual({ cause: "old-age", minute: gone.minute });
	});

	it("kommt auch im Schlaf – Mochipo schläft friedlich ein", () => {
		// Die letzte Minute fällt auf 2 Uhr nachts.
		const night = senior({
			minute: at(2) - 10,
			asleep: true,
			lightOn: false,
			stageEnteredAt: 40 * DAY - five + 10,
		});
		expect(advance(night, 9, { keep: SATED }).death).toBeNull();
		expect(advance(night, 10, { keep: SATED }).death?.cause).toBe("old-age");
	});

	it("zählt gelebte Zeit: Im Urlaubs-Modus rückt es nicht näher", () => {
		const paused = senior({ vacation: { since: 0 } });
		expect(advance(paused, five + DAY).death).toBeNull();
	});

	it("gibt es nur in der letzten Stufe", () => {
		const adult = state({
			stage: "adult",
			form: "adult-cuddly",
			stageEnteredAt: 0,
			livedMinutes: 60 * DAY,
		});
		expect(advance(adult, DAY, { keep: SATED }).death).toBeNull();
	});

	it("weicht dem Tod durch Vernachlässigung, wenn beides in dieselbe Minute fällt", () => {
		const starving = senior({
			minute: at(7),
			fullness: 0,
			health: "critical",
			livedMinutes: 40 * DAY + five - 1,
			timers: timers({
				hungryMinutes: afterHungryMinutes,
				criticalMinutes: deathAfterMinutes - 1,
			}),
		});
		expect(advance(starving, 1).death?.cause).toBe("hunger");
		// Ohne den Hunger wäre es in derselben Minute das Lebensende gewesen.
		const peaceful = { ...starving, ...SATED, health: "healthy" as const };
		expect(advance({ ...peaceful, timers: timers({}) }, 1).death?.cause).toBe(
			"old-age",
		);
	});

	it("richtet sich nach dem Katalog: Eine andere letzte Stufe endet nach ihrer Dauer", () => {
		const catalog: Catalog = {
			...CATALOG,
			stages: CATALOG.stages.map((stage) =>
				stage.id === "adult" ? { ...stage, next: null } : stage,
			),
		};
		const adult = state({
			stage: "adult",
			form: "adult-cuddly",
			stageEnteredAt: 0,
			livedMinutes: 21 * DAY - 1,
		});
		const gone = tick(adult, pet, catalog);
		expect(gone.death?.cause).toBe("old-age");
		expect(
			tick({ ...adult, livedMinutes: 21 * DAY - 2 }, pet, catalog).death,
		).toBeNull();
	});
});

describe("Dauer einer Stufe", () => {
	const adult = BALANCE.stages.adult;
	const tallies = (careMistakes: number, affectionDays: number) => ({
		tallies: { child: { careMistakes, affectionDays, strokes: 0 } },
	});

	it("ist bei festen Stufen die Zahl aus dem Katalog", () => {
		expect(stageMinutes(BALANCE.stages.egg, tallies(9, 9))).toBe(10);
		expect(stageMinutes(BALANCE.stages.teen, tallies(0, 0))).toBe(7 * DAY);
	});

	it("beträgt für Erwachsene 21 Tage ohne Fehler und ohne Zuwendung (seit M3.23, BO)", () => {
		expect(stageMinutes(adult, tallies(0, 0))).toBe(21 * DAY);
		expect(stageMinutes(adult, { tallies: {} })).toBe(21 * DAY);
	});

	it("verkürzt sich um anderthalb Tage je Pflegefehler, höchstens um 14", () => {
		expect(stageMinutes(adult, tallies(1, 0))).toBe(19.5 * DAY);
		expect(stageMinutes(adult, tallies(4, 0))).toBe(15 * DAY);
		expect(stageMinutes(adult, tallies(9, 0))).toBe(7.5 * DAY);
		expect(stageMinutes(adult, tallies(10, 0))).toBe(7 * DAY);
		expect(stageMinutes(adult, tallies(50, 0))).toBe(7 * DAY);
	});

	it("verlängert sich um einen Tag je fünf Tage mit Zuwendung, höchstens um sieben", () => {
		expect(stageMinutes(adult, tallies(0, 4))).toBe(21 * DAY);
		expect(stageMinutes(adult, tallies(0, 5))).toBe(22 * DAY);
		expect(stageMinutes(adult, tallies(0, 34))).toBe(27 * DAY);
		expect(stageMinutes(adult, tallies(0, 35))).toBe(28 * DAY);
		expect(stageMinutes(adult, tallies(0, 90))).toBe(28 * DAY);
	});

	it("rechnet mit den Zahlen der Stufe, nicht mit festen", () => {
		const own = {
			duration: {
				kind: "by-care",
				baseDays: 10,
				daysPerMistake: 2,
				maxPenaltyDays: 6,
				affectionDaysPerBonusDay: 3,
				maxBonusDays: 2,
			},
		} as const;
		expect(stageMinutes(own, tallies(0, 0))).toBe(10 * DAY);
		expect(stageMinutes(own, tallies(1, 0))).toBe(8 * DAY);
		expect(stageMinutes(own, tallies(9, 0))).toBe(4 * DAY);
		expect(stageMinutes(own, tallies(0, 3))).toBe(11 * DAY);
		expect(stageMinutes(own, tallies(0, 30))).toBe(12 * DAY);
	});

	it("zählt Fehler und Zuwendung aus dem ganzen Leben zusammen", () => {
		const life = {
			tallies: {
				baby: { careMistakes: 1, affectionDays: 1, strokes: 0 },
				teen: { careMistakes: 1, affectionDays: 7, strokes: 0 },
				adult: { careMistakes: 0, affectionDays: 4, strokes: 0 },
			},
		};
		// 21 − 1,5 · 2 + floor(12 / 5) = 20 Tage
		expect(stageMinutes(adult, life)).toBe(20 * DAY);
	});

	it("gilt als vorbei, sobald so viele Minuten in der Stufe gelebt sind", () => {
		const stage = BALANCE.stages.teen;
		const teen = {
			tallies: {},
			stageEnteredAt: 5760,
			livedMinutes: 5760 + 7 * DAY,
			stageCredit: 0,
		};
		expect(stageIsOver(stage, teen)).toBe(true);
		expect(
			stageIsOver(stage, { ...teen, livedMinutes: teen.livedMinutes - 1 }),
		).toBe(false);
	});

	it("zählt Hilfe des Spielers wie gelebte Zeit", () => {
		const egg = { tallies: {}, stageEnteredAt: 0, livedMinutes: 4 };
		expect(stageIsOver(BALANCE.stages.egg, { ...egg, stageCredit: 5 })).toBe(
			false,
		);
		expect(stageIsOver(BALANCE.stages.egg, { ...egg, stageCredit: 6 })).toBe(
			true,
		);
	});
});
