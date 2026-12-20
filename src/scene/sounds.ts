/**
 * Laute als Daten (seit M0.6, fertig gemacht in M4.1). Reine Funktionen, ohne Browser.
 *
 * Ein Laut ist eine Folge von Tönen relativ zur Stimme eines Mochipos. Die Stimme ergibt
 * sich aus Größe, Charakter und Startwert – dieselben Laute klingen bei jedem anders.
 * Erzeugt wird der Klang in `audio.ts`; hier steht nur, was erklingen soll.
 */
import type { ClipName } from "./clips";
import type { MoodName } from "./moods";

/** Stimme eines Mochipos. */
export interface Voice {
	/** Grundton in Hertz. */
	readonly pitch: number;
	/** Sprechtempo, 1 = normal. */
	readonly tempo: number;
	/** Zittern der Tonhöhe, 1 = normal. */
	readonly vibrato: number;
}

export type Vowel = "a" | "e" | "i" | "o" | "u";

/**
 * Ein Ton eines Lauts.
 * - „voice“: gesungene Silbe mit Vokalfärbung
 * - „blub“: Wassertropfen
 * - „boing“: federnder Gelee-Ton
 * - „breath“: Atemgeräusch
 * - „chirp“: Vogelruf, ein reiner Ton mit schnellem Gleiten (M2.17)
 */
export interface Note {
	readonly kind: "voice" | "blub" | "boing" | "breath" | "chirp";
	/** Beginn in Sekunden ab Start des Lauts. */
	readonly at: number;
	readonly length: number;
	/** Tonhöhe am Anfang und am Ende, in Halbtönen über dem Grundton der Stimme. */
	readonly from: number;
	readonly to: number;
	readonly vowel?: Vowel;
	/** Lautstärke 0..1. */
	readonly gain: number;
	/** Zusätzliches Zittern, etwa für „mulmig“. */
	readonly wobble?: number;
}

const voice = (
	at: number,
	length: number,
	from: number,
	to: number,
	vowel: Vowel,
	gain = 0.7,
	wobble?: number,
): Note =>
	wobble === undefined
		? { kind: "voice", at, length, from, to, vowel, gain }
		: { kind: "voice", at, length, from, to, vowel, gain, wobble };

export const CUES = {
	/** Zufriedenes „mh“. */
	hum: [voice(0, 0.26, 0, 2, "u")],
	/** Kichern: drei kurze, steigende Töne. */
	giggle: [
		voice(0, 0.11, 2, 4, "e", 0.9),
		voice(0.14, 0.11, 4, 6, "e", 0.9),
		voice(0.28, 0.14, 5, 8, "a", 0.95),
	],
	/** Gurren: zwei weiche, fallende Töne. */
	coo: [voice(0, 0.32, 4, 0, "u", 0.5), voice(0.38, 0.42, 5, 1, "o", 0.5)],
	/** Verlegenes „e-he“. */
	eheh: [voice(0, 0.12, 2, 1, "e", 0.8), voice(0.17, 0.18, 2, -1, "e", 0.8)],
	/** Erleichtertes Seufzen. */
	sigh: [
		{ kind: "breath", at: 0, length: 0.6, from: 0, to: 0, gain: 0.35 },
		voice(0.05, 0.5, 3, -4, "a", 0.65),
	],
	/** Wimmern: zwei fallende Töne. */
	whimper: [voice(0, 0.3, 3, 0, "u", 0.5), voice(0.4, 0.46, 1, -4, "u", 0.45)],
	/** Gähnen: hoch und lang wieder herunter. */
	yawn: [voice(0, 0.36, -3, 4, "a", 0.55), voice(0.36, 0.62, 4, -6, "o", 0.5)],
	/** Schlaf-Atem: leise und tief. */
	snore: [
		{ kind: "breath", at: 0, length: 1.2, from: 0, to: 0, gain: 0.22 },
		voice(0.1, 1, -10, -12, "o", 0.4),
	],
	/** Grummeln mit „hmpf“. */
	grumble: [
		voice(0, 0.18, -5, -6, "e", 0.6),
		voice(0.22, 0.18, -5, -6, "e", 0.6),
		voice(0.46, 0.3, -4, 3, "e", 0.75),
	],
	/** Mulmig: ein schwankender Ton. */
	woozy: [voice(0, 0.7, 1, -2, "o", 0.5, 3)],
	/** Gelobt (M3.15, c): warmes „oh-ja“ (Philipp wählte es aus drei Fassungen). */
	praise: [voice(0, 0.24, 2, 8, "o", 0.75), voice(0.3, 0.36, 9, 6, "a", 0.8)],
	/** Kleines „hm-hm“ beim Wackeln. */
	hmhm: [voice(0, 0.12, 0, 2, "u", 0.75), voice(0.18, 0.14, 2, 4, "u", 0.75)],
	/** Absprung. */
	boing: [{ kind: "boing", at: 0, length: 0.32, from: -15, to: -5, gain: 0.5 }],
	/** Tropfen: beim Antippen und beim Landen. */
	blub: [{ kind: "blub", at: 0, length: 0.13, from: -3, to: 8, gain: 0.45 }],
	/** Ruf, wenn die Laune sinkt (M4.1, CP3): ein fragendes „mh-hm?“, das nach oben offen bleibt. Zweite Fassung in `CUE_VARIANTS`. */
	ask: [voice(0, 0.14, 0, 1, "u", 0.6), voice(0.2, 0.26, 1, 5, "u", 0.65)],
	/** Ruf, wenn es schmutzig ist (M4.1, CP3): ein kleines, fallendes „eh-ööh“. Zweite Fassung in `CUE_VARIANTS`. */
	ugh: [voice(0, 0.14, 3, 2, "e", 0.6), voice(0.2, 0.3, 2, -3, "o", 0.6)],
} as const satisfies Record<string, readonly Note[]>;

