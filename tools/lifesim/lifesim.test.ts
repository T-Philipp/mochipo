import { describe, expect, it } from "vitest";
import { BALANCE, DAY, HOUR } from "../../src/core/balance";
import type { SimulationEvent } from "../../src/core/events";
import { CATALOG } from "../../src/core/forms";
import { firstSnapshot, simulate } from "../../src/core/simulate";
import { initialState } from "../../src/core/state";
import { MS_PER_MINUTE } from "../../src/core/time";
import type { LogEntry, Pet, PetState } from "../../src/core/types";
import { MAX_EGG_STROKES, newMemory, nextAction } from "./bot";
import { diceSeed, type LifeResult, live, tally } from "./life";
import {
	dice,
	MAX_PLAYS,
	PROFILES,
	type Profile,
	type Visit,
	visits,
} from "./profiles";
import { median, num, report } from "./report";

const profile = (id: string): Profile => {
	const found = PROFILES.find((p) => p.id === id);
	if (!found) throw new Error(id);
	return found;
};
const take = (source: Iterator<Visit>, count: number) =>
	Array.from({ length: count }, () => {
		const next = source.next();
		if (next.done) throw new Error("zu wenige Besuche");
		return next.value;
	});
const daysOf = (list: readonly Visit[], day: number) =>
	list.filter((visit) => visit.day === day);

describe("Würfel der Bots", () => {
	it("ist reproduzierbar und liegt zwischen 0 und 1", () => {
		const a = dice(42);
		const b = dice(42);
		for (let i = 0; i < 1000; i++) {
			const value = a();
			expect(value).toBe(b());
			expect(value).toBeGreaterThanOrEqual(0);
			expect(value).toBeLessThan(1);
		}
		expect(dice(1)()).not.toBe(dice(2)());
	});
});

describe("Besuche", () => {
	it("Der erste Besuch beginnt das Spiel, pünktlich", () => {
		const school = profile("schulkind");
		const [first] = take(visits(school, dice(1)), 1);
		expect(first).toEqual({ day: 0, time: school.weekday[0] });
	});

	it("unter der Woche und am Wochenende nach Plan, leicht verschoben, in der Reihenfolge", () => {
		const school = profile("schulkind");
		const list = take(visits(school, dice(1)), 5 * 7);
		for (let day = 0; day < 7; day++) {
			const plan = day >= 5 ? school.weekend : school.weekday;
			const times = daysOf(list, day).map((visit) => visit.time);
			expect(times).toHaveLength(plan.length);
			times.forEach((time, i) => {
				expect(Math.abs(time - (plan[i] ?? 0))).toBeLessThanOrEqual(
					school.jitterMinutes,
				);
				if (i > 0) expect(time).toBeGreaterThan(times[i - 1] ?? 0);
			});
		}
	});

	it("verschieben sich nach vorn und nach hinten", () => {
		const school = profile("schulkind");
		const shifts = take(visits(school, dice(1)), 200).map((visit) => {
			const plan = visit.day % 7 >= 5 ? school.weekend : school.weekday;
			const nearest = plan.reduce((best, time) =>
				Math.abs(time - visit.time) < Math.abs(best - visit.time) ? time : best,
			);
			return visit.time - nearest;
		});
		expect(Math.min(...shifts)).toBeLessThan(-10);
		expect(Math.max(...shifts)).toBeGreaterThan(10);
	});

	it("Vergesslich lässt etwa so viele Besuche aus, wie das Profil sagt", () => {
		const forgetful = profile("vergesslich");
		const days = 400;
		const count = (who: Profile) => {
			let n = 0;
			for (const visit of visits(who, dice(5))) {
				if (visit.day >= days) break;
				n++;
			}
			return n / (days * who.weekday.length);
		};
		// Nur einzelne Besuche: ein Viertel fehlt
		expect(count({ ...forgetful, skipDay: 0 })).toBeGreaterThan(0.7);
		expect(count({ ...forgetful, skipDay: 0 })).toBeLessThan(0.8);
		// Nur ganze Tage: ein Zehntel fehlt
		expect(count({ ...forgetful, skipVisit: 0 })).toBeGreaterThan(0.86);
		expect(count({ ...forgetful, skipVisit: 0 })).toBeLessThan(0.94);
	});

	it("Vergesslich: Es fallen Besuche und ganze Tage aus", () => {
		const forgetful = profile("vergesslich");
		const list = take(visits(forgetful, dice(3)), 300);
		const lastDay = list.at(-1)?.day ?? 0;
		const perDay = Array.from(
			{ length: lastDay },
			(_, day) => daysOf(list, day).length,
		);
		expect(perDay).toContain(0);
		expect(perDay.filter((count) => count < 3).length).toBeGreaterThan(10);

		// Nur ganze Tage: Ein Tag hat alle Besuche oder keinen
		const daysOnly = { ...forgetful, skipVisit: 0, skipDay: 0.3 };
		const days = take(visits(daysOnly, dice(3)), 300);
		const counts = new Set(
			Array.from(
				{ length: days.at(-1)?.day ?? 0 },
				(_, day) => daysOf(days, day).length,
			),
		);
		expect(counts).toEqual(new Set([0, 3]));
	});

	it("Wochenendpause: freitags beim letzten Besuch an, samstags niemand, sonntags beim letzten aus", () => {
		const paused = profile("wochenendpause");
		const list = take(visits(paused, dice(1)), 40);
		const friday = daysOf(list, 4);
		expect(friday.at(-1)?.pause).toBe("start");
		expect(friday.slice(0, -1).every((visit) => !visit.pause)).toBe(true);
		expect(daysOf(list, 5)).toEqual([]);
		expect(daysOf(list, 6).map((visit) => visit.pause)).toEqual(["end"]);
		expect(daysOf(list, 7)).toHaveLength(paused.weekday.length);
	});
});

