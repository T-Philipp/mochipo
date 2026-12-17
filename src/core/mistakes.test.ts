import { describe, expect, it } from "vitest";
import { applyAction } from "./actions";
import { BALANCE, type Balance, DAY } from "./balance";
import { CATALOG } from "./forms";
import { careMistakes, initialState, tallyOf } from "./state";
import { tick } from "./tick";
import type { Catalog, PetState, SimpleCareKind } from "./types";

/** Das Ei erscheint um 12 Uhr mittags Ortszeit (11 Uhr UTC, Abstand 60 Minuten). */
const pet = { createdAt: Date.UTC(2027, 0, 10, 11, 0), seed: 1 };
/**
 * Uhr-Minute zu einer Uhrzeit am Ort. Gezählt wird ab 12 Uhr mittags: 13 Uhr ist
 * Minute 60, 7 Uhr ist der nächste Morgen (Minute 1140). Für spätere Tage `+ DAY`.
 */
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

/**
 * Die Mechanik wird mit festen Testzahlen geprüft (Frist 3 Stunden), damit eine
 * Änderung am Balancing nicht Dutzende Tests bricht. Was das Spiel zusagt, prüft
 * `balance.test.ts` mit den echten Zahlen.
 */
const TEST: Balance = {
	...BALANCE,
	careMistakes: { ...BALANCE.careMistakes, emptyMinutes: 3 * 60 },
	// Ohne Zubettgehzeit: Licht aus am Abend lässt Mochipo nicht früher einschlafen (M2.15 f)
	sleep: { ...BALANCE.sleep, bedtimeBeforeMinutes: 0 },
	// Abbau gleich schnell, ob jemand da ist oder nicht (M2.15 c prüft `tick.test.ts`)
	decayWhilePresentPercent: 100,
	decayWhileAwayPercent: 100,
};

interface Options {
	/** Werte, die nach jeder Minute wieder so gesetzt werden – um eine Art allein zu sehen. */
	keep?: Partial<PetState>;
	balance?: Balance;
}
const SATED = { fullness: 4, mood: 4 } as const;
const HAPPY = { mood: 4 } as const;
const FED = { fullness: 4 } as const;

