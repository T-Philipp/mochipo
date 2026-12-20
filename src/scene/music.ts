/**
 * Musik der großen Momente: Klangteppich für den Aufbau, Akkord mit hellen, perlenden Tönen
 * für den Höhepunkt, kurze Melodien für Willkommen, Enthüllung und Abschied, dazu Knacken und Klopfen
 * am Ei und die Geräusche der Dinge der Welt. Als Daten wie die Laute (`sounds.ts`), aber mit
 * festen Tonhöhen statt der Stimme eines Mochipos. Erzeugt wird der Klang in `audio.ts`: weich,
 * ohne Grelles, Grundtöne unter 1,1 kHz.
 *
 * Eigene, schlichte Tonfolgen in C-Dur, keine bekannte Melodie. Gespielt von einer Spieluhr:
 * zarte, gezupfte Metallzungen über einem leisen Klangteppich.
 */
import { semitones } from "./sounds";

/** Das eingestrichene C in Hertz: Bezug aller Tonhöhen der Musik. */
const MIDDLE_C = 261.63;

/**
 * Geräusche mit festem Instrument: „crack“ und „knock“ am Ei, dazu die Dinge der Welt – der
 * Klick des Lichtschalters, der Gummiball am Boden („bounce“) und das Wischen beim Rubbeln
 * („swish“).
 */
type Noise = "crack" | "knock" | "click" | "bounce" | "swish";

/** Instrumente der Klangerzeugung. */
export type Instrument = "musicbox" | "pad" | Noise;

/** Rollen in einem Stück. */
type Role = "lead" | "sparkle" | "pad" | "bass";

/** Instrument je Rolle; ein Geräusch spielt sein eigenes. */
const INSTRUMENT_OF: Readonly<Record<Role | Noise, Instrument>> = {
	lead: "musicbox",
	sparkle: "musicbox",
	pad: "pad",
	bass: "pad",
	crack: "crack",
	knock: "knock",
	click: "click",
	bounce: "bounce",
	swish: "swish",
};

export interface MusicNote {
	/** Eine Rolle oder ein festes Instrument. */
	readonly play: Role | Noise;
	/** Beginn in Sekunden ab Start des Stücks. */
	readonly at: number;
	readonly length: number;
	/**
	 * Tonhöhe in Halbtönen über dem eingestrichenen C (261,63 Hz). Geräusche überhören sie,
	 * nur Klopfen und Ball lesen sie.
	 */
	readonly note: number;
	/** Lautstärke 0..1. */
	readonly gain: number;
}

/** Ein Ton eines Stücks. */
const tone = (
	play: MusicNote["play"],
	at: number,
	length: number,
	note: number,
	gain: number,
): MusicNote => ({ play, at, length, note, gain });

/** Akkorde des Aufbaus: C, F, G – die Spannung steigt bis zum Höhepunkt auf C. */
const RISE_CHORDS = [
	{ from: 0, tones: [0, 4, 7], bass: -12 },
	{ from: 0.4, tones: [0, 5, 9], bass: -7 },
	{ from: 0.7, tones: [2, 7, 11], bass: -5 },
] as const;

/**
 * Aufbau über `seconds` Sekunden: ein Klangteppich, der von C über F nach G schwillt, darüber
 * eine steigende Folge von Akkordtönen, die immer dichter wird – vom eingestrichenen C bis zum
 * H darunter, das sich im Höhepunkt zum hohen C auflöst.
 */
function rise(seconds: number): MusicNote[] {
	const notes: MusicNote[] = [];
	RISE_CHORDS.forEach((chord, index) => {
		const from = chord.from * seconds;
		const to = (RISE_CHORDS[index + 1]?.from ?? 1) * seconds;
		const swell = 0.18 + 0.14 * index;
		notes.push(tone("bass", from, to - from + 0.3, chord.bass, swell));
		for (const step of chord.tones)
			notes.push(tone("pad", from, to - from + 0.3, step, swell * 0.8));
	});
	// Steigende Töne, immer dichter: die Zeitpunkte folgen der Wurzel
	const count = Math.max(5, Math.round(seconds * 2.6));
	for (let k = 0; k < count; k++) {
		const t = Math.sqrt(k / count);
		const at = t * seconds;
		const chord =
			[...RISE_CHORDS].reverse().find((each) => t >= each.from) ??
			RISE_CHORDS[0];
		const step = chord.tones[k % 3] ?? 0;
		// In der zweiten Hälfte eine Oktave höher
		const octave = 12 * Math.floor(t * 2);
		notes.push(tone("lead", at, 0.5, step + octave, 0.2 + 0.25 * t));
	}
	return notes;
}

/** Höhepunkt: voller C-Dur-Akkord mit tiefem Grundton, darüber eine Kaskade heller Töne. */
const CLIMAX: readonly MusicNote[] = [
	tone("bass", 0, 2.6, -12, 0.4),
	tone("pad", 0, 2.6, 0, 0.3),
	tone("pad", 0, 2.6, 7, 0.26),
	tone("lead", 0, 2.4, 12, 0.42),
	tone("lead", 0.02, 2.4, 16, 0.38),
	tone("lead", 0.04, 2.4, 19, 0.36),
	tone("lead", 0.06, 2.4, 24, 0.34),
	...[24, 19, 16, 12, 19, 16, 12, 7].map((note, i) =>
		tone("sparkle", 0.3 + i * 0.1, 0.8, note, 0.16),
	),
];