/** Ein waches, gesundes Kind um 14 Uhr, satt und froh. */
const child = (change: Partial<PetState> = {}): PetState => ({
	...initialState(60, 7),
	stage: "child",
	form: "child-lively",
	minute: 2 * DAY + 14 * HOUR,
	livedMinutes: 2 * DAY + 14 * HOUR,
	fullness: 4,
	mood: 4,
	poops: 0,
	...change,
});
/** `createdAt` so gewählt, dass Uhr-Minute 0 Mitternacht in UTC+1 ist. */
const pet = { createdAt: Date.UTC(2027, 0, 3, 23) };
const always = () => 0;
const never = () => 0.999;
const first = (state: PetState, who = profile("dreimal"), roll = always) =>
	nextAction(state, pet, who, newMemory(), roll);
/** Dreimal am Tag, ohne den Ball nebenbei. */
const quiet: Profile = { ...profile("dreimal"), tosses: 0, pats: 0 };
/** Alle Handgriffe eines Besuchs, ohne dass sich der Zustand ändert. */
const sequence = (state: PetState, roll = always, who = quiet) => {
	const memory = newMemory();
	const out: string[] = [];
	for (let i = 0; i < 20; i++) {
		const action = nextAction(state, pet, who, memory, roll);
		if (!action) break;
		out.push(action.kind);
	}
	return out;
};

