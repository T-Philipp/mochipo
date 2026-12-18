/**
 * Charakter im Ausdrucks-Baukasten (M0.6): Derselbe Körper und dieselben Animationen,
 * aber je nach Charakter anderes Tempo, andere Wabbeligkeit, andere Einfälle und
 * andere Reaktionen auf den Finger. Reine Daten und Funktionen.
 */
import type { ClipName } from "./clips";
import type { EffectName } from "./effects";
import type { EyeState, MouthName } from "./face";
import type { CueName } from "./sounds";

/** Kurzer Ausdruck als Antwort auf eine Berührung. */
export interface Reaction {
	readonly seconds: number;
	readonly eyes?: EyeState;
	readonly mouth?: MouthName;
	readonly effects?: readonly EffectName[];
	/** Einmalige Animation dazu. */
	readonly clip?: ClipName;
	/** Laut dazu. */
	readonly sound?: CueName;
	/**
	 * Je Auge (links, rechts) ein Faktor auf die Öffnung, 0..1 (M3.17): etwa „ein Auge auf“,
	 * wenn man ein schlafendes Mochipo antippt. Wirkt nur bei Augen mit Lid.
	 */
	readonly lids?: readonly [number, number];
}

/**
 * Wo Mochipo angetippt wurde (M2.4): oben am Kopf, am Bauch oder an der Seite. Jede Stelle
 * bewirkt etwas anderes; für den Kern ist jedes Antippen Streicheln.
 */
export type TouchZone = "head" | "belly" | "side";

/**
 * Stelle eines Tipps aus seiner Lage im Körper: `x` von −1 (links) bis 1 (rechts),
 * `y` von 0 (Boden) bis 1 (Scheitel). Platzhalter, die Grenzen sind geschätzt.
 */
export function touchZone(x: number, y: number): TouchZone {
	if (Math.abs(x) > 0.62) return "side";
	return y >= 0.55 ? "head" : "belly";
}

/**
 * Reaktion je Stelle. Am Kopf antwortet der Charakter (`onPet`); am Bauch kitzelt es,
 * an der Seite weicht Mochipo überrascht aus. Eine neue Stelle ist ein neuer Eintrag.
 */
export const TOUCHES: Readonly<Record<Exclude<TouchZone, "head">, Reaction>> = {
	belly: {
		seconds: 1.5,
		eyes: "happy",
		mouth: "grin",
		clip: "wiggle",
		sound: "giggle",
	},
	side: { seconds: 1.1, eyes: "open", mouth: "round", sound: "eheh" },
};

/** Was Mochipo von sich aus tun kann, wenn es zufrieden ist. */
export type IdleAct = "hop" | "wiggle" | "look";

export interface Character {
	/** Startwert für den Bewegungs-Fingerabdruck. */
	readonly seed: number;
	/** Tempo aller Animationen, 1 = normal. */
	readonly tempo: number;
	/** Stärke von Stauchen, Neigen und Springen, 1 = normal. */
	readonly bounce: number;
	/** Wabbeligkeit, 1 = normal; größer ist weicher und schwingt länger nach. */
	readonly softness: number;
	/** Pause zwischen zwei Einfällen in Sekunden: von, bis. */
	readonly idleEvery: readonly [number, number];
	/** Gewichte der Einfälle. */
	readonly idle: Readonly<Record<IdleAct, number>>;
	/** Stimme: Tonhöhe relativ zum Grundton der Form und Stärke des Zitterns. */
	readonly voice: { readonly pitch: number; readonly vibrato: number };
	/** Lehnt sich in die Berührung, solange der Finger hält. */
	readonly leansIntoTouch: boolean;
	/** Reaktion auf Antippen (Streicheln). */
	readonly onPet: Reaction;
}

export const CHARACTERS = {
	/** Ruhig: bedächtig, fest, genießt das Streicheln still. */
	calm: {
		seed: 45,
		tempo: 0.85,
		bounce: 0.85,
		softness: 0.85,
		idleEvery: [6, 10],
		idle: { hop: 0, wiggle: 0.3, look: 0.7 },
		voice: { pitch: 0.88, vibrato: 0.6 },
		leansIntoTouch: false,
		onPet: { seconds: 1.6, eyes: "closed", mouth: "smile", sound: "hum" },
	},
	/** Verspielt: schnell, sprunghaft, hüpft bei jeder Gelegenheit. */
	playful: {
		seed: 3,
		tempo: 1.2,
		bounce: 1.2,
		softness: 1.1,
		idleEvery: [2.5, 5],
		idle: { hop: 0.6, wiggle: 0.3, look: 0.1 },
		voice: { pitch: 1.1, vibrato: 0.9 },
		leansIntoTouch: false,
		onPet: {
			seconds: 1.6,
			eyes: "happy",
			mouth: "grin",
			effects: ["sparkles"],
			clip: "hop",
			sound: "giggle",
		},
	},
	/** Verschmust: weich, lehnt sich in die Hand, zeigt Herzen. */
	cuddly: {
		seed: 9,
		tempo: 1,
		bounce: 1,
		softness: 1.4,
		idleEvery: [4, 7],
		idle: { hop: 0.05, wiggle: 0.6, look: 0.35 },
		voice: { pitch: 1, vibrato: 1.5 },
		leansIntoTouch: true,
		onPet: {
			seconds: 2.2,
			eyes: "happy",
			mouth: "smile",
			effects: ["hearts"],
			clip: "wiggle",
			sound: "coo",
		},
	},
} as const satisfies Record<string, Character>;

export type CharacterName = keyof typeof CHARACTERS;

/** Kleine feste Eigenheiten eines Mochipos, abgeleitet aus seinem Startwert. */
export interface Fingerprint {
	/** Mittlere Zeit zwischen zwei Blinzlern in Sekunden. */
	readonly blinkEvery: number;
	/** Eigenes Tempo, nahe 1. */
	readonly tempo: number;
	/** Leichte Schieflage in Ruhe, in Körperbreiten. */
	readonly tilt: number;
	/** Eigenheit der Stimme, 0..1: verschiebt die Tonhöhe ein wenig. */
	readonly voice: number;
}

function hash(seed: number, channel: number): number {
	let h = Math.imul(seed | 0, 0x9e3779b1) ^ Math.imul(channel + 1, 0x85ebca6b);
	h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
	h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
	return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

export function fingerprint(seed: number): Fingerprint {
	return {
		blinkEvery: 2.4 + hash(seed, 0) * 2.8,
		tempo: 0.93 + hash(seed, 1) * 0.14,
		tilt: (hash(seed, 2) - 0.5) * 0.016,
		voice: hash(seed, 3),
	};
}

/** Wählt einen Einfall nach den Gewichten des Charakters. `roll` ist eine Zahl in 0..1. */
export function pickIdleAct(character: Character, roll: number): IdleAct {
	const acts: IdleAct[] = ["hop", "wiggle", "look"];
	const total = acts.reduce((sum, act) => sum + character.idle[act], 0);
	let rest = roll * total;
	let fallback: IdleAct = "look";
	for (const act of acts) {
		if (character.idle[act] <= 0) continue;
		fallback = act;
		rest -= character.idle[act];
		if (rest < 0) return act;
	}
	// Rundung am oberen Rand: der letzte Einfall, der überhaupt ein Gewicht hat
	return fallback;
}
