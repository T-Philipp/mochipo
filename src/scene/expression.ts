/**
 * Übersetzung vom Zustand des Spielkerns in den Ausdruck (M0.6, seit M1.12 am echten
 * Kern, seit M2.3 in der Szene). Das ist die Grenze aus der Leitlinie „Erweiterbarkeit“:
 * Der Kern liefert nur Zustand und Charakterzüge und kennt keine Animationen; hier, auf
 * der Seite der Szene, wird daraus, was zu sehen ist (`viewOf`), und aus dem Ergebnis
 * einer Aktion eine Reaktion. Reine Daten und Funktionen.
 *
 * Platzhalter: Der Charakter der Figur folgt dem stärksten Zug; das Aussehen je Form
 * steht in `looks.ts`.
 */

import { isProud, wantsComfort } from "../core/actions";
import { BALANCE, type Balance, DAY } from "../core/balance";
import { CATALOG, sleepOf, stageOf } from "../core/forms";
import { stageDone } from "../core/lifespan";
import { isSleepTime, isTired } from "../core/sleep";
import { inSpan, minuteOfDay } from "../core/time";
import { traitsOf } from "../core/traits";
import type {
	CareKind,
	Catalog,
	Level,
	Pet,
	PetState,
	Traits,
} from "../core/types";
import type { CharacterName, Reaction } from "./character";
import type { BackdropName } from "./layout";
import { type Look, lookFor } from "./looks";
import type { MoodName } from "./moods";

/** Was eine Aktion bewirkt hat – daraus wählt die Szene Mochipos Reaktion. */
export type Outcome =
	| "ate"
	| "snacked"
	| "refused"
	| "played"
	| "lost"
	| "cleaned"
	| "healed"
	| "scolded"
	| "praised"
	/** Nachgegeben (M3.15): Mochipo schnappt sich, was es wollte – ohne Herz. */
	| "spoilt"
	/** Verweigert einen Handgriff und quengelt (M3.15). */
	| "balked"
	| "stroked"
	| "sleeps"
	| "wakes";

const OUTCOMES: Readonly<Record<CareKind, Outcome>> = {
	meal: "ate",
	snack: "snacked",
	play: "played",
	clean: "cleaned",
	medicine: "healed",
	scold: "scolded",
	"give-in": "spoilt",
	praise: "praised",
	stroke: "stroked",
	toy: "played",
	// Eine Übung zeigt die Matte selbst (M2.18, AU1); das hier sieht man nie
	exercise: "played",
	wash: "cleaned",
	"light-off": "sleeps",
	"light-on": "wakes",
};

/** Ergebnis einer Pflege: abgelehnt, oder was sie bewirkt hat. */
export function outcomeOf(
	kind: CareKind,
	refused: boolean,
	result?: "won" | "lost",
): Outcome {
	if (refused) return "refused";
	if (kind === "play" && result === "lost") return "lost";
	return OUTCOMES[kind];
}

type Shown = Pick<
	PetState,
	| "stage"
	| "form"
	| "minute"
	| "utcOffsetMinutes"
	| "asleep"
	| "lightOn"
	| "death"
	| "health"
	| "whining"
	| "fullness"
	| "mood"
	| "proudUntil"
	| "comfortUntil"
	| "groggyUntil"
	| "vacation"
	| "spots"
>;

type Born = Pick<Pet, "createdAt">;

/**
 * Katalog der Stimmungen: von oben nach unten, die erste passende gilt. Was dringender
 * ist, steht weiter oben. Eine neue Stimmung ist ein neuer Eintrag.
 */
