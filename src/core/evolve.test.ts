import { describe, expect, it } from "vitest";
import { applyAction } from "./actions";
import { BALANCE, DAY } from "./balance";
import { checkCatalog } from "./catalog-check";
import { affinityOf, chooseForm, enterNextStage, grow, holds } from "./evolve";
import { CATALOG, formsOf, PREFERENCE_IDS, TRAIT_IDS } from "./forms";
import { initialState } from "./state";
import { tick } from "./tick";
import { traitsOf } from "./traits";
import type {
	Catalog,
	Condition,
	PetState,
	PreferenceId,
	StageTally,
	TraitId,
} from "./types";

/** Frist für einen Pflegefehler bei leerer Anzeige, aus den echten Zahlen. */
const EMPTY = BALANCE.careMistakes.emptyMinutes;

/** Das Ei erscheint um 12 Uhr mittags Ortszeit (11 Uhr UTC, Abstand 60 Minuten). */
const pet = { createdAt: Date.UTC(2027, 0, 10, 11, 0), seed: 1 };

/** Ein Spielstil in Worten: wie stark jede Vorliebe sein soll, dazu die Erziehung. */
type Style = Partial<Record<PreferenceId, number>> & {
	/** Anteil der Pflege am Abend, 0 bis 1. */
	evening?: number;
	discipline?: number;
	tallies?: Record<string, StageTally>;
};

/**
 * Vorlieben, die genau diese Züge ergeben: Anteil = Zug · `shareForFull`, die
 * Dämpfung `prior` zählt mit. Geht nur, solange die Anteile zusammen unter 1 bleiben.
 */
function likesFor(style: Style): PetState["likes"] {
	const { prior, shareForFull } = BALANCE.likes;
	const wanted = PREFERENCE_IDS.map((id) => [id, style[id] ?? 0] as const);
	const share = wanted.reduce(
		(sum, [, value]) => sum + value * shareForFull,
		0,
	);
	if (share >= 1) throw new Error("Diese Züge zusammen gibt es nicht");
	const total = prior / (1 - share);
	// Ein Hauch mehr, damit Rundung „genau 0,8“ nicht knapp darunter landen lässt
	return Object.fromEntries(
		wanted.map(([id, value]) => [
			id,
			value * shareForFull * total * (1 + 1e-9),
		]),
	);
}

/** Ein Zustand nach zehn gelebten Tagen mit diesem Spielstil. */
function played(style: Style, change: Partial<PetState> = {}): PetState {
	const days = 10;
	return {
		...initialState(60, null),
		livedMinutes: days * DAY,
		minute: days * DAY,
		discipline: style.discipline ?? 50,
		tallies: style.tallies ?? {},
		likes: likesFor(style),
		likesAt: days * DAY,
		style: {
			plays: 0,
			strokes: 0,
			snacks: 0,
			meals: 996,
			careTotal: 990,
			careEvening: Math.round((style.evening ?? 0) * 1000),
		},
		...change,
	};
}
const pick = (stage: string, style: Style) =>
	chooseForm(stage, played(style)).id;

const NO_TRAITS = Object.fromEntries(TRAIT_IDS.map((id) => [id, 0])) as Record<
	TraitId,
	number
>;

describe("Der Spielstil im Test", () => {
	it("ergibt die Züge, die er beschreibt", () => {
		const traits = traitsOf(
			played({
				nimble: 0.9,
				cuddly: 0.3,
				gourmet: 0.5,
				evening: 0.8,
				discipline: 75,
			}),
		);
		expect(traits.nimble).toBeCloseTo(0.9, 2);
		expect(traits.cuddly).toBeCloseTo(0.3, 2);
		expect(traits.gourmet).toBeCloseTo(0.5, 2);
		expect(traits["night-owl"]).toBeCloseTo(0.8, 2);
		expect(traits.obedient).toBe(0.75);
		expect(traits.cheeky).toBe(0.25);
	});
});

describe("Bedingungen", () => {
	const state = played({
		discipline: 80,
		tallies: {
			child: { careMistakes: 1, affectionDays: 3, strokes: 0 },
			teen: { careMistakes: 2, affectionDays: 6, strokes: 0 },
		},
	});
	const traits = { ...NO_TRAITS, cuddly: 0.8 };
	const check = (condition: Condition) => holds(condition, state, traits);

	it("prüfen einen Zug auf einen Mindestwert", () => {
		expect(check({ kind: "trait-at-least", trait: "cuddly", value: 0.8 })).toBe(
			true,
		);
		expect(
			check({ kind: "trait-at-least", trait: "cuddly", value: 0.81 }),
		).toBe(false);
	});

	it("prüfen die Erziehung", () => {
		expect(check({ kind: "discipline-at-least", value: 80 })).toBe(true);
		expect(check({ kind: "discipline-at-least", value: 81 })).toBe(false);
	});

	it("zählen Pflegefehler über die genannten Stufen zusammen", () => {
		const most = (stages: string[], value: number) =>
			check({ kind: "care-mistakes-at-most", stages, value });
		expect(most(["child", "teen"], 3)).toBe(true);
		expect(most(["child", "teen"], 2)).toBe(false);
		expect(most(["child"], 1)).toBe(true);
		expect(most(["adult"], 0)).toBe(true);
	});

	it("zählen Tage mit Zuwendung über die genannten Stufen zusammen", () => {
		const least = (stages: string[], value: number) =>
			check({ kind: "affection-days-at-least", stages, value });
		expect(least(["child", "teen"], 9)).toBe(true);
		expect(least(["child", "teen"], 10)).toBe(false);
		expect(least(["teen"], 6)).toBe(true);
		expect(least(["adult"], 1)).toBe(false);
	});

	it("gelten als nicht erfüllt, wenn die Art oder der Zug unbekannt ist", () => {
		expect(check({ kind: "full-moon", value: 0 } as never)).toBe(false);
		expect(
			check({ kind: "trait-at-least", trait: "sleepy" as never, value: 0 }),
		).toBe(false);
	});
});

