import { describe, expect, it } from "vitest";
import { type ActionResult, applyAction, isProud } from "./actions";
import { BALANCE, DAY } from "./balance";
import { CATALOG } from "./forms";
import { affectionDays, initialState, strokesIn, tallyOf } from "./state";
import { tick } from "./tick";
import type { CareAction, Catalog, PetState, SimpleCareKind } from "./types";

/** Das Ei erscheint um 12 Uhr mittags Ortszeit (11 Uhr UTC, Abstand 60 Minuten). */
const pet = { createdAt: Date.UTC(2027, 0, 10, 11, 0), seed: 1 };
const NOON = 12 * 60;
/** Uhr-Minute, in der es am ersten Tag am Ort so spät ist. */
const at = (hours: number, minutes = 0) =>
	(hours * 60 + minutes - NOON + DAY) % DAY;

/** Ein waches, gesundes Kind um 14 Uhr mit halb vollen Anzeigen. */
const state = (change: Partial<PetState> = {}): PetState => ({
	...initialState(60, null),
	minute: at(14),
	stage: "child",
	form: "child-lively",
	fullness: 2,
	mood: 2,
	weight: 10,
	...change,
});

const timers = (change: Partial<PetState["timers"]>) => ({
	...initialState(60, null).timers,
	...change,
});

const action = (kind: SimpleCareKind): CareAction => ({ at: 0, kind });
const play = (result: "won" | "lost"): CareAction => ({
	at: 0,
	kind: "play",
	result,
});

const apply = (from: PetState, what: CareAction | SimpleCareKind) =>
	applyAction(from, typeof what === "string" ? action(what) : what, pet);

/** Das Ergebnis einer angenommenen Aktion; schlägt fehl, wenn sie abgelehnt wurde. */
function done(result: ActionResult): PetState {
	if (!result.ok) throw new Error(`abgelehnt: ${result.reason}`);
	return result.state;
}
const reason = (result: ActionResult) =>
	result.ok ? "angenommen" : result.reason;

const ALL: readonly (CareAction | SimpleCareKind)[] = [
	"meal",
	"snack",
	play("won"),
	"clean",
	"medicine",
	"light-off",
	"light-on",
	"praise",
	"scold",
	"stroke",
	"toy",
	"wash",
];

describe("Mahlzeit", () => {
	it("macht satter, schwerer und bringt ein Häufchen auf den Weg", () => {
		const fed = done(apply(state(), "meal"));
		expect(fed).toMatchObject({
			fullness: 3,
			weight: 11,
			digestion: [BALANCE.stages.child.poopAfterMinutes],
		});
		expect(fed.mood).toBe(2);
		expect(fed.style).toMatchObject({ meals: 1, careTotal: 1 });
	});

	it("reiht eine weitere Mahlzeit mit Abstand hinter die ein, die schon unterwegs ist (AE3)", () => {
		const baby = state({ stage: "baby", form: "baby", digestion: [1] });
		const [, later] = done(apply(baby, "meal")).digestion;
		const [from, to] = BALANCE.poopSpacingMinutes;
		expect(later).toBeGreaterThanOrEqual(1 + (from ?? 0));
		expect(later).toBeLessThanOrEqual(1 + (to ?? 0));
		// Eine dritte kommt noch einmal später
		const twice = done(apply(done(apply(baby, "meal")), "meal")).digestion;
		expect(twice).toHaveLength(3);
		expect(twice[2]).toBeGreaterThan(twice[1] ?? 0);
	});

	it("wird bei voller Sattheit abgelehnt", () => {
		const full = state({ fullness: 4 });
		expect(reason(apply(full, "meal"))).toBe("full");
	});

	it("wird nicht angenommen, solange Mochipo krank ist – auch nicht kritisch krank", () => {
		const sick = state({ illness: { dosesLeft: 1 }, health: "sick" });
		expect(reason(apply(sick, "meal"))).toBe("sick");
		const worse = state({
			illness: { dosesLeft: 1 },
			health: "critical",
			timers: timers({ sickMinutes: 900 }),
		});
		expect(reason(apply(worse, "meal"))).toBe("sick");
		expect(reason(apply(worse, "snack"))).toBe("sick");
		expect(reason(apply(worse, play("won")))).toBe("sick");
	});

	it("macht nicht stolz und ist keine Zuwendung", () => {
		const fed = done(apply(state(), "meal"));
		expect(fed.proudUntil).toBeNull();
		expect(affectionDays(fed)).toBe(0);
	});

	it("beendet den Hunger: Zähler zurück, kritischer Zustand vorbei", () => {
		const starving = state({
			fullness: 0,
			health: "critical",
			timers: timers({ hungryMinutes: 800, criticalMinutes: 80 }),
		});
		const fed = done(apply(starving, "meal"));
		expect(fed.health).toBe("healthy");
		expect(fed.timers).toMatchObject({ hungryMinutes: 0, criticalMinutes: 0 });
	});
});

