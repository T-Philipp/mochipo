/**
 * Animationen als Daten. Reine Funktionen, ohne Browser.
 *
 * Eine Animation ist eine Liste von Stützpunkten je Größe. Sie gilt für jede Form,
 * weil sie nur die Haltung beschreibt und nicht das Bild.
 */
import { clamp } from "../core/math";

type Channel = "squash" | "lean" | "melt" | "puff" | "jump" | "spin" | "eyes";

/** Zielwerte aller Größen. `eyes` ist die Öffnung der Augen, 0..1; `spin` in Umdrehungen. */
export type Targets = Readonly<Record<Channel, number>>;

type Ease = "linear" | "sine" | "out" | "in";

export interface Key {
	/** Zeitpunkt in Sekunden. */
	readonly at: number;
	/** Verlauf vom vorigen Stützpunkt hierher. */
	readonly ease?: Ease;
	readonly values: Partial<Targets>;
}

export interface Clip {
	readonly duration: number;
	readonly loop: boolean;
	readonly keys: readonly Key[];
}

export const REST_TARGETS: Targets = {
	squash: 1,
	lean: 0,
	melt: 0,
	puff: 0,
	jump: 0,
	spin: 0,
	eyes: 1,
};

const CHANNELS = Object.keys(REST_TARGETS) as Channel[];

function eased(ease: Ease, t: number): number {
	switch (ease) {
		case "sine":
			return 0.5 - 0.5 * Math.cos(Math.PI * t);
		case "out":
			return 1 - (1 - t) ** 2;
		case "in":
			return t ** 2;
		default:
			return t;
	}
}

function sampleChannel(clip: Clip, channel: Channel, time: number): number {
	let before: Key | undefined;
	let after: Key | undefined;
	for (const key of clip.keys) {
		if (key.values[channel] === undefined) continue;
		if (key.at <= time) before = key;
		else {
			after = key;
			break;
		}
	}
	const from = before?.values[channel];
	const to = after?.values[channel];
	if (before === undefined || from === undefined)
		return to ?? REST_TARGETS[channel];
	if (after === undefined || to === undefined) return from;
	const t = (time - before.at) / (after.at - before.at);
	return from + (to - from) * eased(after.ease ?? "linear", t);
}

/** Zielwerte einer Animation zum Zeitpunkt `time` (Sekunden seit ihrem Start). */
export function sampleClip(clip: Clip, time: number): Targets {
	const local = clip.loop
		? ((time % clip.duration) + clip.duration) % clip.duration
		: clamp(time, 0, clip.duration);
	const result = { ...REST_TARGETS };
	for (const channel of CHANNELS)
		result[channel] = sampleChannel(clip, channel, local);
	return result;
}

/**
 * Legt eine einmalige Animation über die Haltung einer Stimmung: Sie überschreibt nur
 * die Größen, für die sie Stützpunkte hat. Ein Hüpfer richtet ein zerflossenes,
 * trauriges Mochipo also nicht auf.
 */
export function overlayClip(base: Targets, clip: Clip, time: number): Targets {
	const sampled = sampleClip(clip, time);
	const result = { ...base };
	for (const channel of CHANNELS) {
		if (clip.keys.some((key) => key.values[channel] !== undefined))
			result[channel] = sampled[channel];
	}
	return result;
}

/**
 * Stauchung am Ende von `charge`: Mochipo hat Schwung geholt. Hier setzen `flop` und jedes
 * Kunststück an, damit der Übergang ohne Ruck ist.
 */
const CHARGED = 0.76;

/** Zittern: schnelle kleine Ausschläge nach links und rechts. */
const jitter = (amount: number): Key[] =>
	Array.from({ length: 9 }, (_, i) => ({
		at: i * 0.07,
		values: { lean: i % 2 === 0 ? -amount : amount },
	}));