describe("Neigung", () => {
	const traits = { ...NO_TRAITS, nimble: 0.8, gourmet: 0.2, cheeky: 1 };

	it("nimmt bei „am stärksten“ den stärksten gewichteten Zug", () => {
		expect(
			affinityOf(
				{
					combine: "strongest",
					traits: [
						{ trait: "nimble", weight: 1 },
						{ trait: "cheeky", weight: 0.5 },
					],
				},
				traits,
			),
		).toBe(0.8);
	});

	it("nimmt bei „zusammen“ den gewichteten Durchschnitt", () => {
		expect(
			affinityOf(
				{
					combine: "together",
					traits: [
						{ trait: "nimble", weight: 1 },
						{ trait: "gourmet", weight: 1 },
						{ trait: "cheeky", weight: 0.5 },
					],
				},
				traits,
			),
		).toBeCloseTo((0.8 + 0.2 + 0.5) / 2.5, 10);
	});

	it("ist 0 ohne Züge und bei unbekannten Zügen", () => {
		expect(affinityOf({ combine: "strongest", traits: [] }, traits)).toBe(0);
		expect(
			affinityOf(
				{
					combine: "together",
					traits: [{ trait: "sleepy" as never, weight: 1 }],
				},
				traits,
			),
		).toBe(0);
	});
});

describe("Kind", () => {
	it("wird lebhaft, wenn flink, neugierig oder frech am stärksten ist", () => {
		expect(pick("child", { nimble: 1, discipline: 0 })).toBe("child-lively");
		expect(pick("child", { curious: 0.9 })).toBe("child-lively");
	});

	it("wird sanft, wenn verschmust, Genießer oder brav am stärksten ist", () => {
		expect(pick("child", { cuddly: 1, discipline: 100 })).toBe("child-gentle");
		expect(pick("child", { cuddly: 0.9, discipline: 0 })).toBe("child-gentle");
		expect(pick("child", { gourmet: 1, nimble: 0.5 })).toBe("child-gentle");
	});

	it("wird zur Wasserratte, wenn Wasserratte oder fleißig am stärksten ist", () => {
		expect(pick("child", { waterbaby: 0.9 })).toBe("child-splashy");
		expect(pick("child", { diligent: 0.9, nimble: 0.3 })).toBe("child-splashy");
	});

	it("wird lebhaft, wenn niemand etwas Besonderes getan hat", () => {
		expect(pick("child", { discipline: 0 })).toBe("child-lively");
	});
});

describe("Jugend", () => {
	it("wird wild, wenn flink oder frech am stärksten ist", () => {
		expect(pick("teen", { nimble: 0.9 })).toBe("teen-wild");
		expect(pick("teen", { discipline: 0 })).toBe("teen-wild");
	});

	it("wird sanft, wenn verschmust oder brav am stärksten ist", () => {
		expect(pick("teen", { cuddly: 0.9 })).toBe("teen-gentle");
		expect(pick("teen", { discipline: 100 })).toBe("teen-gentle");
	});

	it("wird rund, wenn Genießer am stärksten ist", () => {
		expect(pick("teen", { gourmet: 1 })).toBe("teen-round");
	});

	it("wird ausgeglichen, wenn kein Zug heraussticht", () => {
		expect(pick("teen", { nimble: 0.2, cuddly: 0.2, gourmet: 0.1 })).toBe(
			"teen-balanced",
		);
		// Zwei gleich starke Seiten: kein Vorsprung.
		expect(pick("teen", { nimble: 0.8, cuddly: 0.8 })).toBe("teen-balanced");
	});
});

describe("Erwachsen", () => {
	/** Ein Pflegefehler in der Jugend: Sonst würde volle Erziehung zur Geheimform mit dem Stern. */
	const slip = { teen: { careMistakes: 1, affectionDays: 0, strokes: 0 } };

	it("wird rundlich eher zur runden Form, auch ohne Kuchen", () => {
		const teen = BALANCE.stages.teen.normalWeight;
		const heavy = (percent: number) =>
			chooseForm(
				"adult",
				played(
					{ nimble: 0.5, tallies: slip },
					{ stage: "teen", weight: (teen * percent) / 100 },
				),
			).id;
		expect(heavy(100)).toBe("adult-playful");
		expect(heavy(BALANCE.weight.roundFullPercent)).toBe("adult-gourmand");
	});

	it("zeigt den Zug, der am stärksten ist", () => {
		expect(pick("adult", { nimble: 0.9 })).toBe("adult-playful");
		expect(pick("adult", { gourmet: 1 })).toBe("adult-gourmand");
		expect(pick("adult", { cuddly: 0.7 })).toBe("adult-cuddly");
		// Sticht keine Vorliebe heraus, entscheidet die Erziehung
		expect(pick("adult", { discipline: 100, nimble: 0.2, tallies: slip })).toBe(
			"adult-dutiful",
		);
		expect(pick("adult", { discipline: 0, cuddly: 0.2 })).toBe("adult-rascal");
	});

	it("bleibt ausgeglichen, wenn kein Zug heraussticht", () => {
		const even = { nimble: 0.3, cuddly: 0.3, gourmet: 0.2, discipline: 50 };
		expect(pick("adult", even)).toBe("adult-balanced");
		// Stark, aber gleichauf: kein Vorsprung.
		expect(pick("adult", { nimble: 0.9, cuddly: 0.9 })).toBe("adult-balanced");
		// Knapp unter und knapp über dem nötigen Vorsprung.
		expect(pick("adult", { nimble: 0.9, cuddly: 0.86 })).toBe("adult-balanced");
		expect(pick("adult", { nimble: 0.9, cuddly: 0.84 })).toBe("adult-playful");
	});

	it("zählt brav und frech schwächer als das, was man mit Mochipo tut", () => {
		// Voll erzogen (0,7) gegen deutlich flink (0,85): flink gewinnt.
		expect(
			pick("adult", { discipline: 100, nimble: 0.85, tallies: slip }),
		).toBe("adult-playful");
	});
});