/** Rechnet bis zu einer Uhr-Minute. */
const until = (from: PetState, minute: number, options: Options = {}) => {
	let current = from;
	while (current.minute < minute) {
		current = tick(current, pet, undefined, options.balance ?? TEST);
		if (options.keep) current = { ...current, ...options.keep };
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

const numbers = (change: Partial<Balance["careMistakes"]>): Balance => ({
	...TEST,
	careMistakes: { ...TEST.careMistakes, ...change },
});
/** Zahlen ohne Deckel, um die Blöcke selbst zu sehen. */
const uncapped = numbers({ maxPerKindAndDay: 99 });

describe("Hunger", () => {
	it("wird zum Pflegefehler, wenn die Sattheit drei wache Stunden auf 0 steht", () => {
		const empty = state({ fullness: 0 });
		expect(careMistakes(advance(empty, 179, { keep: HAPPY }))).toBe(0);
		const neglected = advance(empty, 180, { keep: HAPPY });
		expect(careMistakes(neglected)).toBe(1);
		expect(neglected.mistakeDays.hunger?.count).toBe(1);
		expect(neglected.mistakeDays.mood).toBeUndefined();
	});

	it("kommt bei voller Anzeige nach acht Stunden ohne Füttern", () => {
		const morning = state({ minute: at(7) });
		expect(careMistakes(advance(morning, 8 * 60 - 1, { keep: HAPPY }))).toBe(0);
		expect(careMistakes(advance(morning, 8 * 60, { keep: HAPPY }))).toBe(1);
	});

	it("beginnt neu, sobald gefüttert wurde", () => {
		const almost = advance(state({ fullness: 0 }), 179, { keep: HAPPY });
		const fed = act(almost, "meal");
		expect(fed.timers.hungryMinutes).toBe(0);
		// Nach 75 Minuten ist es wieder leer, danach laufen wieder drei Stunden.
		// (Das Häufchen der Mahlzeit bleibt hier außen vor: Es zählt als eigene Art.)
		expect(
			advance(fed, 75 + 179, { keep: HAPPY }).mistakeDays.hunger,
		).toBeUndefined();
		expect(
			advance(fed, 75 + 180, { keep: HAPPY }).mistakeDays.hunger?.count,
		).toBe(1);
	});

	it("zählt ohne Deckel jeden weiteren Block von drei Stunden", () => {
		const empty = state({ fullness: 0, minute: at(7) });
		const run = (minutes: number) =>
			careMistakes(advance(empty, minutes, { keep: HAPPY, balance: uncapped }));
		expect(run(359)).toBe(1);
		expect(run(360)).toBe(2);
		expect(run(540)).toBe(3);
	});
});

describe("Traurigkeit", () => {
	it("wird zum Pflegefehler, wenn die Laune drei wache Stunden auf 0 steht", () => {
		const sad = state({ mood: 0 });
		expect(careMistakes(advance(sad, 179, { keep: FED }))).toBe(0);
		const neglected = advance(sad, 180, { keep: FED });
		expect(careMistakes(neglected)).toBe(1);
		expect(neglected.mistakeDays.mood?.count).toBe(1);
		expect(neglected.mistakeDays.hunger).toBeUndefined();
	});

	it("kommt bei voller Anzeige nach neun Stunden ohne Zuwendung", () => {
		const morning = state({ minute: at(7) });
		expect(careMistakes(advance(morning, 9 * 60 - 1, { keep: FED }))).toBe(0);
		expect(careMistakes(advance(morning, 9 * 60, { keep: FED }))).toBe(1);
	});

	it("zählt neben dem Hunger als eigene Art", () => {
		expect(careMistakes(advance(state({ fullness: 0, mood: 0 }), 180))).toBe(2);
	});

	it("beginnt neu, sobald die Laune gehoben wurde", () => {
		const almost = advance(state({ mood: 0 }), 179, { keep: FED });
		const stroked = act(almost, "stroke");
		expect(stroked.timers.sadMinutes).toBe(0);
		expect(careMistakes(advance(stroked, 60, { keep: FED }))).toBe(0);
	});
});

describe("Häufchen", () => {
	const keep = SATED;

	it("werden zum Pflegefehler, wenn sie vier wache Stunden liegen", () => {
		const dirty = state({ poops: 1 });
		expect(careMistakes(advance(dirty, 239, { keep }))).toBe(0);
		const neglected = advance(dirty, 240, { keep });
		expect(careMistakes(neglected)).toBe(1);
		expect(neglected.mistakeDays.poop?.count).toBe(1);
	});

	it("zählen ab dem ältesten: Ein weiteres Häufchen verlängert die Frist nicht", () => {
		const later = advance(
			state({
				poops: 1,
				digestion: [100],
				presentUntil: Number.MAX_SAFE_INTEGER,
			}),
			240,
			{ keep },
		);
		expect(later.poops).toBe(2);
		expect(careMistakes(later)).toBe(1);
	});

	it("beginnen neu, sobald saubergemacht wurde", () => {
		const almost = advance(state({ poops: 2 }), 239, { keep });
		const clean = act(almost, "clean");
		expect(clean.timers.dirtyMinutes).toBe(0);
		expect(careMistakes(advance(clean, 200, { keep }))).toBe(0);
	});

	it("zählen nachts nicht: Die Frist beginnt mit dem Aufwachen", () => {
		// Gefüttert um 19:30 Uhr, das Häufchen entsteht um 20:30 Uhr im Schlaf.
		const fed = state({
			minute: at(19, 30),
			digestion: [60],
			lightOn: false,
			presentUntil: Number.MAX_SAFE_INTEGER,
		});
		const morning = until(fed, at(6, 30), { keep });
		expect(morning).toMatchObject({ poops: 1, asleep: false });
		expect(morning.timers.dirtyMinutes).toBe(0);
		expect(careMistakes(advance(morning, 239, { keep }))).toBe(0);
		expect(careMistakes(advance(morning, 240, { keep }))).toBe(1);
	});

	it("zählen ohne Deckel alle vier Stunden erneut", () => {
		const dirty = state({ poops: 1, minute: at(7) });
		const run = (minutes: number) =>
			careMistakes(advance(dirty, minutes, { keep, balance: uncapped }));
		expect(run(479)).toBe(1);
		expect(run(480)).toBe(2);
	});
});

describe("Licht", () => {
	const keep = SATED;
	/** Das Kind schläft um 20 Uhr ein; das Licht ist noch an. */
	const bedtime = () => until(state({ minute: at(19) }), at(20), { keep });

	it("wird zum Pflegefehler, wenn es eine Stunde nach dem Einschlafen noch an ist", () => {
		expect(bedtime()).toMatchObject({ asleep: true, lightOn: true });
		expect(careMistakes(advance(bedtime(), 59, { keep }))).toBe(0);
		const lit = advance(bedtime(), 60, { keep });
		expect(careMistakes(lit)).toBe(1);
		expect(lit.mistakeDays.light?.count).toBe(1);
	});

	it("zählt je Nacht nur einmal, auch wenn es bis zum Morgen brennt", () => {
		const morning = until(bedtime(), at(7), { keep });
		expect(morning.asleep).toBe(false);
		expect(careMistakes(morning)).toBe(1);
		expect(
			careMistakes(until(bedtime(), at(7), { keep, balance: uncapped })),
		).toBe(1);
	});

	it("ist kein Fehler, wenn es rechtzeitig ausgemacht wird", () => {
		const dark = act(advance(bedtime(), 59, { keep }), "light-off");
		expect(careMistakes(until(dark, at(7), { keep }))).toBe(0);
	});

	it("ist kein Fehler, wenn es schon in der müden Zeit ausgemacht wurde", () => {
		const dark = act(state({ minute: at(18, 30) }), "light-off");
		expect(careMistakes(until(dark, at(7), { keep }))).toBe(0);
	});

	it("zählt tagsüber nie", () => {
		const day = until(state({ minute: at(7) }), at(19) + DAY, { keep });
		expect(day.lightOn).toBe(true);
		expect(careMistakes(day)).toBe(0);
	});

	it("beginnt neu, wenn das Licht in der Nacht wieder angeht", () => {
		const dark = act(advance(bedtime(), 30, { keep }), "light-off");
		const night = act(until(dark, at(2), { keep }), "light-on");
		expect(careMistakes(advance(night, 59, { keep }))).toBe(0);
		expect(careMistakes(advance(night, 60, { keep }))).toBe(1);
	});

	it("beginnt jede Nacht neu", () => {
		// Am Morgen geht das Licht von selbst an und bleibt an: zweite Nacht, zweiter Fehler.
		const secondNight = until(bedtime(), at(20) + DAY, { keep });
		expect(secondNight.timers.lightOnAsleepMinutes).toBe(0);
		expect(careMistakes(secondNight)).toBe(1);
		const later = advance(secondNight, 60, { keep });
		expect(careMistakes(later)).toBe(2);
		expect(later.mistakeDays.light?.count).toBe(1);
	});
});

describe("Schlaf und Fristen über die Nacht", () => {
	it("zählt im Schlaf keinen Fehler, auch wenn die Frist genau beim Einschlafen voll war", () => {
		// Leer seit 17 Uhr: Fehler um 20 Uhr, im selben Moment schläft das Kind ein.
		const evening = until(state({ minute: at(17), fullness: 0 }), at(20), {
			keep: HAPPY,
			balance: uncapped,
		});
		expect(evening).toMatchObject({ asleep: true });
		expect(evening.timers.hungryMinutes).toBe(180);
		expect(careMistakes(evening)).toBe(1);
		const dark = act(evening, "light-off");
		const morning = until(dark, at(6, 30), {
			keep: HAPPY,
			balance: uncapped,
		});
		expect(careMistakes(morning)).toBe(1);
		expect(morning.timers.hungryMinutes).toBe(180);
	});

	it("lässt die Frist für ein Häufchen über die Nacht stehen und morgens weiterlaufen", () => {
		// Häufchen seit 18 Uhr: zwei wache Stunden am Abend, zwei am Morgen.
		const evening = until(
			state({ minute: at(18), poops: 1, lightOn: false }),
			at(20),
			{ keep: SATED },
		);
		expect(evening.timers.dirtyMinutes).toBe(120);
		const morning = until(evening, at(6, 30), { keep: SATED });
		expect(morning.timers.dirtyMinutes).toBe(120);
		expect(careMistakes(until(morning, at(8, 29), { keep: SATED }))).toBe(0);
		expect(careMistakes(until(morning, at(8, 30), { keep: SATED }))).toBe(1);
	});
});

describe("Schlaf", () => {
	it("hält die Fristen für Hunger und Laune an", () => {
		// Leer ab 19 Uhr: eine wache Stunde, zehneinhalb Stunden Schlaf, dann zwei wache.
		const evening = state({
			minute: at(19),
			fullness: 0,
			mood: 0,
			lightOn: false,
		});
		const morning = until(evening, at(6, 30));
		expect(morning.timers).toMatchObject({ hungryMinutes: 60, sadMinutes: 60 });
		expect(careMistakes(morning)).toBe(0);
		expect(careMistakes(until(morning, at(8, 29)))).toBe(0);
		expect(careMistakes(until(morning, at(8, 30)))).toBe(2);
	});
});

describe("Deckel", () => {
	const keep = HAPPY;
	/** Leer ab 7 Uhr morgens: Blöcke enden um 10, 13, 16 und 19 Uhr. */
	const empty = () => state({ minute: at(7), fullness: 0 });

	it("lässt je Art und Kalendertag nur einen Fehler zählen", () => {
		const evening = until(empty(), at(19, 59) + DAY, { keep });
		expect(careMistakes(evening)).toBe(1);
		expect(evening.mistakeDays.hunger?.count).toBe(1);
		expect(evening.timers.hungryMinutes).toBe(12 * 60 + 59);
	});

	it("zählt am nächsten Tag wieder", () => {
		const evening = act(
			until(empty(), at(19, 59) + DAY, { keep }),
			"light-off",
		);
		// 780 wache Minuten bis zum Einschlafen; der nächste Block ist bei 900 voll: 8:30 Uhr.
		expect(careMistakes(until(evening, at(8, 29) + DAY, { keep }))).toBe(1);
		const nextDay = until(evening, at(8, 30) + DAY, { keep });
		expect(careMistakes(nextDay)).toBe(2);
		expect(nextDay.mistakeDays.hunger?.count).toBe(1);
	});

	it("gilt je Art: Hunger, Laune, Schmutz und Licht zählen am selben Tag nebeneinander", () => {
		const neglected = until(
			state({ minute: at(13), fullness: 0, mood: 0, poops: 1 }),
			at(21),
		);
		expect(neglected.mistakeDays).toMatchObject({
			hunger: { count: 1 },
			mood: { count: 1 },
			poop: { count: 1 },
			light: { count: 1 },
		});
		expect(careMistakes(neglected)).toBe(4);
	});

	it("gilt auch für Häufchen und Licht", () => {
		// Häufchen seit 7 Uhr: Blöcke enden um 11, 15 und 19 Uhr.
		const dirty = until(state({ minute: at(7), poops: 1 }), at(19, 59) + DAY, {
			keep: SATED,
		});
		expect(dirty.mistakeDays.poop?.count).toBe(1);
		expect(careMistakes(dirty)).toBe(1);
		// Licht: Fehler um 21 Uhr, aus, wieder an um 21:30 Uhr – die zweite Frist endet
		// um 22:30 Uhr am selben Tag und zählt nicht.
		const lit = until(state({ minute: at(19) }), at(21), { keep: SATED });
		expect(careMistakes(lit)).toBe(1);
		const again = act(
			until(act(lit, "light-off"), at(21, 30), { keep: SATED }),
			"light-on",
		);
		const later = until(again, at(23), { keep: SATED });
		expect(later.timers.lightOnAsleepMinutes).toBe(90);
		expect(careMistakes(later)).toBe(1);
		expect(
			careMistakes(until(again, at(23), { keep: SATED, balance: uncapped })),
		).toBe(2);
	});

	it("rechnet den Tag am Ort, nicht in UTC", () => {
		// Abstand 600 Minuten (UTC+10): Das Ei erschien um 21 Uhr am Ort. Die Geheimform
		// mit dem Mond ist bis 23 Uhr wach. Leer ab 21 Uhr, Blöcke von 60 Minuten:
		// Fehler um 22 und 23 Uhr – beide am selben Tag am Ort, in UTC an zwei Tagen
		// (11 Uhr UTC plus 13 Stunden wäre erst Mitternacht).
		const balance = numbers({ emptyMinutes: 60 });
		const owl = state({
			stage: "adult",
			form: "secret-moon",
			utcOffsetMinutes: 600,
			fullness: 0,
		});
		const first = advance(owl, 60, { keep: HAPPY, balance });
		expect(careMistakes(first)).toBe(1);
		const second = advance(first, 60, { keep: HAPPY, balance });
		expect(second.timers.hungryMinutes).toBe(120);
		expect(careMistakes(second)).toBe(1);
	});

	it("zählt einen Fehler genau um Mitternacht zum neuen Tag", () => {
		// Licht geht beim Einschlafen der Geheimform um 23 Uhr an: Die Stunde ist um
		// Mitternacht voll. Am Vorabend gab es schon einen Licht-Fehler um 23:30 Uhr …
		const moon = { stage: "adult", form: "secret-moon" };
		const midnight = at(0);
		const night = until(state({ ...moon, minute: at(22) }), midnight, {
			keep: SATED,
		});
		expect(night.mistakeDays.light).toMatchObject({ count: 1 });
		// … der neue Tag beginnt mit dieser Minute: Der Fehler gehört zu ihm.
		const sameDayNoon = until(state({ ...moon, minute: at(22) }), at(23, 59), {
			keep: SATED,
		});
		expect(sameDayNoon.mistakeDays.light).toBeUndefined();
		const dayBefore = until(
			{
				...state({ ...moon, minute: at(22) }),
				mistakeDays: {
					light: { day: (night.mistakeDays.light?.day ?? 0) - 1, count: 1 },
				},
			},
			midnight,
			{ keep: SATED },
		);
		expect(careMistakes(dayBefore)).toBe(1);
	});

	it("lässt sich über die Zahlen anheben oder ganz schließen", () => {
		const run = (balance: Balance) =>
			careMistakes(until(empty(), at(19, 59) + DAY, { keep, balance }));
		expect(run(numbers({ maxPerKindAndDay: 2 }))).toBe(2);
		expect(run(numbers({ maxPerKindAndDay: 0 }))).toBe(0);
		expect(run(uncapped)).toBe(4);
	});

	it("zählt einen Tag nicht doppelt, wenn die Uhr am Ort zurückspringt", () => {
		// Kurze Blöcke von 20 Minuten: erster Fehler um 12:20 Uhr.
		const balance = numbers({ emptyMinutes: 20 });
		const first = advance(state({ fullness: 0 }), 20, { keep, balance });
		expect(careMistakes(first)).toBe(1);
		// Die Uhr am Ort springt 15 Stunden zurück: 21:20 Uhr am Vortag, das Kind schläft.
		// Geheimform mit dem Mond: wach bis 23 Uhr.
		const moved = {
			...first,
			stage: "adult",
			form: "secret-moon",
			utcOffsetMinutes: 60 - 15 * 60,
		};
		const later = advance(moved, 60, { keep, balance });
		expect(later.timers.hungryMinutes).toBe(80);
		expect(careMistakes(later)).toBe(1);
		// Ohne die Zeitumstellung hätte der zweite Block am selben Tag auch nicht gezählt.
		expect(careMistakes(advance(first, 60, { keep, balance }))).toBe(1);
	});
});

describe("Zähler je Stufe", () => {
	it("trägt den Fehler in die Stufe ein, in der er geschah", () => {
		const child = advance(state({ fullness: 0 }), 180);
		expect(tallyOf(child, "child").careMistakes).toBe(1);
		const teen = {
			...child,
			stage: "teen",
			form: "teen-round",
			mood: 0 as const,
		};
		const later = advance(teen, 180);
		expect(tallyOf(later, "child").careMistakes).toBe(1);
		expect(tallyOf(later, "teen").careMistakes).toBe(1);
		expect(careMistakes(later)).toBe(2);
		expect(careMistakes(later, ["teen"])).toBe(1);
	});

	it("lässt die Tage mit Zuwendung und das Streicheln dabei unberührt", () => {
		const loved = act(state({ fullness: 0 }), "stroke");
		expect(tallyOf(advance(loved, 180), "child")).toEqual({
			careMistakes: 1,
			affectionDays: 1,
			strokes: 1,
		});
	});

	it("zählt bei unbekannter Stufe unter ihrer ID – wie die Zuwendung", () => {
		const odd = act(
			state({ stage: "elder", form: "elder-odd", fullness: 0 }),
			"stroke",
		);
		const later = advance(odd, 180);
		expect(later.tallies).toEqual({
			elder: { careMistakes: 1, affectionDays: 1, strokes: 1 },
		});
	});
});

describe("Kein Pflegefehler", () => {
	const empty = { fullness: 0, mood: 0, poops: 2 } as const;

	it("beim Ei – auch wenn es lange und mit leeren Anzeigen daläge", () => {
		// Ein Katalog, in dem das Ei drei Tage liegt.
		const catalog: Catalog = {
			...CATALOG,
			stages: CATALOG.stages.map((stage) =>
				stage.id === "egg"
					? { ...stage, duration: { kind: "fixed", minutes: 3 * DAY } }
					: stage,
			),
		};
		let later: PetState = { ...initialState(60, null), fullness: 0, mood: 0 };
		for (let i = 0; i < 3 * DAY - 1; i++) later = tick(later, pet, catalog);
		expect(later.stage).toBe("egg");
		expect(careMistakes(later)).toBe(0);
		expect(later.health).toBe("healthy");
		expect(later.timers).toMatchObject({ hungryMinutes: 0, sadMinutes: 0 });
	});

	it("bei einer Stufe aus dem Katalog, die keinen Hunger kennt", () => {
		const catalog: Catalog = {
			...CATALOG,
			stages: CATALOG.stages.map((stage) =>
				stage.id === "child" ? { ...stage, fullnessEveryMinutes: null } : stage,
			),
		};
		let current = state({ fullness: 0, mood: 0 });
		for (let i = 0; i < 180; i++) current = tick(current, pet, catalog, TEST);
		expect(current.mistakeDays.hunger).toBeUndefined();
		expect(current.mistakeDays.mood?.count).toBe(1);
	});

	it("im Urlaubs-Modus und nach dem Tod", () => {
		const paused = state({ ...empty, vacation: { since: 0 } });
		const gone = state({ ...empty, death: { cause: "hunger", minute: 0 } });
		expect(careMistakes(advance(paused, 2 * DAY))).toBe(0);
		expect(advance(paused, 2 * DAY).timers).toEqual(paused.timers);
		expect(careMistakes(advance(gone, 2 * DAY))).toBe(0);
	});

	it("wenn man dreimal am Tag schaut und kurz bleibt – eine Woche lang", () => {
		// Ein Erwachsener: schläft von 22 bis 6:30 Uhr, müde ab 19 Uhr.
		let current = state({
			stage: "adult",
			form: "adult-balanced",
			minute: at(7, 30),
		});
		const visits = [at(7, 45), at(13), at(19, 35)];
		while (current.minute < at(7, 30) + 7 * DAY) {
			current = tick(current, pet);
			if (!visits.includes(current.minute % DAY)) continue;
			for (let n = 0; n < 4 && current.fullness < 4; n++)
				current = act(current, "meal");
			if (current.mood < 4) current = act(current, "stroke");
			for (let n = 0; n < 4 && current.mood < 4; n++) {
				const played = applyAction(
					current,
					{ at: 0, kind: "play", result: "won" },
					pet,
				);
				if (played.ok) current = played.state;
			}
			// Drei Minuten bleiben, bis das Häufchen da ist, und es wegräumen.
			current = advance(current, 3);
			if (current.poops > 0) current = act(current, "clean");
			if (current.minute % DAY === at(19, 38))
				current = act(current, "light-off");
		}
		expect(careMistakes(current)).toBe(0);
		expect(current.health).toBe("healthy");
		expect(current.stage).toBe("adult");
	});
});

describe("Gesundheit", () => {
	it("nimmt die Fristen aus den Zahlen, die man hereingibt", () => {
		const quick = {
			...BALANCE,
			critical: { ...BALANCE.critical, afterHungryMinutes: 30 },
		};
		const empty = state({ fullness: 0 });
		expect(advance(empty, 29, { keep: HAPPY, balance: quick }).health).toBe(
			"healthy",
		);
		expect(advance(empty, 30, { keep: HAPPY, balance: quick }).health).toBe(
			"critical",
		);
	});

	it("folgt dem Hunger: nach zwölf wachen Stunden auf 0 kritisch, nach dem Füttern gesund", () => {
		// Ohne Krankheit, um den Hunger allein zu sehen.
		const balance = {
			...BALANCE,
			sickness: { ...BALANCE.sickness, chanceFromHungerMistake: 0 },
		};
		const empty = state({ minute: at(7), fullness: 0 });
		const almost = until(empty, at(18, 59) + DAY, { keep: HAPPY, balance });
		expect(almost.health).toBe("healthy");
		const critical = advance(almost, 1, { keep: HAPPY, balance });
		expect(critical.health).toBe("critical");
		expect(act(critical, "meal").health).toBe("healthy");
	});
});