describe("Bot", () => {
	it("streichelt das Ei, bis es schlüpfen müsste, und hört dann auf", () => {
		const egg = { ...child(), stage: "egg", form: "egg" };
		const strokes = sequence(egg);
		expect(strokes).toHaveLength(MAX_EGG_STROKES);
		expect(new Set(strokes)).toEqual(new Set(["stroke"]));
	});

	it("macht im Schlaf nur das Licht aus", () => {
		expect(first(child({ asleep: true, lightOn: true, fullness: 0 }))).toEqual({
			kind: "light-off",
		});
		expect(first(child({ asleep: true, lightOn: false, fullness: 0 }))).toBe(
			null,
		);
	});

	it("tut nichts nach dem Tod und in der Pause", () => {
		const death = { minute: 1, cause: "hunger" } as const;
		expect(first(child({ death, fullness: 0 }))).toBe(null);
		expect(first(child({ vacation: { since: 1 }, fullness: 0 }))).toBe(null);
	});

	it("Reihenfolge: Nein, Loben, Medizin, Saubermachen, Füttern, Spielen, Streicheln", () => {
		const steps: [Partial<PetState>, string][] = [
			[
				{
					whining: { wants: "snack" as const, since: 5, seenAt: 6, seenFor: 0 },
				},
				"scold",
			],
			[{ whining: null, proudUntil: child().minute + 5 }, "praise"],
			[{ proudUntil: null, illness: { dosesLeft: 1 } }, "medicine"],
			[{ illness: null, poops: 2 }, "clean"],
			[{ poops: 0, fullness: 2 }, "meal"],
			[{ fullness: 4, mood: 2 }, "play"],
			[{ mood: 4 }, "stroke"],
		];
		let change: Partial<PetState> = {};
		for (const [next, kind] of steps) {
			change = { ...change, ...next };
			const roll = kind === "meal" ? never : always;
			expect(first(child(change), quiet, roll)?.kind).toBe(kind);
		}
	});

	it("füttert und spielt, solange der Wert nicht voll ist; spielt höchstens ein paar Mal", () => {
		// Das Gericht wählt der Bot aus dem Katalog
		expect(first(child({ fullness: 3 }), profile("dreimal"), never)).toEqual({
			kind: "meal",
			activity: "meal-fruit",
		});
		expect(first(child({ fullness: 3 }), profile("snackfan"), always)).toEqual({
			kind: "snack",
		});
		const plays = sequence(child({ mood: 0 }), never);
		const joys = ["play", "toy", "exercise"];
		expect(plays.filter((kind) => joys.includes(kind))).toHaveLength(MAX_PLAYS);
		// Womit er spielt, wählt er aus dem Katalog: was daliegt
		expect(first(child({ mood: 0 }), profile("dreimal"), always)).toEqual({
			kind: "play",
			result: "won",
			activity: "blossoms",
		});
	});

	it("tippt nebenbei den Ball an, auch bei voller Laune, aber nicht krank", () => {
		const hits = BALANCE.care.toy.hitsPerMood;
		const visit = sequence(child(), always, { ...quiet, tosses: 2 });
		expect(visit.filter((kind) => kind === "toy")).toHaveLength(2 * hits);
		// Medizin lehnt Mochipo hier ab, krank ist es trotzdem
		const sick = child({
			illness: { dosesLeft: 1 },
			holdout: { medicine: child().minute + HOUR },
		});
		expect(sequence(sick, always, { ...quiet, tosses: 2 })).not.toContain(
			"toy",
		);
	});

	it("greift zu dem, was daliegt: jedes Ding gleich oft, die Matte ist eins", () => {
		const roll = dice(4);
		const count: Record<string, number> = {};
		const rounds = 6000;
		for (let i = 0; i < rounds; i++) {
			const action = nextAction(
				child({ mood: 0 }),
				pet,
				quiet,
				newMemory(),
				roll,
			);
			const id =
				action?.kind === "exercise"
					? "mat"
					: action && "activity" in action
						? String(action.activity)
						: "nichts";
			count[id] = (count[id] ?? 0) + 1;
		}
		expect(Object.keys(count).sort()).toEqual(
			["ball", "blossoms", "bubbles", "hide", "mat", "toy"].sort(),
		);
		for (const [id, n] of Object.entries(count))
			expect(Math.abs(n / rounds - 1 / 6), id).toBeLessThan(0.03);
	});

	it("entscheidet über Nein und Loben einmal je Anlass", () => {
		const whining = child({
			whining: { wants: "snack" as const, since: 5, seenAt: 6, seenFor: 0 },
		});
		// Wer nicht Nein sagt, gibt nach
		expect(sequence(whining, never)).toEqual(["give-in", "stroke"]);
		expect(sequence(whining, always)).toEqual(["scold", "stroke"]);
	});

	it("lobt jeden stolzen Moment neu, auch wenn zwei in derselben Minute beginnen", () => {
		const proud = child({ proudUntil: child().minute + 10 });
		const strict = profile("streng");
		const memory = newMemory();
		// Gelobt: Der Moment ist verbraucht. Der nächste endet zur selben Minute.
		expect(nextAction(proud, pet, strict, memory, always)).toEqual({
			kind: "praise",
		});
		expect(nextAction(proud, pet, strict, memory, always)).toEqual({
			kind: "praise",
		});

		// Nicht gelobt: Über denselben Moment wird nicht noch einmal gewürfelt.
		let rolls = 0;
		const no = () => {
			rolls++;
			return 0.999;
		};
		const kept = newMemory();
		const loner = { ...strict, discipline: 0.5, strokes: false, maxPlays: 0 };
		expect(nextAction(proud, pet, loner, kept, no)).toBeNull();
		expect(nextAction(proud, pet, loner, kept, no)).toBeNull();
		expect(rolls).toBe(1);
	});

	it("hält sich an die Anteile des Profils: gewinnen, Snacks, erziehen", () => {
		const usual = profile("dreimal");
		const just = (value: number) => () => value;
		/** Greift zum ersten Ding (ein Spiel), dann gilt der Wert. */
		const playing = (value: number) => {
			const rolls = [0, value];
			return () => rolls.shift() ?? value;
		};
		expect(first(child({ mood: 0 }), usual, playing(0.69))).toMatchObject({
			kind: "play",
			result: "won",
		});
		expect(first(child({ mood: 0 }), usual, playing(0.71))).toMatchObject({
			kind: "play",
			result: "lost",
		});
		expect(first(child({ fullness: 1 }), usual, just(0.09))?.kind).toBe(
			"snack",
		);
		expect(first(child({ fullness: 1 }), usual, just(0.11))?.kind).toBe("meal");
		const whining = child({
			whining: { wants: "snack" as const, since: 5, seenAt: 6, seenFor: 0 },
		});
		expect(first(whining, usual, just(0.79))?.kind).toBe("scold");
		expect(first(whining, usual, just(0.81))?.kind).not.toBe("scold");
		const proud = child({ proudUntil: child().minute + 10 });
		expect(first(proud, usual, just(0.79))?.kind).toBe("praise");
		expect(first(proud, usual, just(0.81))?.kind).not.toBe("praise");
	});

	it("spielt und streichelt nur, wenn das Profil es vorsieht", () => {
		const loner = { ...quiet, maxPlays: 0, strokes: false };
		expect(first(child({ mood: 0 }), loner, always)).toBeNull();
		expect(
			first(child({ mood: 0 }), { ...loner, maxPlays: 1 }, always),
		).toMatchObject({ kind: "play", result: "won" });
		expect(first(child(), { ...loner, strokes: true }, always)).toEqual({
			kind: "stroke",
		});
	});

	it("streichelt einmal und macht zuletzt das Licht aus, wenn Mochipo müde ist", () => {
		expect(sequence(child())).toEqual(["stroke"]);
		// 19 Uhr Ortszeit: Das Kind schläft um 20 Uhr und ist ab 18 Uhr müde
		const evening = child({ minute: 2 * DAY + 19 * HOUR });
		// Der Zustand ändert sich hier nicht, darum käme „light-off“ immer wieder
		expect(sequence(evening).slice(0, 2)).toEqual(["stroke", "light-off"]);
		expect(sequence({ ...evening, lightOn: false })).toEqual(["stroke"]);
	});
});