/** Ein Pflegefehler in der Jugend, damit nicht der Stern dazwischenkommt. */
const slip = { teen: { careMistakes: 1, affectionDays: 0, strokes: 0 } };

describe("Erziehung gegen Vorlieben beim Erwachsenen", () => {
	const { upbringingWeight } = BALANCE.formChoice;
	it("gewinnt gegen eine Vorliebe, die nicht stark genug ist, und verliert gegen eine starke", () => {
		const weak = upbringingWeight - 0.1;
		const strong = upbringingWeight + 0.1;
		const strict = { discipline: 100, tallies: slip };
		expect(pick("adult", { ...strict, curious: weak })).toBe("adult-dutiful");
		expect(pick("adult", { ...strict, curious: strong })).toBe(
			"adult-explorer",
		);
		expect(pick("adult", { discipline: 0, curious: weak })).toBe(
			"adult-rascal",
		);
		// Ohne Vorliebe braucht es eine deutliche Erziehung
		for (const [discipline, form] of [
			[25, "adult-rascal"],
			[30, "adult-balanced"],
			[70, "adult-balanced"],
			[75, "adult-dutiful"],
		] as const)
			expect(pick("adult", { discipline }), `${discipline}`).toBe(form);
		// Mittlere Erziehung lässt der Vorliebe den Vortritt
		expect(pick("adult", { discipline: 50, curious: weak })).toBe(
			"adult-explorer",
		);
	});
});

describe("Begabung als Grund der Form", () => {
	/** Ein Jugendlicher am letzten Tag, begabt für Wasser. */
	const teen = (style: Style, temperament: PetState["temperament"]) =>
		enterNextStage(
			played(style, { stage: "teen", form: "teen-balanced", temperament }),
			CATALOG,
			BALANCE,
		);

	it("steht im Zustand, wenn die Form ohne sie eine andere wäre", () => {
		const born = teen({ waterbaby: 0.2 }, { waterbaby: 0.5 });
		expect(born).toMatchObject({
			form: "adult-swimmer",
			formGift: "waterbaby",
		});
	});

	it("steht nicht da, wenn das Spielen allein gereicht hätte", () => {
		const played = teen({ waterbaby: 0.6 }, { waterbaby: 0.5 });
		expect(played).toMatchObject({ form: "adult-swimmer", formGift: null });
	});

	it("steht nicht da, wenn genau das am liebsten gespielt wurde, auch gegen volle Erziehung", () => {
		expect(
			teen(
				{ waterbaby: 0.6, discipline: 100, tallies: slip },
				{ waterbaby: 0.5 },
			),
		).toMatchObject({ form: "adult-swimmer", formGift: null });
	});

	it("steht auch da, wenn dieselbe Form sonst von der Erziehung käme", () => {
		const child = enterNextStage(
			played(
				{ curious: 0.1, discipline: 10 },
				{ stage: "baby", form: "baby", temperament: { curious: 0.6 } },
			),
			CATALOG,
			BALANCE,
		);
		expect(child).toMatchObject({ form: "child-lively", formGift: "curious" });
	});

	it("liegt die Begabung gleichauf mit dem Gespielten, zählt das Gespielte", () => {
		expect(teen({ diligent: 0.7 }, { cuddly: 0.7 })).toMatchObject({
			form: "adult-acrobat",
			formGift: null,
		});
	});

	it("steht nicht da, wenn eine andere Vorliebe oder die Erziehung gewann", () => {
		expect(teen({ nimble: 0.9 }, { waterbaby: 0.5 })).toMatchObject({
			form: "adult-playful",
			formGift: null,
		});
		expect(
			teen({ discipline: 100, tallies: slip }, { waterbaby: 0.5 }),
		).toMatchObject({ form: "adult-dutiful", formGift: null });
	});

	it("bleibt als Senior stehen: Die Form ist dieselbe", () => {
		const adult = teen({ waterbaby: 0.2 }, { waterbaby: 0.5 });
		expect(enterNextStage(adult, CATALOG, BALANCE)).toMatchObject({
			stage: "senior",
			form: "adult-swimmer",
			formGift: "waterbaby",
		});
	});
});

