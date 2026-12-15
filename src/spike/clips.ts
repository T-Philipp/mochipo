/**
 * Animationen als Daten (Grafik-Durchstich M0.8). Reine Funktionen, ohne Browser.
 *
 * Eine Animation ist eine Liste von Stützpunkten je Größe. Sie gilt für jede Form,
 * weil sie nur die Haltung beschreibt und nicht das Bild.
 */

export type Channel = "squash" | "lean" | "melt" | "puff" | "jump" | "eyes";

/** Zielwerte aller Größen. `eyes` ist die Öffnung der Augen, 0..1. */
export type Targets = Readonly<Record<Channel, number>>;

export type Ease = "linear" | "sine" | "out" | "in";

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
		: Math.min(Math.max(time, 0), clip.duration);
	const result = { ...REST_TARGETS };
	for (const channel of CHANNELS)
		result[channel] = sampleChannel(clip, channel, local);
	return result;
}

/** Zittern für „quengelig“: schnelle kleine Ausschläge nach links und rechts. */
const jitter: Key[] = Array.from({ length: 9 }, (_, i) => ({
	at: i * 0.07,
	values: { lean: i % 2 === 0 ? -0.012 : 0.012 },
}));

export const CLIPS = {
	/** Zufrieden: ruhiges Atmen, leichtes Wiegen. */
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
	/** Fröhlich: hüpft abwechselnd nach links und rechts geneigt. */
	happy: {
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
	/** Traurig: zerfließt flach, Augen halb zu. */
	sad: {
		duration: 4,
		loop: true,
		keys: [
			{ at: 0, values: { melt: 0.75, squash: 0.93, eyes: 0.6 } },
			{ at: 2, ease: "sine", values: { squash: 0.96 } },
			{ at: 4, ease: "sine", values: { melt: 0.75, squash: 0.93, eyes: 0.6 } },
		],
	},
	/** Quengelig: plustert sich auf und vibriert. */
	whine: {
		duration: 0.56,
		loop: true,
		keys: [{ at: 0, values: { puff: 1, squash: 1.05, eyes: 0.45 } }, ...jitter],
	},
	/** Schlafend: leicht zerflossen, langsames Atmen, Augen zu. */
	sleep: {
		duration: 5,
		loop: true,
		keys: [
			{ at: 0, values: { melt: 0.3, squash: 0.97, eyes: 0 } },
			{ at: 2.5, ease: "sine", values: { squash: 1.04 } },
			{ at: 5, ease: "sine", values: { melt: 0.3, squash: 0.97, eyes: 0 } },
		],
	},
} as const satisfies Record<string, Clip>;

export type ClipName = keyof typeof CLIPS;
