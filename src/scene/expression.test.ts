import { describe, expect, it } from "vitest";
import { DAY } from "../core/balance";
import { initialState } from "../core/state";
import type { PetState, Traits } from "../core/types";
import { CLIPS } from "./clips";
import {
	backdropFor,
	CLEANED_ASLEEP,
	characterFor,
	cleanliness,
	GREET_LOW,
	GREETINGS,
	GROWN,
	greetingFor,
	JOYS,
	MOOD_RULES,
	MURMUR,
	moodFor,
	outcomeOf,
	PUSH,
	pickJoy,
	REACTIONS,
	RETURN_CHANCE,
	ROUSED,
	restCalls,
	restLevel,
	SLEEPY_PET,
	speaks,
	TIRED_ACTS,
	TUCKED_IN,
	viewOf,
} from "./expression";
import { MOODS } from "./moods";

/** Das Ei erscheint um 12 Uhr mittags Ortszeit (11 Uhr UTC, Abstand 60 Minuten). */
const pet = { createdAt: Date.UTC(2027, 0, 10, 11, 0) };
/** Uhr-Minute zu einer Uhrzeit am Ort an Tag 2, gezählt ab 12 Uhr mittags am Tag 0. */
const at = (hours: number, minutes = 0) =>
	2 * DAY + hours * 60 + minutes - 12 * 60;

/** Ein waches Kind um 14 Uhr; es schläft von 20 bis 6:30 Uhr. */
const child = (change: Partial<PetState> = {}): PetState => ({
	...initialState(60, null),
	stage: "child",
	form: "child-lively",
	minute: at(14),
	fullness: 3,
	mood: 3,
	...change,
});

describe("moodFor", () => {
	it("lässt Mochipo in der Pause ruhen (M2.10)", () => {
		expect(moodFor(child({ vacation: { since: 0 } }), { createdAt: 0 })).toBe(
			"asleep",
		);
	});

	it("ist nach einem verlorenen Spiel geknickt, solange Trost zählt (M3.22)", () => {
		const minute = at(14);
		expect(moodFor(child({ comfortUntil: minute + 5 }), pet)).toBe("downcast");
		expect(moodFor(child({ comfortUntil: minute }), pet)).toBe("content");
		// Der stolze Moment geht vor
		expect(
			moodFor(child({ comfortUntil: minute + 5, proudUntil: minute + 5 }), pet),
		).toBe("proud");
	});

	it("zeigt den stolzen Moment, solange Loben zählt", () => {
		const minute = at(14);
		expect(moodFor(child({ proudUntil: minute + 5 }), pet)).toBe("proud");
		expect(moodFor(child({ proudUntil: minute }), pet)).toBe("content");
		// Quengeln geht vor
		expect(
			moodFor(
				child({
					proudUntil: minute + 5,
					whining: {
						wants: "snack" as const,
						since: minute,
						seenAt: null,
						seenFor: 0,
					},
				}),
				pet,
			),
		).toBe("begging");
	});

	it("wählt die dringendste Stimmung zuerst", () => {
		expect(moodFor(child(), pet)).toBe("content");
		expect(moodFor(child({ mood: 4 }), pet)).toBe("happy");
		expect(moodFor(child({ minute: at(19, 45) }), pet)).toBe("tired");
		expect(moodFor(child({ fullness: 1 }), pet)).toBe("hungry");
		expect(moodFor(child({ fullness: 1, minute: at(19, 45) }), pet)).toBe(
			"hungry",
		);
		expect(moodFor(child({ fullness: 0 }), pet)).toBe("sad");
		const whining = {
			wants: "snack" as const,
			since: 0,
			seenAt: null,
			seenFor: 0,
		};
		expect(moodFor(child({ whining, fullness: 0 }), pet)).toBe("begging");
		// Seit M3.17: Naschen und Aufbleiben erbettelt es, Baden und Medizin verweigert es trotzig
		expect(
			moodFor(
				child({ whining: { ...whining, wants: "stay-up" as const } }),
				pet,
			),
		).toBe("begging");
		expect(
			moodFor(
				child({ whining: { ...whining, wants: "no-bath" as const } }),
				pet,
			),
		).toBe("whiny");
		expect(
			moodFor(
				child({ whining: { ...whining, wants: "no-medicine" as const } }),
				pet,
			),
		).toBe("whiny");
		expect(moodFor(child({ whining, health: "sick" }), pet)).toBe("sick");
		// Seit M3.16 eigene Stimmung, deutlicher als krank
		expect(moodFor(child({ health: "critical" }), pet)).toBe("critical");
		expect(moodFor(child({ asleep: true, health: "sick" }), pet)).toBe(
			"asleep",
		);
		expect(moodFor(child({ death: { cause: "hunger", minute: 0 } }), pet)).toBe(
			"asleep",
		);
	});
});