describe("Geheimformen", () => {
	const clean = {
		child: { careMistakes: 0, affectionDays: 3, strokes: 0 },
		teen: { careMistakes: 0, affectionDays: 7, strokes: 30 },
	};

	/** Der Stil, der den Stern verdient: vielseitig, nichts versäumt. */
	const star = {
		discipline: 100,
		nimble: 0.5,
		cuddly: 0.5,
		curious: 0.5,
		waterbaby: 0.5,
		tallies: clean,
	};

	it("Stern: makellose Jugend, volle Erziehung, jeden Tag Zuwendung, vielseitig", () => {
		expect(pick("adult", star)).toBe("secret-star");
	});

	it("Stern nicht bei einem normalen guten Spiel", () => {
		// Fehlerfrei und voll erzogen, aber an zwei Tagen keine Zuwendung.
		const gap = {
			...clean,
			teen: { careMistakes: 0, affectionDays: 5, strokes: 0 },
		};
		expect(pick("adult", { ...star, tallies: gap })).not.toBe("secret-star");
		// … oder nicht vielseitig: nur drei Vorlieben deutlich
		expect(pick("adult", { ...star, nimble: 0.2 })).not.toBe("secret-star");
		expect(pick("adult", { ...star, cuddly: 0.2 })).not.toBe("secret-star");
		// … oder nur erzogen und fehlerfrei gepflegt: Das ergibt die brave Form.
		expect(pick("adult", { discipline: 100, tallies: clean })).toBe(
			"adult-dutiful",
		);
	});

	it("Stern nicht bei einem einzigen Pflegefehler – auch nicht als Baby", () => {
		const slip = {
			...clean,
			teen: { careMistakes: 1, affectionDays: 7, strokes: 0 },
		};
		expect(pick("adult", { ...star, tallies: slip })).not.toBe("secret-star");
		const baby = {
			...clean,
			baby: { careMistakes: 1, affectionDays: 1, strokes: 0 },
		};
		expect(pick("adult", { ...star, tallies: baby })).not.toBe("secret-star");
		expect(pick("adult", { ...star, discipline: 75 })).not.toBe("secret-star");
	});

	it("Herz: an fast jedem Tag der Jugend Zuwendung und sehr verschmust", () => {
		const loved = { teen: { careMistakes: 3, affectionDays: 7, strokes: 30 } };
		expect(pick("adult", { cuddly: 0.95, tallies: loved })).toBe(
			"secret-heart",
		);
	});

	it("Herz nicht: zwei Tage ohne Zuwendung oder nicht verschmust genug", () => {
		const gap = { teen: { careMistakes: 0, affectionDays: 5, strokes: 0 } };
		const loved = { teen: { careMistakes: 3, affectionDays: 7, strokes: 30 } };
		expect(pick("adult", { cuddly: 0.95, tallies: gap })).toBe("adult-cuddly");
		expect(pick("adult", { cuddly: 0.85, tallies: loved })).toBe(
			"adult-cuddly",
		);
	});

	it("Mond: überwiegend am Abend gepflegt", () => {
		expect(pick("adult", { evening: 0.71, nimble: 0.9 })).toBe("secret-moon");
		expect(pick("adult", { evening: 0.69, nimble: 0.9 })).toBe("adult-playful");
	});

	it("lassen einen Tag Spielraum: Der Tag des Stufenwechsels fällt je nach Uhrzeit der alten oder der neuen Stufe zu", () => {
		const nine = {
			...clean,
			teen: { careMistakes: 0, affectionDays: 6, strokes: 0 },
		};
		expect(pick("adult", { ...star, tallies: nine })).toBe("secret-star");
		const six = { teen: { careMistakes: 3, affectionDays: 6, strokes: 30 } };
		expect(pick("adult", { cuddly: 0.95, tallies: six })).toBe("secret-heart");
	});

	it("gibt es nicht geschenkt: Das angeborene Temperament zählt für sie nicht", () => {
		const loved = { teen: { careMistakes: 3, affectionDays: 7, strokes: 30 } };
		// Erworben 0,7, angeboren 0,25: zusammen über der Schwelle des Herzens.
		const gifted = played(
			{ cuddly: 0.7, tallies: loved },
			{ temperament: { cuddly: 0.25, "night-owl": 0.29 } },
		);
		expect(chooseForm("adult", gifted).id).toBe("adult-cuddly");
		// Für die gewöhnliche Form zählt es dagegen mit: 0,2 erworben wären zu wenig.
		const tempered = played({ cuddly: 0.2 }, { temperament: { cuddly: 0.25 } });
		expect(chooseForm("adult", tempered).id).toBe("adult-cuddly");
		expect(chooseForm("adult", played({ cuddly: 0.2 })).id).toBe(
			"adult-balanced",
		);
		// Abends gepflegt 0,5 plus Nachteule von Geburt: kein Mond.
		const owl = played(
			{ evening: 0.5, nimble: 0.9 },
			{ temperament: { "night-owl": 0.29 } },
		);
		expect(chooseForm("adult", owl).id).toBe("adult-playful");
	});

	it("haben Vorrang in der Reihenfolge Stern, Herz, Mond", () => {
		const all = { ...star, cuddly: 0.95, evening: 1 };
		expect(pick("adult", all)).toBe("secret-star");
		expect(pick("adult", { ...all, discipline: 50 })).toBe("secret-heart");
		expect(pick("adult", { ...all, discipline: 50, cuddly: 0.5 })).toBe(
			"secret-moon",
		);
	});

	it("gibt es erst als Erwachsene", () => {
		const all = { ...star, cuddly: 0.95, evening: 1 };
		expect(pick("teen", all)).toBe("teen-gentle");
	});
});

describe("Jede Form ist erreichbar", () => {
	/** Ein Spielverlauf: je Stufenwechsel der Stil, mit dem bis dahin gespielt wurde. */
	const life = (...styles: Style[]) => {
		let current = initialState(60, null);
		const path = [current.form];
		for (const style of styles) {
			current = enterNextStage({
				...played(style),
				stage: current.stage,
				form: current.form,
			});
			path.push(current.form);
		}
		return path;
	};
	const perfect = {
		child: { careMistakes: 0, affectionDays: 3, strokes: 0 },
		teen: { careMistakes: 0, affectionDays: 7, strokes: 30 },
	};

	it("über einen definierten Spielverlauf vom Ei an", () => {
		const gamer: Style = { nimble: 1, discipline: 0 };
		const cuddler: Style = { cuddly: 0.7, discipline: 50 };
		const snacker: Style = { gourmet: 1, discipline: 50 };
		const paths = [
			life({}, gamer, gamer, gamer),
			life({}, cuddler, cuddler, cuddler),
			life({}, snacker, snacker, snacker),
			life({}, cuddler, cuddler, {
				discipline: 100,
				tallies: { teen: { careMistakes: 1, affectionDays: 2, strokes: 0 } },
			}),
			life({}, gamer, gamer, { discipline: 0 }),
			life({}, snacker, {}, { nimble: 0.3, cuddly: 0.3 }),
			life({}, gamer, gamer, { ...gamer, evening: 0.9 }),
			life({}, cuddler, cuddler, {
				cuddly: 1,
				tallies: perfect,
				discipline: 50,
			}),
			life({}, cuddler, cuddler, {
				discipline: 100,
				nimble: 0.5,
				cuddly: 0.5,
				curious: 0.5,
				waterbaby: 0.5,
				tallies: perfect,
			}),
			// Nichts Besonderes: auf jeder Stufe ausgeglichen
			life({}, {}, {}, {}),
			// Neugierig, Wasserratte, fleißig
			life({}, { curious: 1 }, { curious: 1 }, { curious: 1 }),
			life({}, { waterbaby: 1 }, { waterbaby: 1 }, { waterbaby: 1 }),
			life(
				{},
				{ diligent: 1 },
				{ diligent: 0.6, curious: 0.3 },
				{ diligent: 1 },
			),
		];
		expect(paths).toEqual([
			["egg", "baby", "child-lively", "teen-wild", "adult-playful"],
			["egg", "baby", "child-gentle", "teen-gentle", "adult-cuddly"],
			["egg", "baby", "child-gentle", "teen-round", "adult-gourmand"],
			["egg", "baby", "child-gentle", "teen-gentle", "adult-dutiful"],
			["egg", "baby", "child-lively", "teen-wild", "adult-rascal"],
			["egg", "baby", "child-gentle", "teen-balanced", "adult-balanced"],
			["egg", "baby", "child-lively", "teen-wild", "secret-moon"],
			["egg", "baby", "child-gentle", "teen-gentle", "secret-heart"],
			["egg", "baby", "child-gentle", "teen-gentle", "secret-star"],
			["egg", "baby", "child-balanced", "teen-balanced", "adult-balanced"],
			["egg", "baby", "child-lively", "teen-explorer", "adult-explorer"],
			["egg", "baby", "child-splashy", "teen-splashy", "adult-swimmer"],
			["egg", "baby", "child-splashy", "teen-explorer", "adult-acrobat"],
		]);
		const reached = new Set(paths.flat());
		expect([...reached].sort()).toEqual(
			CATALOG.forms.map((form) => form.id).sort(),
		);
	});

	it("ohne dass ein früherer Weg etwas verbaut", () => {
		// Vom sanften Kind zur wilden Jugend zur verschmusten Erwachsenenform.
		expect(
			life({}, { cuddly: 1, discipline: 100 }, { nimble: 1 }, { cuddly: 0.7 }),
		).toEqual(["egg", "baby", "child-gentle", "teen-wild", "adult-cuddly"]);
	});
});

