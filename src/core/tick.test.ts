import { describe, expect, it } from "vitest";
import { BALANCE, type Balance, DAY } from "./balance";
import { CATALOG } from "./forms";
import { initialState } from "./state";
import { tick } from "./tick";
import type { Catalog, PetState } from "./types";

/** Das Ei erscheint um 12 Uhr mittags Ortszeit (11 Uhr UTC, Abstand 60 Minuten). */
const pet = { createdAt: Date.UTC(2027, 0, 10, 11, 0), seed: 1 };
const NOON = 12 * 60;

/** Uhr-Minute, in der es am ersten Tag am Ort so spät ist. */
const at = (hours: number, minutes = 0) =>
	(hours * 60 + minutes - NOON + DAY) % DAY;

const state = (change: Partial<PetState> = {}): PetState => ({
	...initialState(60, null),
	stage: "child",
	form: "child-lively",
	fullness: 4,
	mood: 4,
	...change,
});
/** Unter diesem Namen bleibt der Helfer erreichbar, wo ein Abschnitt `state` überdeckt. */
const base = state;

/**
 * Die Grundregel des Abbaus prüfen diese Tests mit gleicher Geschwindigkeit, ob jemand da
 * ist oder nicht; was die Anwesenheit ändert, prüft „Ohne Besuch ruhiger“.
 */
const NEUTRAL: Balance = {
	...BALANCE,
	decayWhilePresentPercent: 100,
	decayWhileAwayPercent: 100,
};

const advance = (from: PetState, minutes: number, who = pet): PetState => {
	let current = from;
	for (let i = 0; i < minutes; i++)
		current = tick(current, who, undefined, NEUTRAL);
	return current;
};

describe("Eine Minute", () => {
	it("zählt Uhr und Lebenszeit um genau eins weiter", () => {
		const next = tick(state({ minute: 41, livedMinutes: 30 }), pet);
		expect(next.minute).toBe(42);
		expect(next.livedMinutes).toBe(31);
	});

	it("lässt den alten Zustand unberührt", () => {
		const before = state({ digestion: [1, 5], fullness: 2 });
		const copy = structuredClone(before);
		tick(before, pet);
		expect(before).toEqual(copy);
	});

	it("kommt in einem Stück zum selben Ergebnis wie in Teilen", () => {
		const start = state({ digestion: [45, 200] });
		const whole = advance(start, 3 * DAY);
		const parts = advance(advance(advance(start, 777), 2000), 3 * DAY - 2777);
		expect(parts).toEqual(whole);
	});
});

describe("Abbau von Sattheit und Laune", () => {
	it("nimmt dem Baby alle 30 Minuten Sattheit und alle 40 Minuten Laune", () => {
		const baby = state({ stage: "baby", form: "baby" });
		expect(advance(baby, 29).fullness).toBe(4);
		expect(advance(baby, 30).fullness).toBe(3);
		expect(advance(baby, 39).mood).toBe(4);
		expect(advance(baby, 40).mood).toBe(3);
		expect(advance(baby, 120)).toMatchObject({ fullness: 0, mood: 1 });
	});

	it("nimmt ab der Stufe Kind alle 75 und alle 90 Minuten", () => {
		for (const [stage, form] of [
			["child", "child-gentle"],
			["teen", "teen-round"],
			["adult", "adult-balanced"],
			["senior", "adult-balanced"],
		] as const) {
			const grown = state({ stage, form });
			expect(advance(grown, 74).fullness, stage).toBe(4);
			expect(advance(grown, 75).fullness, stage).toBe(3);
			expect(advance(grown, 89).mood, stage).toBe(4);
			expect(advance(grown, 90).mood, stage).toBe(3);
		}
	});

	it("leert eine volle Anzeige nach fünf und sechs Stunden", () => {
		expect(advance(state(), 5 * 60 - 1).fullness).toBe(1);
		expect(advance(state(), 5 * 60).fullness).toBe(0);
		expect(advance(state(), 6 * 60 - 1).mood).toBe(1);
		expect(advance(state(), 6 * 60).mood).toBe(0);
	});

	it("fällt nie unter null", () => {
		const empty = advance(state(), 8 * 60);
		expect(empty).toMatchObject({ fullness: 0, mood: 0 });
	});

	it("beginnt nach dem Füttern eines leeren Mochipo mit einer vollen Frist", () => {
		const empty = advance(state({ fullness: 1 }), 75 + 60);
		expect(empty.fullness).toBe(0);
		const fed = { ...empty, fullness: 1 as const };
		expect(advance(fed, 74).fullness).toBe(1);
		expect(advance(fed, 75).fullness).toBe(0);
	});

	it("lässt die Frist beim Füttern weiterlaufen, solange noch etwas da war", () => {
		const hungry = advance(state({ fullness: 2 }), 70);
		const fed = { ...hungry, fullness: 3 as const };
		expect(advance(fed, 4).fullness).toBe(3);
		expect(advance(fed, 5).fullness).toBe(2);
	});

	it("kennt beim Ei keinen Abbau", () => {
		const egg = advance(initialState(60, null), 9);
		expect(egg.stage).toBe("egg");
		expect(egg.fullness).toBe(BALANCE.start.fullness);
		expect(egg.mood).toBe(BALANCE.start.mood);
		expect(egg.timers.fullnessProgress).toBe(0);
	});
});