export const MOOD_RULES: readonly {
	readonly mood: MoodName;
	readonly when: (state: Shown, pet: Born) => boolean;
}[] = [
	// In der Pause (Urlaubs-Modus, M2.10) ruht Mochipo; Platzhalter: es schläft
	{
		mood: "asleep",
		when: (state) =>
			Boolean(state.death) || state.asleep || Boolean(state.vacation),
	},
	// Kritisch (M3.16): sehr blass und kraftlos, deutlicher als krank
	{ mood: "critical", when: (state) => state.health === "critical" },
	{ mood: "sick", when: (state) => state.health !== "healthy" },
	// Quengeln (M3.15): Naschen und Aufbleiben erbettelt es, Baden und Medizin verweigert es trotzig (M3.17)
	{
		mood: "begging",
		when: (state) =>
			state.whining?.wants === "snack" || state.whining?.wants === "stay-up",
	},
	{ mood: "whiny", when: (state) => Boolean(state.whining) },
	{ mood: "proud", when: (state) => isProud(state) },
	// Nach einem verlorenen Spiel will es getröstet werden (M3.22, BI)
	{ mood: "downcast", when: (state) => wantsComfort(state) },
	{ mood: "sad", when: (state) => state.fullness === 0 || state.mood === 0 },
	{ mood: "hungry", when: (state) => isLow(state.fullness) },
	// Müde vor dem Schlafen, und morgens nach einer zu kurzen Nacht (M3.15)
	{
		mood: "tired",
		when: (state, pet) =>
			isTired(state, pet) ||
			(state.groggyUntil !== null && state.minute < state.groggyUntil),
	},
	// Schmutzig: etwas unzufrieden, ohne Folgen im Kern (AE2)
	{
		mood: "awkward",
		when: (state) => state.spots >= BALANCE.moods.awkwardSpots,
	},
	{
		mood: "happy",
		when: (state) =>
			state.mood === BALANCE.maxLevel &&
			state.fullness >= BALANCE.moods.happyFullness,
	},
];

/** Wählt die dringendste Stimmung für einen Zustand; passt keine, ist Mochipo zufrieden. */
export function moodFor(state: Shown, pet: Born): MoodName {
	return MOOD_RULES.find((rule) => rule.when(state, pet))?.mood ?? "content";
}

/**
 * Füllstand der Sauberkeit: sinkt mit jedem Häufchen und jedem Fleck (AE2: eine Blase,
 * zwei Ursachen).
 */
export const cleanliness = (state: Pick<PetState, "poops" | "spots">): Level =>
	Math.max(0, 4 - state.poops - state.spots) as Level;

/**
 * Füllstand der Schlaf-Blase als Kraft (Philipp, 2026-12-17, ersetzt J3): Sie sinkt
 * tagsüber vom Aufwachen bis zur Müdigkeit von 4 auf 2, steht in der Müdigkeit auf 1
 * und füllt sich im Schlaf bis zum Aufwachen wieder auf – ob mit oder ohne Licht. Der
 * Kern kennt keine Kraft; sie folgt allein der Uhr und der Schlafzeit der Form. Ob die
 * Blase ruft, sagt `restCalls`.
 */
export function restLevel(
	state: Shown,
	pet: Born,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): Level {
	const sleep = sleepOf(state.form, state.stage, catalog);
	if (sleep === null) return 4;
	const now = minuteOfDay(pet, state.minute, state.utcOffsetMinutes);
	const span = (from: number, to: number) => (((to - from) % DAY) + DAY) % DAY;
	const tiredAt = sleep.from - balance.sleep.tiredBeforeMinutes;
	if (state.asleep || inSpan(now, sleep.from, sleep.to)) {
		// Schläft Mochipo noch kurz nach der Weckzeit (der Takt hinkt), ist es ausgeschlafen
		const night = span(sleep.from, sleep.to);
		const slept = span(sleep.from, now);
		const done = night > 0 && slept < night ? slept / night : 1;
		return (1 + Math.round(3 * done)) as Level;
	}
	if (inSpan(now, (tiredAt + DAY) % DAY, sleep.from)) return 1;
	const day = span(sleep.to, tiredAt);
	const used = day > 0 ? span(sleep.to, now) / day : 1;
	return Math.max(2, 4 - Math.floor(3 * used)) as Level;
}