describe("Stufenwechsel", () => {
	it("setzt Stufe, Form und den Beginn der neuen Stufe", () => {
		const teen = played(
			{ nimble: 0.9 },
			{ stage: "teen", form: "teen-wild", weight: 23 },
		);
		const adult = enterNextStage(teen);
		expect(adult).toMatchObject({
			stage: "adult",
			form: "adult-playful",
			stageEnteredAt: teen.livedMinutes,
		});
	});

	it("lässt das Gewicht als Senior gleich, weil das Normalgewicht gleich bleibt", () => {
		const adult = played(
			{},
			{ stage: "adult", form: "adult-rascal", weight: 28 },
		);
		expect(enterNextStage(adult).weight).toBe(28);
	});

	it("behält als Senior die Form", () => {
		for (const form of formsOf("adult")) {
			const adult = played({ nimble: 1 }, { stage: "adult", form: form.id });
			expect(enterNextStage(adult)).toMatchObject({
				stage: "senior",
				form: form.id,
			});
		}
	});

	it("setzt die Gutschrift für Hilfe zurück, bei jedem Wechsel", () => {
		const child = played(
			{},
			{ stage: "child", form: "child-lively", stageCredit: 500 },
		);
		expect(enterNextStage(child).stageCredit).toBe(0);
	});

	it("ändert am Ende des Lebens nichts mehr", () => {
		const senior = played({}, { stage: "senior", form: "adult-cuddly" });
		expect(enterNextStage(senior)).toBe(senior);
	});

	it("lässt die Blöcke der Pflegefehler neu beginnen und sonst alles, wie es ist", () => {
		const timers = {
			...initialState(60, null).timers,
			fullnessProgress: 1234,
			hungryMinutes: 145,
			sadMinutes: 105,
			dirtyMinutes: 200,
			sickMinutes: 50,
			criticalMinutes: 7,
			lightOnAsleepMinutes: 33,
		};
		const mistakeDays = { hunger: { day: 3, count: 1 } };
		const baby = played(
			{},
			{ stage: "baby", form: "baby", timers, mistakeDays },
		);
		const child = enterNextStage(baby);
		expect(child.timers).toEqual({
			...timers,
			hungryBlockFrom: 145,
			sadBlockFrom: 105,
			dirtyBlockFrom: 200,
		});
		expect(child.mistakeDays).toEqual(mistakeDays);
	});

	/** Ein hungriges Baby kurz vor dem Wechsel zum Kind; die Laune wird versorgt. */
	const hungryBaby = (
		hungryMinutes: number,
		change: Partial<PetState> = {},
	) => ({
		...initialState(60, null),
		stage: "baby",
		form: "baby",
		fullness: 0 as const,
		mood: 4 as const,
		minute: 120,
		livedMinutes: 10 + DAY - 1,
		stageEnteredAt: 10,
		timers: { ...initialState(60, null).timers, hungryMinutes },
		...change,
	});
	const starve = (from: PetState, minutes: number, balance = BALANCE) => {
		let current = from;
		for (let i = 0; i < minutes; i++)
			current = { ...tick(current, pet, undefined, balance), mood: 4 };
		return current;
	};
	const noSickness = {
		...BALANCE,
		sickness: { ...BALANCE.sickness, chanceFromHungerMistake: 0 },
	};

	it("gibt der neuen Stufe eine frische Frist: Was das Baby ansammelte, wird nicht ihr Fehler", () => {
		// Kurz vor der Frist hungrig als Baby. Ohne den Wechsel käme der Fehler bald.
		const child = starve(hungryBaby(EMPTY - 35), 1, noSickness);
		expect(child.stage).toBe("child");
		const soon = starve(child, 40, noSickness);
		expect(soon.tallies).toEqual({});
		// Der erste Fehler des Kindes: eine volle Frist nach dem Wechsel.
		expect(starve(child, EMPTY - 1, noSickness).tallies).toEqual({});
		expect(starve(child, EMPTY, noSickness).tallies).toEqual({
			child: { careMistakes: 1, affectionDays: 0, strokes: 0 },
		});
	});

	it("verschiebt dabei nicht, wann Mochipo vor Hunger kritisch wird", () => {
		// 700 Minuten hungrig: Kritisch wird es nach 720, also 20 Minuten später –
		// mit oder ohne Stufenwechsel dazwischen.
		const withChange = starve(hungryBaby(700), 19, noSickness);
		expect(withChange).toMatchObject({ stage: "child", health: "healthy" });
		expect(starve(withChange, 1, noSickness).health).toBe("critical");
		const without = hungryBaby(700, { stageEnteredAt: 10 + DAY });
		expect(starve(without, 19, noSickness)).toMatchObject({
			stage: "baby",
			health: "healthy",
		});
		expect(starve(without, 20, noSickness).health).toBe("critical");
	});

	it("lässt ein kritisches Mochipo kritisch – auch mit Fristen, die nicht ineinander aufgehen", () => {
		const odd = {
			...noSickness,
			careMistakes: { ...BALANCE.careMistakes, emptyMinutes: 200 },
		};
		const critical = hungryBaby(750, {
			health: "critical",
			timers: {
				...initialState(60, null).timers,
				hungryMinutes: 750,
				criticalMinutes: 500,
			},
		});
		const child = starve(critical, 1, odd);
		expect(child).toMatchObject({ stage: "child", health: "critical" });
		expect(child.timers.criticalMinutes).toBe(501);
	});

	it("beginnt nach dem Füttern wieder bei null, ohne Rest aus der alten Stufe", () => {
		const child = starve(hungryBaby(145), 1, noSickness);
		expect(child.timers.hungryBlockFrom).toBe(146);
		const fed = applyAction(child, { at: 0, kind: "meal" }, pet);
		expect(fed.ok && fed.state.timers).toMatchObject({
			hungryMinutes: 0,
			hungryBlockFrom: 0,
		});
	});

	it("behält beim Stufenwechsel den Anteil am Normalgewicht", () => {
		const child = played(
			{},
			{ stage: "child", form: "child-lively", weight: 13 },
		);
		// Kind 10 g, Jugend 20 g: 130 % bleiben 130 %
		expect(enterNextStage(child).weight).toBeCloseTo(26);
	});

	it("hält beim Stufenwechsel die Grenzen aus den Zahlen ein", () => {
		const heavy = {
			...BALANCE,
			weight: { ...BALANCE.weight, minPercent: 200 },
		};
		const child = played(
			{},
			{ stage: "child", form: "child-lively", weight: 13 },
		);
		expect(enterNextStage(child, undefined, heavy).weight).toBe(40);
	});

	it("wartet, bis Mochipo wach ist", () => {
		const due = played(
			{},
			{ stage: "child", form: "child-lively", stageEnteredAt: 0, asleep: true },
		);
		expect(grow(due).stage).toBe("child");
		expect(grow({ ...due, asleep: false }).stage).toBe("teen");
	});
});

