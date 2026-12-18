import { describe, expect, it } from "vitest";
import { BALANCE } from "./balance";
import {
	CATALOG,
	catalogFrom,
	checkCatalog,
	fallbackForm,
	formOf,
	formsOf,
	offeredAt,
	sleepOf,
	stageOf,
	successors,
} from "./forms";
import type { Catalog, FormDef, StageDef } from "./types";

const ids = (forms: readonly FormDef[]) => forms.map((form) => form.id);

/** Der Katalog mit einer Änderung an einer Stufe. */
const withStage = (id: string, change: Partial<StageDef>): Catalog => ({
	...CATALOG,
	stages: CATALOG.stages.map((stage) =>
		stage.id === id ? { ...stage, ...change } : stage,
	),
});
const withForms = (...forms: FormDef[]): Catalog => ({
	...CATALOG,
	forms: [...CATALOG.forms, ...forms],
});

describe("Katalog der Formen", () => {
	it("ist in sich stimmig", () => {
		expect(checkCatalog()).toEqual([]);
	});

	it("enthält die Figuren aus dem Konzept und die neuen aus M3.13", () => {
		expect(ids(CATALOG.forms).sort()).toEqual(
			[
				"egg",
				"baby",
				"child-balanced",
				"teen-balanced",
				"child-lively",
				"child-gentle",
				"child-splashy",
				"teen-wild",
				"teen-gentle",
				"teen-round",
				"teen-explorer",
				"teen-splashy",
				"adult-playful",
				"adult-explorer",
				"adult-swimmer",
				"adult-acrobat",
				"adult-gourmand",
				"adult-cuddly",
				"adult-dutiful",
				"adult-rascal",
				"adult-balanced",
				"secret-moon",
				"secret-heart",
				"secret-star",
			].sort(),
		);
	});

	it("führt die Stufen vom Ei bis zum Senior", () => {
		const chain: string[] = [];
		let id: string | null = CATALOG.start;
		while (id !== null) {
			chain.push(id);
			id = stageOf(id).next;
		}
		expect(chain).toEqual(["egg", "baby", "child", "teen", "adult", "senior"]);
	});

	it("hat für jede Stufe die Zahlen aus der Balancing-Konfiguration", () => {
		const numbers: Record<string, unknown> = BALANCE.stages;
		for (const stage of CATALOG.stages) {
			expect(numbers[stage.id], stage.id).toBeDefined();
			expect(stage).toMatchObject(numbers[stage.id] as object);
		}
		expect(Object.keys(numbers).sort()).toEqual(
			CATALOG.stages.map((stage) => stage.id).sort(),
		);
	});

	it("prüft Geheimformen vor den übrigen Erwachsenenformen", () => {
		const adults = formsOf("adult");
		const firstOrdinary = adults.findIndex((form) => !form.requires);
		expect(ids(adults.slice(0, firstOrdinary))).toEqual([
			"secret-star",
			"secret-heart",
			"secret-moon",
		]);
		expect(adults.slice(firstOrdinary).every((form) => !form.requires)).toBe(
			true,
		);
	});

	it("nennt je Stufe den Ersatz, der gewinnt, wenn nichts heraussticht", () => {
		expect(fallbackForm("egg").id).toBe("egg");
		expect(fallbackForm("baby").id).toBe("baby");
		// Seit M3.14 (BB): je Stufe „ausgeglichen“
		expect(fallbackForm("child").id).toBe("child-balanced");
		expect(fallbackForm("teen").id).toBe("teen-balanced");
		expect(fallbackForm("adult").id).toBe("adult-balanced");
	});

	it("nimmt für den Senior den Ersatz der Erwachsenen", () => {
		expect(fallbackForm("senior").id).toBe("adult-balanced");
		expect(fallbackForm("elder").id).toBe("adult-balanced");
	});

	it("gibt der Reifeform die Bedingungen aus dem Konzept", () => {
		expect(CATALOG.growths).toEqual([
			{
				id: "bloom",
				stage: "adult",
				afterMinutes: 14 * 24 * 60,
				requires: [
					{ kind: "care-mistakes-at-most", stages: ["adult"], value: 3 },
					{ kind: "affection-days-at-least", stages: ["adult"], value: 10 },
					{ kind: "strokes-at-least", stages: ["adult"], value: 50 },
					{ kind: "discipline-at-least", value: 50 },
				],
			},
		]);
	});
});

