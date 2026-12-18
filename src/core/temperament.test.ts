import { describe, expect, it } from "vitest";
import { BALANCE } from "./balance";
import { chooseForm } from "./evolve";
import { CATALOG } from "./forms";
import { CHANNELS, rand } from "./random";
import { initialState } from "./state";
import { inbornOf, TEMPERED, temperamentChannel } from "./temperament";
import { learnedTraitsOf, traitsOf } from "./traits";

const SEEDS = Array.from({ length: 400 }, (_, seed) => seed);
const { maxTrait, maxDiscipline, disciplineStep } = BALANCE.temperament;

describe("Angeborenes Temperament", () => {
	it("ist für denselben Startwert immer dasselbe", () => {
		expect(inbornOf(12345)).toEqual(inbornOf(12345));
		expect(initialState(60, 12345)).toEqual(initialState(60, 12345));
	});

	it("entsteht aus dem Startwert allein: je Zug ein eigener Kanal, Minute 0, auf Hundertstel", () => {
		for (const seed of [0, 1, 7, 123456789, 4294967295]) {
			const expected: Record<string, number> = {};
			for (const trait of TEMPERED)
				expected[trait] =
					Math.floor(rand(seed, 0, `temperament-${trait}`) * maxTrait * 100) /
					100;
			const born = inbornOf(seed);
			expect(born.temperament, `Startwert ${seed}`).toEqual(expected);
			const steps = maxDiscipline / disciplineStep + 1;
			expect(born.discipline, `Startwert ${seed}`).toBe(
				Math.floor(rand(seed, 0, "temperament-discipline") * steps) *
					disciplineStep,
			);
		}
	});

	it("gibt jedem Zug einen Zuschlag zwischen 0 und dem Höchstwert", () => {
		for (const seed of SEEDS) {
			const { temperament } = inbornOf(seed);
			expect(Object.keys(temperament).sort()).toEqual([...TEMPERED].sort());
			for (const value of Object.values(temperament)) {
				expect(value).toBeGreaterThanOrEqual(0);
				expect(value).toBeLessThan(maxTrait);
			}
		}
	});

	it("streut: Die Tiere unterscheiden sich, im Schnitt liegt der Zuschlag in der Mitte", () => {
		for (const trait of TEMPERED) {
			const values = SEEDS.map(
				(seed) => inbornOf(seed).temperament[trait] ?? 0,
			);
			const mean =
				values.reduce((sum, value) => sum + value, 0) / values.length;
			expect(mean).toBeGreaterThan(maxTrait * 0.4);
			expect(mean).toBeLessThan(maxTrait * 0.6);
			// Auf Hundertstel: bis zum Höchstwert so viele Stufen
			expect(new Set(values).size).toBeGreaterThan(maxTrait * 100 * 0.8);
		}
	});

	it("würfelt jeden Zug für sich", () => {
		const leaders = new Set(
			SEEDS.map((seed) => {
				const { temperament } = inbornOf(seed);
				return [...TEMPERED].sort(
					(a, b) => (temperament[b] ?? 0) - (temperament[a] ?? 0),
				)[0];
			}),
		);
		expect([...leaders].sort()).toEqual([...TEMPERED].sort());
		expect(temperamentChannel("playful")).toBe("temperament-playful");
		expect(temperamentChannel("playful")).toBe(
			`${CHANNELS.temperament}-playful`,
		);
	});

	it("gibt jedem eine eigene Erziehung zu Beginn, in Schritten", () => {
		const starts = SEEDS.map((seed) => inbornOf(seed).discipline);
		for (const value of starts) {
			expect(value % disciplineStep).toBe(0);
			expect(value).toBeGreaterThanOrEqual(0);
			expect(value).toBeLessThanOrEqual(maxDiscipline);
		}
		expect(new Set(starts).size).toBe(maxDiscipline / disciplineStep + 1);
	});

	it("richtet sich nach den Zahlen, die man hereingibt", () => {
		const none = {
			...BALANCE,
			temperament: { maxTrait: 0, maxDiscipline: 0, disciplineStep: 5 },
		};
		for (const seed of SEEDS.slice(0, 20))
			expect(inbornOf(seed, none)).toEqual({
				temperament: Object.fromEntries(TEMPERED.map((trait) => [trait, 0])),
				discipline: 0,
			});
	});
});

