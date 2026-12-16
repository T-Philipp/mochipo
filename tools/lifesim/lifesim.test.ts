import { describe, expect, it } from "vitest";
import { CATALOG } from "../../src/core/forms";
import { initialState } from "../../src/core/state";
import type { PetState } from "../../src/core/types";
import { MAX_EGG_STROKES, MAX_PLAYS, newMemory, nextAction } from "./bot";
import { live } from "./life";
import { dice, PROFILES, type Profile, type Visit, visits } from "./profiles";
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
	minute: 2 * 24 * 60 + 14 * 60,
	livedMinutes: 2 * 24 * 60 + 14 * 60,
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
/** Alle Handgriffe eines Besuchs, ohne dass sich der Zustand ändert. */
const sequence = (state: PetState, roll = always) => {
	const memory = newMemory();
	const out: string[] = [];
	for (let i = 0; i < 20; i++) {
		const action = nextAction(state, pet, profile("dreimal"), memory, roll);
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

	it("Reihenfolge: Schimpfen, Loben, Medizin, Saubermachen, Füttern, Spielen, Streicheln", () => {
		const steps: [Partial<PetState>, string][] = [
			[{ whining: { since: 5, seenAt: 6, seenFor: 0 } }, "scold"],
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
			expect(first(child(change), profile("dreimal"), roll)?.kind).toBe(kind);
		}
	});

	it("füttert und spielt, solange der Wert nicht voll ist; spielt höchstens ein paar Mal", () => {
		expect(first(child({ fullness: 3 }), profile("dreimal"), never)).toEqual({
			kind: "meal",
		});
		expect(first(child({ fullness: 3 }), profile("snackfan"), always)).toEqual({
			kind: "snack",
		});
		const plays = sequence(child({ mood: 0 }), never);
		expect(plays.filter((kind) => kind === "play")).toHaveLength(MAX_PLAYS);
		expect(first(child({ mood: 0 }), profile("dreimal"), always)).toEqual({
			kind: "play",
			result: "won",
		});
	});

	it("entscheidet über Schimpfen und Loben einmal je Anlass", () => {
		const whining = child({ whining: { since: 5, seenAt: 6, seenFor: 0 } });
		expect(sequence(whining, never)).toEqual(["stroke"]);
		expect(sequence(whining, always)).toEqual(["scold", "stroke"]);
	});

	it("spielt und streichelt nur, wenn das Profil es vorsieht", () => {
		const loner = { ...profile("dreimal"), maxPlays: 0, strokes: false };
		expect(first(child({ mood: 0 }), loner, always)).toBeNull();
		expect(
			first(child({ mood: 0 }), { ...loner, maxPlays: 1 }, always),
		).toEqual({ kind: "play", result: "won" });
		expect(first(child(), { ...loner, strokes: true }, always)).toEqual({
			kind: "stroke",
		});
	});

	it("streichelt einmal und macht zuletzt das Licht aus, wenn Mochipo müde ist", () => {
		expect(sequence(child())).toEqual(["stroke"]);
		// 19 Uhr Ortszeit: Das Kind schläft um 20 Uhr und ist ab 18 Uhr müde
		const evening = child({ minute: 2 * 24 * 60 + 19 * 60 });
		// Der Zustand ändert sich hier nicht, darum käme „light-off“ immer wieder
		expect(sequence(evening).slice(0, 2)).toEqual(["stroke", "light-off"]);
		expect(sequence({ ...evening, lightOn: false })).toEqual(["stroke"]);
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
		for (const [id, form] of [
			["kuschler", "secret-heart"],
			["kuschler-dreimal", "adult-cuddly"],
			["nascher", "adult-gourmand"],
			["streng", "adult-dutiful"],
			["laissez-faire", "adult-rascal"],
		] as const)
			expect(live(profile(id), 1).adultForm, id).toBe(form);
		// Der Mond ist selten: Unter fünf Leben ist er dabei.
		const owls = [1, 2, 3, 4, 5].map((seed) =>
			live(profile("nachteule"), seed),
		);
		expect(owls.map((life) => life.adultForm)).toContain("secret-moon");
	});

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
});

describe("Bericht", () => {
	it("Median und Zahlen im deutschen Format", () => {
		expect(median([3, 1, 2])).toBe(2);
		expect(median([4, 1, 2, 3])).toBe(2.5);
		expect(median([])).toBeNaN();
		expect(num(2.345, 1)).toBe("2,3");
		expect(num(Number.NaN)).toBe("–");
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
		expect(text).toMatch(
			/\| `adult-gourmand` \| adult \| \*\*nie erreicht\*\* \|/,
		);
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