describe("Regeln der Formen", () => {
	const form = (id: string) => formOf(id, "adult");
	const leans = (id: string) =>
		form(id).affinity?.traits.map(({ trait }) => trait) ?? [];
	const mild = BALANCE.formChoice.disciplineWeight;

	it("lassen beim Kind drei Seiten gegeneinander antreten (M3.13)", () => {
		expect(form("child-lively").affinity).toEqual({
			combine: "strongest",
			traits: [
				{ trait: "nimble", weight: 1 },
				{ trait: "curious", weight: 1 },
				{ trait: "cheeky", weight: mild },
			],
		});
		expect(form("child-gentle").affinity).toEqual({
			combine: "strongest",
			traits: [
				{ trait: "cuddly", weight: 1 },
				{ trait: "gourmet", weight: 1 },
				{ trait: "obedient", weight: mild },
			],
		});
		expect(leans("child-splashy")).toEqual(["waterbaby", "diligent"]);
	});

	it("ordnen jeder Jugend- und Erwachsenenform ihre Züge zu", () => {
		expect(leans("teen-wild")).toEqual(["nimble", "cheeky"]);
		expect(leans("teen-gentle")).toEqual(["cuddly", "obedient"]);
		expect(leans("teen-round")).toEqual(["gourmet", "round"]);
		expect(leans("teen-explorer")).toEqual(["curious", "diligent"]);
		expect(leans("teen-splashy")).toEqual(["waterbaby"]);
		expect(leans("adult-playful")).toEqual(["nimble"]);
		expect(leans("adult-gourmand")).toEqual(["gourmet", "round"]);
		expect(leans("adult-cuddly")).toEqual(["cuddly"]);
		expect(leans("adult-explorer")).toEqual(["curious"]);
		expect(leans("adult-swimmer")).toEqual(["waterbaby"]);
		expect(leans("adult-acrobat")).toEqual(["diligent"]);
		expect(leans("adult-dutiful")).toEqual(["obedient"]);
		expect(leans("adult-rascal")).toEqual(["cheeky"]);
		// Sticht keine Vorliebe heraus, entscheidet die Erziehung (M3.13)
		expect(form("adult-dutiful").upbringing).toBe(true);
		expect(form("adult-rascal").upbringing).toBe(true);
		expect(form("adult-balanced").affinity).toBeUndefined();
		for (const id of ["teen-wild", "teen-gentle", "teen-round", "adult-rascal"])
			expect(form(id).affinity?.combine).toBe("strongest");
	});

	it("geben den Geheimformen ihre Bedingungen", () => {
		// Die beste Geheimform: nur für etwas Besonderes und viel Arbeit.
		expect(form("secret-star").requires).toEqual([
			{
				kind: "care-mistakes-at-most",
				stages: ["baby", "child", "teen"],
				value: 0,
			},
			// Seit M3.22 (BI): 95 statt 100
			{ kind: "discipline-at-least", value: 95 },
			{
				kind: "affection-days-at-least",
				stages: ["child", "teen"],
				value: BALANCE.secrets.starMinAffectionDays,
			},
			// Seit M3.13: vielseitig statt verspielt und verschmust
			{
				kind: "varied-at-least",
				count: BALANCE.secrets.starVariedCount,
				value: BALANCE.secrets.starMinActivity,
			},
		]);
		expect(form("secret-heart").requires).toEqual([
			{
				kind: "affection-days-at-least",
				stages: ["teen"],
				value: BALANCE.secrets.heartMinAffectionDays,
			},
			{
				kind: "trait-at-least",
				trait: "cuddly",
				value: BALANCE.secrets.heartMinCuddly,
			},
			{
				kind: "strokes-at-least",
				stages: ["teen"],
				value: BALANCE.secrets.heartMinStrokes,
			},
		]);
		expect(form("secret-moon").requires).toEqual([
			{
				kind: "trait-at-least",
				trait: "night-owl",
				value: BALANCE.secrets.moonMinNightOwl,
			},
		]);
	});

	it("wählen ab dem Kind mit Schwellen (seit M3.14)", () => {
		const { minScore, minLead } = BALANCE.formChoice;
		expect(stageOf("child").choice).toEqual({ minScore, minLead });
		expect(stageOf("teen").choice).toEqual({ minScore, minLead });
		expect(stageOf("adult").choice).toEqual({ minScore, minLead });
	});

	it("folgen eigenen Zahlen, wenn man sie hereingibt", () => {
		const catalog = catalogFrom({
			...BALANCE,
			formChoice: { ...BALANCE.formChoice, minScore: 0.9 },
			bloom: { ...BALANCE.bloom, maxCareMistakes: 1 },
			stages: {
				...BALANCE.stages,
				teen: { ...BALANCE.stages.teen, normalWeight: 25 },
			},
		});
		expect(checkCatalog(catalog)).toEqual([]);
		expect(stageOf("teen", catalog).choice?.minScore).toBe(0.9);
		expect(stageOf("teen", catalog).normalWeight).toBe(25);
		expect(catalog.growths[0]?.requires[0]).toMatchObject({ value: 1 });
		expect(stageOf("teen").normalWeight).toBe(20);
	});
});