describe("weiteres Streicheln", () => {
	it("so oft, wie das Profil es vorsieht, und nur, wenn es überhaupt streichelt", () => {
		const fond = { ...quiet, pats: 3 };
		expect(sequence(child(), always, fond)).toEqual(
			Array.from({ length: 4 }, () => "stroke"),
		);
		expect(sequence(child(), always, { ...fond, strokes: false })).toEqual([]);
	});
});

describe("ein Leben", () => {
	it("ist reproduzierbar und endet", () => {
		const a = live(profile("dreimal"), 3);
		expect(live(profile("dreimal"), 3)).toEqual(a);
		expect(a.died).not.toBeNull();
		expect(a.livedDays).toBeGreaterThan(5);
		expect(a.adultForm).not.toBeNull();
	});

	it("Der Bot hat bei fast jedem Besuch etwas zu tun, und der Kern lehnt fast nichts ab", () => {
		const life = live(profile("berufstaetig"), 5);
		const visits = Object.values(life.visits);
		const total = visits.reduce((sum, v) => sum + (v?.visits ?? 0), 0);
		const useful = visits.reduce((sum, v) => sum + (v?.useful ?? 0), 0);
		expect(total).toBeGreaterThan(50);
		expect(useful / total).toBeGreaterThan(1);
		const refused = Object.values(life.refused).reduce((a, b) => a + b, 0);
		expect(refused).toBeLessThan(total / 20);
	});

	it("Jeder Spielstil erreicht die Form, für die er gedacht ist", () => {
		// Die Erwachsenenform steht nach elf gelebten Tagen fest
		const grown = (who: Profile, seed: number) =>
			live(who, seed, undefined, 13);
		for (const [id, form] of [
			["kuschler", "secret-heart"],
			["nascher", "adult-gourmand"],
		] as const)
			expect(grown(profile(id), 1).adultForm, id).toBe(form);
		const cuddlers = [3, 4, 5].map((seed) =>
			grown(profile("kuschler-dreimal"), seed),
		);
		expect(cuddlers.map((life) => life.adultForm)).toContain("adult-cuddly");
		// Ohne Liebling entscheidet die Erziehung, wenn keine Vorliebe heraussticht
		const strict = [6, 7, 8].map((seed) => grown(profile("streng"), seed));
		expect(strict.map((life) => life.adultForm)).toContain("adult-dutiful");
		const lax = [10, 11, 12].map((seed) =>
			grown(profile("laissez-faire"), seed),
		);
		expect(lax.map((life) => life.adultForm)).toContain("adult-rascal");
		// Verspielt und der Mond sind seltener: Unter diesen drei Leben sind sie dabei.
		const players = [1, 2, 3].map((seed) => grown(profile("spielkind"), seed));
		expect(players.map((life) => life.adultForm)).toContain("adult-playful");
		// Die Startwerte gelten für die Regelversion von jetzt; der Mond bleibt bei rund einem Drittel
		const owls = [7, 8, 9].map((seed) => grown(profile("nachteule"), seed));
		expect(owls.map((life) => life.adultForm)).toContain("secret-moon");
	});

	it("Wer ständig den Ball antippt, bekommt trotzdem das Mochipo zu seinem Lieblingsspiel", () => {
		const teens = (taste: "nimble" | "waterbaby") =>
			Array.from({ length: 80 }, (_, i) =>
				// Jugendlich wird es nach vier gelebten Tagen
				live(
					{ ...profile("schulkind"), tosses: 8, taste },
					i + 1,
					undefined,
					6,
				).forms.find((form) => form.startsWith("teen-")),
			);
		const share = (forms: readonly unknown[], form: string) =>
			forms.filter((found) => found === form).length / forms.length;
		const bather = teens("waterbaby");
		expect(bather).not.toContain(undefined);
		// Ein Teil folgt seiner Begabung, der größte dem Lieblingsspiel
		expect(share(bather, "teen-splashy")).toBeGreaterThan(0.3);
		expect(share(bather, "teen-wild")).toBeLessThan(0.2);
		// „flink“ bleibt erreichbar: Dafür spielt man „Blüten fangen“
		expect(share(teens("nimble"), "teen-wild")).toBeGreaterThan(0.3);
	}, 30_000);

	it("merkt sich jede Form einmal, vom Schlüpfen an", () => {
		const life = live(profile("dreimal"), 3);
		expect(life.forms[0]).toBe("baby");
		expect(new Set(life.forms).size).toBe(life.forms.length);
		expect(life.forms).toContain(life.adultForm);
	});

	it("Die Pause verlängert die Kalenderzeit, nicht die gelebte Zeit", () => {
		const paused = live(profile("wochenendpause"), 2);
		expect(paused.calendarDays - paused.livedDays).toBeGreaterThan(7);
	});

	it("Ohne Pause sind gelebte Zeit und Kalenderzeit gleich, auf die Minute genau", () => {
		const life = live(profile("dreimal"), 3);
		expect(life.calendarDays).toBe(life.livedDays);
		expect(life.died).toBe("old-age");
		// Nicht auf ganze Tage gerundet
		expect(Number.isInteger(life.livedDays)).toBe(false);
		expect(Number.isInteger(life.livedDays * DAY)).toBe(true);
	});

	it("Jedes Profil würfelt für sich, auch bei gleich langen IDs", () => {
		const seeds = PROFILES.flatMap((p) =>
			Array.from({ length: 100 }, (_, i) => diceSeed(p, i + 1)),
		);
		expect(new Set(seeds).size).toBe(seeds.length);
		expect(profile("dreimal").id).toHaveLength(profile("nascher").id.length);
		expect(diceSeed(profile("dreimal"), 1)).not.toBe(
			diceSeed(profile("nascher"), 1),
		);
	});

	it("zählt wache Besuche je Stufe und schlafend angetroffene getrennt", () => {
		const life = live(profile("dreimal"), 3);
		const awake = Object.values(life.visits);
		const total = awake.reduce((sum, v) => sum + (v?.visits ?? 0), 0);
		expect(life.visits.egg).toBeUndefined();
		// Rund 43 Tage mit drei Besuchen; fast immer ist Mochipo wach
		expect(total + life.asleepVisits).toBeGreaterThan(115);
		expect(total + life.asleepVisits).toBeLessThan(140);
		expect(life.asleepVisits).toBeLessThan(10);
		// Die Nachteule kommt oft, wenn Mochipo schon schläft (über 100 Leben rund ein Viertel
		// ihrer Besuche; ein einzelnes Leben schwankt, hier etwa 16)
		expect(live(profile("nachteule"), 2).asleepVisits).toBeGreaterThan(10);

		// Ein Besuch dauert Minuten, nicht Sekunden und nicht Viertelstunden
		const busy = awake.reduce((sum, v) => sum + (v?.busyMinutes ?? 0), 0);
		expect(busy / total).toBeGreaterThan(1.5);
		expect(busy / total).toBeLessThan(4);
	});

	it("schreibt ins Log wie ein Spieler: Besuch, Handgriffe im Abstand", () => {
		const school = profile("schulkind");
		let trace: { pet: Pet; log: readonly LogEntry[] } | undefined;
		const life = live(school, 4, (seen) => {
			trace = seen;
		});
		if (!trace) throw new Error("kein Log");
		const { pet: mochi, log } = trace;

		// Das Leben beginnt an einem Montag zur ersten Besuchszeit, in UTC+1
		const local = new Date(mochi.createdAt + HOUR * MS_PER_MINUTE);
		expect(local.getUTCDay()).toBe(1);
		expect(local.getUTCHours() * HOUR + local.getUTCMinutes()).toBe(
			school.weekday[0],
		);
		// Der erste Besuch folgt eine Minute nach dem Erscheinen des Eis
		const arrived = mochi.createdAt + MS_PER_MINUTE;
		expect(log[0]).toEqual({ at: arrived, kind: "visit" });

		// Handgriffe eines Besuchs liegen zehn Sekunden auseinander
		const first = log.slice(0, 8);
		expect(first.slice(1).map((entry) => entry.at - arrived)).toEqual(
			[10, 20, 30, 40, 50, 60, 70].map((seconds) => seconds * 1000),
		);
		const perDay = log.filter((entry) => entry.kind === "visit").length;
		expect(perDay / life.calendarDays).toBeGreaterThan(4.5);
		expect(perDay / life.calendarDays).toBeLessThanOrEqual(5.1);

		// In einem Rutsch nachgerechnet kommt dasselbe heraus
		// bis kurz nach dem Abschied: Er liegt nach dem letzten Besuch
		const end =
			mochi.createdAt +
			(Math.ceil(life.calendarDays * DAY) + 1) * MS_PER_MINUTE;
		const once = simulate(mochi, log, firstSnapshot(mochi, 60), end);
		if (once.kind !== "ok") throw new Error(once.kind);
		expect(tally(once.events)).toEqual({
			adultForm: life.adultForm,
			forms: life.forms,
			bloom: life.bloom,
			mistakes: life.mistakes,
			sick: life.sick,
		});
		expect(once.state.death?.cause ?? null).toBe(life.died);
		expect(once.state.livedMinutes / DAY).toBe(life.livedDays);
	});

	it("wertet die Ereignisse aus: Pflegefehler nach Art, Krankheiten, Formen, Reifeform", () => {
		const at = (kind: string, more: object = {}) =>
			({ minute: 1, kind, ...more }) as SimulationEvent;
		const result = tally([
			at("hatched", { stage: "baby", form: "baby" }),
			at("care-mistake", { mistake: "hunger" }),
			at("care-mistake", { mistake: "light" }),
			at("care-mistake", { mistake: "light" }),
			at("sick"),
			at("recovered"),
			at("sick"),
			at("evolved", { stage: "child", form: "child-gentle" }),
			at("evolved", { stage: "teen", form: "teen-wild" }),
			at("evolved", { stage: "adult", form: "adult-playful" }),
			at("matured", { growth: "bloom" }),
			at("evolved", { stage: "senior", form: "adult-playful" }),
		]);
		expect(result).toEqual({
			adultForm: "adult-playful",
			forms: ["baby", "child-gentle", "teen-wild", "adult-playful"],
			bloom: true,
			mistakes: { hunger: 1, mood: 0, poop: 0, light: 2 },
			sick: 2,
		});
		expect(tally([at("matured", { growth: "other" })]).bloom).toBe(false);
		expect(tally([]).adultForm).toBeNull();
	});
});