describe("Snack", () => {
	it("hebt die Laune, macht satt und dick", () => {
		const snacked = done(apply(state(), "snack"));
		expect(snacked).toMatchObject({ mood: 3, weight: 12, fullness: 3 });
		expect(snacked.digestion).toEqual([]);
		expect(snacked.style).toMatchObject({ snacks: 1, careTotal: 1 });
	});

	it("wird auch bei voller Sattheit und voller Laune genommen", () => {
		const happy = state({ fullness: 4, mood: 4 });
		expect(done(apply(happy, "snack"))).toMatchObject({
			fullness: 4,
			mood: 4,
			weight: 12,
		});
	});

	it("bringt kein Häufchen auf den Weg und macht nicht stolz", () => {
		const snacked = done(apply(state(), "snack"));
		expect(snacked).toMatchObject({ digestion: [], proudUntil: null });
	});

	it("merkt sich die Snacks der letzten 24 Stunden", () => {
		const earlier = state({
			minute: 2000,
			recentSnacks: [100, 2000 - DAY, 2000 - DAY + 1, 1990],
		});
		expect(done(apply(earlier, "snack")).recentSnacks).toEqual([
			2000 - DAY + 1,
			1990,
			2000,
		]);
	});

	it("wird nicht angenommen, solange Mochipo krank ist", () => {
		const sick = state({ illness: { dosesLeft: 2 }, health: "sick" });
		expect(reason(apply(sick, "snack"))).toBe("sick");
	});
});

describe("Spielen", () => {
	it("hebt nach einem Sieg die Laune deutlich, macht leichter und stolz", () => {
		const played = done(apply(state(), play("won")));
		expect(played).toMatchObject({ mood: 4, weight: 9 });
		expect(played.proudUntil).toBe(at(14) + BALANCE.discipline.proudMinutes);
		expect(played.style).toMatchObject({ plays: 1, careTotal: 1 });
	});

	it("hebt nach einer Niederlage die Laune ein wenig, ohne stolzen Moment", () => {
		const played = done(apply(state(), play("lost")));
		expect(played).toMatchObject({ mood: 3, weight: 9, proudUntil: null });
		expect(played.style.plays).toBe(1);
	});

	it("zählt als Zuwendung, gewonnen wie verloren", () => {
		expect(affectionDays(done(apply(state(), play("lost"))))).toBe(1);
		expect(affectionDays(done(apply(state(), play("won"))))).toBe(1);
	});

	it("lässt nach einer Niederlage einen laufenden stolzen Moment bestehen", () => {
		const proud = state({ proudUntil: at(14) + 4 });
		expect(done(apply(proud, play("lost"))).proudUntil).toBe(at(14) + 4);
	});

	it("geht nicht, solange Mochipo krank ist", () => {
		const sick = state({ illness: { dosesLeft: 1 }, health: "sick" });
		expect(reason(apply(sick, play("won")))).toBe("sick");
	});

	it("lässt das Gewicht nicht unter die Untergrenze fallen", () => {
		const light = state({ weight: BALANCE.minWeight });
		expect(done(apply(light, play("won"))).weight).toBe(BALANCE.minWeight);
	});
});

describe("Ballspielen", () => {
	const toy = (from: PetState, times: number) => {
		let current = from;
		for (let i = 0; i < times; i++) current = done(apply(current, "toy"));
		return current;
	};

	it("hebt die Laune ein wenig mit jedem Treffer: vier Treffer sind ein Punkt (AH)", () => {
		const three = toy(state(), 3);
		expect(three).toMatchObject({ mood: 2, toyHits: 3, weight: 10 });
		const four = toy(state(), 4);
		expect(four).toMatchObject({ mood: 3, toyHits: 0 });
		expect(toy(state(), 8).mood).toBe(4);
		expect(BALANCE.care.toy.mood).toBeLessThan(BALANCE.care.playWon.mood);
	});

	it("zählt als Zuwendung, aber nicht als Spiel; als Pflege nur der volle Punkt", () => {
		const one = toy(state(), 1);
		expect(affectionDays(one)).toBe(1);
		expect(one.style).toMatchObject({ plays: 0, careTotal: 0 });
		expect(toy(state(), 4).style).toMatchObject({ plays: 0, careTotal: 1 });
		expect(one.proudUntil).toBeNull();
	});

	it("geht ohne Wartezeit, auch bei voller Laune", () => {
		const full = toy(state({ mood: 4 }), 4);
		expect(full).toMatchObject({ mood: 4, toyHits: 0 });
	});

	it("geht nicht, solange Mochipo krank ist", () => {
		const sick = state({ illness: { dosesLeft: 1 }, health: "sick" });
		expect(reason(apply(sick, "toy"))).toBe("sick");
	});

	it("Ballspielen eines Helfers zählt nicht mit", () => {
		const result = applyAction(
			state(),
			{ at: 0, kind: "toy", helper: true },
			pet,
		);
		expect(result.ok && result.state.toyHits).toBe(0);
	});
});

describe("Flecken und Waschen (M2.15 f, AE2)", () => {
	const many = (
		from: PetState,
		what: SimpleCareKind | CareAction,
		times: number,
	) => {
		let current = from;
		for (let i = 0; i < times; i++) {
			const result = apply(current, what);
			current = result.ok ? result.state : current;
		}
		return current;
	};

	it("Spielen, Ballwerfen und Naschen machen manchmal einen Fleck, höchstens drei", () => {
		const played = many(state({ mood: 0 }), play("won"), 40);
		expect(played.spots).toBeGreaterThan(0);
		expect(played.spots).toBeLessThanOrEqual(BALANCE.dirt.maxSpots);
		expect(played.dirtRolls).toBe(40);
		expect(many(state(), "toy", 100).spots).toBeGreaterThan(0);
		expect(many(state({ fullness: 0 }), "snack", 30).spots).toBeGreaterThan(0);
		// Essen und Streicheln machen nicht schmutzig
		expect(many(state({ fullness: 0 }), "meal", 3).dirtRolls).toBe(0);
	});

	it("wäscht einen Fleck nach dem anderen ab, ohne Flecken wird es abgelehnt", () => {
		const dirty = state({ spots: 2 });
		const once = done(apply(dirty, "wash"));
		expect(once.spots).toBe(1);
		expect(done(apply(once, "wash")).spots).toBe(0);
		expect(reason(apply(state({ spots: 0 }), "wash"))).toBe("nothing-to-wash");
		expect(once.style.careTotal).toBe(1);
	});

	it("ist dasselbe Ergebnis bei denselben Würfen", () => {
		const a = many(state({ mood: 0 }), play("won"), 20);
		const b = many(state({ mood: 0 }), play("won"), 20);
		expect(a.spots).toBe(b.spots);
	});
});