/** Enthüllung einer neuen Form: kurze Jubelmelodie, zweimal aufwärts, dann das hohe C. */
const FANFARE: readonly MusicNote[] = [
	tone("pad", 0, 2.6, 0, 0.22),
	tone("pad", 0, 2.6, 4, 0.2),
	tone("bass", 0, 2.6, -12, 0.3),
	tone("lead", 0, 0.3, 7, 0.4),
	tone("lead", 0.14, 0.3, 12, 0.42),
	tone("lead", 0.28, 0.3, 16, 0.44),
	tone("lead", 0.45, 0.6, 19, 0.46),
	tone("lead", 0.95, 0.3, 16, 0.4),
	tone("lead", 1.09, 0.3, 19, 0.42),
	tone("lead", 1.23, 1.3, 24, 0.48),
	tone("sparkle", 1.25, 1.2, 19, 0.14),
	tone("sparkle", 1.27, 1.2, 16, 0.12),
];

/** Willkommen nach dem Schlüpfen: sanft, wie ein Wiegenlied. */
const WELCOME: readonly MusicNote[] = [
	tone("pad", 0, 2.4, 0, 0.18),
	tone("pad", 0, 2.4, 4, 0.16),
	tone("lead", 0, 0.4, 12, 0.34),
	tone("lead", 0.24, 0.4, 16, 0.34),
	tone("lead", 0.48, 0.4, 19, 0.36),
	tone("lead", 0.72, 0.4, 16, 0.32),
	tone("lead", 0.98, 1.3, 24, 0.4),
	tone("sparkle", 1.0, 1.0, 19, 0.12),
];

/** Altwerden: kurz und ruhig, zwei fallende Töne über a-Moll nach F. */
const CALM: readonly MusicNote[] = [
	tone("pad", 0, 1.4, -3, 0.18),
	tone("pad", 0, 1.4, 4, 0.16),
	tone("pad", 1.2, 1.6, -7, 0.16),
	tone("pad", 1.2, 1.6, 5, 0.14),
	tone("lead", 0.2, 0.9, 16, 0.26),
	tone("lead", 0.9, 1.6, 12, 0.24),
];

/** Ein neuer Riss: helles Knacken mit kleinem Rumpler. */
const CRACK: readonly MusicNote[] = [tone("crack", 0, 0.09, 0, 0.6)];
/** Antippen des Eis: ein weiches Klopfen. */
const KNOCK: readonly MusicNote[] = [tone("knock", 0, 0.08, -2, 0.5)];

/**
 * Abschied: Das Wiegenlied vom Schlüpfen (`WELCOME`) kehrt wieder, halb so schnell und leiser,
 * und endet nicht oben, sondern kommt auf dem Ton an, mit dem es begann. Leise und ruhig,
 * „nichts Gruseliges“ (`docs/design.md`).
 */
const FAREWELL: readonly MusicNote[] = [
	tone("pad", 0, 4.6, 0, 0.16),
	tone("pad", 0, 4.6, 4, 0.14),
	tone("lead", 0, 0.8, 12, 0.26),
	tone("lead", 0.55, 0.8, 16, 0.26),
	tone("lead", 1.1, 0.8, 19, 0.26),
	tone("lead", 1.65, 0.9, 16, 0.24),
	tone("lead", 2.3, 2.3, 12, 0.26),
];

/** Dinge der Welt: Lichtschalter, Ball am Boden, Rubbeln beim Baden. */
const WORLD = {
	switch: [tone("click", 0, 0.05, 0, 0.4)],
	// Höher als ein echter Aufprall, damit ihn auch ein Handy-Lautsprecher wiedergibt
	ball: [tone("bounce", 0, 0.16, -5, 0.36)],
	rub: [tone("swish", 0, 0.13, 0, 0.35)],
} as const satisfies Record<string, readonly MusicNote[]>;

export type WorldSound = keyof typeof WORLD;

/** Stücke mit festen Tönen; nur der Aufbau („rise“) richtet sich nach seiner Länge. */
const FIXED = {
	climax: CLIMAX,
	fanfare: FANFARE,
	welcome: WELCOME,
	calm: CALM,
	crack: CRACK,
	knock: KNOCK,
	farewell: FAREWELL,
	...WORLD,
} as const satisfies Record<string, readonly MusicNote[]>;

export type PieceName = "rise" | keyof typeof FIXED;

/** Alle Stücke; die Tests gehen sie durch. */
export const PIECE_NAMES: readonly PieceName[] = [
	"rise",
	...(Object.keys(FIXED) as (keyof typeof FIXED)[]),
];

/** Die Töne eines Stücks. `seconds`: Länge des Aufbaus („rise“), sonst ohne Bedeutung. */
export const piece = (name: PieceName, seconds = 4): readonly MusicNote[] =>
	name === "rise" ? rise(seconds) : FIXED[name];

/** Instrument eines Tons: das seiner Rolle, sonst das feste des Geräuschs. */
export const instrumentOf = (note: MusicNote): Instrument =>
	INSTRUMENT_OF[note.play];

/** Frequenz in Hertz zu Halbtönen über dem eingestrichenen C. */
export const frequencyOf = (note: number) => semitones(MIDDLE_C, note);
