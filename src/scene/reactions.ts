/**
 * Reaktionen als Daten: kurze Regungen, die Mochipo über seine Stimmung legt. Antworten auf
 * Pflege, Kunststücke, Freuden, Begrüßungen, müde Einfälle und brave Gewohnheiten. Welche
 * wann kommt, entscheiden Regie und Spielfelder; aus dem Zustand des Kerns abgeleitet wird
 * sie in `expression.ts`. Reine Daten und Funktionen.
 */
import type { CharacterName } from "./character";
import { CLIPS, type ClipName } from "./clips";
import type { EffectName } from "./effects";
import type { Outcome } from "./expression";
import type { EyeState, MouthName } from "./face";
import { pickOther } from "./math";
import type { CueName } from "./sounds";

/** Kurze Regung über der Stimmung: Augen, Mund, Effekte, Animation und Laut für eine Weile. */
export interface Reaction {
	readonly seconds: number;
	readonly eyes?: EyeState;
	readonly mouth?: MouthName;
	readonly effects?: readonly EffectName[];
	/** Die Effekte der Stimmung ruhen so lange: Es zählt nur dieses Gesicht (Spiegelspiel). */
	readonly alone?: boolean;
	/** Einmalige Animation dazu. */
	readonly clip?: ClipName;
	/** So viel schneller läuft die Animation: 1 oder nichts ist ihr eigenes Tempo. */
	readonly pace?: number;
	/** Laut dazu. */
	readonly sound?: CueName;
	/**
	 * Je Auge (links, rechts) ein Faktor auf die Öffnung, 0..1: etwa „ein Auge auf“, wenn man
	 * ein schlafendes Mochipo antippt. Wirkt nur bei Augen mit Lid.
	 */
	readonly lids?: readonly [number, number];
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
	// Nein: schmollt kurz und beruhigt sich; danach hält es den Kopf hin (stolz)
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
 * Saubermachen im Schlaf: leise, ohne zu wecken – kein Laut, keine Bewegung, die Augen
 * bleiben zu; nur ein kurzes Funkeln.
 */
export const CLEANED_ASLEEP: Reaction = { seconds: 1.2, effects: ["sparkles"] };

/** Etwas gefunden: staunen, Funkeln, ein Hüpfer. */
export const FOUND: Reaction = {
	seconds: 2.2,
	eyes: "happy",
	mouth: "round",
	effects: ["sparkles"],
	clip: "hop",
	sound: "giggle",
};

/**
 * Kunststücke: Schwung holen, dann das Kunststück in drei Stufen – wackelig, fast, sitzt.
 * Die Bewegung steht in `clips.ts` (`charge`, `<id>-0` bis `<id>-2`).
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

type TrickName = "roll" | "pancake" | "star" | "tower" | "wobble" | "double";

/**
 * Die drei Stufen eines Kunststücks; jede dauert so lange wie ihre Animation. `strains`:
 * Solange es noch nicht sitzt, kneift Mochipo die Augen zusammen und strengt sich an.
 */
function trickShow(
	id: TrickName,
	strains = false,
): readonly [Reaction, Reaction, Reaction] {
	const eyes: EyeState = strains ? "squint" : "happy";
	return [
		{
			seconds: CLIPS[`${id}-0`].duration,
			eyes,
			mouth: "smile",
			clip: `${id}-0`,
			sound: "eheh",
		},
		{
			seconds: CLIPS[`${id}-1`].duration,
			eyes,
			mouth: "grin",
			clip: `${id}-1`,
			sound: "boing",
		},
		{
			seconds: CLIPS[`${id}-2`].duration,
			eyes: "happy",
			mouth: "grin",
			effects: ["sparkles"],
			clip: `${id}-2`,
			sound: "giggle",
		},
	];
}

/**
 * Wie ein Kunststück aussieht, je Stufe. Getroffen ist getroffen: Mochipo freut sich auf
 * jeder Stufe, wie wackelig es war, zeigen nur die Bewegung (`clips.ts`) und der Laut.
 * Spiralaugen oder ein Wellenmund nach einem Treffer sähen aus, als hätte man etwas falsch
 * gemacht; Kinder könnten das falsch verstehen. Verwirrt schaut Mochipo nur, wenn der
 * Moment verpasst ist (`MISSED`). Turm, Wackeltanz und Doppelsalto sind für Erwachsene.
 */
export const TRICK_SHOWS: Readonly<
	Record<TrickName, readonly [Reaction, Reaction, Reaction]>
> = {
	roll: trickShow("roll"),
	pancake: trickShow("pancake"),
	star: trickShow("star"),
	tower: trickShow("tower", true),
	wobble: trickShow("wobble"),
	double: trickShow("double"),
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

/** Die Kür des Tages ist geschafft: Mochipo strahlt und hüpft, mit Sternen und Herzen. */
export const RECITAL_DONE: Reaction = {
	seconds: 2.8,
	eyes: "happy",
	mouth: "grin",
	effects: ["sparkles", "stars", "hearts"],
	clip: "hop",
	sound: "praise",
};

/** Lieblingsessen: genießt mit geschlossenen Augen, Herzen. */
export const FAVORITE: Reaction = {
	seconds: 2.0,
	eyes: "closed",
	mouth: "smile",
	effects: ["hearts"],
	clip: "wiggle",
	sound: "hmhm",
};

/** Ein Wunsch ist erfüllt: Mochipo freut sich mit Herzen. */
export const WISH_GRANTED: Reaction = {
	seconds: 2.0,
	eyes: "happy",
	mouth: "smile",
	effects: ["hearts"],
	clip: "wiggle",
	sound: "coo",
};

/** Seife beim Rubbeln: kneift die Augen zusammen, solange der Schwamm schäumt. */
export const SOAPED: Reaction = { seconds: 0.8, eyes: "squint", mouth: "tiny" };

/**
 * Will gerade nicht gewaschen werden (nach dem Nachgeben, `holdsOut` im Kern): kneift die Augen
 * zusammen, dampft und grummelt. Ein klares Nein, schon beim Griff zum Schwamm – sonst schrubbt
 * man, und nichts geschieht.
 */
export const UNWILLING: Reaction = {
	seconds: 1.8,
	eyes: "closed",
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

/** Frisch gewaschen: der letzte Fleck ist ab – Seifenblasen und Freude. */
export const FRESH: Reaction = {
	seconds: 2.2,
	eyes: "happy",
	mouth: "grin",
	// Die Schlaf-Bläschen dienen hier als Seifenblasen
	effects: ["sleep", "sparkles"],
	clip: "hop",
	sound: "giggle",
};

/** Das Baby ist da: ein heller Schein ist verflogen, es staunt und gibt seinen ersten Laut. */
export const HATCHED: Reaction = {
	seconds: 2.4,
	eyes: "happy",
	mouth: "smile",
	effects: ["sparkles", "hearts"],
	sound: "coo",
};

/** Mochipo wird alt: ruhiger als eine neue Form, ohne Hüpfer. */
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
 * Freude beim Spielen, Abwechslung statt Ertrag: Trifft der Ball Mochipo oder endet eine
 * Runde nur zum Spaß, freut es sich jedes Mal etwas anders – je Charakter ein kleiner Vorrat.
 * Platzhalter aus dem Baukasten; eine neue Freude ist ein neuer Eintrag.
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
	const index = pickOther(joys.length, previous, roll);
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
 * Müde, aber lebendig: In der letzten Stunde vor der Schlafzeit gähnt Mochipo ab und zu,
 * reibt sich die Augen oder nickt kurz ein, statt starr dazustehen.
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
 * Außer Puste nach einem Spiel, wenn Mochipo rundlich ist (`pants` in `heft.ts`): schnauft
 * gemütlich und lächelt dabei. Freundlich, ohne Spott.
 */
export const PANTING: Reaction = {
	seconds: 1.9,
	eyes: "closed",
	mouth: "smile",
	clip: "pant",
	sound: "sigh",
};

/**
 * Wieder gesund nach krank oder kritisch: ein großer Hüpfer mit Herzen und Funkeln, denn
 * Aufpäppeln soll Freude machen.
 */
export const RECOVERED: Reaction = {
	seconds: 2.8,
	eyes: "happy",
	mouth: "grin",
	effects: ["hearts", "sparkles"],
	clip: "hop",
	sound: "giggle",
};

/** Getröstet nach einem verlorenen Spiel: schmiegt sich in die Hand, alles gut. */
export const COMFORTED: Reaction = {
	seconds: 2.0,
	eyes: "closed",
	mouth: "smile",
	effects: ["hearts"],
	clip: "wiggle",
	sound: "coo",
};

/**
 * Ein Faktor der Erziehung hat gezählt: nur das Sternchen, über dem, was Mochipo gerade
 * zeigt. So kommt es nach einem Nein erst, wenn Mochipo sich beruhigt hat.
 */
export const LESSON_STAR: Reaction = { seconds: 1.6, effects: ["star"] };

/** Ins Bett gebracht: Licht aus, Mochipo gähnt zufrieden und kuschelt sich ein. */
export const TUCKED_IN: Reaction = {
	seconds: 2.0,
	eyes: "closed",
	mouth: "smile",
	clip: "wiggle",
	sound: "yawn",
};

/** Brave Gewohnheit: bedankt sich nach dem Essen mit einer kleinen Verbeugung. */
export const BOW: Reaction = {
	seconds: 1.5,
	eyes: "happy",
	mouth: "smile",
	clip: "bow",
	sound: "hum",
};

/** Brave Gewohnheit: wiegt sich beim Licht aus zum „gute Nacht“, das Blättchen schwingt mit. */
export const GOOD_NIGHT: Reaction = {
	seconds: 2.4,
	eyes: "happy",
	mouth: "smile",
	clip: "sway",
	sound: "coo",
};

/** Brave Gewohnheit: räumt den Ball nach dem Spielen zur Seite, ein kleiner Stups. */
export const TIDY: Reaction = {
	seconds: 0.8,
	eyes: "happy",
	mouth: "smile",
	clip: "hop",
};

/** Größe einer Begrüßung beim Öffnen; ab wann welche gilt, steht in `src/ui/game/greeting.ts`. */
export type GreetSize = "small" | "big" | "huge";

/**
 * Begrüßung beim Öffnen (Platzhalter): je länger die Pause, desto größer die Freude – erst
 * Blick und Laut, dann ein Hüpfer, am größten Hüpfer mit Herzen. Der Charakter färbt sie.
 * Eine neue Größe oder ein neuer Charakter ist ein neuer Eintrag.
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
 * Freude, aber matt: Ist Mochipo hungrig, traurig oder krank, ist die Begrüßung kürzer,
 * ohne Hüpfer und Funkeln; danach zeigt die Stimmung den Grund. Kein Schmollen.
 */
export const GREET_LOW: Reaction = {
	seconds: 1.1,
	eyes: "happy",
	mouth: "smile",
	sound: "hmhm",
};

/** Schläft Mochipo beim Öffnen, schläft es weiter und murmelt nur. */
export const MURMUR: Reaction = { seconds: 1.2, mouth: "tiny", sound: "hmhm" };

/**
 * Antippen im Schlaf: Mochipo macht mit dem Lid ein Auge halb auf, grummelt und schläft
 * weiter. Ohne Folgen im Kern.
 */
export const ROUSED: Reaction = {
	seconds: 1.5,
	eyes: "open",
	lids: [0, 0.5],
	mouth: "wavy",
	clip: "wiggle",
	sound: "grumble",
};

/** Bringt die Reaktion einen eigenen Laut mit (direkt oder über ihre Animation)? */
export function speaks(reaction: Reaction | undefined): boolean {
	return Boolean(reaction?.sound || reaction?.clip);
}