/** Ein Leben mit festen Zahlen, für den Bericht. */
const made = (change: Partial<LifeResult>): LifeResult => ({
	profile: "dreimal",
	seed: 1,
	died: "old-age",
	livedDays: 0,
	calendarDays: 0,
	adultForm: null,
	forms: ["baby"],
	byGift: false,
	bloom: false,
	mistakes: { hunger: 0, mood: 0, poop: 0, light: 0 },
	sick: 0,
	visits: {},
	asleepVisits: 0,
	refused: {},
	upbringing: {
		start: 0,
		byDay: {},
		teenEnd: null,
		fullDay: null,
		sources: {
			no: 0,
			praise: 0,
			bedtime: 0,
			trick: 0,
			comfort: 0,
			meal: 0,
			"give-in": 0,
		},
	},
	...change,
});

describe("Bericht", () => {
	it("Median und Zahlen im deutschen Format", () => {
		expect(median([3, 1, 2])).toBe(2);
		expect(median([4, 1, 2, 3])).toBe(2.5);
		expect(median([])).toBeNaN();
		expect(num(2.345, 1)).toBe("2,3");
		expect(num(Number.NaN)).toBe("–");
	});

	it("rechnet jede Spalte aus den Leben des jeweiligen Profils", () => {
		const visited = {
			visits: 0,
			useful: 0,
			empty: 0,
			busyMinutes: 0,
			weightPercent: 0,
			round: 0,
			light: 0,
		};
		const two = [profile("dreimal"), profile("vergesslich")];
		const text = report(
			two,
			[
				made({
					livedDays: 50,
					calendarDays: 50,
					bloom: true,
					adultForm: "adult-playful",
					forms: ["baby", "child-gentle", "teen-wild", "adult-playful"],
					mistakes: { hunger: 1, mood: 0, poop: 0, light: 0 },
					visits: {
						baby: { ...visited, visits: 2, useful: 6, busyMinutes: 3 },
						adult: {
							...visited,
							visits: 8,
							useful: 16,
							empty: 2,
							busyMinutes: 12,
							weightPercent: 1200,
							round: 4,
							light: 1,
						},
					},
					refused: { "play: asleep": 1 },
				}),
				made({
					died: "hunger",
					livedDays: 10.5,
					calendarDays: 12,
					mistakes: { hunger: 4, mood: 2, poop: 1, light: 0 },
					sick: 3,
					visits: {
						baby: {
							...visited,
							visits: 2,
							useful: 2,
							empty: 1,
							busyMinutes: 1,
						},
					},
					asleepVisits: 2,
					refused: { "play: asleep": 2, "praise: dead": 1 },
				}),
				made({
					died: null,
					livedDays: 30,
					calendarDays: 30,
					forms: ["baby", "child-gentle"],
					mistakes: { hunger: 0, mood: 0, poop: 0, light: 2 },
				}),
				made({
					profile: "vergesslich",
					died: "sickness",
					livedDays: 7,
					calendarDays: 9,
					forms: ["baby", "child-lively"],
					mistakes: { hunger: 9, mood: 0, poop: 0, light: 0 },
					sick: 5,
				}),
			],
			3,
			1,
		);
		const rows = text.split("\n");
		for (const row of [
			// Profile
			"| Dreimal am Tag | 7:30, 13:00, 20:00 | 7:30, 13:00, 20:00 | nie | 70 % | 10 % | 80 % | bis voll, höchstens 6 | 4 Treffer | 3× |",
			"| Vergesslich | 7:30, 13:00, 20:00 | 7:30, 13:00, 20:00 | 25 % der Besuche, 10 % der Tage | 70 % | 10 % | 50 % | bis voll, höchstens 6 | 4 Treffer | 3× |",
			// Überblick: Median und Spanne, Kalender, Tod nach Ursache, Fehler, krank, Reifeform
			"| Dreimal am Tag | 30,0 (10,5–50,0) | 30,0 | 1 | 1 | 0 | 1 | 2,0 | 1,0 | 33 % |",
			"| Vergesslich | 7,0 (7,0–7,0) | 9,0 | 0 | 0 | 1 | 0 | 9,0 | 5,0 | 0 % |",
			// Pflegefehler nach Art, Mittel
			"| Dreimal am Tag | 1,7 | 0,7 | 0,3 | 0,7 |",
			"| Vergesslich | 9,0 | 0,0 | 0,0 | 0,0 |",
			// Handgriffe je Besuch und Stufe
			"| Dreimal am Tag | Baby | 4 | 2,0 | 1,0 | 25 % |  |",
			"|  | Kind | 0 | – | – | – |  |",
			"|  | Erwachsen | 8 | 2,0 | 1,5 | 25 % |  |",
			"|  | alle | 12 | 2,0 | 1,3 | 25 % | 14 % |",
			// Formen: Anteil an den Leben des Profils
			"| `baby` | baby | Dreimal am Tag 100 %, Vergesslich 100 % |",
			"| `child-gentle` | child | Dreimal am Tag 67 % |",
			"| `child-lively` | child | Vergesslich 100 % |",
			"| `adult-playful` | adult | Dreimal am Tag 33 % |",
		])
			expect(rows, row).toContain(row);
		expect(text).toContain("`play: asleep` 3×, `praise: dead` 1×.");
		expect(text).toContain("um bis zu 20 Minuten");
	});

	it("zeigt Pause, fehlendes Spielen und fehlendes Streicheln in der Profil-Tabelle", () => {
		const text = report(
			[profile("wochenendpause"), profile("laissez-faire")],
			[],
			0,
			1,
		);
		expect(text).toContain(
			"| Wochenendpause | 6:30, 12:30, 18:00, 21:30 | Pause Fr abends bis So abends | nie |",
		);
		expect(text).toContain("| 70 % | 0 % | 0 % | nie | 0 Treffer | nein |");
	});

	it("enthält jedes Profil und jede erreichte Form", () => {
		const two = PROFILES.slice(0, 2);
		const results = two.map((p) => live(p, 1));
		const text = report(two, results, 1, 1);
		for (const p of two) expect(text).toContain(`| ${p.label} |`);
		for (const life of results) expect(text).toContain(`\`${life.adultForm}\``);
		expect(text).toContain("Regelversion 1 · 1 Startwerte je Profil");
	});

	it("nennt Formen, die kein Bot erreicht, und sonst, dass alle erreicht werden", () => {
		const one = [profile("dreimal")];
		const life = live(profile("dreimal"), 1);
		const text = report(one, [life], 1, 1);
		expect(text).toContain("**Nie erreicht:**");
		// Eine Erwachsenenform, die dieses eine Leben nicht erreicht hat
		const missed = CATALOG.forms.find(
			(form) => form.stage === "adult" && !life.forms.includes(form.id),
		);
		expect(text).toContain(`| \`${missed?.id}\` | adult | **nie erreicht** |`);
		expect(text).toContain(
			`| \`${life.adultForm}\` | adult | Dreimal am Tag 100 % |`,
		);

		const catalog = {
			...CATALOG,
			// Das Ei gehört dazu, zählt aber nicht als Ziel.
			forms: CATALOG.forms.filter(
				(form) => form.id === "egg" || life.forms.includes(form.id),
			),
		};
		// Ein zweites Profil, das nichts erreicht: Es genügt, wenn einer die Form erreicht.
		const idle = { ...profile("dreimal"), id: "idle", label: "Untätig" };
		const all = report(
			[...one, idle],
			[life, { ...life, profile: "idle", forms: [] }],
			1,
			1,
			catalog,
		);
		expect(all).toContain(
			`Alle ${catalog.forms.length - 1} Formen nach dem Ei werden erreicht.`,
		);
		expect(all).not.toContain("nie erreicht");
	});
});