describe("Saubermachen", () => {
	it("entfernt alle Häufchen und setzt den Zähler zurück", () => {
		const dirty = state({ poops: 3, timers: timers({ dirtyMinutes: 200 }) });
		const clean = done(apply(dirty, "clean"));
		expect(clean.poops).toBe(0);
		expect(clean.timers.dirtyMinutes).toBe(0);
		expect(clean.style.careTotal).toBe(1);
	});

	it("wird abgelehnt, wenn nichts da ist", () => {
		expect(reason(apply(state(), "clean"))).toBe("nothing-to-clean");
	});

	it("lässt Mahlzeiten, die noch unterwegs sind, in Ruhe", () => {
		const dirty = state({ poops: 1, digestion: [20] });
		expect(done(apply(dirty, "clean")).digestion).toEqual([20]);
	});
});

describe("Medizin", () => {
	it("wird nur bei Krankheit angenommen", () => {
		expect(reason(apply(state(), "medicine"))).toBe("not-sick");
	});

	it("heilt eine leichte Krankheit mit einer Dosis", () => {
		const sick = state({
			illness: { dosesLeft: 1 },
			health: "sick",
			timers: timers({ sickMinutes: 300 }),
		});
		const cured = done(apply(sick, "medicine"));
		expect(cured).toMatchObject({ illness: null, health: "healthy" });
		expect(cured.timers.sickMinutes).toBe(0);
	});

	it("braucht bei einer schweren Krankheit zwei Dosen", () => {
		const sick = state({
			illness: { dosesLeft: 2 },
			health: "sick",
			timers: timers({ sickMinutes: 300 }),
		});
		const better = done(apply(sick, "medicine"));
		expect(better).toMatchObject({ illness: { dosesLeft: 1 }, health: "sick" });
		expect(better.timers.sickMinutes).toBe(300);
		expect(done(apply(better, "medicine")).health).toBe("healthy");
	});

	it("holt aus dem kritischen Zustand, wenn die Krankheit die Ursache war", () => {
		const critical = state({
			illness: { dosesLeft: 1 },
			health: "critical",
			timers: timers({ sickMinutes: 900, criticalMinutes: 180 }),
		});
		const cured = done(apply(critical, "medicine"));
		expect(cured.health).toBe("healthy");
		expect(cured.timers.criticalMinutes).toBe(0);
	});

	it("heilt den Hunger nicht mit", () => {
		const both = state({
			fullness: 0,
			illness: { dosesLeft: 1 },
			health: "critical",
			timers: timers({
				sickMinutes: 900,
				hungryMinutes: 900,
				criticalMinutes: 180,
			}),
		});
		const cured = done(apply(both, "medicine"));
		expect(cured).toMatchObject({ illness: null, health: "critical" });
		expect(cured.timers.criticalMinutes).toBe(180);
		expect(done(apply(cured, "meal")).health).toBe("healthy");
	});

	it("macht stolz und zählt als Pflege", () => {
		const sick = state({ illness: { dosesLeft: 1 }, health: "sick" });
		const cured = done(apply(sick, "medicine"));
		expect(cured.proudUntil).toBe(at(14) + BALANCE.discipline.proudMinutes);
		expect(cured.style.careTotal).toBe(1);
	});
});

describe("Licht", () => {
	it("lässt sich tagsüber nicht ausmachen", () => {
		expect(reason(apply(state(), "light-off"))).toBe("not-tired");
		// Das Kind schläft ab 20 Uhr, müde ist es ab 17 Uhr.
		expect(reason(apply(state({ minute: at(16, 59) }), "light-off"))).toBe(
			"not-tired",
		);
	});

	it("lässt sich ausmachen, sobald Mochipo müde ist", () => {
		const tired = state({ minute: at(18) });
		expect(done(apply(tired, "light-off"))).toMatchObject({
			lightOn: false,
			asleep: false,
		});
	});

	it("lässt sich ausmachen, während Mochipo schläft", () => {
		const night = state({
			minute: at(23),
			asleep: true,
			timers: timers({ lightOnAsleepMinutes: 45 }),
		});
		const dark = done(apply(night, "light-off"));
		expect(dark.lightOn).toBe(false);
		expect(dark.timers.lightOnAsleepMinutes).toBe(0);
	});

	it("lässt sich jederzeit wieder anmachen, auch nachts", () => {
		const dark = state({ minute: at(23), asleep: true, lightOn: false });
		expect(done(apply(dark, "light-on")).lightOn).toBe(true);
		expect(done(apply(state({ lightOn: false }), "light-on")).lightOn).toBe(
			true,
		);
	});

	it("lässt sich in der Schlafzeit ausmachen, auch wenn Mochipo noch nicht als schlafend gilt", () => {
		// In der Minute nach einer Zeitumstellung: Es ist schon Nacht, der Takt war noch nicht da.
		const jumped = state({ minute: at(19), utcOffsetMinutes: 180 });
		expect(done(apply(jumped, "light-off")).lightOn).toBe(false);
	});

	it("meldet, wenn sich nichts ändern würde", () => {
		expect(reason(apply(state(), "light-on"))).toBe("no-change");
		const dark = state({ minute: at(19), lightOn: false });
		expect(reason(apply(dark, "light-off"))).toBe("no-change");
	});

	it("zählt nicht zum Spielstil", () => {
		const dark = done(apply(state({ minute: at(19) }), "light-off"));
		expect(dark.style).toEqual(initialState(60, null).style);
	});
});