describe("Füllstände der Blasen", () => {
	it("Sauberkeit sinkt mit jedem Häufchen und jedem Fleck (AE2)", () => {
		expect(
			([0, 1, 2, 3, 4] as const).map((poops) =>
				cleanliness({ poops, spots: 0 }),
			),
		).toEqual([4, 3, 2, 1, 0]);
		expect(cleanliness({ poops: 0, spots: 2 })).toBe(2);
		expect(cleanliness({ poops: 3, spots: 3 })).toBe(0);
	});

	it("Flecken machen Mochipo etwas unzufrieden (AE2)", () => {
		expect(moodFor(child({ spots: 1 }), { createdAt: 0 })).not.toBe("awkward");
		expect(moodFor(child({ spots: 2 }), { createdAt: 0 })).toBe("awkward");
	});

	it("Die Schlaf-Blase zeigt die Kraft: tagsüber sinkt sie, im Schlaf füllt sie sich", () => {
		// Das Kind wacht um 6:30 auf, ist ab 19 Uhr müde (seit M2.15 f) und schläft ab 20 Uhr
		const kraft = (
			hours: number,
			minutes = 0,
			change: Partial<PetState> = {},
		) => restLevel(child({ minute: at(hours, minutes), ...change }), pet);
		expect(kraft(6, 30)).toBe(4);
		expect(kraft(9)).toBe(4);
		expect(kraft(11)).toBe(3);
		expect(kraft(14)).toBe(3);
		expect(kraft(16, 59)).toBe(2);
		expect(kraft(18, 59)).toBe(2);
		// Müde: die letzte Stunde vor der Schlafzeit
		expect(kraft(19)).toBe(1);
		expect(kraft(19, 59)).toBe(1);
		// Im Schlaf, mit oder ohne Licht, füllt sie sich bis zum Aufwachen
		expect(kraft(20)).toBe(1);
		expect(kraft(22, 0, { asleep: true })).toBe(2);
		expect(kraft(22, 0, { asleep: true, lightOn: false })).toBe(2);
		expect(kraft(2, 0, { asleep: true, lightOn: false })).toBe(3);
		expect(kraft(5, 30, { asleep: true, lightOn: false })).toBe(4);
		// Der Takt hinkt: Kurz nach der Weckzeit schläft es noch und ist ausgeschlafen
		expect(kraft(6, 31, { asleep: true })).toBe(4);
		// Das Ei hat keine Schlafzeit
		expect(restLevel(child({ stage: "egg", form: "egg" }), pet)).toBe(4);
	});

	it("Die Schlaf-Blase ruft, solange das Licht an ist und Mochipo müde ist oder schläft", () => {
		expect(restCalls(child(), pet)).toBe(false);
		expect(restCalls(child({ minute: at(19, 45) }), pet)).toBe(true);
		expect(restCalls(child({ minute: at(22), asleep: true }), pet)).toBe(true);
		// Die Schlafzeit hat begonnen, der Takt hat es noch nicht gemerkt
		expect(restCalls(child({ minute: at(20) }), pet)).toBe(true);
		// Licht aus: nichts zu tun, auch wenn die Kraft noch niedrig ist
		expect(restCalls(child({ minute: at(19, 45), lightOn: false }), pet)).toBe(
			false,
		);
		expect(
			restCalls(child({ minute: at(22), asleep: true, lightOn: false }), pet),
		).toBe(false);
	});
});

describe("Charakter", () => {
	it("folgt dem stärksten Zug: verspielt (flink oder neugierig), verschmust, sonst ruhig", () => {
		const traits = (change: Partial<Traits>): Traits => ({
			nimble: 0,
			curious: 0,
			waterbaby: 0,
			diligent: 0,
			cuddly: 0,
			gourmet: 0,
			obedient: 0,
			cheeky: 1,
			"night-owl": 0,
			round: 0,
			...change,
		});
		expect(characterFor(traits({}))).toBe("calm");
		expect(characterFor(traits({ nimble: 0.6 }))).toBe("playful");
		expect(characterFor(traits({ curious: 0.6 }))).toBe("playful");
		expect(characterFor(traits({ cuddly: 0.6 }))).toBe("cuddly");
		expect(characterFor(traits({ nimble: 0.6, cuddly: 0.7 }))).toBe("cuddly");
		expect(characterFor(traits({ nimble: 0.4, cuddly: 0.4 }))).toBe("calm");
	});
});