describe("Abbau im Schlaf", () => {
	const asleep = (change: Partial<PetState> = {}) =>
		state({ minute: at(22), asleep: true, lightOn: false, ...change });

	it("läuft beim Baby mit einem Fünftel: 150 statt 30 Minuten, auf die Minute", () => {
		const baby = asleep({ stage: "baby", form: "baby" });
		expect(advance(baby, 149).fullness).toBe(4);
		expect(advance(baby, 150).fullness).toBe(3);
		expect(advance(baby, 199).mood).toBe(4);
		expect(advance(baby, 200).mood).toBe(3);
	});

	it("läuft ab der Stufe Kind mit einem Fünftel: 375 und 450 Minuten", () => {
		expect(advance(asleep(), 374).fullness).toBe(4);
		expect(advance(asleep(), 375).fullness).toBe(3);
		expect(advance(asleep(), 449).mood).toBe(4);
		expect(advance(asleep(), 450).mood).toBe(3);
	});

	it("kostet eine Nacht von zehneinhalb Stunden weniger als zwei Stück", () => {
		// Kind: schläft von 20 bis 6:30 Uhr.
		const evening = state({ minute: at(20) - 1 });
		const morning = advance(evening, 10.5 * 60 + 1);
		expect(morning.asleep).toBe(false);
		expect(morning.fullness).toBe(3);
		expect(morning.mood).toBe(3);
	});

	it("rechnet Wachen und Schlafen zusammen, ohne etwas zu verlieren", () => {
		// 60 wache Minuten, dann Schlaf: Es fehlen 15 wache Minuten = 75 im Schlaf.
		const tired = advance(state({ minute: at(19) }), 60);
		expect(tired.asleep).toBe(true);
		expect(advance(tired, 74).fullness).toBe(4);
		expect(advance(tired, 75).fullness).toBe(3);
	});

	it("nimmt den Rest mit, wenn eine Frist nicht glatt aufgeht", () => {
		// 30 % im Schlaf: 7.500 Hundertstel sind nach 250 Minuten voll, nichts bleibt.
		// Aus dem Wachen kommen 50 Hundertstel Vorsprung mit: Es reicht eine Minute früher.
		const third = { ...NEUTRAL, sleep: { ...BALANCE.sleep, decayPercent: 30 } };
		const run = (from: PetState, minutes: number) => {
			let current = from;
			for (let i = 0; i < minutes; i++)
				current = tick(current, pet, undefined, third);
			return current;
		};
		const head = asleep({
			timers: { ...initialState(60, null).timers, fullnessProgress: 7450 },
		});
		const dropped = run(head, 2);
		expect(dropped.fullness).toBe(3);
		expect(dropped.timers.fullnessProgress).toBe(10);
		// Der Rest von 10 zählt für das nächste Stück: 7.490 fehlen, also 250 Minuten.
		expect(run(dropped, 249).fullness).toBe(3);
		expect(run(dropped, 250).fullness).toBe(2);
	});

	it("richtet sich nach den Zahlen, die man hereingibt", () => {
		const half = { ...NEUTRAL, sleep: { ...BALANCE.sleep, decayPercent: 50 } };
		let current = asleep();
		for (let i = 0; i < 150; i++) current = tick(current, pet, undefined, half);
		expect(current.fullness).toBe(3);
	});
});