describe("Loben", () => {
	it("erzieht im stolzen Moment, und nur einmal", () => {
		const proud = state({ proudUntil: at(14) + 5, discipline: 50 });
		const praised = done(apply(proud, "praise"));
		expect(praised).toMatchObject({ discipline: 75, proudUntil: null });
		expect(affectionDays(praised)).toBe(1);
		expect(done(apply(praised, "praise")).discipline).toBe(75);
	});

	it("zählt bis zur letzten Minute des stolzen Moments, danach nicht mehr", () => {
		const last = state({ proudUntil: at(14) + 1, discipline: 0 });
		expect(done(apply(last, "praise")).discipline).toBe(25);
		const late = state({ proudUntil: at(14), discipline: 0 });
		expect(done(apply(late, "praise")).discipline).toBe(0);
	});

	it("gilt nach einem Sieg genau so viele Minuten, wie die Zahl sagt", () => {
		const won = done(apply(state({ discipline: 0 }), play("won")));
		const minutes = BALANCE.discipline.proudMinutes;
		const at9 = { ...won, minute: won.minute + minutes - 1 };
		expect(done(apply(at9, "praise")).discipline).toBe(25);
		const at10 = { ...won, minute: won.minute + minutes };
		expect(done(apply(at10, "praise")).discipline).toBe(0);
	});

	it("beendet das Quengeln nicht, auch nicht im stolzen Moment", () => {
		const both = state({
			proudUntil: at(15),
			whining: { since: 0, seenAt: null, seenFor: 0 },
		});
		expect(done(apply(both, "praise")).whining).not.toBeNull();
	});

	it("ist sonst wirkungslos, aber ohne Abzug", () => {
		const calm = state({ discipline: 50 });
		expect(done(apply(calm, "praise")).discipline).toBe(50);
	});

	it("zählt als Zuwendung, auch ohne stolzen Moment", () => {
		expect(affectionDays(done(apply(state(), "praise")))).toBe(1);
	});

	it("geht nicht über 100 Prozent", () => {
		const proud = state({ proudUntil: at(15), discipline: 90 });
		expect(done(apply(proud, "praise")).discipline).toBe(100);
	});
});

describe("Schimpfen", () => {
	it("erzieht, wenn Mochipo grundlos quengelt, und beendet das Quengeln", () => {
		const whining = state({
			whining: { since: at(13), seenAt: at(14), seenFor: 0 },
			discipline: 25,
		});
		expect(done(apply(whining, "scold"))).toMatchObject({
			discipline: 50,
			whining: null,
		});
	});

	it("kostet Erziehung, wenn es keinen Grund gibt", () => {
		expect(done(apply(state({ discipline: 50 }), "scold")).discipline).toBe(40);
	});

	it("nimmt für grundloses Schimpfen seine eigene Zahl und lässt den stolzen Moment stehen", () => {
		const numbers = {
			...BALANCE,
			discipline: { ...BALANCE.discipline, wrongScold: -15 },
			whining: { ...BALANCE.whining, ignored: -40 },
		};
		const proud = state({ discipline: 50, proudUntil: at(15) });
		const scolded = applyAction(
			proud,
			action("scold"),
			pet,
			undefined,
			numbers,
		);
		expect(done(scolded)).toMatchObject({ discipline: 35, proudUntil: at(15) });
	});

	it("fällt nicht unter null", () => {
		expect(done(apply(state({ discipline: 5 }), "scold")).discipline).toBe(0);
	});

	it("ist keine Zuwendung, auch wenn es berechtigt ist", () => {
		expect(affectionDays(done(apply(state(), "scold")))).toBe(0);
		const whining = state({ whining: { since: 0, seenAt: null, seenFor: 0 } });
		expect(affectionDays(done(apply(whining, "scold")))).toBe(0);
	});

	it("lässt die Fristen für Traurigkeit und Schmutz weiterlaufen", () => {
		const neglected = state({
			mood: 0,
			poops: 2,
			timers: timers({ sadMinutes: 170, dirtyMinutes: 200 }),
		});
		expect(done(apply(neglected, "scold")).timers).toMatchObject({
			sadMinutes: 170,
			dirtyMinutes: 200,
		});
		expect(done(apply(neglected, "praise")).timers).toMatchObject({
			sadMinutes: 170,
			dirtyMinutes: 200,
		});
		expect(done(apply(neglected, "meal")).timers).toMatchObject({
			sadMinutes: 170,
			dirtyMinutes: 200,
		});
	});
});

