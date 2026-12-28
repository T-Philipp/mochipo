import { describe, expect, it } from "vitest";
import { BALANCE, DAY, HOUR, RULES_VERSION } from "./balance";
import { wayOf } from "./tick";

const { stages, careMistakes, critical, sickness, sleep } = BALANCE;

/** Alle Zahlen eines verschachtelten Objekts mit ihrem Pfad. */
function numbersIn(value: unknown, path = ""): [string, number][] {
	if (typeof value === "number") return [[path, value]];
	if (typeof value !== "object" || value === null) return [];
	return Object.entries(value).flatMap(([key, inner]) =>
		numbersIn(inner, path ? `${path}.${key}` : key),
	);
}

describe("Balancing-Zahlen", () => {
	it("tragen eine Regelversion", () => {
		expect(Number.isInteger(RULES_VERSION)).toBe(true);
		expect(RULES_VERSION).toBeGreaterThanOrEqual(1);
	});

	it("sind alle endliche Zahlen und nur dort negativ, wo etwas abgezogen wird", () => {
		const negative = numbersIn(BALANCE)
			.filter(([, value]) => value < 0)
			.map(([path]) => path);
		for (const [path, value] of numbersIn(BALANCE))
			expect(Number.isFinite(value), path).toBe(true);
		expect(negative.sort()).toEqual([
			"care.exercise.weightPercent",
			"care.playLost.weightPercent",
			"care.playWon.weightPercent",
			"care.toy.weightPercent",
			"discipline.giveIn",
			"whining.groggyMood",
			"whining.ignored",
		]);
	});

	it("geben den Deckel der Pflegefehler als ganze Zahl an", () => {
		expect(Number.isInteger(careMistakes.maxPerKindAndDay)).toBe(true);
		expect(careMistakes.maxPerKindAndDay).toBeGreaterThanOrEqual(0);
	});

	it("geben den Abbau im Schlaf als ganze Prozentzahl an", () => {
		expect(Number.isInteger(sleep.decayPercent)).toBe(true);
		expect(sleep.decayPercent).toBeGreaterThanOrEqual(0);
		expect(sleep.decayPercent).toBeLessThanOrEqual(100);
	});

	it("halten Wahrscheinlichkeiten und Anteile zwischen 0 und 1", () => {
		for (const value of [
			sickness.chanceFromPoop,
			sickness.chancePerSnackOverLimit,
			sickness.chanceFromHungerMistake,
			sleep.decayPercent / 100,
			BALANCE.likes.shareForFull,
			BALANCE.likes.keepsakeMin,
			BALANCE.formChoice.upbringingMin,
			BALANCE.formChoice.disciplineWeight,
			BALANCE.formChoice.minScore,
			BALANCE.formChoice.minLead,
			BALANCE.secrets.moonMinNightOwl,
			BALANCE.secrets.heartMinCuddlyShare,
			BALANCE.secrets.starMinActivity,
			BALANCE.temperament.maxTrait,
			BALANCE.temperament.gift.least,
			BALANCE.temperament.gift.most,
			BALANCE.formChoice.upbringingWeight,
		]) {
			expect(value).toBeGreaterThan(0);
			expect(value).toBeLessThanOrEqual(1);
		}
	});
	it("halten den Weg zum Abbau in ganzen Hundertstel Minuten", () => {
		// `Timers` speichert den Weg als ganze Hundertstel. Takt und Snack bei rundlich
		// runden nicht; die Zahlen müssen darum aufgehen.
		// Eine wache Minute als Hundertstel
		const awake = wayOf(1);
		for (const base of [awake, sleep.decayPercent])
			for (const factor of [
				BALANCE.decayWhilePresentPercent,
				BALANCE.decayWhileAwayPercent,
			])
				expect(
					Number.isInteger((base * factor) / 100),
					`${base}, ${factor}`,
				).toBe(true);
		for (const [id, stage] of Object.entries(stages))
			if (stage.fullnessEveryMinutes !== null) {
				const way = wayOf(stage.fullnessEveryMinutes);
				expect(Number.isInteger(way), id).toBe(true);
				expect(
					Number.isInteger(BALANCE.care.snack.roundHungerShare * way),
					id,
				).toBe(true);
			}
	});
});