/**
 * Ruft die Schlaf-Blase? Ja, solange das Licht an ist und Mochipo müde ist oder schläft:
 * Dann ist etwas zu tun. Ist das Licht aus, ruht sie, auch wenn die Kraft noch niedrig ist.
 */
export function restCalls(state: Shown, pet: Born): boolean {
	if (!state.lightOn || state.death) return false;
	return (
		state.asleep || isSleepTime(state, pet, state.minute) || isTired(state, pet)
	);
}

/** Ein Bedürfnis ruft, wenn sein Füllstand fast leer ist. */
export const isLow = (value: Level) => value <= BALANCE.moods.lowLevel;

/** Orte mit eigenem Hintergrund; jeder hat eine Fassung mit und ohne Licht. */
export type Setting = "room" | "kitchen" | "bath" | "meadow";

/**
 * Hintergrund zu Ort und Licht (Philipp, 2026-12-17): Ist das Licht aus, zeigt jeder Ort
 * seine dunkle Fassung. Schläft Mochipo bei Licht, bleibt es hell – das ist der Fehler,
 * den man sehen soll.
 */
export const backdropFor = (
	state: Pick<PetState, "lightOn">,
	setting: Setting = "room",
): BackdropName => (state.lightOn ? setting : `${setting}-dark`);

/** Charakter der Figur nach dem stärksten Zug: verspielt, verschmust, sonst ruhig. */
export function characterFor(traits: Traits): CharacterName {
	// Verspielt wirkt, wer flink oder neugierig ist (seit M3.13 zwei Vorlieben)
	const playful = Math.max(traits.nimble, traits.curious);
	if (playful >= 0.5 && playful >= traits.cuddly) return "playful";
	if (traits.cuddly >= 0.5) return "cuddly";
	return "calm";
}

/** Mochipos Reaktion je Ergebnis einer Aktion. Streicheln zeigt die Bühne selbst. */
export const REACTIONS: Readonly<Partial<Record<Outcome, Reaction>>> = {
	ate: { seconds: 1.7, mouth: "tiny", clip: "chew" },
	snacked: { seconds: 1.7, eyes: "happy", mouth: "tiny", clip: "chew" },
	refused: { seconds: 1.4, mouth: "flat", clip: "wiggle" },
	played: {
		seconds: 2.8,
		eyes: "happy",
		mouth: "grin",
		effects: ["sparkles"],
		clip: "hop",
		sound: "giggle",
	},
	lost: { seconds: 1.8, eyes: "closed", mouth: "frown", sound: "whimper" },
	cleaned: {
		seconds: 2.2,
		eyes: "closed",
		mouth: "smile",
		// Die Schlaf-Bläschen dienen hier als Seifenblasen
		effects: ["sleep", "sparkles"],
		sound: "hum",
	},
	healed: {
		seconds: 2.2,
		eyes: "closed",
		mouth: "smile",
		effects: ["sparkles"],
		sound: "sigh",
	},
	// Nein (M3.15): schmollt kurz und beruhigt sich; danach hält es den Kopf hin (stolz)
	scolded: {
		seconds: 2.4,
		eyes: "closed",
		mouth: "frown",
		effects: ["steam"],
		clip: "wiggle",
		sound: "grumble",
	},
	praised: {
		seconds: 2.4,
		eyes: "happy",
		mouth: "smile",
		effects: ["stars"],
		clip: "hop",
		sound: "praise",
	},
	// Nachgegeben: freut sich für sich, ohne Herzen – der Unterschied zum erfüllten Wunsch
	spoilt: {
		seconds: 1.6,
		eyes: "open",
		mouth: "grin",
		clip: "hop",
		sound: "eheh",
	},
	balked: {
		seconds: 1.6,
		eyes: "squint",
		mouth: "frown",
		clip: "wiggle",
		sound: "grumble",
	},
};

/**
 * Saubermachen im Schlaf (W4, Philipp 2026-12-17): leise, ohne zu wecken – kein Laut,
 * keine Bewegung, die Augen bleiben zu; nur ein kurzes Funkeln.
 */