describe("Streicheln", () => {
	it("hebt die Laune und zählt für den Spielstil", () => {
		const stroked = done(apply(state(), "stroke"));
		expect(stroked).toMatchObject({ mood: 3, lastStrokeAt: at(14) });
		expect(stroked.style).toMatchObject({ strokes: 1, careTotal: 1 });
	});

	it("hebt die Laune höchstens einmal pro Stunde", () => {
		const first = done(apply(state(), "stroke"));
		const soon = done(apply({ ...first, minute: at(14, 59) }, "stroke"));
		expect(soon.mood).toBe(3);
		expect(soon.style).toMatchObject({ strokes: 1, careTotal: 1 });
		expect(soon.lastStrokeAt).toBe(at(14));
		const later = done(apply({ ...first, minute: at(15) }, "stroke"));
		expect(later.mood).toBe(4);
		expect(later.style).toMatchObject({ strokes: 2, careTotal: 2 });
	});

	it("zählt das gezählte Streicheln je Stufe mit, höchstens einmal pro Stunde", () => {
		const first = done(apply(state(), "stroke"));
		expect(tallyOf(first, "child").strokes).toBe(1);
		const soon = done(apply({ ...first, minute: at(14, 59) }, "stroke"));
		expect(tallyOf(soon, "child").strokes).toBe(1);
		const teen = done(
			apply(
				{ ...soon, minute: at(15), stage: "teen", form: "teen-round" },
				"stroke",
			),
		);
		expect(tallyOf(teen, "child").strokes).toBe(1);
		expect(tallyOf(teen, "teen").strokes).toBe(1);
		expect(strokesIn(teen)).toBe(2);
	});

	it("Streicheln eines Helfers zählt nicht mit", () => {
		const result = applyAction(
			state(),
			{ at: 0, kind: "stroke", helper: true },
			pet,
		);
		expect(result.ok && strokesIn(result.state)).toBe(0);
	});

	it("zählt auch in der Stunde nach dem Bonus als Zuwendung", () => {
		// 23:30 Uhr mit Bonus, 0:10 Uhr ohne: ein neuer Tag mit Zuwendung.
		const late = done(apply(state({ minute: at(23, 30) }), "stroke"));
		const early = done(apply({ ...late, minute: at(23, 30) + 40 }, "stroke"));
		expect(early.style.strokes).toBe(1);
		expect(affectionDays(early)).toBe(2);
	});

	it("zählt immer als Zuwendung und geht auch bei Krankheit", () => {
		const sick = state({ illness: { dosesLeft: 1 }, health: "sick" });
		expect(affectionDays(done(apply(sick, "stroke")))).toBe(1);
	});

	it("beendet die Traurigkeit: Zähler zurück", () => {
		const sad = state({ mood: 0, timers: timers({ sadMinutes: 170 }) });
		expect(done(apply(sad, "stroke")).timers.sadMinutes).toBe(0);
	});
});

describe("Zuwendung", () => {
	it("zählt je Kalendertag am Ort nur einmal", () => {
		const first = done(apply(state({ minute: at(13) }), "stroke"));
		const noon = done(apply({ ...first, minute: at(15) }, play("won")));
		const night = done(apply({ ...noon, minute: at(23, 59) }, "praise"));
		expect(affectionDays(night)).toBe(1);
		const nextDay = done(apply({ ...night, minute: at(23, 59) + 1 }, "praise"));
		expect(affectionDays(nextDay)).toBe(2);
	});

	it("wird in der Stufe gezählt, in der der Tag begann", () => {
		const child = done(apply(state(), "stroke"));
		const teen = done(
			apply({ ...child, stage: "teen", form: "teen-round" }, "praise"),
		);
		expect(tallyOf(teen, "child").affectionDays).toBe(1);
		expect(tallyOf(teen, "teen").affectionDays).toBe(0);
		const tomorrow = done(apply({ ...teen, minute: at(14) + DAY }, "praise"));
		expect(tallyOf(tomorrow, "teen").affectionDays).toBe(1);
		expect(tallyOf(tomorrow, "child").careMistakes).toBe(0);
	});

	it("zählt einen Tag nicht doppelt, wenn die Uhr am Ort zurückspringt", () => {
		// 21 Uhr, dann Reise nach Osten (1 Uhr am Folgetag), dann zurück (22:10 Uhr).
		const home = done(apply(state({ minute: at(21) }), "praise"));
		const east = done(
			apply({ ...home, minute: at(21, 5), utcOffsetMinutes: 240 }, "praise"),
		);
		expect(affectionDays(east)).toBe(2);
		const back = done(
			apply({ ...east, minute: at(22, 10), utcOffsetMinutes: 60 }, "praise"),
		);
		expect(affectionDays(back)).toBe(2);
		const midnight = done(apply({ ...back, minute: at(23, 59) + 1 }, "praise"));
		expect(affectionDays(midnight)).toBe(2);
		const dayAfter = done(
			apply({ ...midnight, minute: at(23, 59) + 1 + DAY }, "praise"),
		);
		expect(affectionDays(dayAfter)).toBe(3);
	});

	it("richtet den Tag nach dem Ort, nicht nach UTC", () => {
		// 23:30 Uhr am Ort und 0:30 Uhr am nächsten Tag liegen in UTC am selben Tag.
		const late = done(apply(state({ minute: at(23, 30) }), "praise"));
		const early = done(apply({ ...late, minute: at(23, 30) + 60 }, "praise"));
		expect(affectionDays(early)).toBe(2);
	});
});