describe("Zusagen aus dem Konzept", () => {
	it("vermerken Besuche öfter, als die Anwesenheit dauert: Wer hinsieht, gilt nie als weg", () => {
		expect(BALANCE.presenceEveryMinutes).toBeLessThan(BALANCE.presenceMinutes);
	});

	it("leeren eine volle Anzeige ab der Stufe Kind in etwa fünf bis sechs Stunden", () => {
		for (const stage of [
			stages.child,
			stages.teen,
			stages.adult,
			stages.senior,
		]) {
			expect(4 * stage.fullnessEveryMinutes).toBe(5 * HOUR);
			expect(4 * stage.moodEveryMinutes).toBe(6 * HOUR);
		}
	});

	it("bringen den ersten Pflegefehler nach rund zehn bis elf Stunden ohne Zuwendung", () => {
		const hungry =
			4 * stages.child.fullnessEveryMinutes + careMistakes.emptyMinutes;
		const sad = 4 * stages.child.moodEveryMinutes + careMistakes.emptyMinutes;
		expect(hungry).toBe(10 * HOUR);
		expect(sad).toBe(11 * HOUR);
	});

	it("lassen das Baby schneller hungrig werden als die Großen", () => {
		expect(stages.baby.fullnessEveryMinutes).toBe(30);
		expect(stages.baby.moodEveryMinutes).toBe(40);
	});

	it("lassen das Häufchen kurz nach dem Essen kommen, solange man noch da ist", () => {
		for (const stage of [stages.baby, stages.child, stages.adult]) {
			expect(stage.poopAfterMinutes).toBeGreaterThanOrEqual(1);
			expect(stage.poopAfterMinutes).toBeLessThanOrEqual(5);
		}
	});

	it("lassen vom ersten Problem bis zum Tod 42 wache Stunden", () => {
		expect(critical.afterSickMinutes + critical.deathAfterMinutes).toBe(
			42 * HOUR,
		);
		expect(critical.afterHungryMinutes + critical.deathAfterMinutes).toBe(
			42 * HOUR,
		);
	});

	it("ergeben eine Erwachsenenzeit von 7 bis 28 Tagen", () => {
		const { duration } = stages.adult;
		expect(duration.baseDays - duration.maxPenaltyDays).toBe(7);
		expect(duration.baseDays + duration.maxBonusDays).toBe(28);
	});

	it("ergeben ein Leben von etwa 3,3 bis 6,3 Wochen", () => {
		const fixed =
			stages.egg.duration.minutes +
			stages.baby.duration.minutes +
			stages.child.duration.minutes +
			stages.teen.duration.minutes +
			stages.senior.duration.minutes;
		const { duration } = stages.adult;
		const weeks = (adultDays: number) => (fixed + adultDays * DAY) / (7 * DAY);
		const shortest = weeks(duration.baseDays - duration.maxPenaltyDays);
		const longest = weeks(duration.baseDays + duration.maxBonusDays);
		expect(shortest).toBeGreaterThan(3.2);
		expect(shortest).toBeLessThan(3.4);
		expect(longest).toBeGreaterThan(6.2);
		expect(longest).toBeLessThan(6.4);
	});

	it("lassen die Reifeform aufblühen, bevor die Erwachsenenzeit endet – für jeden, der sie noch bekommen kann", () => {
		// Die kürzeste Erwachsenenzeit ist kürzer als die Wartezeit; die Reifeform erlaubt
		// aber höchstens so viele Fehler, und wer so wenige hat, lebt lange genug
		const { duration } = stages.adult;
		const fewest =
			duration.baseDays -
			Math.min(
				duration.daysPerMistake * BALANCE.bloom.maxCareMistakes,
				duration.maxPenaltyDays,
			);
		expect(BALANCE.bloom.afterMinutes).toBeLessThan(fewest * DAY);
	});

	it("lassen die Großen später schlafen gehen als die Kleinen", () => {
		const bedtimes = [
			stages.baby,
			stages.child,
			stages.teen,
			stages.adult,
			stages.senior,
		].map((stage) => stage.sleep.from);
		expect(bedtimes).toEqual([19 * 60, 20 * 60, 21 * 60, 22 * 60, 22 * 60]);
		expect(BALANCE.sleepByForm["secret-moon"]).toEqual({
			from: 23 * 60,
			to: 9 * 60,
		});
	});

	it("nennen die Wirkung der Pflege wie in der Tabelle der Werte", () => {
		expect(BALANCE.maxLevel).toBe(4);
		expect(BALANCE.maxPoops).toBe(4);
		expect(BALANCE.care).toEqual({
			// Gewicht in Prozent vom Normalgewicht der Stufe
			meal: { fullness: 1, weightPercent: 2 },
			snack: {
				fullness: 1,
				mood: 1,
				weightPercent: 10,
				roundHungerShare: 0.15,
			},
			// Minispiele belohnen deutlich mehr als der Ball
			playWon: { mood: 2, weightPercent: -4 },
			playLost: { mood: 1, weightPercent: -4 },
			stroke: { mood: 1, bonusEveryMinutes: 60 },
			toy: { mood: 1, hitsPerMood: 4, weightPercent: -1 },
			// Eine Übung auf der Turnmatte nimmt ab wie ein Spiel
			exercise: { weightPercent: -4, mood: 1 },
		});
		// Platzhalter: Nein +4, Nachgeben −6, Loben +2 (dreimal am Tag), Übergehen −2; je
		// einmal am Tag: rechtzeitig ins Bett, Kunststück, Trost, erst die Mahlzeit je +1
		expect(BALANCE.discipline).toMatchObject({
			max: 100,
			no: 4,
			giveIn: -6,
			praise: 2,
			praisePerDay: 3,
			comfortMinutes: 10,
			daily: { bedtime: 1, trick: 1, comfort: 1, meal: 1 },
		});
		expect(BALANCE.whining.ignored).toBe(-2);
	});

	it("nennen die Fristen der Pflegefehler und den Deckel", () => {
		expect(careMistakes).toEqual({
			emptyMinutes: 5 * HOUR,
			poopMinutes: 4 * HOUR,
			lightMinutes: 1 * HOUR,
			maxPerKindAndDay: 1,
		});
		expect(sleep).toEqual({
			decayPercent: 20,
			tiredBeforeMinutes: 1 * HOUR,
			bedtimeBeforeMinutes: 3 * HOUR,
		});
	});

	it("nennen die Auslöser der Krankheit", () => {
		expect(sickness).toEqual({
			chanceFromPoop: 0.5,
			snackLimit: 8,
			snackWindowMinutes: 24 * HOUR,
			snackLimitWhenRound: 7,
			chancePerSnackOverLimit: 0.15,
			chanceFromHungerMistake: 0.25,
			minDoses: 1,
			maxDoses: 2,
			chanceOfSevere: 0.5,
		});
	});

	it("nennen Normalgewichte, Urlaub und Reifeform", () => {
		expect(
			[stages.baby, stages.child, stages.teen, stages.adult].map(
				(stage) => stage.normalWeight,
			),
		).toEqual([5, 10, 20, 30]);
		expect(BALANCE.vacation.maxMinutes).toBe(14 * DAY);
		expect(BALANCE.bloom).toEqual({
			afterMinutes: 14 * DAY,
			maxCareMistakes: 3,
			minAffectionDays: 10,
			minStrokes: 50,
			minDiscipline: 50,
		});
		expect(stages.egg.duration).toEqual({ kind: "fixed", minutes: 10 });
		expect(stages.senior.duration).toEqual({ kind: "fixed", minutes: 5 * DAY });
	});

	it("machen „Seifenblasen“ auf jeder Stufe mit mehr als der Hälfte der Blasen gewinnbar", () => {
		const { bubbles, toWin } = BALANCE.bubbles;
		for (const goal of toWin) {
			expect(goal).toBeGreaterThan(bubbles / 2);
			expect(goal).toBeLessThan(bubbles);
		}
	});

	it("kennen für jeden Monat genau einen Himmel, mit Morgen, Tag und Abend in dieser Folge", () => {
		for (let month = 0; month < 12; month++) {
			const [sky, ...more] = BALANCE.sky.filter((entry) =>
				entry.months.includes(month),
			);
			expect(more).toEqual([]);
			expect(sky?.dawn).toBeLessThan(sky?.day ?? 0);
			expect(sky?.day).toBeLessThan(sky?.dusk ?? 0);
		}
	});
});
