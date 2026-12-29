import { describe, expect, it } from "vitest";
import { BALANCE, DAY, HOUR } from "../../core/balance";
import { CATALOG, stageOrder } from "../../core/forms";
import { initialState } from "../../core/state";
import type { PetState } from "../../core/types";
import {
	ageOf,
	disciplineParts,
	favouritesOf,
	livedDays,
	seenState,
	stageProgress,
	vacationDaysLeft,
	weightOf,
} from "./status";

const state = (change: Partial<PetState> = {}): PetState => ({
	...initialState(60, null),
	stage: "baby",
	form: "baby",
	...change,
});

describe("Was es gerade mag", () => {
	const child = (change: Partial<PetState>) =>
		state({ stage: "child", form: "child-balanced", ...change });

	it("nennt die stärkste Vorliebe, gespielt oder angeboren", () => {
		expect(favouritesOf(child({ likes: { cuddly: 9, nimble: 2 } }))).toEqual([
			"cuddly",
		]);
		expect(
			favouritesOf(child({ temperament: { waterbaby: 0.5, nimble: 0.1 } })),
		).toEqual(["waterbaby"]);
	});

	it("nennt zwei, wenn sie gleichauf liegen, nie mehr", () => {
		const even = { curious: 5, diligent: 5 };
		expect(favouritesOf(child({ likes: even }))).toEqual([
			"curious",
			"diligent",
		]);
		expect(favouritesOf(child({ likes: { ...even, cuddly: 5 } }))).toHaveLength(
			2,
		);
	});

	it("nennt nichts, solange keine deutlich ist", () => {
		expect(favouritesOf(child({}))).toEqual([]);
		expect(favouritesOf(child({ likes: { nimble: 0.5 } }))).toEqual([]);
	});
});

describe("Alter", () => {
	it("zeigt das Ei ohne Alter", () => {
		expect(ageOf(state({ stage: "egg", livedMinutes: 5 }))).toEqual({
			unit: "egg",
		});
	});

	it("zählt am ersten Tag Stunden, danach Tage", () => {
		expect(ageOf(state({ livedMinutes: 30 }))).toEqual({
			unit: "hours",
			count: 0,
		});
		expect(ageOf(state({ livedMinutes: 5 * HOUR + 59 }))).toEqual({
			unit: "hours",
			count: 5,
		});
		expect(ageOf(state({ livedMinutes: DAY }))).toEqual({
			unit: "days",
			count: 1,
		});
		expect(ageOf(state({ livedMinutes: 12 * DAY + 23 * HOUR }))).toEqual({
			unit: "days",
			count: 12,
		});
	});
});

describe("Gelebte Tage", () => {
	it("zählt angefangene Tage, mindestens einen", () => {
		expect(livedDays(0)).toBe(1);
		expect(livedDays(DAY)).toBe(1);
		expect(livedDays(DAY + 1)).toBe(2);
		expect(livedDays(3 * DAY - HOUR)).toBe(3);
	});
});

describe("Stufen", () => {
	it("zeigt den Weg vom Ei bis zum Senior in der Reihenfolge des Katalogs", () => {
		expect(stageOrder()).toEqual([
			"egg",
			"baby",
			"child",
			"teen",
			"adult",
			"senior",
		]);
	});

	it("bricht den Weg bei einem Kreis im Katalog ab", () => {
		const looped = {
			...CATALOG,
			stages: CATALOG.stages.map((stage) =>
				stage.id === "child" ? { ...stage, next: "baby" } : stage,
			),
		};
		expect(stageOrder(looped)).toEqual(["egg", "baby", "child"]);
	});

	it("zeigt bei fester Dauer, wie weit die Stufe ist, mit der Hilfe beim Schlüpfen", () => {
		expect(
			stageProgress(
				state({ livedMinutes: 20 * HOUR, stageEnteredAt: 8 * HOUR }),
			),
		).toBe(0.5);
		expect(
			stageProgress(
				state({
					stage: "egg",
					livedMinutes: 3,
					stageEnteredAt: 0,
					stageCredit: 2,
				}),
			),
		).toBe(0.5);
		expect(
			stageProgress(state({ livedMinutes: 30 * HOUR, stageEnteredAt: 0 })),
		).toBe(1);
	});

	it("zeigt beim Senior keinen Fortschritt, der den Abschied ankündigt", () => {
		expect(
			stageProgress(
				state({
					stage: "senior",
					livedMinutes: 40 * DAY,
					stageEnteredAt: 38 * DAY,
				}),
			),
		).toBeNull();
	});

	it("zeigt bei den Erwachsenen keinen Fortschritt, weil die Dauer an der Pflege hängt", () => {
		expect(
			stageProgress(
				state({ stage: "adult", livedMinutes: 20 * DAY, stageEnteredAt: 0 }),
			),
		).toBeNull();
	});
});