describe("Graph der Übergänge", () => {
	it("führt von jeder Form zu jeder Form der nächsten Stufe", () => {
		expect(ids(successors("egg", "egg"))).toEqual(["baby"]);
		expect(ids(successors("baby", "baby"))).toEqual([
			"child-balanced",
			"child-lively",
			"child-gentle",
			"child-splashy",
		]);
		for (const child of formsOf("child"))
			expect(ids(successors(child.id, "child"))).toEqual(ids(formsOf("teen")));
		for (const teen of formsOf("teen"))
			expect(ids(successors(teen.id, "teen"))).toEqual(ids(formsOf("adult")));
	});

	it("behält die Erwachsenenform als Senior und endet danach", () => {
		for (const adult of formsOf("adult")) {
			expect(ids(successors(adult.id, "adult"))).toEqual([adult.id]);
			expect(successors(adult.id, "senior")).toEqual([]);
		}
	});

	it("erreicht vom Ei aus jede Form", () => {
		const reached = new Set<string>();
		const walk = (form: string, stage: string) => {
			reached.add(form);
			const next = stageOf(stage).next;
			if (next === null) return;
			for (const successor of successors(form, stage)) walk(successor.id, next);
		};
		walk(fallbackForm(CATALOG.start).id, CATALOG.start);
		expect([...reached].sort()).toEqual(ids(CATALOG.forms).sort());
	});
});

describe("Schlafzeiten", () => {
	it("kommen aus der Stufe, außer eine Form hat eigene", () => {
		expect(sleepOf("baby", "baby")).toEqual(BALANCE.stages.baby.sleep);
		expect(sleepOf("adult-playful", "adult")).toEqual(
			BALANCE.stages.adult.sleep,
		);
		expect(sleepOf("secret-moon", "adult")).toEqual({
			from: 23 * 60,
			to: 9 * 60,
		});
		expect(sleepOf("secret-moon", "senior")).toEqual({
			from: 23 * 60,
			to: 9 * 60,
		});
	});

	it("gibt es für das Ei nicht", () => {
		expect(sleepOf("egg", "egg")).toBeNull();
	});
});

describe("Unbekannte IDs", () => {
	it("fallen bei der Stufe auf die Ersatz-Stufe zurück", () => {
		expect(stageOf("elder").id).toBe("adult");
	});

	it("fallen bei der Form auf den Ersatz der Stufe zurück", () => {
		expect(formOf("teen-sparkly", "teen").id).toBe("teen-balanced");
		expect(formOf("child-sparkly", "child").id).toBe("child-balanced");
	});

	it("fallen beim Senior auf den Ersatz der Erwachsenen zurück", () => {
		expect(formOf("adult-sparkly", "senior").id).toBe("adult-balanced");
	});

	it("fallen auch dann auf einen Ersatz, wenn Stufe und Form fremd sind", () => {
		expect(formOf("elder-sparkly", "elder").id).toBe("adult-balanced");
		expect(sleepOf("elder-sparkly", "elder")).toEqual(
			BALANCE.stages.adult.sleep,
		);
		expect(ids(successors("elder-sparkly", "elder"))).toEqual([
			"adult-balanced",
		]);
	});

	it("lassen bekannte IDs unberührt", () => {
		expect(formOf("secret-star", "senior").id).toBe("secret-star");
	});
});