describe("Ein Leben im Minutentakt", () => {
	/** Lässt die Zeit laufen; die Werte werden jede Minute aufgefüllt. */
	const live = (from: PetState, minutes: number, who = pet) => {
		let current = from;
		for (let i = 0; i < minutes; i++) {
			const next = tick(current, who);
			// Gut versorgt, und abends macht jemand das Licht aus.
			current = {
				...next,
				fullness: 4,
				mood: 4,
				lightOn: next.asleep ? false : next.lightOn,
			};
		}
		return current;
	};

	it("schlüpft nach genau zehn Minuten", () => {
		expect(live(initialState(60, null), 9)).toMatchObject({
			stage: "egg",
			form: "egg",
		});
		expect(live(initialState(60, null), 10)).toMatchObject({
			stage: "baby",
			form: "baby",
			stageEnteredAt: 10,
			weight: 5,
		});
	});

	it("geht durch alle Stufen und endet friedlich", () => {
		const stages: [string, number][] = [];
		let current = initialState(60, null);
		while (!current.death && current.minute < 60 * DAY) {
			const next = live(current, 1);
			if (next.stage !== current.stage) stages.push([next.stage, next.minute]);
			current = next;
		}
		// Das Ei erscheint um 12 Uhr: Jeder Wechsel fällt auf 12:10 Uhr, Mochipo ist wach.
		expect(stages).toEqual([
			["baby", 10],
			["child", 10 + 1 * DAY],
			["teen", 10 + 4 * DAY],
			["adult", 10 + 11 * DAY],
			// Keine Fehler, keine Zuwendung: 21 Tage erwachsen.
			["senior", 10 + 32 * DAY],
		]);
		expect(current.death).toEqual({
			cause: "old-age",
			minute: 10 + 37 * DAY,
		});
		expect(current.weight).toBe(30);
	});

	it("wählt die Form nach dem Stil, mit dem gespielt wurde", () => {
		const gamer = (state: PetState): PetState => ({
			...state,
			likes: { nimble: 400 },
		});
		let current = gamer(initialState(60, null));
		current = live(current, 10 + 11 * DAY);
		expect(current).toMatchObject({ stage: "adult", form: "adult-playful" });
	});

	it("lässt ein nachts geschlüpftes Baby sofort im Dunkeln schlafen", () => {
		// Das Ei erscheint um 1 Uhr nachts und schlüpft um 1:10 Uhr. Rohes Ticken, ohne Hilfe.
		const night = { createdAt: Date.UTC(2027, 0, 10, 0, 0), seed: 1 };
		let baby = initialState(60, null);
		for (let i = 0; i < 10; i++) baby = tick(baby, night);
		expect(baby).toMatchObject({
			stage: "baby",
			asleep: true,
			lightOn: false,
		});
		for (let i = 0; i < 90; i++) baby = tick(baby, night);
		expect(baby.tallies).toEqual({});
		expect(baby.timers.lightOnAsleepMinutes).toBe(0);
	});

	it("verschiebt einen Wechsel, der in die Nacht fällt, auf das Aufwachen", () => {
		const night = { createdAt: Date.UTC(2027, 0, 10, 0, 0), seed: 1 };
		const baby = live(initialState(60, null), 10, night);
		// Einen Tag später um 1:10 Uhr wäre das Kind fällig – es schläft noch.
		const due = live(baby, DAY, night);
		expect(due).toMatchObject({ stage: "baby", asleep: true });
		// Um 6:30 Uhr wacht es auf und ist ein Kind.
		const morning = live(due, 5 * 60 + 20, night);
		expect(morning).toMatchObject({ stage: "child", asleep: false });
		expect(morning.stageEnteredAt).toBe(morning.livedMinutes);
		expect(morning.tallies).toEqual({});
	});

	it("entwickelt sich nicht mehr in der Minute des Todes", () => {
		// Die Jugend wäre fällig, aber Mochipo verhungert in derselben Minute.
		const dying: PetState = {
			...initialState(60, null),
			stage: "child",
			form: "child-lively",
			fullness: 0,
			health: "critical",
			livedMinutes: 3 * DAY - 1,
			timers: {
				...initialState(60, null).timers,
				hungryMinutes: BALANCE.critical.afterHungryMinutes,
				criticalMinutes: BALANCE.critical.deathAfterMinutes - 1,
			},
		};
		expect(tick(dying, pet)).toMatchObject({
			stage: "child",
			health: "dead",
		});
	});

	it("fragt nach dem Wechsel die Schlafzeit aus dem Katalog", () => {
		// Ein Katalog, in dem das Baby mittags schläft: Es schlüpft um 12:10 Uhr und schläft.
		const catalog: Catalog = {
			...CATALOG,
			stages: CATALOG.stages.map((stage) =>
				stage.id === "baby"
					? { ...stage, sleep: { from: 12 * 60, to: 13 * 60 } }
					: stage,
			),
		};
		let baby = initialState(60, null);
		for (let i = 0; i < 10; i++) baby = tick(baby, pet, catalog);
		expect(baby).toMatchObject({ stage: "baby", asleep: true, lightOn: false });
	});

	it("steht im Urlaubs-Modus still", () => {
		const paused = { ...initialState(60, null), vacation: { since: 0 } };
		expect(live(paused, 3 * DAY).stage).toBe("egg");
	});
});

