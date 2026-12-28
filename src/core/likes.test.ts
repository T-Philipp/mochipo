import { describe, expect, it } from "vitest";
import { applyAction } from "./actions";
import { BALANCE, DAY, HOUR } from "./balance";
import { enterNextStage } from "./evolve";
import { CATALOG } from "./forms";
import { chose, fadedLikes, keepsakeOf, liked, shareOf } from "./likes";
import { initialState } from "./state";
import type { CareAction, Draft, PetState } from "./types";

const pet = { createdAt: Date.UTC(2027, 0, 10, 11, 0), seed: 1 };
const { halfLifeMinutes, prior, shareForFull, keepsakeMin } = BALANCE.likes;

const child = (change: Partial<PetState> = {}): PetState => ({
	...initialState(60, null),
	stage: "child",
	form: "child-lively",
	minute: 14 * 60,
	livedMinutes: 2 * DAY,
	fullness: 2,
	mood: 2,
	weight: 10,
	...change,
});

function done(state: PetState, action: Draft<CareAction>): PetState {
	const result = applyAction(state, { at: 0, ...action } as CareAction, pet);
	if (!result.ok) throw new Error(`abgelehnt: ${result.reason}`);
	return result.state;
}

describe("Vorlieben", () => {
	it("verblassen: nach der Halbwertszeit zählt eine Freude halb", () => {
		const state = { likes: { nimble: 8, curious: 2 }, likesAt: 0 };
		expect(fadedLikes(state, halfLifeMinutes)).toEqual({
			nimble: 4,
			curious: 1,
		});
		expect(fadedLikes(state, 0)).toBe(state.likes);
	});

	it("buchen nach dem Katalog, Unbekanntes als allgemeine Beschäftigung", () => {
		expect(liked(child(), { kind: "play", activity: "hide" }).likes).toEqual({
			curious: 1,
		});
		const unknown = liked(child(), { kind: "play", activity: "erfunden" });
		expect(unknown.likes).toEqual({ nimble: 0.5, curious: 0.5 });
		expect(liked(child(), { kind: "play" }).likes).toEqual(unknown.likes);
		expect(liked(child(), { kind: "wash" })).toEqual(child());
		// Gerichte zählen schwach
		expect(
			liked(child(), { kind: "meal", activity: "meal-soup" }).likes,
		).toEqual({
			cuddly: BALANCE.likes.little,
		});
	});

	it("lassen jüngere Freuden mehr zählen", () => {
		let state = liked(child(), { kind: "play", activity: "hide" });
		state = {
			...state,
			livedMinutes: state.livedMinutes + 4 * halfLifeMinutes,
		};
		state = liked(state, { kind: "play", activity: "blossoms" });
		expect(state.likes.curious).toBeCloseTo(1 / 16);
		expect(state.likes.nimble).toBe(1);
	});

	it("verblassen auch beim Lesen: Altes zählt gegen die Dämpfung weniger", () => {
		const old = child({
			likes: { curious: 6 },
			likesAt: 0,
			livedMinutes: 3 * halfLifeMinutes,
		});
		const shares = shareOf(old);
		expect(shares.curious).toBeCloseTo(6 / 8 / (6 / 8 + prior));
		// Eine Freude jetzt verschiebt nur so viel, wie sie wiegt
		const stroked = liked(old, { kind: "stroke" });
		expect(shareOf(stroked).curious).toBeCloseTo(
			6 / 8 / (6 / 8 + BALANCE.likes.stroke + prior),
		);
	});

	it("lesen den Anteil mit der Dämpfung", () => {
		const shares = shareOf({
			likes: { nimble: 6, cuddly: 2 },
			likesAt: 0,
			livedMinutes: 0,
		});
		expect(shares.nimble).toBeCloseTo(6 / (8 + prior));
		expect(shares.cuddly).toBeCloseTo(2 / (8 + prior));
		expect(shares.waterbaby).toBe(0);
	});

	it("zählen gewählte Gerichte", () => {
		const soup = chose(chose(child(), "meal-soup"), "meal-soup");
		expect(soup.dishes).toEqual({ "meal-soup": 2 });
		expect(chose(child(), undefined).dishes).toEqual({ meal: 1 });
	});

	it("geben ein Andenken nur, wenn eine Vorliebe deutlich ist", () => {
		const strong = 100 * keepsakeMin;
		expect(keepsakeOf(child({ likes: { waterbaby: strong } }))).toEqual({
			stage: "child",
			preference: "waterbaby",
		});
		expect(keepsakeOf(child())).toBeUndefined();
		// Alles gleich verteilt: keine sticht hervor
		const even = {
			nimble: 5,
			curious: 5,
			waterbaby: 5,
			diligent: 5,
			cuddly: 5,
			gourmet: 5,
		};
		const shares = shareOf({ likes: even, likesAt: 0, livedMinutes: 0 });
		expect(shares.nimble / shareForFull).toBeLessThan(keepsakeMin);
		expect(keepsakeOf(child({ likes: even }))).toBeUndefined();
	});

	it("legen das Andenken beim Stufenwechsel ab", () => {
		const teen = enterNextStage(child({ likes: { diligent: 20 } }));
		expect(teen.stage).toBe("teen");
		expect(teen.keepsakes).toEqual([
			{ stage: "child", preference: "diligent" },
		]);
	});
});