describe("Verdauung", () => {
	// Hier ist immer jemand da; was ohne Besuch geschieht, prüft „Häufchen warten“
	const state = (change: Partial<PetState> = {}): PetState =>
		base({ presentUntil: Number.MAX_SAFE_INTEGER, ...change });
	it("macht aus einer Mahlzeit nach der Wartezeit ein Häufchen", () => {
		const fed = state({ digestion: [60] });
		expect(advance(fed, 59)).toMatchObject({ poops: 0, digestion: [1] });
		expect(advance(fed, 60)).toMatchObject({ poops: 1, digestion: [] });
		expect(advance(fed, 300).poops).toBe(1);
	});

	it("führt mehrere Mahlzeiten einzeln", () => {
		const fed = state({ digestion: [10, 30, 30] });
		expect(advance(fed, 10)).toMatchObject({ poops: 1, digestion: [20, 20] });
		expect(advance(fed, 30)).toMatchObject({ poops: 3, digestion: [] });
	});

	it("zeigt höchstens vier Häufchen", () => {
		const messy = state({ poops: 3, digestion: [1, 1, 2] });
		expect(advance(messy, 2)).toMatchObject({ poops: 4, digestion: [] });
	});

	it("nimmt die Obergrenze aus den Zahlen", () => {
		const tidy = { ...BALANCE, maxPoops: 2 as const };
		const messy = state({ digestion: [1, 1, 1] });
		expect(tick(messy, pet, undefined, tidy).poops).toBe(2);
	});

	it("läuft auch im Schlaf weiter", () => {
		const asleep = state({ minute: at(23), asleep: true, digestion: [20] });
		expect(advance(asleep, 20)).toMatchObject({ poops: 1, asleep: true });
	});
});

describe("Schlafen und Aufwachen", () => {
	it("lässt das Kind um 20 Uhr einschlafen und um 6:30 Uhr aufwachen", () => {
		const child = state();
		expect(advance(child, at(20) - 1).asleep).toBe(false);
		expect(advance(child, at(20)).asleep).toBe(true);
		expect(advance(child, at(20) + 10.5 * 60 - 1).asleep).toBe(true);
		expect(advance(child, at(20) + 10.5 * 60).asleep).toBe(false);
	});

	it("richtet sich nach der Stufe", () => {
		for (const [stage, form, bed, wake] of [
			["baby", "baby", at(19), at(6, 30)],
			["teen", "teen-wild", at(21), at(6, 30)],
			["adult", "adult-cuddly", at(22), at(6, 30)],
			["senior", "adult-cuddly", at(22), at(6, 30)],
		] as const) {
			const pupil = state({ stage, form });
			expect(advance(pupil, bed - 1).asleep, stage).toBe(false);
			expect(advance(pupil, bed).asleep, stage).toBe(true);
			expect(advance(pupil, wake - 1).asleep, stage).toBe(true);
			expect(advance(pupil, wake).asleep, stage).toBe(false);
		}
	});

	it("gibt der Geheimform mit dem Mond ihre eigene Zeit, auch als Senior", () => {
		for (const stage of ["adult", "senior"]) {
			const moon = state({ stage, form: "secret-moon" });
			expect(advance(moon, at(22, 59)).asleep).toBe(false);
			expect(advance(moon, at(23)).asleep).toBe(true);
			expect(advance(moon, at(8, 59)).asleep).toBe(true);
			expect(advance(moon, at(9)).asleep).toBe(false);
		}
	});

	it("gilt in Ortszeit: Ein anderer Abstand zu UTC verschiebt die Nacht", () => {
		// Dieselbe Uhr-Minute, aber der Ort liegt drei Stunden weiter östlich.
		const here = advance(state(), at(18));
		const east = advance(state({ utcOffsetMinutes: 60 + 180 }), at(18));
		expect(here.asleep).toBe(false);
		expect(east.asleep).toBe(true);
	});

	it("folgt einer Zeitumstellung mitten im Leben", () => {
		const evening = advance(state(), at(19, 30));
		expect(evening.asleep).toBe(false);
		// Die Uhr am Ort springt eine Stunde vor: Es ist jetzt nach 20 Uhr.
		expect(tick({ ...evening, utcOffsetMinutes: 120 }, pet).asleep).toBe(true);
	});

	it("macht morgens das Licht von selbst an", () => {
		const night = state({ minute: at(6, 28), asleep: true, lightOn: false });
		expect(advance(night, 1)).toMatchObject({ asleep: true, lightOn: false });
		expect(advance(night, 2)).toMatchObject({ asleep: false, lightOn: true });
	});

	it("lässt das Licht beim Einschlafen, wie es ist", () => {
		const lit = state({ minute: at(20) - 1, lightOn: true });
		expect(tick(lit, pet)).toMatchObject({ asleep: true, lightOn: true });
		const dark = state({ minute: at(20) - 1, lightOn: false });
		expect(tick(dark, pet)).toMatchObject({ asleep: true, lightOn: false });
	});

	it("lässt das Licht in Ruhe, solange Mochipo wach ist", () => {
		const dark = state({ lightOn: false });
		expect(advance(dark, 60).lightOn).toBe(false);
	});

	it("beginnt beim Einschlafen neu zu zählen, wie lange das Licht noch an ist", () => {
		const evening = state({
			minute: at(20) - 1,
			timers: { ...initialState(60, null).timers, lightOnAsleepMinutes: 33 },
		});
		expect(tick(evening, pet).timers.lightOnAsleepMinutes).toBe(0);
	});

	it("lässt das Ei nie schlafen", () => {
		// Ein Katalog, in dem das Ei zwei Tage liegt.
		const catalog: Catalog = {
			...CATALOG,
			stages: CATALOG.stages.map((stage) =>
				stage.id === "egg"
					? { ...stage, duration: { kind: "fixed", minutes: 2 * DAY } }
					: stage,
			),
		};
		let egg = initialState(60, null);
		for (let i = 0; i < DAY; i++) {
			egg = tick(egg, pet, catalog);
			expect(egg.asleep).toBe(false);
		}
		expect(egg.stage).toBe("egg");
	});
});

