/**
 * Musik der großen Momente (M3.19, CC4): Klangteppich für den Aufbau, Akkord mit Glöckchen für
 * den Höhepunkt, kurze Melodien für Willkommen und Enthüllung, dazu Knacken und Klopfen am Ei.
 * Als Daten wie die Laute (`sounds.ts`), aber mit festen Tonhöhen statt der Stimme eines
 * Mochipos. Erzeugt wird der Klang in `audio.ts`, im Klangbild „Rein“: weich, ohne Grelles,
 * Grundtöne unter 1,1 kHz.
 *
 * Eigene, schlichte Tonfolgen in C-Dur, keine bekannte Melodie. Drei Fassungen zum Anhören
 * (`MUSIC_VARIANTS`): dieselben Töne, anders gespielt. Philipp hat die Spieluhr gewählt (CF,
 * 2026-12-18); die anderen bleiben zum Vergleich in der Werkbank, bis sie in M4.3 entfällt.
 */

/** Rollen in einem Stück; die Fassung bestimmt, welches Instrument sie spielt. */
export type Role = "lead" | "sparkle" | "pad" | "bass";

/**
 * Geräusche mit festem Instrument: „crack“ und „knock“ am Ei, dazu die Dinge der Welt (M4.1, CP6;
 * von Philipp aus je zwei Fassungen gewählt, CR) – der Klick des Lichtschalters, der Gummiball am
 * Boden („bounce“) und das Wischen beim Rubbeln („swish“).
 */
export type Noise = "crack" | "knock" | "click" | "bounce" | "swish";

/** Instrumente der Klangerzeugung. */
export type Instrument = "bell" | "musicbox" | "harp" | "pad" | Noise;

export interface MusicNote {
	/** Eine Rolle oder ein festes Instrument. */
	readonly play: Role | Noise;
	/** Beginn in Sekunden ab Start des Stücks. */
	readonly at: number;
	readonly length: number;
	/** Tonhöhe in Halbtönen über dem eingestrichenen C (261,63 Hz). */
	readonly note: number;
	/** Lautstärke 0..1. */
	readonly gain: number;
}

export const MUSIC_VARIANTS = {
	/** Glockenspiel über einem warmen Klangteppich. */
	glocken: { lead: "bell", sparkle: "bell", pad: "pad", bass: "pad" },
	/** Spieluhr: gezupfte Metallzungen, zart. */
	spieluhr: { lead: "musicbox", sparkle: "musicbox", pad: "pad", bass: "pad" },
	/** Harfe mit Glöckchen obenauf. */
	harfe: { lead: "harp", sparkle: "bell", pad: "pad", bass: "harp" },
} as const satisfies Record<string, Record<Role, Instrument>>;

export type MusicVariant = keyof typeof MUSIC_VARIANTS;
/** Die Fassung im Spiel: gewählt von Philipp (CF, 2026-12-18). */
export const MUSIC_VARIANT: MusicVariant = "spieluhr";

const n = (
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
		notes.push(n("bass", from, to - from + 0.3, chord.bass, swell));
		for (const tone of chord.tones)
			notes.push(n("pad", from, to - from + 0.3, tone, swell * 0.8));
	});
	// Steigende Töne, immer dichter: die Zeitpunkte folgen der Wurzel
	const count = Math.max(5, Math.round(seconds * 2.6));
	for (let k = 0; k < count; k++) {
		const t = Math.sqrt(k / count);
		const at = t * seconds;
		const chord =
			[...RISE_CHORDS].reverse().find((each) => t >= each.from) ??
			RISE_CHORDS[0];
		const tone = chord.tones[k % 3] ?? 0;
		// In der zweiten Hälfte eine Oktave höher
		const octave = 12 * Math.floor(t * 2);
		notes.push(n("lead", at, 0.5, tone + octave, 0.2 + 0.25 * t));
	}
	return notes;
}

/** Höhepunkt: voller C-Dur-Akkord mit tiefem Grundton, darüber eine Kaskade von Glöckchen. */
const CLIMAX: readonly MusicNote[] = [
	n("bass", 0, 2.6, -12, 0.4),
	n("pad", 0, 2.6, 0, 0.3),
	n("pad", 0, 2.6, 7, 0.26),
	n("lead", 0, 2.4, 12, 0.42),
	n("lead", 0.02, 2.4, 16, 0.38),
	n("lead", 0.04, 2.4, 19, 0.36),
	n("lead", 0.06, 2.4, 24, 0.34),
	...[24, 19, 16, 12, 19, 16, 12, 7].map((note, i) =>
		n("sparkle", 0.3 + i * 0.1, 0.8, note, 0.16),
	),
];

/** Enthüllung einer neuen Form: kurze Jubelmelodie, zweimal aufwärts, dann das hohe C. */
const FANFARE: readonly MusicNote[] = [
	n("pad", 0, 2.6, 0, 0.22),
	n("pad", 0, 2.6, 4, 0.2),
	n("bass", 0, 2.6, -12, 0.3),
	n("lead", 0, 0.3, 7, 0.4),
	n("lead", 0.14, 0.3, 12, 0.42),
	n("lead", 0.28, 0.3, 16, 0.44),
	n("lead", 0.45, 0.6, 19, 0.46),
	n("lead", 0.95, 0.3, 16, 0.4),
	n("lead", 1.09, 0.3, 19, 0.42),
	n("lead", 1.23, 1.3, 24, 0.48),
	n("sparkle", 1.25, 1.2, 19, 0.14),
	n("sparkle", 1.27, 1.2, 16, 0.12),
];