export type CueName = keyof typeof CUES;

/**
 * Weitere Fassungen häufiger Laute (M4.1, CP5): Kichern, „hm-hm“, „mh“ und Gurren kommen an
 * vielen Stellen vor und klängen sonst immer gleich. Jede Fassung bleibt derselbe Laut – gleiche
 * Vokale, ähnliche Länge, anderer Verlauf. Die Rufe für Laune und Schmutz haben je eine zweite
 * Fassung: Philipp fand beide gut (CR, 2026-12-20).
 */
export const CUE_VARIANTS: Readonly<
	Partial<Record<CueName, readonly (readonly Note[])[]>>
> = {
	hum: [[voice(0, 0.3, 1, -1, "u")], [voice(0, 0.22, -1, 1, "u", 0.65)]],
	giggle: [
		[
			voice(0, 0.1, 4, 6, "e", 0.9),
			voice(0.13, 0.1, 3, 5, "e", 0.9),
			voice(0.26, 0.15, 6, 9, "a", 0.95),
		],
		[
			voice(0, 0.09, 2, 4, "e", 0.85),
			voice(0.12, 0.09, 4, 6, "e", 0.9),
			voice(0.24, 0.09, 5, 7, "e", 0.9),
			voice(0.36, 0.14, 6, 9, "a", 0.95),
		],
	],
	coo: [
		[voice(0, 0.3, 5, 2, "u", 0.5), voice(0.36, 0.44, 3, 0, "o", 0.5)],
		[voice(0, 0.28, 2, 4, "u", 0.5), voice(0.34, 0.46, 5, 0, "o", 0.5)],
	],
	hmhm: [
		[voice(0, 0.12, 2, 3, "u", 0.75), voice(0.18, 0.14, 0, 2, "u", 0.75)],
		[
			voice(0, 0.1, 0, 1, "u", 0.7),
			voice(0.15, 0.1, 1, 2, "u", 0.7),
			voice(0.3, 0.13, 2, 4, "u", 0.75),
		],
	],
	// Laune ruft: ein einziger, langer, steigender Ton
	ask: [[voice(0, 0.4, -1, 5, "u", 0.65)]],
	// Schmutz ruft: zwei kurze „eh-eh“
	ugh: [[voice(0, 0.13, 1, 0, "e", 0.6), voice(0.19, 0.2, 1, -2, "e", 0.6)]],
};

/** Alle Fassungen eines Lauts, die erste ist die ursprüngliche. */
export function variantsOf(name: CueName): readonly (readonly Note[])[] {
	return [CUES[name], ...(CUE_VARIANTS[name] ?? [])];
}