describe("Erweiterung nur über Daten", () => {
	it("nimmt eine weitere Form als einen Eintrag auf", () => {
		const catalog = withForms({
			id: "teen-dreamy",
			stage: "teen",
			affinity: {
				combine: "strongest",
				traits: [{ trait: "night-owl", weight: 1 }],
			},
		});
		expect(checkCatalog(catalog)).toEqual([]);
		expect(ids(successors("child-gentle", "child", catalog))).toContain(
			"teen-dreamy",
		);
		expect(ids(successors("teen-dreamy", "teen", catalog))).toEqual(
			ids(formsOf("adult")),
		);
	});

	it("nimmt eine weitere Stufe mit eigener Form auf", () => {
		const catalog: Catalog = {
			...withStage("senior", { next: "spirit" }),
			forms: [
				...CATALOG.forms,
				{ id: "spirit", stage: "spirit", fallback: true },
			],
		};
		const extended: Catalog = {
			...catalog,
			stages: [
				...catalog.stages,
				{
					...BALANCE.stages.senior,
					id: "spirit",
					next: null,
					keepsForm: false,
				},
			],
		};
		expect(checkCatalog(extended)).toEqual([]);
		expect(ids(successors("adult-cuddly", "senior", extended))).toEqual([
			"spirit",
		]);
		expect(successors("spirit", "spirit", extended)).toEqual([]);
	});
});

describe("Beschäftigungen je Stufe (M3.23, BO)", () => {
	it("gibt es ohne Angabe immer, sonst ab der genannten Stufe", () => {
		expect(offeredAt({}, "baby")).toBe(true);
		expect(offeredAt({ from: "teen" }, "child")).toBe(false);
		expect(offeredAt({ from: "teen" }, "teen")).toBe(true);
		expect(offeredAt({ from: "teen" }, "senior")).toBe(true);
		// Eine unbekannte Stufe gilt als noch nicht so weit
		expect(offeredAt({ from: "teen" }, "elder")).toBe(false);
	});

	it("bietet das Küchenspiel ab der Jugend, die Spiele des Babys von Anfang an (BP)", () => {
		const of = (id: string) =>
			CATALOG.activities.find((activity) => activity.id === id) ?? {};
		expect(offeredAt(of("recipe"), "child")).toBe(false);
		expect(offeredAt(of("recipe"), "teen")).toBe(true);
		for (const id of ["blossoms", "hide", "bubbles"])
			expect(offeredAt(of(id), "baby"), id).toBe(true);
	});
});