describe("Ruhen", () => {
	it("lässt im Urlaubs-Modus nur die Uhr laufen", () => {
		const paused = state({ vacation: { since: 0 }, digestion: [5] });
		const later = advance(paused, 3 * DAY);
		expect(later).toEqual({ ...paused, minute: 3 * DAY });
	});

	it("friert im Urlaubs-Modus auch Schlaf und Licht ein", () => {
		const paused = state({ vacation: { since: 0 }, lightOn: true });
		expect(advance(paused, at(23))).toMatchObject({
			asleep: false,
			lightOn: true,
			livedMinutes: 0,
		});
	});

	it("lässt nach dem Tod nur die Uhr laufen", () => {
		const gone = state({
			health: "dead",
			death: { cause: "old-age", minute: 0 },
		});
		expect(advance(gone, 500)).toEqual({ ...gone, minute: 500 });
	});
});

describe("Eigener Katalog", () => {
	// Eine erfundene Stufe: wird schnell hungrig und schläft mittags.
	const catalog: Catalog = {
		...CATALOG,
		stages: [
			...CATALOG.stages,
			{
				...BALANCE.stages.senior,
				id: "sprite",
				next: null,
				keepsForm: false,
				fullnessEveryMinutes: 10,
				moodEveryMinutes: null,
				sleep: { from: 13 * 60, to: 14 * 60 },
			},
		],
		forms: [
			...CATALOG.forms,
			{ id: "sprite", stage: "sprite", fallback: true },
		],
	};
	const run = (from: PetState, minutes: number) => {
		let current = from;
		for (let i = 0; i < minutes; i++)
			current = tick(current, pet, catalog, NEUTRAL);
		return current;
	};

	it("bestimmt Abbau und Schlaf, ohne dass der Takt die Stufe kennt", () => {
		const sprite = state({ stage: "sprite", form: "sprite" });
		expect(run(sprite, 9).fullness).toBe(4);
		expect(run(sprite, 10).fullness).toBe(3);
		expect(run(sprite, 40)).toMatchObject({ fullness: 0, mood: 4 });
		expect(run(sprite, at(13) - 1).asleep).toBe(false);
		expect(run(sprite, at(13)).asleep).toBe(true);
		expect(run(sprite, at(14)).asleep).toBe(false);
	});
});

