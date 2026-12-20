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

/**
 * Ein Ton eines Lauts.
 * - „voice“: gesungene Silbe
 * - „blub“: Wassertropfen
 * - „boing“: federnder Gelee-Ton
 * - „breath“: Atemgeräusch
 * - „chirp“: Vogelruf, ein reiner Ton mit schnellem Gleiten
 */
export interface Note {
	readonly kind: "voice" | "blub" | "boing" | "breath" | "chirp";
	/** Beginn in Sekunden ab Start des Lauts. */
	readonly at: number;
	readonly length: number;
	/** Tonhöhe am Anfang und am Ende, in Halbtönen über dem Grundton der Stimme. */
	readonly from: number;
	readonly to: number;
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
	gain = 0.7,
	wobble?: number,
): Note =>
	wobble === undefined
		? { kind: "voice", at, length, from, to, gain }
		: { kind: "voice", at, length, from, to, gain, wobble };

export const CUES = {
	/** Zufriedenes „mh“. */
	hum: [voice(0, 0.26, 0, 2)],
	/** Kichern: drei kurze, steigende Töne. */
	giggle: [
		voice(0, 0.11, 2, 4, 0.9),
		voice(0.14, 0.11, 4, 6, 0.9),
		voice(0.28, 0.14, 5, 8, 0.95),
	],
	/** Gurren: zwei weiche, fallende Töne. */
	coo: [voice(0, 0.32, 4, 0, 0.5), voice(0.38, 0.42, 5, 1, 0.5)],
	/** Verlegenes „e-he“. */
	eheh: [voice(0, 0.12, 2, 1, 0.8), voice(0.17, 0.18, 2, -1, 0.8)],
	/** Erleichtertes Seufzen. */
	sigh: [
		{ kind: "breath", at: 0, length: 0.6, from: 0, to: 0, gain: 0.35 },
		voice(0.05, 0.5, 3, -4, 0.65),
	],
	/** Wimmern: zwei fallende Töne. */
	whimper: [voice(0, 0.3, 3, 0, 0.5), voice(0.4, 0.46, 1, -4, 0.45)],
	/** Gähnen: hoch und lang wieder herunter. */
	yawn: [voice(0, 0.36, -3, 4, 0.55), voice(0.36, 0.62, 4, -6, 0.5)],
	/** Schlaf-Atem: leise und tief. */
	snore: [
		{ kind: "breath", at: 0, length: 1.2, from: 0, to: 0, gain: 0.22 },
		voice(0.1, 1, -10, -12, 0.4),
	],
	/** Grummeln mit „hmpf“. */
	grumble: [
		voice(0, 0.18, -5, -6, 0.6),
		voice(0.22, 0.18, -5, -6, 0.6),
		voice(0.46, 0.3, -4, 3, 0.75),
	],
	/** Mulmig: ein schwankender Ton. */
	woozy: [voice(0, 0.7, 1, -2, 0.5, 3)],
	/** Gelobt (M3.15, c): warmes „oh-ja“ (Philipp wählte es aus drei Fassungen). */
	praise: [voice(0, 0.24, 2, 8, 0.75), voice(0.3, 0.36, 9, 6, 0.8)],
	/** Kleines „hm-hm“ beim Wackeln. */
	hmhm: [voice(0, 0.12, 0, 2, 0.75), voice(0.18, 0.14, 2, 4, 0.75)],
	/** Absprung. */
	boing: [{ kind: "boing", at: 0, length: 0.32, from: -15, to: -5, gain: 0.5 }],
	/** Tropfen: beim Antippen und beim Landen. */
	blub: [{ kind: "blub", at: 0, length: 0.13, from: -3, to: 8, gain: 0.45 }],
	/** Ruf, wenn die Laune sinkt (M4.1, CP3): ein fragendes „mh-hm?“, das nach oben offen bleibt. Zweite Fassung in `CUE_VARIANTS`. */
	ask: [voice(0, 0.14, 0, 1, 0.6), voice(0.2, 0.26, 1, 5, 0.65)],
	/** Ruf, wenn es schmutzig ist (M4.1, CP3): ein kleines, fallendes „eh-ööh“. Zweite Fassung in `CUE_VARIANTS`. */
	ugh: [voice(0, 0.14, 3, 2, 0.6), voice(0.2, 0.3, 2, -3, 0.6)],
} as const satisfies Record<string, readonly Note[]>;

export type CueName = keyof typeof CUES;

/**
 * Weitere Fassungen häufiger Laute (M4.1, CP5): Kichern, „hm-hm“, „mh“ und Gurren kommen an
 * vielen Stellen vor und klängen sonst immer gleich. Jede Fassung bleibt derselbe Laut – ähnliche
 * Länge, anderer Verlauf. Die Rufe für Laune und Schmutz haben je eine zweite
 * Fassung: Philipp fand beide gut (CR, 2026-12-20).
 */
export const CUE_VARIANTS: Readonly<
	Partial<Record<CueName, readonly (readonly Note[])[]>>
> = {
	hum: [[voice(0, 0.3, 1, -1)], [voice(0, 0.22, -1, 1, 0.65)]],
	giggle: [
		[
			voice(0, 0.1, 4, 6, 0.9),
			voice(0.13, 0.1, 3, 5, 0.9),
			voice(0.26, 0.15, 6, 9, 0.95),
		],
		[
			voice(0, 0.09, 2, 4, 0.85),
			voice(0.12, 0.09, 4, 6, 0.9),
			voice(0.24, 0.09, 5, 7, 0.9),
			voice(0.36, 0.14, 6, 9, 0.95),
		],
	],
	coo: [
		[voice(0, 0.3, 5, 2, 0.5), voice(0.36, 0.44, 3, 0, 0.5)],
		[voice(0, 0.28, 2, 4, 0.5), voice(0.34, 0.46, 5, 0, 0.5)],
	],
	hmhm: [
		[voice(0, 0.12, 2, 3, 0.75), voice(0.18, 0.14, 0, 2, 0.75)],
		[
			voice(0, 0.1, 0, 1, 0.7),
			voice(0.15, 0.1, 1, 2, 0.7),
			voice(0.3, 0.13, 2, 4, 0.75),
		],
	],
	// Laune ruft: ein einziger, langer, steigender Ton
	ask: [[voice(0, 0.4, -1, 5, 0.65)]],
	// Schmutz ruft: zwei kurze „eh-eh“
	ugh: [[voice(0, 0.13, 1, 0, 0.6), voice(0.19, 0.2, 1, -2, 0.6)]],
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

/** Der Ruf des Vogels, „Tschilp“: zwei kurze, steigende Töne. */
export const BIRD_CUE: readonly Note[] = [
	chirp(0, 0.09, 0, 7),
	chirp(0.14, 0.11, 2, 8),
];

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

/** Ein Ton mit allen Zahlen, die die Klangerzeugung braucht. */
export interface SoundEvent {
	readonly kind: Note["kind"];
	/** Beginn in Sekunden. */
	readonly start: number;
	readonly length: number;
	readonly fromHz: number;
	readonly toHz: number;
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
	return cue.map((note) => {
		const detune = 0.985 + 0.03 * jitter();
		return {
			kind: note.kind,
			start: start + note.at / tempo,
			length: note.length / tempo,
			fromHz: semitones(voiceOf.pitch, note.from) * detune,
			toHz: semitones(voiceOf.pitch, note.to) * detune,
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