describe("Was als Freude zählt", () => {
	it("ein Spiel mit seinem Spiel aus dem Katalog", () => {
		const played = done(child(), {
			kind: "play",
			result: "won",
			activity: "bubbles",
		});
		expect(played.likes).toEqual({ waterbaby: 1 });
	});

	it("Streicheln höchstens einmal je Stunde, und nur schwach", () => {
		const once = done(child(), { kind: "stroke" });
		expect(once.likes).toEqual({ cuddly: BALANCE.likes.stroke });
		expect(done(once, { kind: "stroke" }).likes).toEqual({
			cuddly: BALANCE.likes.stroke,
		});
	});

	it("beim Ball erst der volle Punkt Laune", () => {
		let state = child();
		for (let hit = 1; hit < BALANCE.care.toy.hitsPerMood; hit++) {
			state = done(state, { kind: "toy", activity: "ball" });
			expect(state.likes).toEqual({});
		}
		expect(done(state, { kind: "toy", activity: "ball" }).likes).toEqual({
			nimble: BALANCE.likes.little,
		});
	});

	it("beim Ball höchstens einmal je Stunde, egal mit welchem", () => {
		const point = (from: PetState, activity: string) => {
			let state = from;
			for (let hit = 0; hit < BALANCE.care.toy.hitsPerMood; hit++)
				state = done(state, { kind: "toy", activity });
			return state;
		};
		const once = point(child(), "ball");
		expect(point(once, "ball").likes).toEqual(once.likes);
		expect(point(once, "toy").likes).toEqual(once.likes);
		// Die Laune steigt trotzdem mit jedem Punkt
		const sad = point(child({ mood: 0 }), "ball");
		expect(point(sad, "ball").mood).toBe(2 * BALANCE.care.toy.mood);
		const later = {
			...once,
			minute: once.minute + BALANCE.likes.toyEveryMinutes,
		};
		expect(point(later, "toy").likes.nimble).toBeCloseTo(
			2 * BALANCE.likes.little,
		);
	});

	it("Ein Spiel prägt mehr als ein Ball, der zu jedem Besuch gehört", () => {
		let state = child();
		for (let visit = 0; visit < 5; visit++) {
			for (let hit = 0; hit < 3 * BALANCE.care.toy.hitsPerMood; hit++)
				state = done(state, { kind: "toy", activity: "toy" });
			state = { ...state, minute: state.minute + 2 * HOUR };
		}
		state = done(state, { kind: "play", result: "won", activity: "hide" });
		expect(state.likes.curious ?? 0).toBeGreaterThan(state.likes.nimble ?? 0);
	});

	it("Essen bucht das Gericht schwach, Waschen ist Pflicht und bucht nichts", () => {
		const fed = done(child(), { kind: "meal", activity: "meal-fruit" });
		expect(fed.likes).toEqual({ nimble: BALANCE.likes.little });
		expect(fed.dishes).toEqual({ "meal-fruit": 1 });
		const washed = done(child({ spots: 1 }), { kind: "wash" });
		expect(washed.likes).toEqual({});
	});

	it("alle Beschäftigungen des Katalogs lassen sich buchen", () => {
		for (const activity of CATALOG.activities) {
			const state = liked(child(), activity);
			const fed = Object.keys(activity.feeds).length > 0;
			expect(Object.keys(state.likes).length > 0, activity.id).toBe(fed);
		}
	});
});