describe("Gewicht", () => {
	const normal = BALANCE.stages.child.normalWeight;
	const child = (weight: number) => weightOf(state({ stage: "child", weight }));

	it("misst am Normalgewicht der Stufe", () => {
		expect(child(normal).band).toBe("fine");
		expect(child(normal).grams).toBe(normal);
		expect(child(normal * 0.5).band).toBe("light");
		expect(child(normal * 2).band).toBe("round");
		expect(child(normal + 0.4).grams).toBe(normal);
	});

	it("legt jeden Bereich auf ein Drittel der Skala, außerhalb bleibt der Zeiger am Rand", () => {
		const { lightBelowPercent, roundAbovePercent } = BALANCE.weight;
		expect(child((normal * lightBelowPercent) / 100).scale).toBeCloseTo(1 / 3);
		expect(child((normal * roundAbovePercent) / 100).scale).toBeCloseTo(2 / 3);
		expect(child(0).scale).toBe(0);
		expect(child(normal * 50).scale).toBe(1);
		const steps = [1, 4, 8, 12, 20, 30, 60].map((grams) => child(grams).scale);
		expect(steps).toEqual([...steps].sort((a, b) => a - b));
	});
});

describe("Erziehung", () => {
	it("füllt je 25 % einen von vier Abschnitten", () => {
		expect(disciplineParts(0)).toEqual([0, 0, 0, 0]);
		expect(disciplineParts(50)).toEqual([1, 1, 0, 0]);
		expect(disciplineParts(65)).toEqual([1, 1, 0.6, 0]);
		expect(disciplineParts(100)).toEqual([1, 1, 1, 1]);
		expect(disciplineParts(140)).toEqual([1, 1, 1, 1]);
	});
});

describe("Gesehener Zustand", () => {
	const child = {
		...initialState(60, null),
		stage: "child",
		form: "child-lively",
		growths: [],
	} as PetState;

	it("zeigt die gesehene Stufe, solange der Moment wartet", () => {
		const seen = seenState(child, { form: "baby", stage: "baby", growths: [] });
		expect(seen.waiting).toBe(true);
		expect(seen.state.stage).toBe("baby");
		expect(seen.state.form).toBe("baby");
	});

	it("zeigt den Kern, wenn alles gesehen ist, nichts gemerkt ist oder der Abschied gesehen ist", () => {
		const same = { form: "child-lively", stage: "child", growths: [] } as const;
		expect(seenState(child, same)).toEqual({ state: child, waiting: false });
		expect(seenState(child, undefined)).toEqual({
			state: child,
			waiting: false,
		});
		expect(
			seenState(child, {
				form: "baby",
				stage: "baby",
				growths: [],
				gone: true,
			}),
		).toEqual({ state: child, waiting: false });
	});
});

describe("Urlaubs-Modus", () => {
	it("zählt die restlichen Tage aufgerundet, am letzten Tag 1", () => {
		expect(vacationDaysLeft({ vacation: null, minute: 0 })).toBeNull();
		expect(vacationDaysLeft({ vacation: { since: 0 }, minute: 0 })).toBe(14);
		expect(vacationDaysLeft({ vacation: { since: 0 }, minute: DAY })).toBe(13);
		expect(
			vacationDaysLeft({ vacation: { since: 0 }, minute: 14 * DAY - 1 }),
		).toBe(1);
	});
});