describe("Spielstil", () => {
	it("zählt Pflege am Abend getrennt", () => {
		const day = done(apply(state({ minute: at(17, 59) }), "snack"));
		expect(day.style).toMatchObject({ careTotal: 1, careEvening: 0 });
		const evening = done(apply({ ...day, minute: at(18) }, "snack"));
		expect(evening.style).toMatchObject({ careTotal: 2, careEvening: 1 });
	});

	it("zählt Loben und Schimpfen nicht mit", () => {
		const taught = done(apply(done(apply(state(), "praise")), "scold"));
		expect(taught.style).toEqual(initialState(60, null).style);
	});
});

describe("Dem Ei beim Schlüpfen helfen", () => {
	const egg = () => initialState(60, null);

	it("verkürzt mit jedem Antippen die Wartezeit um eine Minute", () => {
		const helped = done(apply(done(apply(egg(), "stroke")), "stroke"));
		expect(helped.stageCredit).toBe(2);
		expect(helped.stage).toBe("egg");
	});

	it("lässt sonst alles, wie es ist: kein Spielstil, keine Zuwendung, keine Laune", () => {
		const helped = done(apply(egg(), "stroke"));
		expect(helped).toEqual({ ...egg(), stageCredit: 1 });
	});

	it("lässt das Ei schlüpfen, sobald Antippen und vergangene Zeit zusammen zehn Minuten ergeben", () => {
		// Die nächste Minute zählt mit: Nach neunmal Antippen fehlt nur noch sie.
		let current = egg();
		for (let i = 0; i < 8; i++) current = done(apply(current, "stroke"));
		expect(tick(current, pet).stage).toBe("egg");
		current = done(apply(current, "stroke"));
		expect(tick(current, pet)).toMatchObject({
			stage: "baby",
			form: "baby",
			stageCredit: 0,
			stageEnteredAt: 1,
		});
	});

	it("lässt das Ei mit dem zehnten Antippen sofort schlüpfen", () => {
		let current = egg();
		for (let i = 0; i < 9; i++) current = done(apply(current, "stroke"));
		expect(current.stage).toBe("egg");
		current = done(apply(current, "stroke"));
		expect(current).toMatchObject({
			stage: "baby",
			form: "baby",
			stageCredit: 0,
			stageEnteredAt: 0,
			minute: 0,
		});
	});

	it("zählt zusammen mit der Zeit, die schon vergangen ist", () => {
		let current = egg();
		for (let i = 0; i < 4; i++) current = tick(current, pet);
		for (let i = 0; i < 5; i++) current = done(apply(current, "stroke"));
		expect(current.stage).toBe("egg");
		expect(done(apply(current, "stroke")).stage).toBe("baby");
	});

	it("trägt überschüssige Hilfe nicht in die nächste Stufe", () => {
		const catalog: Catalog = {
			...CATALOG,
			stages: CATALOG.stages.map((stage) =>
				stage.id === "egg" ? { ...stage, help: { stroke: 500 } } : stage,
			),
		};
		const hatched = applyAction(egg(), action("stroke"), pet, catalog);
		expect(done(hatched)).toMatchObject({ stage: "baby", stageCredit: 0 });
	});

	it("lässt ein nachts schlüpfendes Baby sofort im Dunkeln schlafen", () => {
		// 2 Uhr nachts am Ort.
		let current = { ...egg(), minute: at(2) };
		for (let i = 0; i < 10; i++) current = done(apply(current, "stroke"));
		expect(current).toMatchObject({
			stage: "baby",
			asleep: true,
			lightOn: false,
		});
	});

	it("geht nicht im Urlaubs-Modus und nicht nach dem Tod", () => {
		expect(reason(apply({ ...egg(), vacation: { since: 0 } }, "stroke"))).toBe(
			"paused",
		);
		expect(
			reason(
				apply({ ...egg(), death: { cause: "old-age", minute: 0 } }, "stroke"),
			),
		).toBe("dead");
	});

	it("verkürzt auch eine Stufe, deren Dauer von der Pflege abhängt", () => {
		const catalog: Catalog = {
			...CATALOG,
			stages: CATALOG.stages.map((stage) =>
				stage.id === "adult" ? { ...stage, help: { stroke: 60 } } : stage,
			),
		};
		// Erwachsen seit 30 Tagen minus einer Stunde: Eine Stunde Hilfe fehlt noch.
		const adult = state({
			stage: "adult",
			form: "adult-cuddly",
			stageEnteredAt: 0,
			livedMinutes: 30 * DAY - 60,
		});
		expect(tick(adult, pet, catalog).stage).toBe("adult");
		const helped = applyAction(adult, action("stroke"), pet, catalog);
		expect(done(helped).stageCredit).toBe(60);
		expect(tick(done(helped), pet, catalog).stage).toBe("senior");
	});

	it("ist nach dem Schlüpfen wieder gewöhnliches Streicheln", () => {
		const baby = state({ stage: "baby", form: "baby" });
		expect(done(apply(baby, "stroke")).stageCredit).toBe(0);
	});

	it("richtet sich nach dem Katalog: Andere Handgriffe, andere Stufen", () => {
		const catalog: Catalog = {
			...CATALOG,
			stages: CATALOG.stages.map((stage) =>
				stage.id === "egg"
					? { ...stage, help: { clean: 3 } }
					: stage.id === "child"
						? { ...stage, help: { meal: 30 } }
						: stage,
			),
		};
		const run = (from: PetState, kind: SimpleCareKind) =>
			applyAction(from, action(kind), pet, catalog);
		expect(done(run(egg(), "clean")).stageCredit).toBe(3);
		expect(reason(run(egg(), "stroke"))).toBe("unhatched");
		// Eine Stufe mit Bedürfnissen: Die Aktion wirkt wie immer und hilft zusätzlich.
		expect(done(run(state(), "meal"))).toMatchObject({
			fullness: 3,
			stageCredit: 30,
		});
		expect(reason(run(state({ fullness: 4 }), "meal"))).toBe("full");
	});
});