export const CLEANED_ASLEEP: Reaction = { seconds: 1.2, effects: ["sparkles"] };

/** Etwas gefunden (M2.15 e): staunen, Funkeln, ein Hüpfer. */
export const FOUND: Reaction = {
	seconds: 2.2,
	eyes: "happy",
	mouth: "round",
	effects: ["sparkles"],
	clip: "hop",
	sound: "giggle",
};

/**
 * Kunststücke (M2.17, AO1): Schwung holen, dann das Kunststück in drei Stufen – wackelig,
 * fast, sitzt. Die Bewegung steht in `clips.ts` (`charge`, `<id>-0` bis `<id>-2`).
 */
export const CHARGE: Reaction = {
	seconds: 2.3,
	eyes: "open",
	mouth: "tiny",
	clip: "charge",
};

/** Den Moment verpasst: plumpst zur Seite, kichert und rappelt sich auf. */
export const MISSED: Reaction = {
	seconds: 1.4,
	eyes: "spiral",
	mouth: "wavy",
	clip: "flop",
	sound: "eheh",
};

/**
 * Wie ein Kunststück aussieht, je Stufe. Getroffen ist getroffen: Mochipo freut sich auf
 * jeder Stufe, wie wackelig es war, zeigt nur die Bewegung (`clips.ts`) und der Laut.
 * Spiralaugen oder ein Wellenmund nach einem Treffer sähen aus, als hätte man etwas falsch
 * gemacht (Philipp, 2026-12-18: „Kinder könnten das falsch verstehen“). Verwirrt schaut
 * Mochipo nur, wenn der Moment verpasst ist (`MISSED`).
 */
export const TRICK_SHOWS: Readonly<
	Record<
		"roll" | "pancake" | "star" | "tower" | "wobble" | "double",
		readonly [Reaction, Reaction, Reaction]
	>
> = {
	roll: [
		{
			seconds: 1.9,
			eyes: "happy",
			mouth: "smile",
			clip: "roll-0",
			sound: "eheh",
		},
		{
			seconds: 1.9,
			eyes: "happy",
			mouth: "grin",
			clip: "roll-1",
			sound: "boing",
		},
		{
			seconds: 1.7,
			eyes: "happy",
			mouth: "grin",
			effects: ["sparkles"],
			clip: "roll-2",
			sound: "giggle",
		},
	],
	pancake: [
		{
			seconds: 2.2,
			eyes: "happy",
			mouth: "smile",
			clip: "pancake-0",
			sound: "eheh",
		},
		{
			seconds: 2.0,
			eyes: "happy",
			mouth: "grin",
			clip: "pancake-1",
			sound: "boing",
		},
		{
			seconds: 2.0,
			eyes: "happy",
			mouth: "grin",
			effects: ["sparkles"],
			clip: "pancake-2",
			sound: "giggle",
		},
	],
	star: [
		{
			seconds: 1.6,
			eyes: "happy",
			mouth: "smile",
			clip: "star-0",
			sound: "eheh",
		},
		{
			seconds: 1.8,
			eyes: "happy",
			mouth: "grin",
			clip: "star-1",
			sound: "boing",
		},
		{
			seconds: 2.0,
			eyes: "happy",
			mouth: "grin",
			effects: ["sparkles"],
			clip: "star-2",
			sound: "giggle",
		},
	],
	// Für Erwachsene (M3.23, BO); Laute vorerst aus dem Bestand
	// Noch nicht sicher, strengt es sich an: Augen zusammengekniffen (M3.17, BT)
	tower: [
		{
			seconds: 2.2,
			eyes: "squint",
			mouth: "smile",
			clip: "tower-0",
			sound: "eheh",
		},
		{
			seconds: 2.2,
			eyes: "squint",
			mouth: "grin",
			clip: "tower-1",
			sound: "boing",
		},
		{
			seconds: 2.4,
			eyes: "happy",
			mouth: "grin",
			effects: ["sparkles"],
			clip: "tower-2",
			sound: "giggle",
		},
	],
	wobble: [
		{
			seconds: 2.0,
			eyes: "happy",
			mouth: "smile",
			clip: "wobble-0",
			sound: "eheh",
		},
		{
			seconds: 2.2,
			eyes: "happy",
			mouth: "grin",
			clip: "wobble-1",
			sound: "boing",
		},
		{
			seconds: 2.6,
			eyes: "happy",
			mouth: "grin",
			effects: ["sparkles"],
			clip: "wobble-2",
			sound: "giggle",
		},
	],
	double: [
		{
			seconds: 2.0,
			eyes: "happy",
			mouth: "smile",
			clip: "double-0",
			sound: "eheh",
		},
		{
			seconds: 2.0,
			eyes: "happy",
			mouth: "grin",
			clip: "double-1",
			sound: "boing",
		},
		{
			seconds: 2.0,
			eyes: "happy",
			mouth: "grin",
			effects: ["sparkles"],
			clip: "double-2",
			sound: "giggle",
		},
	],
};