describe("Robustheit", () => {
	it("rechnet mit unbekannter Stufe und Form weiter statt abzustürzen", () => {
		const odd = state({ stage: "elder", form: "elder-sparkly" });
		const later = advance(odd, DAY);
		expect(later.minute).toBe(DAY);
		expect(later.fullness).toBe(0);
	});

	it("hält über drei Wochen alle Werte im Rahmen", () => {
		// Gut versorgt (die Werte werden jede Minute aufgefüllt): 20 Nächte, nichts verrutscht.
		let current = state({ stage: "adult", form: "adult-balanced" });
		let nights = 0;
		for (let i = 0; i < 20 * DAY; i++) {
			const ticked = tick(current, pet);
			// Gut versorgt, und abends macht jemand das Licht aus.
			const next = {
				...ticked,
				fullness: 4,
				mood: 4,
				lightOn: ticked.asleep ? false : ticked.lightOn,
			} as const;
			if (next.asleep && !current.asleep) nights++;
			current = next;
		}
		expect(nights).toBe(20);
		expect(current).toMatchObject({
			stage: "adult",
			health: "healthy",
			death: null,
		});
		expect(Number.isInteger(current.timers.fullnessProgress)).toBe(true);
		expect(current.livedMinutes).toBe(20 * DAY);
	});
});

describe("Häufchen warten auf den Besuch", () => {
	it("erscheinen nur, während jemand da ist, und sonst beim nächsten Besuch", () => {
		const fed = state({ digestion: [30] });
		// Niemand da: Das fällige Häufchen wartet
		const away = advance(fed, 120);
		expect(away).toMatchObject({ poops: 0, digestion: [0] });
		// Jemand kommt: Im nächsten Takt ist es da
		const back = tick({ ...away, presentUntil: away.minute + 5 }, pet);
		expect(back).toMatchObject({ poops: 1, digestion: [] });
	});

	it("kommen nach langer Abwesenheit verteilt, nicht alle beim Öffnen", () => {
		// Drei Häufchen aus Fütterungen vor dem Gehen, im Abstand von 30 Minuten
		const fed = state({ digestion: [10, 40, 70] });
		const away = advance(fed, 6 * 60);
		// Fällig ist nur das erste; die übrigen behalten ihren Abstand
		expect(away).toMatchObject({ poops: 0, digestion: [0, 30, 60] });
		const here = { ...away, presentUntil: Number.MAX_SAFE_INTEGER };
		expect(tick(here, pet)).toMatchObject({ poops: 1, digestion: [29, 59] });
		expect(advance(here, 29)).toMatchObject({ poops: 1 });
		expect(advance(here, 30)).toMatchObject({ poops: 2 });
		expect(advance(here, 60)).toMatchObject({ poops: 3, digestion: [] });
	});

	it("kommen sofort, wenn jemand da ist", () => {
		const here = state({
			digestion: [2],
			presentUntil: Number.MAX_SAFE_INTEGER,
		});
		expect(advance(here, 2)).toMatchObject({ poops: 1, digestion: [] });
	});
});

describe("Ohne Besuch ruhiger", () => {
	// Mittags, wach (das Tier ist um 11 Uhr UTC entstanden, eine Stunde Abstand zu UTC)
	const child = (presentUntil: number) =>
		state({ minute: 2 * DAY, presentUntil });

	it("nimmt Sattheit und Laune dreimal so schnell, solange jemand da ist", () => {
		// Kind: sonst alle 75 Minuten, da alle 25
		const here = child(Number.MAX_SAFE_INTEGER);
		let current = here;
		for (let i = 0; i < 25; i++) current = tick(current, pet);
		expect(current.fullness).toBe(here.fullness - 1);
		current = here;
		for (let i = 0; i < 24; i++) current = tick(current, pet);
		expect(current.fullness).toBe(here.fullness);
	});

	it("nimmt halb so schnell, wenn niemand da ist", () => {
		// Kind: sonst alle 75 Minuten, weg alle 150
		const away = child(0);
		let current = away;
		for (let i = 0; i < 149; i++) current = tick(current, pet);
		expect(current.fullness).toBe(away.fullness);
		current = tick(current, pet);
		expect(current.fullness).toBe(away.fullness - 1);
	});
});