describe("Prüfung des Katalogs", () => {
	const problems = (catalog: Catalog) => checkCatalog(catalog).join("\n");

	it("meldet eine Beschäftigung ab einer Stufe, die es nicht gibt", () => {
		expect(
			problems({
				...CATALOG,
				activities: [
					...CATALOG.activities,
					{ id: "later", kind: "play", from: "elder", feeds: { nimble: 1 } },
				],
			}),
		).toContain("Beschäftigung „later“: Stufe „elder“ fehlt");
	});

	it("meldet doppelte und falsch geschriebene IDs", () => {
		expect(problems(withForms({ id: "baby", stage: "teen" }))).toContain(
			"Form „baby“ kommt doppelt vor",
		);
		expect(problems(withForms({ id: "Teen_Neu", stage: "teen" }))).toContain(
			"ID „Teen_Neu“",
		);
	});

	it("meldet eine nächste Stufe, die es nicht gibt", () => {
		expect(problems(withStage("teen", { next: "grown" }))).toContain(
			"nächste Stufe „grown“ fehlt",
		);
	});

	it("meldet Stufen, die im Kreis laufen oder nicht erreichbar sind", () => {
		expect(problems(withStage("senior", { next: "child" }))).toContain(
			"im Kreis",
		);
		expect(problems(withStage("teen", { next: "senior" }))).toContain(
			"Stufe „adult“ ist vom Start aus nicht erreichbar",
		);
	});

	it("meldet eine Stufe ohne oder mit mehreren Ersatz-Formen", () => {
		expect(
			problems(withForms({ id: "teen-extra", stage: "teen", fallback: true })),
		).toContain("Stufe „teen“ braucht genau einen Ersatz, hat 2");
		expect(
			problems({
				...CATALOG,
				forms: CATALOG.forms.filter((form) => form.id !== "adult-balanced"),
			}),
		).toContain("Stufe „adult“ braucht genau einen Ersatz, hat 0");
	});

	it("meldet Formen an einer Stufe, die ihre Form behält", () => {
		expect(
			problems(withForms({ id: "senior-wise", stage: "senior" })),
		).toContain("behält die Form");
	});

	it("meldet unbekannte Züge und Stufen in Regeln", () => {
		const catalog = withForms(
			{
				id: "adult-odd",
				stage: "adult",
				affinity: {
					combine: "strongest",
					traits: [{ trait: "sleepy" as never, weight: 0 }],
				},
			},
			{
				id: "secret-odd",
				stage: "adult",
				requires: [
					{ kind: "care-mistakes-at-most", stages: ["toddler"], value: 0 },
				],
			},
		);
		const text = problems(catalog);
		expect(text).toContain("Zug „sleepy“ ist unbekannt");
		expect(text).toContain("Gewicht muss größer als 0 sein");
		expect(text).toContain("Stufe „toddler“ ist unbekannt");
	});

	it("prüft die Stufen jeder Bedingung, die nach Stufen zählt", () => {
		for (const kind of [
			"care-mistakes-at-most",
			"affection-days-at-least",
			"strokes-at-least",
		] as const) {
			const text = problems(
				withForms(
					{
						id: "secret-odd",
						stage: "adult",
						requires: [{ kind, stages: ["toddler"], value: 1 }],
					},
					{
						id: "secret-none",
						stage: "adult",
						requires: [{ kind, stages: [], value: 1 }],
					},
				),
			);
			expect(text, kind).toContain("Stufe „toddler“ ist unbekannt");
			expect(text, kind).toContain("Bedingung ohne Stufe");
		}
	});

	it("meldet eine Ersatz-Stufe ohne eigene Formen", () => {
		expect(problems({ ...CATALOG, fallbackStage: "senior" })).toContain(
			"Ersatz-Stufe „senior“ braucht eigene Formen",
		);
	});

	it("meldet eine Form, die nie gewählt werden kann", () => {
		expect(problems(withForms({ id: "teen-lost", stage: "teen" }))).toContain(
			"Form „teen-lost“ kann nie gewählt werden",
		);
	});

	it("meldet unsinnige Zahlen einer Stufe", () => {
		const adult = BALANCE.stages.adult;
		expect(
			problems(
				withStage("adult", {
					duration: { ...adult.duration, affectionDaysPerBonusDay: 0 },
				}),
			),
		).toContain("Dauer nach Pflege ist ungültig");
		expect(
			problems(
				withStage("adult", {
					duration: { ...adult.duration, maxPenaltyDays: 30 },
				}),
			),
		).toContain("Dauer nach Pflege ist ungültig");
		expect(problems(withStage("teen", { normalWeight: 0 }))).toContain(
			"Normalgewicht muss größer als 0 sein",
		);
		expect(
			problems(withStage("teen", { choice: { minScore: -1, minLead: 0 } })),
		).toContain("Schwellen der Formwahl sind ungültig");
	});

	it("meldet Arten, die diese Version nicht kennt", () => {
		expect(
			problems(withStage("teen", { duration: { kind: "by-moon" } as never })),
		).toContain("Art der Dauer ist unbekannt");
		expect(
			problems(
				withForms({
					id: "teen-odd",
					stage: "teen",
					affinity: {
						combine: "weakest" as never,
						traits: [{ trait: "nimble", weight: 1 }],
					},
				}),
			),
		).toContain("Art der Neigung ist unbekannt");
		for (const minutes of [0, 0.1, Number.POSITIVE_INFINITY])
			expect(
				problems(withStage("egg", { help: { stroke: minutes } })),
			).toContain("Hilfe muss ganze Minuten sparen");
		expect(problems(withStage("senior", { help: { stroke: 1 } }))).toContain(
			"Die letzte Stufe lässt sich nicht verkürzen",
		);
	});

	it("meldet unmögliche Schlafzeiten und Dauern", () => {
		expect(
			problems(withStage("baby", { sleep: { from: 1500, to: 60 } })),
		).toContain("Schlafzeit ist ungültig");
		expect(
			problems(withStage("egg", { duration: { kind: "fixed", minutes: 0 } })),
		).toContain("Dauer muss größer als 0 sein");
	});
});