/** Die Übung zählt für heute: stolz, ein kleiner Hüpfer. */
export const PRACTISED: Reaction = {
	seconds: 1.8,
	eyes: "happy",
	mouth: "smile",
	effects: ["sparkles"],
	clip: "wiggle",
	sound: "coo",
};

/** Ein Kunststück sitzt: große Freude mit Herzen. */
export const TRICK_LEARNED: Reaction = {
	seconds: 2.6,
	eyes: "happy",
	mouth: "grin",
	effects: ["sparkles", "hearts"],
	clip: "hop",
	sound: "giggle",
};

/** Lieblingsessen (M2.15 f): genießt mit geschlossenen Augen, Herzen. */
export const FAVORITE: Reaction = {
	seconds: 2.0,
	eyes: "closed",
	mouth: "smile",
	effects: ["hearts"],
	clip: "wiggle",
	sound: "hmhm",
};

/** Ein Wunsch ist erfüllt (M2.15 b): Mochipo freut sich mit Herzen. */
export const WISH_GRANTED: Reaction = {
	seconds: 2.0,
	eyes: "happy",
	mouth: "smile",
	effects: ["hearts"],
	clip: "wiggle",
	sound: "coo",
};

/** Seife beim Rubbeln (M3.17, BT): kneift die Augen zusammen, solange der Schwamm schäumt. */
export const SOAPED: Reaction = { seconds: 0.8, eyes: "squint", mouth: "tiny" };

/**
 * Will gerade nicht gewaschen werden (nach dem Nachgeben, `holdsOut` im Kern): kneift die Augen
 * zusammen, dampft und grummelt. Ein klares Nein, schon beim Griff zum Schwamm – sonst schrubbt
 * man, und nichts geschieht.
 */
export const UNWILLING: Reaction = {
	seconds: 1.8,
	eyes: "squint",
	mouth: "frown",
	effects: ["steam"],
	clip: "wiggle",
	sound: "grumble",
};

/** Schon sauber: Wer ein Mochipo ohne Fleck schrubbt, bringt es nur zum Glänzen. */
export const SPOTLESS: Reaction = {
	seconds: 1.4,
	eyes: "happy",
	mouth: "smile",
	effects: ["sparkles"],
	sound: "hum",
};

/** Frisch gewaschen (AE2): der letzte Fleck ist ab – Seifenblasen und Freude. */
export const FRESH: Reaction = {
	seconds: 2.2,
	eyes: "happy",
	mouth: "grin",
	// Die Schlaf-Bläschen dienen hier als Seifenblasen
	effects: ["sleep", "sparkles"],
	clip: "hop",
	sound: "giggle",
};

/** Das Baby ist da (M2.7): ein heller Schein ist verflogen, es staunt und gibt seinen ersten Laut. */
export const HATCHED: Reaction = {
	seconds: 2.4,
	eyes: "happy",
	mouth: "smile",
	effects: ["sparkles", "hearts"],
	sound: "coo",
};