export const CLIPS = {
	/** Ruhiges Atmen, leichtes Wiegen. */
	idle: {
		duration: 3.4,
		loop: true,
		keys: [
			{ at: 0, values: { squash: 1, lean: 0 } },
			{ at: 0.85, ease: "sine", values: { lean: 0.012 } },
			{ at: 1.7, ease: "sine", values: { squash: 1.035 } },
			{ at: 2.55, ease: "sine", values: { lean: -0.012 } },
			{ at: 3.4, ease: "sine", values: { squash: 1, lean: 0 } },
		],
	},
	/** Ein Hüpfer: ducken, abspringen, landen. Das Nachwabbeln macht die Feder. */
	hop: {
		duration: 1.5,
		loop: false,
		keys: [
			{ at: 0, values: { squash: 1, jump: 0 } },
			{ at: 0.22, ease: "out", values: { squash: 0.82, jump: 0 } },
			{ at: 0.32, ease: "in", values: { squash: 1.18 } },
			{ at: 0.58, ease: "out", values: { squash: 1.04, jump: 0.42 } },
			{ at: 0.84, ease: "in", values: { squash: 1.14, jump: 0 } },
			{ at: 0.9, ease: "out", values: { squash: 0.8 } },
			{ at: 1.02, ease: "sine", values: { squash: 1 } },
		],
	},
	/** Einmal hin und her wackeln. */
	wiggle: {
		duration: 1.3,
		loop: false,
		keys: [
			{ at: 0, values: { lean: 0, squash: 1 } },
			{ at: 0.2, ease: "sine", values: { lean: 0.07, squash: 0.96 } },
			{ at: 0.5, ease: "sine", values: { lean: -0.07 } },
			{ at: 0.8, ease: "sine", values: { lean: 0.05 } },
			{ at: 1.05, ease: "sine", values: { lean: 0, squash: 1 } },
		],
	},
	/** Kauen: dreimal kurz zusammendrücken. */
	chew: {
		duration: 1.5,
		loop: false,
		keys: [
			{ at: 0, values: { squash: 1 } },
			{ at: 0.2, ease: "sine", values: { squash: 0.93 } },
			{ at: 0.4, ease: "sine", values: { squash: 1.03 } },
			{ at: 0.6, ease: "sine", values: { squash: 0.93 } },
			{ at: 0.8, ease: "sine", values: { squash: 1.03 } },
			{ at: 1.0, ease: "sine", values: { squash: 0.94 } },
			{ at: 1.25, ease: "sine", values: { squash: 1 } },
		],
	},
	/** Hüpft abwechselnd nach links und rechts geneigt. */
	bounce: {
		duration: 1.8,
		loop: true,
		keys: [
			{ at: 0, values: { squash: 0.8, jump: 0, lean: 0 } },
			{ at: 0.1, ease: "in", values: { squash: 1.2 } },
			{
				at: 0.34,
				ease: "out",
				values: { squash: 1.04, jump: 0.3, lean: 0.05 },
			},
			{ at: 0.58, ease: "in", values: { squash: 1.12, jump: 0, lean: 0 } },
			{ at: 0.66, ease: "out", values: { squash: 0.76 } },
			{ at: 0.9, ease: "sine", values: { squash: 0.8, jump: 0, lean: 0 } },
			{ at: 1.0, ease: "in", values: { squash: 1.2 } },
			{
				at: 1.24,
				ease: "out",
				values: { squash: 1.04, jump: 0.3, lean: -0.05 },
			},
			{ at: 1.48, ease: "in", values: { squash: 1.12, jump: 0, lean: 0 } },
			{ at: 1.56, ease: "out", values: { squash: 0.76 } },
			{ at: 1.8, ease: "sine", values: { squash: 0.8 } },
		],
	},
	/**
	 * Hält den Kopf hin: neigt sich zur Seite, duckt sich etwas und wartet – der
	 * stolze Moment, in dem ein Antippen lobt.
	 */
	offer: {
		duration: 2.2,
		loop: true,
		keys: [
			{ at: 0, values: { lean: 0.09, squash: 0.95, eyes: 1 } },
			{ at: 1.1, ease: "sine", values: { lean: 0.12, squash: 0.98 } },
			{ at: 2.2, ease: "sine", values: { lean: 0.09, squash: 0.95 } },
		],
	},
	/** Späht neugierig nach links und nach rechts (Einfall „neugierig“). */
	peek: {
		duration: 2.2,
		loop: false,
		keys: [
			{ at: 0, values: { lean: 0, squash: 1 } },
			{ at: 0.35, ease: "out", values: { lean: -0.11, squash: 1.04 } },
			{ at: 0.9, ease: "sine", values: { lean: -0.11 } },
			{ at: 1.25, ease: "sine", values: { lean: 0.11, squash: 1.04 } },
			{ at: 1.8, ease: "sine", values: { lean: 0.11 } },
			{ at: 2.2, ease: "sine", values: { lean: 0, squash: 1 } },
		],
	},
	/** Kleine Verbeugung: duckt sich, hält kurz und richtet sich wieder auf (brav). */
	bow: {
		duration: 1.5,
		loop: false,
		keys: [
			{ at: 0, values: { squash: 1, eyes: 1 } },
			{ at: 0.4, ease: "out", values: { squash: 0.8, eyes: 0.2 } },
			{ at: 0.9, ease: "sine", values: { squash: 0.82, eyes: 0.2 } },
			{ at: 1.2, ease: "out", values: { squash: 1.05, eyes: 1 } },
			{ at: 1.5, ease: "sine", values: { squash: 1 } },
		],
	},
	/** Kritisch: kraftlos, kaum Bewegung, die Augen halb zu. */
	faint: {
		duration: 5,
		loop: true,
		keys: [
			{ at: 0, values: { squash: 0.9, melt: 0.22, eyes: 0.45 } },
			{
				at: 2.5,
				ease: "sine",
				values: { squash: 0.88, melt: 0.25, eyes: 0.4 },
			},
			{ at: 5, ease: "sine", values: { squash: 0.9, melt: 0.22, eyes: 0.45 } },
		],
	},
	/** Beleidigt: dreht sich weg und plustert sich ab und zu auf. */
	sulk: {
		duration: 3.2,
		loop: true,
		keys: [
			{ at: 0, values: { lean: -0.1, squash: 0.97, puff: 0 } },
			{ at: 1.2, ease: "sine", values: { lean: -0.12, puff: 0.12 } },
			{ at: 1.6, ease: "out", values: { puff: 0 } },
			{ at: 3.2, ease: "sine", values: { lean: -0.1, squash: 0.97 } },
		],
	},
	/** Wiegt sich verträumt von einer Seite zur anderen. */
	sway: {
		duration: 2.4,
		loop: true,
		keys: [
			{ at: 0, values: { lean: -0.05, squash: 1 } },
			{ at: 0.6, ease: "sine", values: { squash: 1.04 } },
			{ at: 1.2, ease: "sine", values: { lean: 0.05, squash: 1 } },
			{ at: 1.8, ease: "sine", values: { squash: 1.04 } },
			{ at: 2.4, ease: "sine", values: { lean: -0.05, squash: 1 } },
		],
	},
	/** Entspannt: sackt beim Ausatmen leicht zusammen. */
	relax: {
		duration: 4.2,
		loop: true,
		keys: [
			{ at: 0, values: { melt: 0.12, squash: 1.03 } },
			{ at: 2.6, ease: "sine", values: { melt: 0.2, squash: 0.96 } },
			{ at: 4.2, ease: "sine", values: { melt: 0.12, squash: 1.03 } },
		],
	},
	/** Zerfließt flach, Augen halb zu. */
	droop: {
		duration: 4,
		loop: true,
		keys: [
			{ at: 0, values: { melt: 0.75, squash: 0.93, eyes: 0.62 } },
			{ at: 2, ease: "sine", values: { squash: 0.96 } },
			{ at: 4, ease: "sine", values: { melt: 0.75, squash: 0.93, eyes: 0.62 } },
		],
	},
	/** Müde: breiter und flacher, die Augen fallen zu und reißen wieder auf. */
	nod: {
		duration: 4.4,
		loop: true,
		keys: [
			{ at: 0, values: { melt: 0.28, squash: 0.98, eyes: 0.6, lean: 0 } },
			{
				at: 2.4,
				ease: "sine",
				values: { eyes: 0.18, lean: 0.035, squash: 0.94 },
			},
			{ at: 2.7, ease: "out", values: { eyes: 0.75, lean: 0, squash: 1.02 } },
			{
				at: 4.4,
				ease: "sine",
				values: { melt: 0.28, squash: 0.98, eyes: 0.6 },
			},
		],
	},
	/**
	 * Schnaufen nach dem Spielen: drei tiefe Atemzüge, die ruhiger werden. Ein
	 * rundliches Mochipo ist außer Puste, gemütlich und zufrieden.
	 */
	pant: {
		duration: 1.8,
		loop: false,
		keys: [
			{ at: 0, values: { squash: 1, puff: 0 } },
			{ at: 0.25, ease: "sine", values: { squash: 1.05, puff: 0.35 } },
			{ at: 0.55, ease: "sine", values: { squash: 0.95, puff: 0 } },
			{ at: 0.85, ease: "sine", values: { squash: 1.04, puff: 0.25 } },
			{ at: 1.2, ease: "sine", values: { squash: 0.97, puff: 0 } },
			{ at: 1.5, ease: "sine", values: { squash: 1.02, puff: 0.12 } },
			{ at: 1.8, ease: "sine", values: { squash: 1, puff: 0 } },
		],
	},
	/** Plustert sich auf und vibriert. */
	huff: {
		duration: 0.56,
		loop: true,
		keys: [
			{ at: 0, values: { puff: 1, squash: 1.05, eyes: 0.5 } },
			...jitter(0.012),
		],
	},
	/** Zittert schwach, leicht zusammengesackt. */
	shiver: {
		duration: 0.56,
		loop: true,
		keys: [{ at: 0, values: { melt: 0.22, squash: 0.97 } }, ...jitter(0.006)],
	},
	/** Leicht zerflossen, langsames Atmen. */
	sleep: {
		duration: 5,
		loop: true,
		keys: [
			{ at: 0, values: { melt: 0.3, squash: 0.97 } },
			{ at: 2.5, ease: "sine", values: { squash: 1.04 } },
			{ at: 5, ease: "sine", values: { melt: 0.3, squash: 0.97 } },
		],
	},
	// --- Kunststücke: je drei Stufen – wackelig, fast, sitzt ---
	/** Schwung holen fürs Kunststück: sinkt tief ein, zittert vor Spannung und bleibt unten, bis man tippt. */
	charge: {
		duration: 2.3,
		loop: false,
		keys: [
			{ at: 0, values: { squash: 1, lean: 0 } },
			{ at: 1.0, ease: "sine", values: { squash: 0.74, lean: 0 } },
			{ at: 1.08, values: { lean: 0.012 } },
			{ at: 1.16, values: { lean: -0.012 } },
			{ at: 1.24, values: { lean: 0.012 } },
			{ at: 1.32, values: { lean: -0.012 } },
			{ at: 1.5, ease: "sine", values: { squash: 0.77, lean: 0 } },
			{ at: 1.9, ease: "sine", values: { squash: 0.74 } },
			{ at: 2.2, ease: "sine", values: { squash: CHARGED } },
			{ at: 2.3, values: { squash: CHARGED } },
		],
	},
	/** Moment verpasst: der Schwung verpufft, Mochipo plumpst zur Seite und rappelt sich auf. */
	flop: {
		duration: 1.4,
		loop: false,
		keys: [
			{ at: 0, values: { squash: CHARGED, lean: 0, melt: 0 } },
			{ at: 0.18, ease: "out", values: { squash: 1.08, jump: 0.08 } },
			{ at: 0.36, ease: "in", values: { squash: 0.86, jump: 0, lean: 0.09 } },
			{ at: 0.5, ease: "out", values: { melt: 0.35, squash: 0.9 } },
			{ at: 1.0, ease: "sine", values: { lean: 0.04, melt: 0.2 } },
			{ at: 1.4, ease: "sine", values: { lean: 0, melt: 0, squash: 1 } },
		],
	},
	/** Purzelbaum, wackelig: kommt nur halb herum und kippt zurück. */
	"roll-0": {
		duration: 1.9,
		loop: false,
		keys: [
			{ at: 0, values: { squash: CHARGED, jump: 0, spin: 0, melt: 0 } },
			{ at: 0.14, ease: "out", values: { squash: 1.14, jump: 0.18 } },
			{ at: 0.5, ease: "out", values: { squash: 1, jump: 0.24, spin: 0.3 } },
			{ at: 0.78, ease: "in", values: { jump: 0, spin: 0.22, squash: 0.92 } },
			{ at: 1.0, ease: "out", values: { spin: 0.04, melt: 0.3, squash: 0.86 } },
			{ at: 1.4, ease: "sine", values: { spin: 0, lean: -0.05, melt: 0.15 } },
			{ at: 1.9, ease: "sine", values: { lean: 0, melt: 0, squash: 1 } },
		],
	},
	/** Purzelbaum, fast: ganz herum, landet schief und fängt sich. */
	"roll-1": {
		duration: 1.9,
		loop: false,
		keys: [
			{ at: 0, values: { squash: CHARGED, jump: 0, spin: 0, lean: 0 } },
			{ at: 0.14, ease: "out", values: { squash: 1.15, jump: 0.26 } },
			{
				at: 0.48,
				ease: "out",
				values: { squash: 0.96, jump: 0.38, spin: 0.5 },
			},
			{ at: 0.8, ease: "in", values: { squash: 1.08, jump: 0, spin: 0.9 } },
			{ at: 0.9, ease: "out", values: { squash: 0.8, lean: 0.08 } },
			{ at: 1.2, ease: "sine", values: { spin: 1, lean: -0.05, squash: 1.02 } },
			{ at: 1.5, ease: "sine", values: { lean: 0.03 } },
			{ at: 1.9, ease: "sine", values: { lean: 0, squash: 1 } },
		],
	},
	/** Purzelbaum, sitzt: hoch, einmal ganz herum, sauber gelandet. */
	"roll-2": {
		duration: 1.7,
		loop: false,
		keys: [
			{ at: 0, values: { squash: CHARGED, jump: 0, spin: 0 } },
			{ at: 0.14, ease: "out", values: { squash: 1.18, jump: 0.3 } },
			{ at: 0.48, ease: "out", values: { squash: 0.94, jump: 0.5, spin: 0.5 } },
			{ at: 0.82, ease: "in", values: { squash: 1.1, jump: 0, spin: 1 } },
			{ at: 0.9, ease: "out", values: { squash: 0.8 } },
			{ at: 1.1, ease: "sine", values: { squash: 1.06 } },
			{ at: 1.7, ease: "sine", values: { squash: 1 } },
		],
	},
	/** Pfannkuchen, wackelig: wird etwas platt, bleibt kleben und quillt langsam zurück. */
	"pancake-0": {
		duration: 2.2,
		loop: false,
		keys: [
			{ at: 0, values: { squash: CHARGED, melt: 0 } },
			{ at: 0.3, ease: "out", values: { squash: 0.6, melt: 0.55 } },
			{ at: 1.2, ease: "sine", values: { squash: 0.64, melt: 0.5 } },
			{ at: 2.2, ease: "sine", values: { squash: 1, melt: 0 } },
		],
	},
	/** Pfannkuchen, fast: richtig platt, ploppt zurück, aber nur halb so hoch. */
	"pancake-1": {
		duration: 2.0,
		loop: false,
		keys: [
			{ at: 0, values: { squash: CHARGED, melt: 0, jump: 0 } },
			{ at: 0.26, ease: "out", values: { squash: 0.48, melt: 0.85 } },
			{ at: 0.8, ease: "sine", values: { squash: 0.46, melt: 0.85 } },
			{ at: 0.96, ease: "out", values: { squash: 1.2, melt: 0, jump: 0.12 } },
			{ at: 1.2, ease: "in", values: { squash: 0.9, jump: 0 } },
			{ at: 2.0, ease: "sine", values: { squash: 1 } },
		],
	},
	/** Pfannkuchen, sitzt: platt wie ein Pfannkuchen, dann ploppt es hoch und wabbelt. */
	"pancake-2": {
		duration: 2.0,
		loop: false,
		keys: [
			{ at: 0, values: { squash: CHARGED, melt: 0, jump: 0 } },
			{ at: 0.22, ease: "out", values: { squash: 0.4, melt: 1 } },
			{ at: 0.8, ease: "sine", values: { squash: 0.38, melt: 1 } },
			{ at: 0.92, ease: "out", values: { squash: 1.3, melt: 0, jump: 0.28 } },
			{ at: 1.2, ease: "in", values: { squash: 1.06, jump: 0 } },
			{ at: 1.28, ease: "out", values: { squash: 0.82 } },
			{ at: 2.0, ease: "sine", values: { squash: 1 } },
		],
	},
	/** Sternsprung, wackelig: kommt kaum hoch und landet schief. */
	"star-0": {
		duration: 1.6,
		loop: false,
		keys: [
			{ at: 0, values: { squash: CHARGED, jump: 0, puff: 0, lean: 0 } },
			{ at: 0.16, ease: "out", values: { squash: 1.12, jump: 0.2, puff: 0.3 } },
			{ at: 0.44, ease: "in", values: { jump: 0, lean: 0.07, puff: 0 } },
			{ at: 0.54, ease: "out", values: { squash: 0.84 } },
			{ at: 1.0, ease: "sine", values: { lean: -0.03, squash: 1.02 } },
			{ at: 1.6, ease: "sine", values: { lean: 0, squash: 1 } },
		],
	},
	/** Sternsprung, fast: schön hoch, plustert sich, landet etwas hart. */
	"star-1": {
		duration: 1.8,
		loop: false,
		keys: [
			{ at: 0, values: { squash: CHARGED, jump: 0, puff: 0 } },
			{ at: 0.16, ease: "out", values: { squash: 1.2, jump: 0.4, puff: 0.6 } },
			{ at: 0.5, ease: "out", values: { squash: 1.1, jump: 0.55, puff: 0.8 } },
			{ at: 0.82, ease: "in", values: { squash: 1.12, jump: 0, puff: 0 } },
			{ at: 0.9, ease: "out", values: { squash: 0.74, lean: 0.04 } },
			{ at: 1.3, ease: "sine", values: { squash: 1.04, lean: 0 } },
			{ at: 1.8, ease: "sine", values: { squash: 1 } },
		],
	},
	/** Sternsprung, sitzt: ganz hoch hinaus, aufgeplustert wie ein Stern, federnd gelandet. */
	"star-2": {
		duration: 2.0,
		loop: false,
		keys: [
			{ at: 0, values: { squash: CHARGED, jump: 0, puff: 0 } },
			{ at: 0.16, ease: "out", values: { squash: 1.26, jump: 0.5, puff: 0.8 } },
			{ at: 0.56, ease: "out", values: { squash: 1.12, jump: 0.85, puff: 1 } },
			{ at: 0.76, ease: "sine", values: { jump: 0.8 } },
			{ at: 1.08, ease: "in", values: { squash: 1.12, jump: 0, puff: 0 } },
			{ at: 1.16, ease: "out", values: { squash: 0.8 } },
			{ at: 1.36, ease: "sine", values: { squash: 1.08 } },
			{ at: 2.0, ease: "sine", values: { squash: 1 } },
		],
	},
	// --- Kunststücke für Erwachsene ---
	/** Turm, wackelig: reckt sich in die Höhe, schwankt und sackt in sich zusammen. */
	"tower-0": {
		duration: 2.2,
		loop: false,
		keys: [
			{ at: 0, values: { squash: CHARGED, lean: 0, melt: 0 } },
			{ at: 0.4, ease: "out", values: { squash: 1.24 } },
			{ at: 0.65, ease: "sine", values: { lean: 0.07 } },
			{ at: 0.9, ease: "sine", values: { lean: -0.08 } },
			{ at: 1.15, ease: "sine", values: { lean: 0.09, squash: 1.18 } },
			{
				at: 1.45,
				ease: "in",
				values: { squash: 0.84, lean: 0.03, melt: 0.35 },
			},
			{ at: 2.2, ease: "sine", values: { squash: 1, lean: 0, melt: 0 } },
		],
	},
	/** Turm, fast: hoch hinaus, schwankt oben ein wenig und kommt etwas schief herunter. */
	"tower-1": {
		duration: 2.2,
		loop: false,
		keys: [
			{ at: 0, values: { squash: CHARGED, lean: 0 } },
			{ at: 0.45, ease: "out", values: { squash: 1.4 } },
			{ at: 0.75, ease: "sine", values: { lean: 0.04 } },
			{ at: 1.05, ease: "sine", values: { lean: -0.04 } },
			{ at: 1.3, ease: "sine", values: { lean: 0.02, squash: 1.38 } },
			{ at: 1.6, ease: "in", values: { squash: 0.86, lean: 0.03 } },
			{ at: 2.2, ease: "sine", values: { squash: 1, lean: 0 } },
		],
	},
	/** Turm, sitzt: ganz lang und kerzengerade, hält still und federt sauber zurück. */
	"tower-2": {
		duration: 2.4,
		loop: false,
		keys: [
			{ at: 0, values: { squash: CHARGED, lean: 0 } },
			{ at: 0.5, ease: "out", values: { squash: 1.55 } },
			{ at: 0.8, ease: "sine", values: { squash: 1.5 } },
			{ at: 1.3, ease: "sine", values: { squash: 1.53 } },
			{ at: 1.6, ease: "in", values: { squash: 0.84 } },
			{ at: 1.8, ease: "out", values: { squash: 1.08 } },
			{ at: 2.4, ease: "sine", values: { squash: 1 } },
		],
	},
	/** Wackeltanz, wackelig: zwei Schwünge, dann kommt es aus dem Takt und zerfließt kurz. */
	"wobble-0": {
		duration: 2.0,
		loop: false,
		keys: [
			{ at: 0, values: { squash: CHARGED, lean: 0, melt: 0 } },
			{ at: 0.3, ease: "sine", values: { squash: 1.06, lean: 0.07 } },
			{ at: 0.6, ease: "sine", values: { squash: 0.94, lean: -0.07 } },
			{ at: 0.95, ease: "sine", values: { squash: 1.02, lean: 0.12 } },
			{
				at: 1.25,
				ease: "out",
				values: { squash: 0.86, melt: 0.35, lean: 0.04 },
			},
			{ at: 2.0, ease: "sine", values: { squash: 1, lean: 0, melt: 0 } },
		],
	},
	/** Wackeltanz, fast: vier Schwünge im Takt, der letzte etwas zu weit. */
	"wobble-1": {
		duration: 2.2,
		loop: false,
		keys: [
			{ at: 0, values: { squash: CHARGED, lean: 0 } },
			{ at: 0.3, ease: "sine", values: { squash: 1.06, lean: 0.07 } },
			{ at: 0.6, ease: "sine", values: { squash: 0.94, lean: -0.07 } },
			{ at: 0.9, ease: "sine", values: { squash: 1.06, lean: 0.07 } },
			{ at: 1.2, ease: "sine", values: { squash: 0.94, lean: -0.1 } },
			{ at: 1.5, ease: "sine", values: { squash: 1.02, lean: 0.03 } },
			{ at: 2.2, ease: "sine", values: { squash: 1, lean: 0 } },
		],
	},
	/** Wackeltanz, sitzt: sechs Schwünge im Takt mit kleinen Hüpfern, zum Schluss ein Plopp. */
	"wobble-2": {
		duration: 2.6,
		loop: false,
		keys: [
			{ at: 0, values: { squash: CHARGED, lean: 0, jump: 0 } },
			{
				at: 0.3,
				ease: "sine",
				values: { squash: 1.08, lean: 0.08, jump: 0.08 },
			},
			{ at: 0.6, ease: "sine", values: { squash: 0.92, lean: -0.08, jump: 0 } },
			{
				at: 0.9,
				ease: "sine",
				values: { squash: 1.08, lean: 0.08, jump: 0.08 },
			},
			{ at: 1.2, ease: "sine", values: { squash: 0.92, lean: -0.08, jump: 0 } },
			{
				at: 1.5,
				ease: "sine",
				values: { squash: 1.08, lean: 0.08, jump: 0.08 },
			},
			{ at: 1.8, ease: "sine", values: { squash: 0.92, lean: -0.08, jump: 0 } },
			{ at: 2.0, ease: "out", values: { squash: 1.2, lean: 0, jump: 0.18 } },
			{ at: 2.2, ease: "in", values: { squash: 0.88, jump: 0 } },
			{ at: 2.6, ease: "sine", values: { squash: 1 } },
		],
	},
	/** Doppelsalto, wackelig: schafft nur eine Drehung und plumpst breit auf. */
	"double-0": {
		duration: 2.0,
		loop: false,
		keys: [
			{ at: 0, values: { squash: CHARGED, jump: 0, spin: 0, melt: 0 } },
			{ at: 0.16, ease: "out", values: { squash: 1.16, jump: 0.34 } },
			{ at: 0.5, ease: "out", values: { squash: 1, jump: 0.5, spin: 0.6 } },
			{ at: 0.86, ease: "in", values: { jump: 0, spin: 1, squash: 0.9 } },
			{ at: 1.0, ease: "out", values: { squash: 0.8, melt: 0.4, lean: 0.06 } },
			{ at: 2.0, ease: "sine", values: { squash: 1, melt: 0, lean: 0 } },
		],
	},
	/** Doppelsalto, fast: zweimal herum, landet hart und wabbelt nach. */
	"double-1": {
		duration: 2.0,
		loop: false,
		keys: [
			{ at: 0, values: { squash: CHARGED, jump: 0, spin: 0, lean: 0 } },
			{ at: 0.16, ease: "out", values: { squash: 1.2, jump: 0.45 } },
			{ at: 0.55, ease: "out", values: { squash: 0.96, jump: 0.7, spin: 1.1 } },
			{ at: 0.95, ease: "in", values: { squash: 1.1, jump: 0, spin: 2 } },
			{ at: 1.05, ease: "out", values: { squash: 0.72, lean: -0.07 } },
			{ at: 1.35, ease: "sine", values: { squash: 1.08, lean: 0.04 } },
			{ at: 2.0, ease: "sine", values: { squash: 1, lean: 0 } },
		],
	},
	/** Doppelsalto, sitzt: ganz hoch, zweimal sauber herum, federnd gelandet. */
	"double-2": {
		duration: 2.0,
		loop: false,
		keys: [
			{ at: 0, values: { squash: CHARGED, jump: 0, spin: 0 } },
			{ at: 0.16, ease: "out", values: { squash: 1.24, jump: 0.55 } },
			{ at: 0.58, ease: "out", values: { squash: 0.94, jump: 0.95, spin: 1 } },
			{ at: 1.0, ease: "in", values: { squash: 1.1, jump: 0, spin: 2 } },
			{ at: 1.08, ease: "out", values: { squash: 0.8 } },
			{ at: 1.3, ease: "sine", values: { squash: 1.06 } },
			{ at: 2.0, ease: "sine", values: { squash: 1 } },
		],
	},
} as const satisfies Record<string, Clip>;

export type ClipName = keyof typeof CLIPS;