describe("outcomeOf", () => {
	it("übersetzt jede Pflege in ihr Ergebnis, Abgelehntes in „refused“", () => {
		expect(outcomeOf("meal", false)).toBe("ate");
		expect(outcomeOf("play", false, "won")).toBe("played");
		expect(outcomeOf("play", false, "lost")).toBe("lost");
		expect(outcomeOf("light-off", false)).toBe("sleeps");
		expect(outcomeOf("meal", true)).toBe("refused");
		expect(outcomeOf("play", true, "lost")).toBe("refused");
	});
});

describe("REACTIONS", () => {
	it("nutzen nur einmalige Animationen", () => {
		for (const [outcome, reaction] of Object.entries({
			...REACTIONS,
			GROWN,
		})) {
			if (reaction.clip) expect(CLIPS[reaction.clip].loop, outcome).toBe(false);
		}
	});

	it("wissen, ob sie einen eigenen Laut mitbringen", () => {
		expect(speaks(REACTIONS.played)).toBe(true);
		expect(speaks(REACTIONS.ate)).toBe(true);
		expect(speaks({ seconds: 1, eyes: "closed" })).toBe(false);
		expect(speaks(undefined)).toBe(false);
	});
});

describe("Begrüßung (M2.8)", () => {
	const all = [
		...Object.values(GREETINGS).flatMap((byCharacter) =>
			Object.values(byCharacter),
		),
		GREET_LOW,
		MURMUR,
		ROUSED,
	];

	it("macht im Schlaf leise sauber: ohne Laut, Bewegung und offene Augen (W4)", () => {
		expect(speaks(CLEANED_ASLEEP)).toBe(false);
		expect(CLEANED_ASLEEP.eyes).toBeUndefined();
	});

	it("nutzt nur einmalige Animationen und bringt immer einen Laut mit", () => {
		for (const reaction of all) {
			if (reaction.clip) expect(CLIPS[reaction.clip].loop).toBe(false);
			expect(speaks(reaction)).toBe(true);
		}
	});

	it("wird mit der Pause größer: am größten mit Hüpfer und Herzen", () => {
		for (const character of ["calm", "playful", "cuddly"] as const) {
			const small = GREETINGS.small[character];
			const huge = GREETINGS.huge[character];
			expect(small.clip).toBeUndefined();
			expect(huge.clip).toBe("hop");
			expect(huge.effects).toContain("hearts");
			expect(huge.seconds).toBeGreaterThan(small.seconds);
		}
	});

	it("ist matt bei Hunger, Traurigkeit und Krankheit, und im Schlaf nur ein Murmeln", () => {
		const well = child({ fullness: 4, mood: 4 });
		expect(greetingFor("big", "cuddly", well)).toBe(GREETINGS.big.cuddly);
		for (const low of [
			{ fullness: 1 },
			{ mood: 0 },
			{ health: "sick" },
		] as Partial<PetState>[])
			expect(greetingFor("huge", "playful", { ...well, ...low })).toBe(
				GREET_LOW,
			);
		// Quengeln verdeckt den Hunger nicht
		const whiny = {
			...well,
			fullness: 0,
			whining: { wants: "snack" as const, since: 1, seenAt: null, seenFor: 0 },
		};
		expect(moodFor(whiny as PetState, { createdAt: 0 })).toBe("begging");
		expect(greetingFor("huge", "playful", whiny as PetState)).toBe(GREET_LOW);
		expect(GREET_LOW.clip).toBeUndefined();
		expect(GREET_LOW.effects).toBeUndefined();
		expect(greetingFor("huge", "cuddly", { ...well, asleep: true })).toBe(
			MURMUR,
		);
		// Die Augen bleiben zu: Mochipo schläft weiter (R2)
		expect(MURMUR.eyes).toBeUndefined();
	});
});

describe("MOOD_RULES", () => {
	it("nennen nur Stimmungen, die es gibt, jede höchstens einmal", () => {
		const moods = MOOD_RULES.map((rule) => rule.mood);
		for (const mood of moods) expect(MOODS[mood]).toBeDefined();
		expect(new Set(moods).size).toBe(moods.length);
	});
});