describe("Stolzer Moment", () => {
	it("läuft bis einschließlich seiner letzten Minute", () => {
		expect(isProud({ minute: 10, proudUntil: null })).toBe(false);
		expect(isProud({ minute: 9, proudUntil: 10 })).toBe(true);
		expect(isProud({ minute: 10, proudUntil: 10 })).toBe(false);
	});
});

describe("Ablehnung", () => {
	it("lässt den Zustand unberührt", () => {
		const full = state({ fullness: 4 });
		const copy = structuredClone(full);
		expect(apply(full, "meal")).toEqual({ ok: false, reason: "full" });
		expect(full).toEqual(copy);
	});

	it("gilt im Schlaf für alles außer dem Licht und dem Saubermachen", () => {
		const asleep = state({ minute: at(23), asleep: true, poops: 1 });
		for (const what of ALL) {
			const kind = typeof what === "string" ? what : what.kind;
			if (kind === "light-off" || kind === "clean")
				expect(apply(asleep, what).ok, kind).toBe(true);
			else if (kind === "light-on")
				expect(reason(apply(asleep, what))).toBe("no-change");
			else expect(reason(apply(asleep, what)), kind).toBe("asleep");
		}
	});

	it("macht im Schlaf sauber, ohne zu wecken (W4)", () => {
		const asleep = state({ minute: at(23), asleep: true, poops: 2 });
		const result = apply(asleep, "clean");
		if (!result.ok) throw new Error(result.reason);
		expect(result.state.poops).toBe(0);
		expect(result.state.asleep).toBe(true);
		expect(result.state.lightOn).toBe(asleep.lightOn);
		expect(reason(apply(state({ asleep: true, poops: 0 }), "clean"))).toBe(
			"nothing-to-clean",
		);
	});

	it("gilt nicht für eine Stufe, in der nur die Laune abbaut", () => {
		const catalog: Catalog = {
			...CATALOG,
			stages: CATALOG.stages.map((stage) =>
				stage.id === "child" ? { ...stage, fullnessEveryMinutes: null } : stage,
			),
		};
		expect(applyAction(state(), action("stroke"), pet, catalog).ok).toBe(true);
	});

	it("gilt für alles außer der Hilfe beim Schlüpfen, solange Mochipo im Ei ist", () => {
		for (const what of ALL) {
			const kind = typeof what === "string" ? what : what.kind;
			if (kind === "stroke")
				expect(apply(initialState(60, null), what).ok).toBe(true);
			else
				expect(reason(apply(initialState(60, null), what)), kind).toBe(
					"unhatched",
				);
		}
	});

	it("gilt für alles im Urlaubs-Modus und nach dem Tod", () => {
		const paused = state({ vacation: { since: 0 } });
		const gone = state({
			health: "dead",
			death: { cause: "hunger", minute: 0 },
		});
		for (const what of ALL) {
			expect(reason(apply(paused, what))).toBe("paused");
			expect(reason(apply(gone, what))).toBe("dead");
		}
	});

	it("überspringt eine Aktion, die diese Version nicht kennt", () => {
		const odd = { at: 0, kind: "tickle" } as unknown as CareAction;
		expect(reason(applyAction(state(), odd, pet))).toBe("unknown");
	});
});