/**
 * Wählt eine Fassung: zufällig, aber nie zweimal hintereinander dieselbe. `last`: die zuletzt
 * gespielte Fassung dieses Lauts, `random`: eine Zahl in 0..1.
 */
export function pickVariant(
	count: number,
	last: number | undefined,
	random: number,
): number {
	if (count <= 1) return 0;
	if (last === undefined)
		return Math.min(count - 1, Math.floor(random * count));
	// Unter den übrigen wählen und die zuletzt gespielte überspringen
	const pick = Math.min(count - 2, Math.floor(random * (count - 1)));
	return pick >= last ? pick + 1 : pick;
}

const chirp = (
	at: number,
	length: number,
	from: number,
	to: number,
	gain = 0.5,
): Note => ({
	kind: "chirp",
	at,
	length,
	from,
	to,
	gain,
});

/**
 * Stimme des Vogels (M2.17): fest, nicht die eines Mochipos. Bewusst unter 1,2 kHz wie alle
 * Laute (Philipp: „zu piepsig und grell“ bei der ersten Klang-Fassung).
 */
export const BIRD_VOICE: Voice = { pitch: 720, tempo: 1, vibrato: 0 };

/**
 * Vogelrufe zum Anhören (M2.17, AQ4): Philipp wählt einen, die anderen fallen weg.
 * - `tschilp`: zwei kurze, steigende Rufe
 * - `triller`: fünf schnelle Töne im Wechsel
 * - `piu`: zwei weiche, fallende Rufe
 */
export const BIRD_CUES = {
	tschilp: [chirp(0, 0.09, 0, 7), chirp(0.14, 0.11, 2, 8)],
	triller: [
		chirp(0, 0.05, 4, 7, 0.4),
		chirp(0.07, 0.05, 2, 5, 0.4),
		chirp(0.14, 0.05, 4, 7, 0.4),
		chirp(0.21, 0.05, 2, 5, 0.4),
		chirp(0.28, 0.09, 5, 8, 0.45),
	],
	piu: [chirp(0, 0.16, 8, 1, 0.45), chirp(0.26, 0.2, 7, -1, 0.45)],
} as const satisfies Record<string, readonly Note[]>;

export type ChirpName = keyof typeof BIRD_CUES;
/** Der Ruf, den der Vogel im Spiel verwendet, bis Philipp gewählt hat. */
export const BIRD_CHIRP: ChirpName = "tschilp";

/** Laut je Stimmung. `repeat`: erklingt bei jedem Durchlauf der Haltung erneut. */
export const MOOD_CUES: Readonly<
	Record<MoodName, { readonly cue: CueName; readonly repeat?: boolean }>
> = {
	content: { cue: "hum" },
	happy: { cue: "giggle" },
	love: { cue: "coo" },
	awkward: { cue: "eheh" },
	relieved: { cue: "sigh" },
	touched: { cue: "coo" },
	sad: { cue: "whimper" },
	downcast: { cue: "whimper" },
	sulky: { cue: "hmhm" },
	critical: { cue: "whimper" },
	tired: { cue: "yawn" },
	asleep: { cue: "snore", repeat: true },
	whiny: { cue: "grumble" },
	begging: { cue: "whimper" },
	proud: { cue: "eheh" },
	sick: { cue: "woozy" },
	hungry: { cue: "hmhm" },
};

/** Laute zu einmaligen Animationen, mit Zeitpunkt in der Animation. */
export const CLIP_CUES: Readonly<
	Partial<Record<ClipName, readonly { cue: CueName; at: number }[]>>
> = {
	hop: [
		{ cue: "boing", at: 0.24 },
		{ cue: "blub", at: 0.86 },
	],
	wiggle: [{ cue: "hmhm", at: 0.1 }],
	chew: [
		{ cue: "hmhm", at: 0.15 },
		{ cue: "hmhm", at: 0.75 },
	],
};

/**
 * Grundton einer Figur aus Testrender 04 mit neutralem Charakter. Bewusst im Bereich
 * einer hellen Sprechstimme statt eines Pfeiftons: Die erste Fassung mit 540 Hz war
 * Philipp zu piepsig.
 */
export const BASE_PITCH = 400;

/**
 * Stimme aus Größe, Charakter und Eigenheit.
 * `size`: Größe relativ zur Figur aus Testrender 04 – kleine Figuren klingen höher.
 */