describe("Ein frisches Ei", () => {
	it("bringt sein Temperament mit, wenn es einen Startwert bekommt", () => {
		const egg = initialState(60, 7);
		expect(egg.temperament).toEqual(inbornOf(7).temperament);
		expect(egg.discipline).toBe(inbornOf(7).discipline);
	});

	it("nimmt auch den Startwert 0 als Startwert", () => {
		expect(initialState(60, 0).temperament).toEqual(inbornOf(0).temperament);
		expect(Object.keys(initialState(60, 0).temperament)).toHaveLength(
			TEMPERED.length,
		);
	});

	it("würfelt mit den Zahlen, die man hereingibt, und bleibt bei höchstens 100 %", () => {
		const none = {
			...BALANCE,
			temperament: { maxTrait: 0, maxDiscipline: 0, disciplineStep: 5 },
		};
		expect(initialState(60, 7, undefined, none)).toMatchObject({
			discipline: 0,
			temperament: Object.fromEntries(TEMPERED.map((trait) => [trait, 0])),
		});
		const trained = {
			...BALANCE,
			start: { ...BALANCE.start, discipline: 90 },
			temperament: { ...BALANCE.temperament, maxDiscipline: 50 },
		};
		for (const seed of SEEDS.slice(0, 50))
			expect(
				initialState(60, seed, undefined, trained).discipline,
			).toBeLessThanOrEqual(100);
		expect(
			SEEDS.slice(0, 50).some(
				(seed) => initialState(60, seed, undefined, trained).discipline === 100,
			),
		).toBe(true);
	});

	it("kommt ohne sinnvolle Schrittweite der Erziehung zurecht", () => {
		const broken = {
			...BALANCE,
			temperament: { ...BALANCE.temperament, disciplineStep: 0 },
		};
		expect(inbornOf(7, broken).discipline).toBe(0);
	});

	it("hat ohne Startwert kein Temperament – für Tests und Werkzeuge", () => {
		const egg = initialState(60, null);
		expect(egg.temperament).toEqual({});
		expect(egg.discipline).toBe(BALANCE.start.discipline);
	});

	it("zeigt das Temperament schon in seinen Charakterzügen", () => {
		const egg = initialState(60, 7);
		const traits = traitsOf(egg);
		for (const trait of TEMPERED)
			expect(traits[trait]).toBe(egg.temperament[trait]);
		expect(traits.obedient).toBe(egg.discipline / 100);
		expect(traits.obedient + traits.cheeky).toBe(1);
	});
});

describe("Temperament und Pflege", () => {
	it("zählt als Zuschlag zum Erworbenen und bleibt bei höchstens 1", () => {
		const base = initialState(60, null);
		const { prior, shareForFull } = BALANCE.likes;
		const tempered = {
			...base,
			temperament: { nimble: 0.1, cuddly: 0.2 },
			likes: { nimble: 2, cuddly: 6 },
		};
		const traits = traitsOf(tempered);
		expect(traits.nimble).toBeCloseTo(2 / (8 + prior) / shareForFull + 0.1);
		expect(traits.cuddly).toBe(1);
		expect(traits.gourmet).toBe(0);
	});

	it("gilt nicht für brav und frech: Die hängen allein an der Erziehung", () => {
		const base = initialState(60, null);
		const odd = {
			...base,
			discipline: 40,
			temperament: { obedient: 0.3, cheeky: 0.3 },
		};
		expect(traitsOf(odd)).toMatchObject({ obedient: 0.4, cheeky: 0.6 });
	});

	it("lässt sich für die Geheimformen herausrechnen", () => {
		const base = initialState(60, 7);
		expect(learnedTraitsOf(base)).toMatchObject({
			...Object.fromEntries(TEMPERED.map((trait) => [trait, 0])),
			obedient: base.discipline / 100,
		});
	});

	it("bringt Abwechslung: Bei gleichem Spiel werden nicht alle Kinder gleich", () => {
		// Jede Vorliebe gleich oft bedient, mittlere Erziehung: Das Angeborene gibt den Ausschlag
		const even = Object.fromEntries(TEMPERED.map((trait) => [trait, 2]));
		const forms = new Set(
			SEEDS.map(
				(seed) =>
					chooseForm("child", {
						...initialState(60, seed),
						discipline: 50,
						likes: even,
					}).id,
			),
		);
		// Das Angeborene gibt den Ausschlag; wo es keinen gibt, ist das Kind ausgeglichen
		expect(forms.size).toBeGreaterThanOrEqual(3);
		expect(forms).toContain("child-lively");
		expect(forms).toContain("child-gentle");
	});

	it("lässt sich mit Pflege überstimmen: Jede Erwachsenenform bleibt für jedes Tier erreichbar", () => {
		const styles = {
			"adult-playful": { nimble: 400 },
			"adult-cuddly": { cuddly: 400 },
			"adult-gourmand": { gourmet: 400 },
			"adult-explorer": { curious: 400 },
			"adult-swimmer": { waterbaby: 400 },
			"adult-acrobat": { diligent: 400 },
		} as const;
		for (const seed of SEEDS.slice(0, 100)) {
			const born = initialState(60, seed);
			for (const [form, style] of Object.entries(styles)) {
				const grown = {
					...born,
					livedMinutes: 10 * 24 * 60,
					discipline: 50,
					// Ein Pflegefehler und etwas Mittagspflege, damit keine Geheimform dazwischenkommt.
					tallies: { teen: { careMistakes: 1, affectionDays: 3, strokes: 0 } },
					style: { ...born.style, careTotal: 1000, careEvening: 0 },
					likes: style,
				};
				expect(chooseForm("adult", grown, CATALOG).id, `${seed}`).toBe(form);
			}
		}
	});
});