describe("viewOf", () => {
	it("zeigt zu einem Zustand Figur, Stimmung, Charakter und Hintergrund", () => {
		const view = viewOf(child(), pet);
		expect(view.look?.figure).toBe("child-lively");
		expect(view.mood).toBe("content");
		expect(view.character).toBe("calm");
		expect(view.backdrop).toBe("room");
	});

	it("zeigt ohne Licht das dunkle Zimmer und ein schlafendes Mochipo", () => {
		const asleep = child({ asleep: true, lightOn: false });
		expect(viewOf(asleep, pet)).toMatchObject({
			mood: "asleep",
			backdrop: "room-dark",
		});
	});

	it("bleibt hell, solange das Licht brennt – auch im Schlaf", () => {
		expect(viewOf(child({ asleep: true, lightOn: true }), pet).backdrop).toBe(
			"room",
		);
	});

	it("zeigt jeden Ort mit und ohne Licht", () => {
		for (const setting of ["room", "kitchen", "bath", "meadow"] as const) {
			expect(backdropFor(child({ lightOn: true }), setting)).toBe(setting);
			expect(backdropFor(child({ lightOn: false }), setting)).toBe(
				`${setting}-dark`,
			);
		}
	});

	it("zeigt das Ei ohne Risse, solange niemand geholfen hat", () => {
		const look = viewOf(initialState(60, null), pet).look;
		expect(look.figure).toBe("egg");
		expect(look.choices).toEqual({ cracks: "none" });
	});

	it("zeigt am Ei Risse, wenn es bald schlüpft", () => {
		const egg = initialState(60, null);
		const look = viewOf({ ...egg, livedMinutes: 9 }, pet).look;
		expect(look.choices).toEqual({ cracks: "3" });
	});

	it("zeigt jede Form als eigene Figur", () => {
		const lively = viewOf(child(), pet).look;
		const gentle = viewOf(child({ form: "child-gentle" }), pet).look;
		expect(lively?.figure).not.toBe(gentle?.figure);
	});
});

describe("Freude beim Spielen (M2.15 a)", () => {
	it("hat je Charakter mehrere Freuden, alle mit Laut und ohne Endlos-Animation", () => {
		for (const joys of Object.values(JOYS)) {
			expect(joys.length).toBeGreaterThanOrEqual(3);
			for (const joy of joys) {
				expect(speaks(joy)).toBe(true);
				if (joy.clip) expect(CLIPS[joy.clip].loop).toBe(false);
			}
		}
		if (PUSH.clip) expect(CLIPS[PUSH.clip].loop).toBe(false);
	});

	it("wiederholt nie dieselbe Freude direkt hintereinander und erreicht jede", () => {
		for (const character of ["calm", "playful", "cuddly"] as const) {
			const seen = new Set<number>();
			let previous: number | undefined;
			for (let i = 0; i < 200; i++) {
				const { index } = pickJoy(character, (i * 0.37) % 1, previous);
				if (previous !== undefined) expect(index).not.toBe(previous);
				expect(index).toBeGreaterThanOrEqual(0);
				expect(index).toBeLessThan(JOYS[character].length);
				seen.add(index);
				previous = index;
			}
			expect(seen.size).toBe(JOYS[character].length);
		}
	});

	it("lässt verspielte Mochipos den Ball am öftesten zurückschubsen", () => {
		expect(RETURN_CHANCE.playful).toBeGreaterThan(RETURN_CHANCE.cuddly);
		expect(RETURN_CHANCE.cuddly).toBeGreaterThan(RETURN_CHANCE.calm);
	});
});

describe("Müde, aber lebendig, und ins Bett bringen (M2.15 f)", () => {
	it("hat mehrere müde Einfälle, Kuscheln und Zudecken, alle mit Laut", () => {
		expect(TIRED_ACTS.length).toBeGreaterThanOrEqual(3);
		for (const reaction of [...TIRED_ACTS, SLEEPY_PET, TUCKED_IN]) {
			expect(speaks(reaction)).toBe(true);
			if (reaction.clip) expect(CLIPS[reaction.clip].loop).toBe(false);
		}
		expect(TUCKED_IN.sound).toBe("yawn");
		expect(SLEEPY_PET.eyes).toBe("closed");
	});
});