export function voiceFor(
	size: number,
	character: { readonly pitch: number; readonly vibrato: number },
	tempo: number,
	/** Eigenheit aus dem Startwert, 0..1. */
	quirk: number,
): Voice {
	return {
		pitch:
			BASE_PITCH *
			Math.max(0.3, size) ** -0.55 *
			character.pitch *
			(0.96 + 0.08 * quirk),
		tempo,
		vibrato: character.vibrato,
	};
}

/**
 * Resonanzen der Vokale in Hertz. Die oberen liegen tiefer als bei einer echten Stimme,
 * damit „e“ und „i“ nicht grell werden.
 */
const FORMANTS: Readonly<Record<Vowel, readonly [number, number]>> = {
	a: [850, 1250],
	e: [560, 1650],
	i: [380, 1900],
	o: [540, 900],
	u: [380, 760],
};

/** Ein Ton mit allen Zahlen, die die Klangerzeugung braucht. */
export interface SoundEvent {
	readonly kind: Note["kind"];
	/** Beginn in Sekunden. */
	readonly start: number;
	readonly length: number;
	readonly fromHz: number;
	readonly toHz: number;
	readonly formants: readonly [number, number];
	readonly gain: number;
	readonly vibrato: number;
}

const semitones = (pitch: number, steps: number) => pitch * 2 ** (steps / 12);

/**
 * Rechnet einen Laut für eine Stimme aus.
 * `jitter` liefert Zahlen in 0..1 und verstimmt jeden Ton ganz leicht, damit kein
 * Laut zweimal genau gleich klingt.
 */
export function resolveCue(
	cue: readonly Note[],
	voiceOf: Voice,
	start: number,
	jitter: () => number,
): SoundEvent[] {
	const tempo = Math.max(0.25, voiceOf.tempo);
	const throat = (voiceOf.pitch / BASE_PITCH) ** 0.25;
	return cue.map((note) => {
		const detune = 0.985 + 0.03 * jitter();
		const [first, second] = FORMANTS[note.vowel ?? "a"];
		return {
			kind: note.kind,
			start: start + note.at / tempo,
			length: note.length / tempo,
			fromHz: semitones(voiceOf.pitch, note.from) * detune,
			toHz: semitones(voiceOf.pitch, note.to) * detune,
			formants: [first * throat, second * throat],
			gain: note.gain,
			vibrato: voiceOf.vibrato * (note.wobble ?? 1),
		};
	});
}

const ATTACK = 0.05;
const RELEASE = 0.08;

/** Wie weit der Mund zum Zeitpunkt `time` vom Sprechen offen steht, 0..1. */
export function mouthLevel(
	events: readonly SoundEvent[],
	time: number,
): number {
	let level = 0;
	for (const event of events) {
		if (event.kind !== "voice") continue;
		const since = time - event.start;
		const until = event.start + event.length - time;
		if (since < 0 || until < 0) continue;
		level = Math.max(
			level,
			Math.min(1, since / ATTACK, until / RELEASE) * event.gain,
		);
	}
	return level;
}

/** Zeitspanne, in der ein Laut spricht: vom Beginn der ersten bis zum Ende der letzten Silbe. */
export interface Phrase {
	readonly start: number;
	readonly end: number;
}

/** Sprechspanne eines Lauts; `undefined`, wenn er keine Silben hat (Tropfen, Federn). */
export function phraseOf(events: readonly SoundEvent[]): Phrase | undefined {
	const spoken = events.filter((event) => event.kind === "voice");
	if (spoken.length === 0) return undefined;
	return {
		start: Math.min(...spoken.map((event) => event.start)),
		end: Math.max(...spoken.map((event) => event.start + event.length)),
	};
}

/**
 * Würde der neue Laut in einen laufenden oder schon geplanten hineinreden? Geprüft wird
 * die ganze Spanne samt der Pausen zwischen den Silben – nicht nur der Startmoment.
 * Zwei Laute kurz nacheinander klingen sonst wie zwei versetzte Tonspuren.
 */
export function talksOver(phrase: Phrase, others: readonly Phrase[]): boolean {
	return others.some(
		(other) => phrase.start < other.end && phrase.end > other.start,
	);
}