describe("Jede angenommene Aktion", () => {
	it("verändert den alten Zustand nicht und lässt die Uhr stehen", () => {
		const ready = state({
			minute: at(19),
			poops: 2,
			spots: 1,
			illness: null,
			whining: { since: 0, seenAt: null, seenFor: 0 },
			proudUntil: at(20),
		});
		const sick = {
			...ready,
			illness: { dosesLeft: 2 },
			health: "sick" as const,
		};
		for (const what of ALL) {
			const from = what === "medicine" ? sick : ready;
			const copy = structuredClone(from);
			const result = apply(from, what);
			const kind = typeof what === "string" ? what : what.kind;
			if (kind === "light-on") continue;
			const next = done(result);
			expect(from, kind).toEqual(copy);
			expect(next.minute, kind).toBe(from.minute);
			expect(next.livedMinutes, kind).toBe(from.livedMinutes);
		}
	});

	it("fragt Katalog und Zahlen, die man hereingibt – überall", () => {
		// Eine erfundene Stufe ohne Abbau der Sattheit, die mittags schläft.
		const catalog: Catalog = {
			...CATALOG,
			stages: [
				...CATALOG.stages,
				{
					...BALANCE.stages.senior,
					id: "sprite",
					next: null,
					keepsForm: false,
					fullnessEveryMinutes: null,
					poopAfterMinutes: 7,
					sleep: { from: 15 * 60, to: 16 * 60 },
				},
			],
			forms: [
				...CATALOG.forms,
				{ id: "sprite", stage: "sprite", fallback: true },
			],
		};
		const numbers = {
			...BALANCE,
			sleep: {
				...BALANCE.sleep,
				tiredBeforeMinutes: 30,
				bedtimeBeforeMinutes: 30,
			},
			traits: { ...BALANCE.traits, eveningFrom: 13 * 60 },
			critical: { ...BALANCE.critical, afterSickMinutes: 5 },
			discipline: { ...BALANCE.discipline, right: 40, proudMinutes: 3 },
		};
		const sprite = state({ stage: "sprite", form: "sprite" });
		const run = (from: PetState, what: CareAction | SimpleCareKind) =>
			applyAction(
				from,
				typeof what === "string" ? action(what) : what,
				pet,
				catalog,
				numbers,
			);
		// Stufe aus dem Katalog: nimmt Pflege an (die Laune baut ab), eigene Verdauung
		expect(done(run(sprite, "meal")).digestion).toEqual([7]);
		// Zubettgehzeit: 30 Minuten vor 15 Uhr
		expect(reason(run({ ...sprite, minute: at(14, 29) }, "light-off"))).toBe(
			"not-tired",
		);
		expect(run({ ...sprite, minute: at(14, 30) }, "light-off").ok).toBe(true);
		// Abend ab 13 Uhr
		expect(done(run(sprite, "snack")).style.careEvening).toBe(1);
		// Kritisch schon nach fünf Minuten Krankheit; zwei Dosen
		const ill = {
			...sprite,
			illness: { dosesLeft: 2 },
			timers: timers({ sickMinutes: 5 }),
		};
		expect(done(run(ill, "medicine")).health).toBe("critical");
		// Erziehung und stolzer Moment
		const won = done(run(sprite, play("won")));
		expect(won.proudUntil).toBe(at(14) + 3);
		expect(done(run(won, "praise")).discipline).toBe(40);
	});

	it("richtet sich nach den Zahlen, die man hereingibt", () => {
		const rich = {
			...BALANCE,
			care: { ...BALANCE.care, meal: { fullness: 2, weight: 5 } },
		};
		const fed = applyAction(state(), action("meal"), pet, undefined, rich);
		expect(done(fed)).toMatchObject({ fullness: 4, weight: 15 });
	});
});

describe("Pflege durch einen Helfer", () => {
	const helped = (from: PetState, what: CareAction) =>
		applyAction(from, { ...what, helper: true }, pet);

	it("wirkt auf die Werte wie die Pflege des Spielers", () => {
		const fed = done(helped(state(), action("meal")));
		const own = done(apply(state(), "meal"));
		expect(fed).toMatchObject({
			fullness: own.fullness,
			weight: own.weight,
			digestion: own.digestion,
		});
		expect(done(helped(state({ poops: 2 }), action("clean"))).poops).toBe(0);
		expect(done(helped(state(), play("won"))).mood).toBe(
			done(apply(state(), play("won"))).mood,
		);
	});

	it("prägt den Charakter nicht: kein Spielstil, keine Zuwendung, kein stolzer Moment", () => {
		const from = state({ minute: at(19) });
		for (const what of [
			action("meal"),
			action("snack"),
			play("won"),
			action("stroke"),
			action("praise"),
		]) {
			const result = done(helped(from, what));
			expect(result.style, what.kind).toEqual(from.style);
			expect(result.tallies, what.kind).toEqual(from.tallies);
			expect(result.lastAffectionDay, what.kind).toBe(from.lastAffectionDay);
			expect(result.proudUntil, what.kind).toBe(from.proudUntil);
		}
		const sick = state({ illness: { dosesLeft: 1 } });
		expect(done(helped(sick, action("medicine"))).proudUntil).toBeNull();
	});

	it("sieht kein Quengeln", () => {
		const whining = { since: 0, seenAt: null, seenFor: 0 };
		const result = done(helped(state({ whining }), action("meal")));
		expect(result.whining).toEqual(whining);
	});

	it("prägt die Erziehung nicht: Sein Loben und Schimpfen bewirkt nichts", () => {
		const proud = state({ discipline: 50, proudUntil: at(14) + 5 });
		const praised = done(helped(proud, action("praise")));
		expect(praised.discipline).toBe(50);
		expect(praised.proudUntil).toBe(proud.proudUntil);
		// Gegenprobe: Dem Spieler bringt derselbe Moment Erziehung, und er ist verbraucht.
		expect(done(apply(proud, "praise"))).toMatchObject({
			discipline: 50 + BALANCE.discipline.right,
			proudUntil: null,
		});

		const whining = { since: at(14) - 5, seenAt: null, seenFor: 0 };
		const scolded = done(
			helped(state({ discipline: 50, whining }), action("scold")),
		);
		expect(scolded.discipline).toBe(50);
		expect(scolded.whining).toEqual(whining);
		const groundless = done(helped(state({ discipline: 50 }), action("scold")));
		expect(groundless.discipline).toBe(50);
	});

	it("verbraucht nicht die Stunde, nach der das Streicheln des Spielers wieder zählt", () => {
		const from = state({ mood: 1 });
		const stroked = done(helped(from, action("stroke")));
		expect(stroked.mood).toBe(done(apply(from, "stroke")).mood);
		expect(stroked.lastStrokeAt).toBe(from.lastStrokeAt);

		const own = done(
			apply({ ...stroked, minute: stroked.minute + 5 }, "stroke"),
		);
		expect(tallyOf(own, "child").strokes).toBe(1);
		expect(own.style.strokes).toBe(from.style.strokes + 1);
	});

	it("wird abgelehnt wie der Spieler", () => {
		expect(helped(state({ fullness: 4 }), action("meal"))).toEqual({
			ok: false,
			reason: "full",
		});
	});
});