/** Mochipo wird alt (M2.7 b): ruhiger als eine neue Form, ohne Hüpfer. */
export const AGED: Reaction = {
	seconds: 2.2,
	eyes: "happy",
	mouth: "smile",
	effects: ["sparkles"],
	sound: "hum",
};

/** Reaktion auf einen besonderen Moment: jede neue Form und Reifung. */
export const GROWN: Reaction = {
	seconds: 2.6,
	eyes: "happy",
	mouth: "grin",
	effects: ["sparkles", "hearts"],
	clip: "hop",
	sound: "giggle",
};

/**
 * Freude beim Spielen (M2.15 a, Philipp 2026-12-17: Abwechslung statt Ertrag): Trifft der
 * Ball Mochipo oder endet eine Runde nur zum Spaß, freut es sich jedes Mal etwas anders –
 * je Charakter ein kleiner Vorrat. Platzhalter aus dem Baukasten; eine neue Freude ist ein
 * neuer Eintrag.
 */
export const JOYS: Readonly<Record<CharacterName, readonly Reaction[]>> = {
	calm: [
		{ seconds: 1.3, eyes: "happy", mouth: "smile", sound: "hum" },
		{
			seconds: 1.4,
			eyes: "closed",
			mouth: "smile",
			clip: "wiggle",
			sound: "hmhm",
		},
		{
			seconds: 1.5,
			eyes: "happy",
			mouth: "tiny",
			effects: ["sparkles"],
			sound: "hum",
		},
		{ seconds: 1.2, eyes: "open", mouth: "round", sound: "eheh" },
	],
	playful: [
		{
			seconds: 1.4,
			eyes: "happy",
			mouth: "grin",
			clip: "hop",
			sound: "giggle",
		},
		{
			seconds: 1.6,
			eyes: "happy",
			mouth: "grin",
			effects: ["sparkles"],
			clip: "hop",
			sound: "giggle",
		},
		{
			seconds: 1.2,
			eyes: "open",
			mouth: "round",
			clip: "wiggle",
			sound: "boing",
		},
		{
			seconds: 1.3,
			eyes: "happy",
			mouth: "grin",
			clip: "wiggle",
			sound: "eheh",
		},
		{ seconds: 1.5, eyes: "closed", mouth: "grin", clip: "hop", sound: "hmhm" },
	],
	cuddly: [
		{
			seconds: 1.6,
			eyes: "happy",
			mouth: "smile",
			effects: ["hearts"],
			sound: "coo",
		},
		{
			seconds: 1.4,
			eyes: "closed",
			mouth: "smile",
			clip: "wiggle",
			sound: "hmhm",
		},
		{
			seconds: 1.5,
			eyes: "happy",
			mouth: "grin",
			effects: ["hearts"],
			clip: "wiggle",
			sound: "giggle",
		},
		{ seconds: 1.3, eyes: "happy", mouth: "tiny", sound: "coo" },
	],
};

/**
 * Wählt eine Freude aus dem Vorrat; nie zweimal hintereinander dieselbe. `roll` von 0 bis
 * unter 1 (die Szene würfelt), `previous` die Stelle der letzten Freude.
 */
export function pickJoy(
	character: CharacterName,
	roll: number,
	previous?: number,
): { readonly reaction: Reaction; readonly index: number } {
	const joys = JOYS[character];
	const choices =
		joys.length > 1 && previous !== undefined ? joys.length - 1 : joys.length;
	let index = Math.min(choices - 1, Math.floor(roll * choices));
	if (previous !== undefined && joys.length > 1 && index >= previous)
		index += 1;
	return { reaction: joys[index] ?? (joys[0] as Reaction), index };
}

/** So oft schubst Mochipo den Ball zurück, wenn er es trifft (Platzhalter): verspielte öfter. */
export const RETURN_CHANCE: Readonly<Record<CharacterName, number>> = {
	calm: 0.25,
	playful: 0.6,
	cuddly: 0.35,
};

