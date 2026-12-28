import { describe, expect, it } from "vitest";
import { type ActionResult, applyAction } from "./actions";
import { BALANCE, DAY } from "./balance";
import { CATALOG } from "./forms";
import { careMistakes, initialState } from "./state";
import { tick } from "./tick";
import type { Catalog, PetState } from "./types";
import { endVacation, resume, startVacation, vacationIsOver } from "./vacation";

/** Das Ei erscheint um 12 Uhr mittags Ortszeit (11 Uhr UTC, Abstand 60 Minuten). */
const pet = { createdAt: Date.UTC(2027, 0, 10, 11, 0), seed: 1 };
/** Uhr-Minute zu einer Uhrzeit am Ort, gezählt ab 12 Uhr mittags; 7 Uhr ist der nächste Morgen. */
const at = (hours: number, minutes = 0) =>
	(hours * 60 + minutes - 12 * 60 + DAY) % DAY;

/** Ein waches Kind um 14 Uhr; es ist seit einem Tag Kind und schläft von 20 bis 6:30 Uhr. */
const state = (change: Partial<PetState> = {}): PetState => ({
	...initialState(60, null),
	stage: "child",
	form: "child-lively",
	minute: at(14),
	livedMinutes: 2 * DAY,
	stageEnteredAt: DAY,
	fullness: 2,
	mood: 2,
	poops: 1,
	digestion: [5],
	...change,
});

const done = (result: ActionResult): PetState => {
	if (!result.ok) throw new Error(`abgelehnt: ${result.reason}`);
	return result.state;
};
const reason = (result: ActionResult) =>
	result.ok ? "angenommen" : result.reason;
const advance = (from: PetState, minutes: number) => {
	let current = from;
	for (let i = 0; i < minutes; i++) current = tick(current, pet);
	return current;
};
const MAX = BALANCE.vacation.maxMinutes;

describe("Pause einschalten", () => {
	it("merkt sich, seit wann sie läuft, und ändert sonst nichts", () => {
		const paused = done(startVacation(state()));
		expect(paused).toEqual({ ...state(), vacation: { since: at(14) } });
	});

	it("geht nicht, solange Mochipo kritisch ist", () => {
		expect(reason(startVacation(state({ health: "critical" })))).toBe(
			"critical",
		);
	});

	it("geht, wenn Mochipo krank ist, schläft oder noch im Ei steckt", () => {
		const sick = state({ health: "sick", illness: { dosesLeft: 1 } });
		expect(startVacation(sick).ok).toBe(true);
		expect(startVacation(state({ asleep: true })).ok).toBe(true);
		expect(startVacation(initialState(60, null)).ok).toBe(true);
	});

	it("geht nicht doppelt und nicht nach dem Tod", () => {
		const paused = done(startVacation(state()));
		expect(reason(startVacation(paused))).toBe("paused");
		const gone = state({ death: { cause: "old-age", minute: 0 } });
		expect(reason(startVacation(gone))).toBe("dead");
	});
});

describe("In der Pause", () => {
	const paused = () => done(startVacation(state()));

	it("stehen gelebte Minuten und alle Werte; nur die Uhr läuft", () => {
		const later = advance(paused(), 5 * DAY);
		expect(later).toEqual({ ...paused(), minute: at(14) + 5 * DAY });
	});

	it("wird keine Aktion angenommen", () => {
		for (const kind of ["meal", "stroke", "clean", "light-off"] as const)
			expect(reason(applyAction(paused(), { at: 0, kind }, pet))).toBe(
				"paused",
			);
	});

	it("gibt es keine Pflegefehler, keine Krankheit, kein Quengeln und keine Entwicklung", () => {
		const neglected = done(
			startVacation(state({ fullness: 0, mood: 0, poops: 3, lightOn: true })),
		);
		const later = advance(neglected, 13 * DAY);
		expect(careMistakes(later)).toBe(0);
		expect(later).toMatchObject({
			health: "healthy",
			illness: null,
			whining: null,
			stage: "child",
			livedMinutes: 2 * DAY,
		});
	});
});