/** Willkommen nach dem Schlüpfen: sanft, wie ein Wiegenlied. */
const WELCOME: readonly MusicNote[] = [
	n("pad", 0, 2.4, 0, 0.18),
	n("pad", 0, 2.4, 4, 0.16),
	n("lead", 0, 0.4, 12, 0.34),
	n("lead", 0.24, 0.4, 16, 0.34),
	n("lead", 0.48, 0.4, 19, 0.36),
	n("lead", 0.72, 0.4, 16, 0.32),
	n("lead", 0.98, 1.3, 24, 0.4),
	n("sparkle", 1.0, 1.0, 19, 0.12),
];

/** Altwerden (CC5): kurz und ruhig, zwei fallende Töne über a-Moll nach F. */
const CALM: readonly MusicNote[] = [
	n("pad", 0, 1.4, -3, 0.18),
	n("pad", 0, 1.4, 4, 0.16),
	n("pad", 1.2, 1.6, -7, 0.16),
	n("pad", 1.2, 1.6, 5, 0.14),
	n("lead", 0.2, 0.9, 16, 0.26),
	n("lead", 0.9, 1.6, 12, 0.24),
];

/** Ein neuer Riss: helles Knacken mit kleinem Rumpler. */
const CRACK: readonly MusicNote[] = [n("crack", 0, 0.09, 0, 0.6)];
/** Antippen des Eis: ein weiches Klopfen. */
const KNOCK: readonly MusicNote[] = [n("knock", 0, 0.08, -2, 0.5)];

/**
 * Abschied (M4.1, CP4; von Philipp aus drei Fassungen gewählt, CR): Das Wiegenlied vom Schlüpfen
 * (`WELCOME`) kehrt wieder, halb so schnell und leiser, und endet nicht oben, sondern kommt auf dem
 * Ton an, mit dem es begann. Leise und ruhig, „nichts Gruseliges“ (`docs/design.md`).
 */
const FAREWELL: readonly MusicNote[] = [
	n("pad", 0, 4.6, 0, 0.16),
	n("pad", 0, 4.6, 4, 0.14),
	n("lead", 0, 0.8, 12, 0.26),
	n("lead", 0.55, 0.8, 16, 0.26),
	n("lead", 1.1, 0.8, 19, 0.26),
	n("lead", 1.65, 0.9, 16, 0.24),
	n("lead", 2.3, 2.3, 12, 0.26),
];

/** Dinge der Welt (M4.1, CP6): Lichtschalter, Ball am Boden, Rubbeln beim Baden. */
export type WorldSound = "switch" | "ball" | "rub";

const WORLD: Readonly<Record<WorldSound, readonly MusicNote[]>> = {
	switch: [n("click", 0, 0.05, 0, 0.4)],
	// Höher als ein echter Aufprall, damit ihn auch ein Handy-Lautsprecher wiedergibt
	ball: [n("bounce", 0, 0.16, -5, 0.36)],
	rub: [n("swish", 0, 0.13, 0, 0.35)],
};

export type PieceName =
	| "rise"
	| "climax"
	| "fanfare"
	| "welcome"
	| "calm"
	| "crack"
	| "knock"
	| "farewell"
	| WorldSound;

/** Jedes Stück einmal: Fehlt hier eines, meldet es die Typprüfung. */
const EVERY_PIECE: Readonly<Record<PieceName, true>> = {
	rise: true,
	climax: true,
	fanfare: true,
	welcome: true,
	calm: true,
	crack: true,
	knock: true,
	farewell: true,
	switch: true,
	ball: true,
	rub: true,
};
/** Alle Stücke, etwa für Tests. */
export const PIECE_NAMES = Object.keys(EVERY_PIECE) as PieceName[];

/** Die Töne eines Stücks. `seconds`: Länge des Aufbaus („rise“), sonst ohne Bedeutung. */
export function piece(name: PieceName, seconds = 4): readonly MusicNote[] {
	switch (name) {
		case "rise":
			return rise(seconds);
		case "climax":
			return CLIMAX;
		case "fanfare":
			return FANFARE;
		case "welcome":
			return WELCOME;
		case "calm":
			return CALM;
		case "crack":
			return CRACK;
		case "knock":
			return KNOCK;
		case "farewell":
			return FAREWELL;
		default:
			return WORLD[name];
	}
}

/** Instrument eines Tons in dieser Fassung. */
export function instrumentOf(
	note: MusicNote,
	variant: MusicVariant,
): Instrument {
	if (note.play in MUSIC_VARIANTS[variant])
		return MUSIC_VARIANTS[variant][note.play as Role];
	return note.play as Noise;
}

/** Frequenz in Hertz zu Halbtönen über dem eingestrichenen C. */
export const frequencyOf = (note: number) => 261.63 * 2 ** (note / 12);