describe("Reifeform", () => {
	const fourteen = BALANCE.bloom.afterMinutes;
	const adult = (tally: StageTally, change: Partial<PetState> = {}) =>
		played(
			{ tallies: { adult: tally } },
			{
				stage: "adult",
				form: "adult-cuddly",
				stageEnteredAt: 100,
				livedMinutes: 100 + fourteen,
				...change,
			},
		);
	const good = {
		careMistakes: 3,
		affectionDays: 10,
		strokes: BALANCE.bloom.minStrokes,
	};

	it("blüht nach 14 Tagen als Erwachsener auf, wenn die Pflege in dieser Zeit stimmt", () => {
		expect(grow(adult(good)).growths).toEqual(["bloom"]);
	});

	it("bleibt aus, wenn das gezählte Streicheln knapp fehlt – nur besonders Eifrige blühen auf", () => {
		const almost = { ...good, strokes: BALANCE.bloom.minStrokes - 1 };
		expect(grow(adult(almost)).growths).toEqual([]);
		// Streicheln aus der Jugend zählt nicht mit
		const earlier = played(
			{
				tallies: {
					teen: { careMistakes: 0, affectionDays: 0, strokes: 99 },
					adult: almost,
				},
			},
			{
				stage: "adult",
				form: "adult-cuddly",
				stageEnteredAt: 100,
				livedMinutes: 100 + fourteen,
			},
		);
		expect(grow(earlier).growths).toEqual([]);
	});

	it("bleibt aus bei vier Pflegefehlern oder nur neun Tagen mit Zuwendung", () => {
		expect(
			grow(adult({ ...good, careMistakes: 4, affectionDays: 14 })).growths,
		).toEqual([]);
		expect(
			grow(adult({ ...good, careMistakes: 0, affectionDays: 9 })).growths,
		).toEqual([]);
	});

	it("zählt nur die Zeit als Erwachsener, nicht das Leben davor", () => {
		const past = played(
			{
				tallies: {
					teen: { careMistakes: 9, affectionDays: 0, strokes: 0 },
					adult: good,
				},
			},
			{
				stage: "adult",
				form: "adult-cuddly",
				stageEnteredAt: 100,
				livedMinutes: 100 + fourteen,
			},
		);
		expect(grow(past).growths).toEqual(["bloom"]);
	});

	it("wird genau einmal geprüft: in der Minute, in der die 14 Tage voll sind", () => {
		expect(
			grow(adult(good, { livedMinutes: 100 + fourteen - 1 })).growths,
		).toEqual([]);
		expect(
			grow(adult(good, { livedMinutes: 100 + fourteen + 1 })).growths,
		).toEqual([]);
		const bloomed = grow(adult(good));
		expect(grow(bloomed).growths).toEqual(["bloom"]);
	});

	it("blüht auch im Schlaf auf und bleibt als Senior erhalten", () => {
		expect(grow(adult(good, { asleep: true })).growths).toEqual(["bloom"]);
		const senior = enterNextStage({ ...adult(good), growths: ["bloom"] });
		expect(senior).toMatchObject({ stage: "senior", growths: ["bloom"] });
	});

	it("gibt es nur für Erwachsene", () => {
		// Die Zähler der Erwachsenenzeit würden passen – aber Mochipo ist in der Jugend.
		const teen = adult(good, { stage: "teen", form: "teen-round" });
		expect(grow(teen).growths).toEqual([]);
	});

	it("zählt für Bedingungen an Zügen nur das Erworbene, nicht das Angeborene", () => {
		// Eine erfundene Reifung für sehr Verschmuste.
		const catalog: Catalog = {
			...CATALOG,
			growths: [
				{
					id: "blush",
					stage: "adult",
					afterMinutes: fourteen,
					requires: [{ kind: "trait-at-least", trait: "cuddly", value: 0.8 }],
				},
			],
		};
		const born = { temperament: { cuddly: 0.15 } };
		// Erworben 0,7 – mit dem Angeborenen 0,85, aber das zählt hier nicht.
		const cuddled = (value: number) => {
			const grown = adult(good, born);
			return {
				...grown,
				likes: played({ cuddly: value }).likes,
				likesAt: grown.livedMinutes,
			};
		};
		const almost = cuddled(0.7);
		expect(traitsOf(almost).cuddly).toBeGreaterThan(0.8);
		expect(grow(almost, catalog).growths).toEqual([]);
		// Erworben 0,85 – verdient.
		const earned = cuddled(0.85);
		expect(grow(earned, catalog).growths).toEqual(["blush"]);
	});

	it("bleibt erhalten, wenn in derselben Minute die Stufe wechselt", () => {
		// Ein Katalog, in dem die Erwachsenenzeit genau so lang ist wie die Frist der Reifeform.
		const catalog: Catalog = {
			...CATALOG,
			stages: CATALOG.stages.map((stage) =>
				stage.id === "adult"
					? { ...stage, duration: { kind: "fixed", minutes: fourteen } }
					: stage,
			),
		};
		expect(grow(adult(good), catalog)).toMatchObject({
			stage: "senior",
			growths: ["bloom"],
		});
	});

	it("kommt im Minutentakt zur rechten Zeit", () => {
		let current = adult(good, {
			minute: 0,
			livedMinutes: 100 + fourteen - 2,
		});
		current = { ...tick(current, pet), fullness: 4, mood: 4 };
		expect(current.growths).toEqual([]);
		current = { ...tick(current, pet), fullness: 4, mood: 4 };
		expect(current.growths).toEqual(["bloom"]);
	});
});