describe("Pause beenden", () => {
	it("lässt das Leben genau dort weitergehen", () => {
		const paused = advance(
			done(startVacation(state({ presentUntil: Number.MAX_SAFE_INTEGER }))),
			3 * DAY,
		);
		const back = done(endVacation(paused, pet));
		expect(back).toEqual({
			...state({ presentUntil: Number.MAX_SAFE_INTEGER }),
			minute: at(14) + 3 * DAY,
		});
		// Das Häufchen von vor der Pause kommt jetzt nach fünf Minuten.
		expect(advance(back, 5)).toMatchObject({
			poops: 2,
			livedMinutes: 2 * DAY + 5,
		});
	});

	it("geht nur, wenn eine Pause läuft", () => {
		expect(reason(endVacation(state(), pet))).toBe("not-paused");
		const gone = state({
			vacation: { since: 0 },
			death: { cause: "old-age", minute: 0 },
		});
		expect(reason(endVacation(gone, pet))).toBe("dead");
	});

	it("richtet Schlaf und Licht nach der Uhrzeit: nachts schläft Mochipo im Dunkeln", () => {
		// Pause um 14 Uhr begonnen, um 23 Uhr beendet.
		const paused = advance(done(startVacation(state())), 9 * 60);
		const back = done(endVacation(paused, pet));
		expect(back).toMatchObject({
			asleep: true,
			lightOn: false,
			vacation: null,
		});
		// Kein Pflegefehler durch Licht in dieser Nacht.
		expect(careMistakes(advance(back, 3 * 60))).toBe(0);
	});

	it("richtet Schlaf und Licht nach der Uhrzeit: tagsüber ist Mochipo wach, das Licht an", () => {
		// Pause um 23 Uhr im Schlaf begonnen, um 10 Uhr beendet.
		const night = state({ minute: at(23), asleep: true, lightOn: false });
		const paused = advance(done(startVacation(night)), 11 * 60);
		expect(done(endVacation(paused, pet))).toMatchObject({
			asleep: false,
			lightOn: true,
		});
	});

	it("lässt das Licht, wie es war, wenn Mochipo vorher und nachher wach ist", () => {
		// Licht aus in der müden Zeit um 19 Uhr, dann Pause an und gleich wieder aus.
		const dark = state({ minute: at(19), lightOn: false });
		const back = done(endVacation(done(startVacation(dark)), pet));
		expect(back).toMatchObject({ asleep: false, lightOn: false });
		// Kein Pflegefehler durch Licht in der folgenden Nacht.
		const night = advance({ ...back, fullness: 4, mood: 4, poops: 0 }, 3 * 60);
		expect(night.mistakeDays.light).toBeUndefined();
	});

	it("trifft die Grenzen der Schlafzeit auf die Minute", () => {
		const endAt = (minute: number) =>
			resume(state({ vacation: { since: 0 }, minute, lightOn: true }), pet);
		expect(endAt(at(19, 59))).toMatchObject({ asleep: false, lightOn: true });
		expect(endAt(at(20))).toMatchObject({ asleep: true, lightOn: false });
		expect(endAt(at(6, 29))).toMatchObject({ asleep: true, lightOn: false });
		expect(endAt(at(6, 30))).toMatchObject({ asleep: false, lightOn: true });
	});

	it("beginnt die Licht-Frist neu", () => {
		const lit = state({
			vacation: { since: 0 },
			minute: at(23),
			timers: { ...initialState(60, null).timers, lightOnAsleepMinutes: 45 },
		});
		expect(resume(lit, pet).timers.lightOnAsleepMinutes).toBe(0);
	});

	it("fragt die Schlafzeit aus dem Katalog – von Hand wie von selbst", () => {
		// Ein Katalog, in dem das Kind mittags schläft.
		const catalog: Catalog = {
			...CATALOG,
			stages: CATALOG.stages.map((stage) =>
				stage.id === "child"
					? { ...stage, sleep: { from: 13 * 60, to: 15 * 60 } }
					: stage,
			),
		};
		const paused = done(startVacation(state()));
		expect(done(endVacation(paused, pet, catalog)).asleep).toBe(true);
		const short = { ...BALANCE, vacation: { maxMinutes: 1 } };
		expect(tick(paused, pet, catalog, short)).toMatchObject({
			vacation: null,
			asleep: true,
		});
	});

	it("rückt mit, was an der Uhr hängt: stolzer Moment, Trost, Streichel-Stunde, Snacks", () => {
		const before = state({
			proudUntil: at(14) + 5,
			comfortUntil: at(14) + 7,
			lastStrokeAt: at(14) - 10,
			lastToyLikeAt: at(14) - 20,
			recentSnacks: [at(13), at(14)],
		});
		const paused = advance(done(startVacation(before)), 2 * DAY);
		const back = done(endVacation(paused, pet));
		expect(back).toMatchObject({
			proudUntil: at(14) + 5 + 2 * DAY,
			comfortUntil: at(14) + 7 + 2 * DAY,
			lastStrokeAt: at(14) - 10 + 2 * DAY,
			lastToyLikeAt: at(14) - 20 + 2 * DAY,
			recentSnacks: [at(13) + 2 * DAY, at(14) + 2 * DAY],
		});
		// Loben zählt nach der Pause noch – der stolze Moment ist nicht verstrichen.
		const praised = applyAction(
			{ ...back, discipline: 0 },
			{ at: 0, kind: "praise" },
			pet,
		);
		expect(done(praised).discipline).toBe(BALANCE.discipline.praise);
		expect(resume(state({ vacation: { since: 0 } }), pet)).toMatchObject({
			proudUntil: null,
			lastStrokeAt: null,
		});
	});

	it("gilt als Besuch: Wer die Pause beendet, sieht ein quengelndes Mochipo", () => {
		const whining = state({
			whining: { wants: "snack" as const, since: 5, seenAt: null, seenFor: 0 },
		});
		const paused = advance(done(startVacation(whining)), 60);
		expect(done(endVacation(paused, pet)).whining?.seenAt).toBe(at(15));
		// Endet die Pause von selbst, war niemand da.
		const short = { ...BALANCE, vacation: { maxMinutes: 1 } };
		expect(
			tick(done(startVacation(whining)), pet, undefined, short).whining?.seenAt,
		).toBeNull();
	});

	it("verschiebt Alter und Entwicklung um die Dauer der Pause", () => {
		// Noch ein Tag bis zur Jugend (Kind seit zwei von drei Tagen).
		const child = state({ livedMinutes: 3 * DAY, fullness: 4, mood: 4 });
		const keep = (from: PetState, minutes: number) => {
			let current = from;
			for (let i = 0; i < minutes; i++)
				current = { ...tick(current, pet), fullness: 4, mood: 4, poops: 0 };
			return current;
		};
		expect(keep(child, DAY).stage).toBe("teen");
		const paused = keep(done(startVacation(child)), 10 * DAY);
		expect(paused.stage).toBe("child");
		const back = done(endVacation(paused, pet));
		expect(keep(back, DAY - 1).stage).toBe("child");
		expect(keep(back, DAY).stage).toBe("teen");
	});
});