/** Mochipo schubst den Ball zurück: ein kleiner Hüpfer zum Ball. */
export const PUSH: Reaction = {
	seconds: 0.7,
	eyes: "happy",
	mouth: "grin",
	clip: "hop",
	sound: "boing",
};

/**
 * Müde, aber lebendig (M2.15 f, AE1 c): In der letzten Stunde vor der Schlafzeit gähnt
 * Mochipo ab und zu, reibt sich die Augen oder nickt kurz ein, statt starr dazustehen.
 */
export const TIRED_ACTS: readonly Reaction[] = [
	{ seconds: 1.8, eyes: "closed", mouth: "round", sound: "yawn" },
	{
		seconds: 1.3,
		eyes: "closed",
		mouth: "wavy",
		clip: "wiggle",
		sound: "hmhm",
	},
	{ seconds: 2.0, eyes: "closed", mouth: "tiny", sound: "sigh" },
	{ seconds: 1.0, eyes: "happy", mouth: "tiny", sound: "hum" },
];

/** Gekrault, während es müde ist: Es kuschelt sich mit geschlossenen Augen in die Hand. */
export const SLEEPY_PET: Reaction = {
	seconds: 1.8,
	eyes: "closed",
	mouth: "smile",
	effects: ["hearts"],
	sound: "hum",
};

/**
 * Außer Puste nach einem Spiel, wenn Mochipo rundlich ist (M2.18, AS3, `pants` in
 * `heft.ts`): schnauft gemütlich und lächelt dabei. Freundlich, ohne Spott.
 */
export const PANTING: Reaction = {
	seconds: 1.9,
	eyes: "closed",
	mouth: "smile",
	clip: "pant",
	sound: "sigh",
};

/**
 * Wieder gesund nach krank oder kritisch (M3.16, BN: „Aufpäppeln macht Freude“): ein großer
 * Hüpfer mit Herzen und Funkeln.
 */
export const RECOVERED: Reaction = {
	seconds: 2.8,
	eyes: "happy",
	mouth: "grin",
	effects: ["hearts", "sparkles"],
	clip: "hop",
	sound: "giggle",
};

/** Getröstet nach einem verlorenen Spiel (M3.22, BI): schmiegt sich in die Hand, alles gut. */
export const COMFORTED: Reaction = {
	seconds: 2.0,
	eyes: "closed",
	mouth: "smile",
	effects: ["hearts"],
	clip: "wiggle",
	sound: "coo",
};

/**
 * Ein Faktor der Erziehung hat gezählt (M3.22): nur das Sternchen, über dem, was Mochipo
 * gerade zeigt. So kommt es nach einem Nein erst, wenn Mochipo sich beruhigt hat.
 */
export const LESSON_STAR: Reaction = { seconds: 1.6, effects: ["star"] };

/** Ins Bett gebracht (AE1 a): Licht aus, Mochipo gähnt zufrieden und kuschelt sich ein. */
export const TUCKED_IN: Reaction = {
	seconds: 2.0,
	eyes: "closed",
	mouth: "smile",
	clip: "wiggle",
	sound: "yawn",
};

/** Größe einer Begrüßung beim Öffnen (M2.8); ab wann welche gilt, steht in `src/ui/game/greeting.ts`. */
export type GreetSize = "small" | "big" | "huge";

/**
 * Begrüßung beim Öffnen (M2.8, Platzhalter): je länger die Pause, desto größer die
 * Freude – erst Blick und Laut, dann ein Hüpfer, am größten Hüpfer mit Herzen. Der
 * Charakter färbt sie. Eine neue Größe oder ein neuer Charakter ist ein neuer Eintrag.
 */
export const GREETINGS: Readonly<
	Record<GreetSize, Readonly<Record<CharacterName, Reaction>>>