describe("Wahl im Einzelnen", () => {
	it("nimmt bei Gleichstand den früheren Eintrag des Katalogs", () => {
		const tie: Catalog = {
			...CATALOG,
			forms: [
				...CATALOG.forms.filter((form) => form.stage !== "child"),
				{
					id: "child-first",
					stage: "child",
					fallback: true,
					affinity: {
						combine: "strongest",
						traits: [{ trait: "nimble", weight: 1 }],
					},
				},
				{
					id: "child-second",
					stage: "child",
					affinity: {
						combine: "strongest",
						traits: [{ trait: "nimble", weight: 1 }],
					},
				},
			],
		};
		expect(chooseForm("child", played({ nimble: 0.6 }), tie).id).toBe(
			"child-first",
		);
	});

	it("rechnet die Züge mit den Zahlen, die man hereingibt", () => {
		// Mit strengerem Maß für eine Vorliebe reicht derselbe Stil nicht mehr.
		const strict = {
			...BALANCE,
			likes: { ...BALANCE.likes, shareForFull: 1.5 },
		};
		const gamer = played({ nimble: 0.9 });
		expect(chooseForm("adult", gamer).id).toBe("adult-playful");
		expect(chooseForm("adult", gamer, undefined, strict).id).toBe(
			"adult-balanced",
		);
		const teen = { ...gamer, stage: "teen", form: "teen-wild" };
		expect(enterNextStage(teen, undefined, strict).form).toBe("adult-balanced");
	});

	it("lässt einen Vorsprung gelten, der genau die Schwelle trifft", () => {
		// 0,9 gegen 0,8: Im Rechner ist die Differenz knapp kleiner als 0,1.
		expect(pick("adult", { nimble: 0.9, cuddly: 0.8 })).toBe("adult-playful");
	});
});

describe("Erweiterung nur über Daten", () => {
	it("wählt eine weitere Form, sobald sie im Katalog steht", () => {
		const catalog: Catalog = {
			...CATALOG,
			forms: [
				...CATALOG.forms,
				{
					id: "teen-dreamy",
					stage: "teen",
					affinity: {
						combine: "strongest",
						traits: [{ trait: "night-owl", weight: 1 }],
					},
				},
			],
		};
		expect(checkCatalog(catalog)).toEqual([]);
		const owl = played({ evening: 0.9 });
		expect(chooseForm("teen", owl, catalog).id).toBe("teen-dreamy");
		expect(chooseForm("teen", owl).id).toBe("teen-balanced");
	});

	it("geht durch eine weitere Stufe mit eigener Form und eigener Reifung", () => {
		const catalog: Catalog = {
			...CATALOG,
			stages: [
				...CATALOG.stages.map((stage) =>
					stage.id === "senior" ? { ...stage, next: "spirit" } : stage,
				),
				{
					...BALANCE.stages.senior,
					id: "spirit",
					next: null,
					keepsForm: false,
					duration: { kind: "fixed", minutes: 2 * DAY },
				},
			],
			forms: [
				...CATALOG.forms,
				{ id: "spirit", stage: "spirit", fallback: true },
			],
			growths: [
				...CATALOG.growths,
				{ id: "glow", stage: "spirit", afterMinutes: 60, requires: [] },
			],
		};
		expect(checkCatalog(catalog)).toEqual([]);
		let current: PetState = played(
			{},
			{
				stage: "senior",
				form: "adult-cuddly",
				stageEnteredAt: 10 * DAY - 5 * DAY + 1,
				minute: 0,
			},
		);
		const run = (minutes: number) => {
			for (let i = 0; i < minutes; i++)
				current = { ...tick(current, pet, catalog), fullness: 4, mood: 4 };
			return current;
		};
		expect(run(1)).toMatchObject({
			stage: "spirit",
			form: "spirit",
			death: null,
		});
		expect(run(60).growths).toEqual(["glow"]);
		expect(run(2 * DAY - 61).death).toBeNull();
		expect(run(1).death?.cause).toBe("old-age");
	});

	it("richtet sich nach den Schwellen der Stufe aus dem Katalog", () => {
		const strict: Catalog = {
			...CATALOG,
			stages: CATALOG.stages.map((stage) =>
				stage.id === "adult"
					? { ...stage, choice: { minScore: 0.95, minLead: 0 } }
					: stage,
			),
		};
		const gamer = played({ nimble: 0.9 });
		expect(chooseForm("adult", gamer).id).toBe("adult-playful");
		expect(chooseForm("adult", gamer, strict).id).toBe("adult-balanced");
	});
});