describe("Höchstdauer", () => {
	it("beträgt 14 Tage", () => {
		expect(MAX).toBe(14 * DAY);
		expect(vacationIsOver({ since: 100 }, 100 + MAX - 1)).toBe(false);
		expect(vacationIsOver({ since: 100 }, 100 + MAX)).toBe(true);
	});

	it("beendet die Pause von selbst, auf die Minute", () => {
		const paused = done(startVacation(state()));
		expect(advance(paused, MAX - 1).vacation).not.toBeNull();
		const back = advance(paused, MAX);
		expect(back).toMatchObject({
			vacation: null,
			minute: at(14) + MAX,
			livedMinutes: 2 * DAY,
		});
		// Ab der nächsten Minute wird wieder gelebt.
		expect(advance(back, 1).livedMinutes).toBe(2 * DAY + 1);
	});

	it("lässt Mochipo danach im Dunkeln schlafen, wenn sie nachts endet", () => {
		// Begonnen um 23 Uhr: Sie endet 14 Tage später um 23 Uhr.
		const night = state({ minute: at(23), asleep: true, lightOn: true });
		const back = advance(done(startVacation(night)), MAX);
		expect(back).toMatchObject({
			asleep: true,
			lightOn: false,
			vacation: null,
		});
		expect(careMistakes(advance(back, 3 * 60))).toBe(0);
	});

	it("richtet sich nach der Zahl, die man hereingibt", () => {
		const short = { ...BALANCE, vacation: { maxMinutes: 60 } };
		let current = done(startVacation(state()));
		for (let i = 0; i < 59; i++) current = tick(current, pet, undefined, short);
		expect(current.vacation).not.toBeNull();
		expect(tick(current, pet, undefined, short).vacation).toBeNull();
	});

	it("lässt sich danach neu einschalten", () => {
		const back = advance(done(startVacation(state())), MAX);
		expect(startVacation(back).ok).toBe(true);
	});
});

describe("Baustein", () => {
	it("lässt beim Weiterleben alles außer Pause, Schlaf und Licht unberührt", () => {
		const paused = state({ vacation: { since: 0 }, minute: at(15) });
		expect(resume(paused, pet)).toEqual({ ...paused, vacation: null });
	});
});