> = {
	small: {
		calm: { seconds: 1.3, eyes: "happy", mouth: "smile", sound: "hum" },
		playful: { seconds: 1.3, eyes: "happy", mouth: "grin", sound: "eheh" },
		cuddly: { seconds: 1.5, eyes: "happy", mouth: "smile", sound: "hmhm" },
	},
	big: {
		calm: {
			seconds: 1.8,
			eyes: "happy",
			mouth: "smile",
			clip: "wiggle",
			sound: "hum",
		},
		playful: {
			seconds: 2.2,
			eyes: "happy",
			mouth: "grin",
			effects: ["sparkles"],
			clip: "hop",
			sound: "giggle",
		},
		cuddly: {
			seconds: 2.2,
			eyes: "happy",
			mouth: "smile",
			effects: ["hearts"],
			clip: "wiggle",
			sound: "coo",
		},
	},
	huge: {
		calm: {
			seconds: 2.4,
			eyes: "happy",
			mouth: "grin",
			effects: ["hearts", "sparkles"],
			clip: "hop",
			sound: "coo",
		},
		playful: {
			seconds: 2.8,
			eyes: "happy",
			mouth: "grin",
			effects: ["hearts", "sparkles"],
			clip: "hop",
			sound: "giggle",
		},
		cuddly: {
			seconds: 2.8,
			eyes: "happy",
			mouth: "grin",
			effects: ["hearts", "sparkles"],
			clip: "hop",
			sound: "coo",
		},
	},
};

/**
 * Freude, aber matt (R3): Ist Mochipo hungrig, traurig oder krank, ist die Begrüßung
 * kürzer, ohne Hüpfer und Funkeln; danach zeigt die Stimmung den Grund. Kein Schmollen.
 */
export const GREET_LOW: Reaction = {
	seconds: 1.1,
	eyes: "happy",
	mouth: "smile",
	sound: "hmhm",
};

/** Schläft Mochipo beim Öffnen, schläft es weiter und murmelt nur (R2). */
export const MURMUR: Reaction = { seconds: 1.2, mouth: "tiny", sound: "hmhm" };

/**
 * Antippen im Schlaf (R2 a, Philipp 2026-12-17): Mochipo macht ein Auge halb auf (seit M3.17
 * mit dem Lid), grummelt und schläft weiter. Ohne Folgen im Kern.
 */
export const ROUSED: Reaction = {
	seconds: 1.5,
	eyes: "open",
	lids: [0, 0.5],
	mouth: "wavy",
	clip: "wiggle",
	sound: "grumble",
};

/**
 * Ist Mochipo hungrig, traurig oder krank? Dann fällt die Freude matt aus (R3). Am Zustand
 * gemessen, nicht an der Stimmung: Quengeln oder Stolz verdecken sie sonst.
 */
export const feelsLow = (
	state: Pick<PetState, "fullness" | "mood" | "health">,
): boolean =>
	isLow(state.fullness) || state.mood === 0 || state.health !== "healthy";

/** Die Begrüßung zu Größe, Charakter und Zustand. */
export function greetingFor(
	size: GreetSize,
	character: CharacterName,
	state: Pick<PetState, "asleep" | "fullness" | "mood" | "health">,
): Reaction {
	if (state.asleep) return MURMUR;
	if (feelsLow(state)) return GREET_LOW;
	return GREETINGS[size][character];
}

/** Bringt die Reaktion einen eigenen Laut mit (direkt oder über ihre Animation)? */
export function speaks(reaction: Reaction | undefined): boolean {
	return Boolean(reaction?.sound || reaction?.clip);
}

/** Was die Szene zu einem Zustand zeigt. */
export interface View {
	/** Figur, Fassung des Blättchens (beim Ei: der Risse) und Färbung. */
	readonly look: Look;
	readonly mood: MoodName;
	readonly character: CharacterName;
	readonly backdrop: BackdropName;
}

/** Zustand des Kerns → was zu sehen ist. Der einzige Weg vom Kern in die Szene. */
export function viewOf(state: PetState, pet: Born): View {
	return {
		look: lookFor(
			state.form,
			state.stage,
			state.growths,
			stageDone(stageOf(state.stage), state),
		),
		mood: moodFor(state, pet),
		character: characterFor(traitsOf(state)),
		backdrop: backdropFor(state),
	};
}
