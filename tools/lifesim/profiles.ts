/**
 * Spieler-Profile des Lebenslauf-Simulators (M1.11): wann sie vorbeischauen und wie sie
 * pflegen. Die Bots gibt es nur in diesem Werkzeug, nicht im Spiel.
 *
 * Alle Zahlen hier sind Annahmen über Spieler, keine Spielregeln – die stehen in
 * `src/core/balance.ts`.
 */

import { PREFERENCE_IDS } from "../../src/core/forms";
import type { PreferenceId } from "../../src/core/types";

/** Mehr Spiele hintereinander probiert ein Bot nicht, auch wenn er verliert. */
export const MAX_PLAYS = 6;

/** Uhrzeit am Ort als Minuten seit Mitternacht. */
const at = (hours: number, minutes = 0) => hours * 60 + minutes;

export interface Profile {
	readonly id: string;
	/** Kurz, für die Tabelle. */
	readonly label: string;
	/** Besuchszeiten Montag bis Freitag und am Wochenende, Ortszeit, aufsteigend. */
	readonly weekday: readonly number[];
	readonly weekend: readonly number[];
	/** Jeder Besuch verschiebt sich zufällig um bis zu so viele Minuten nach vorn oder hinten. */
	readonly jitterMinutes: number;
	/** Anteil der Besuche, die ausfallen. */
	readonly skipVisit: number;
	/** Anteil der Tage, an denen niemand vorbeischaut. */
	readonly skipDay: number;
	/** Anteil gewonnener Spiele. */
	readonly winRate: number;
	/** Anteil der Fütterungen, die ein Snack statt einer Mahlzeit sind. */
	readonly snackShare: number;
	/** So oft schimpft der Bot beim Quengeln und lobt im stolzen Moment. */
	readonly discipline: number;
	/** Pause übers Wochenende: Freitag beim letzten Besuch an, Sonntag beim letzten aus. */
	readonly weekendPause: boolean;
	/** Höchstens so viele Spiele je Besuch; 0 heißt: spielt nie. */
	readonly maxPlays: number;
	/** Streichelt einmal je Besuch. */
	readonly strokes: boolean;
	/**
	 * Bringt Mochipo schon in der Zubettgehzeit ins Bett (Licht aus, M2.15 f). `false`: Licht
	 * aus erst, wenn es schon schläft – die Nachteule spielt lieber noch.
	 */
	readonly earlyBed?: boolean;
	/**
	 * Alltag: so könnten echte Spieler vorbeischauen. Spielstil: einseitige Bots, die
	 * zeigen, dass jede Form erreichbar ist (Prüfpunkt P1). Geschwister (M3.13, AX5):
	 * derselbe Alltag, ein anderer Geschmack.
	 */
	readonly kind: "everyday" | "style" | "sibling";
	/**
	 * Lieblingsvorliebe (M3.13): beim Spielen wählt der Bot, was darauf einzahlt, öfter;
	 * „verschmust“ spielt weniger, „Genießer“ nascht mehr. Fehlt sie, würfelt jedes Leben
	 * eine eigene (jedes Kind ist anders); `null`: kein Liebling.
	 */
	readonly taste?: PreferenceId | null;
}

const base = {
	jitterMinutes: 20,
	skipVisit: 0,
	skipDay: 0,
	winRate: 0.7,
	snackShare: 0.1,
	discipline: 0.8,
	weekendPause: false,
	maxPlays: MAX_PLAYS,
	strokes: true,
	kind: "everyday",
} as const;

const threeTimes = [at(7, 30), at(13), at(20)];
// Schulkind: vor der Schule, nach der Schule, nachmittags, abends, vor dem Schlafen
const SCHOOL_WEEKDAY = [at(6, 45), at(13, 30), at(16), at(18, 30), at(19, 45)];
const SCHOOL_WEEKEND = [at(8, 30), at(11), at(14), at(17), at(19, 45)];
const office = [at(6, 30), at(12, 30), at(18), at(21, 30)];
const fourTimes = [at(7), at(12, 30), at(16, 30), at(19, 30)];
const evenings = [at(18), at(19, 30), at(21), at(22, 30)];

export const PROFILES: readonly Profile[] = [
	{
		...base,
		id: "schulkind",
		label: "Schulkind",
		weekday: SCHOOL_WEEKDAY,
		weekend: SCHOOL_WEEKEND,
	},
	{
		...base,
		id: "berufstaetig",
		label: "Berufstätig",
		weekday: office,
		weekend: [at(9), at(13), at(17), at(21, 30)],
	},
	{
		...base,
		id: "dreimal",
		label: "Dreimal am Tag",
		weekday: threeTimes,
		weekend: threeTimes,
	},
	{
		...base,
		id: "snackfan",
		label: "Snack-Fan",
		weekday: [...threeTimes.slice(0, 2), at(16), threeTimes[2] ?? at(20)],
		weekend: [...threeTimes.slice(0, 2), at(16), threeTimes[2] ?? at(20)],
		snackShare: 0.6,
	},
	{
		...base,
		id: "vergesslich",
		label: "Vergesslich",
		weekday: threeTimes,
		weekend: threeTimes,
		skipVisit: 0.25,
		skipDay: 0.1,
		discipline: 0.5,
	},
	{
		...base,
		id: "wochenendpause",
		label: "Wochenendpause",
		weekday: office,
		weekend: office,
		weekendPause: true,
	},

	// Spielstile (aufgenommen am 2026-12-16): je eine Vorliebe, übertrieben.
	{
		...base,
		kind: "style",
		id: "spielkind",
		label: "Spielkind",
		taste: "nimble",
		// Kommt oft und spielt, sobald die Laune nicht voll ist (M2.15: seit die Laune ohne
		// Besuch langsamer sinkt, entsteht „verspielt“ nur noch bei einem echten Vielspieler)
		weekday: [at(7), at(10), at(13), at(15, 30), at(17, 30), at(19, 30)],
		weekend: [at(8), at(10), at(12), at(14), at(16), at(18), at(19, 30)],
		winRate: 0.8,
		snackShare: 0,
		strokes: false,
	},
	{
		...base,
		kind: "style",
		id: "kuschler",
		label: "Kuschler",
		taste: "cuddly",
		weekday: fourTimes,
		weekend: fourTimes,
		maxPlays: 0,
	},
	{
		...base,
		kind: "style",
		id: "kuschler-dreimal",
		label: "Kuschler, dreimal",
		taste: "cuddly",
		weekday: threeTimes,
		weekend: threeTimes,
		maxPlays: 0,
	},
	{
		...base,
		kind: "style",
		id: "nascher",
		label: "Nascher",
		taste: "gourmet",
		weekday: fourTimes,
		weekend: fourTimes,
		maxPlays: 0,
		strokes: false,
		snackShare: 0.9,
	},
	{
		...base,
		kind: "style",
		id: "streng",
		label: "Streng",
		taste: null,
		weekday: threeTimes,
		weekend: threeTimes,
		maxPlays: 1,
		strokes: false,
		snackShare: 0,
		discipline: 1,
	},
	{
		...base,
		kind: "style",
		id: "laissez-faire",
		label: "Lässt alles durchgehen",
		taste: null,
		weekday: threeTimes,
		weekend: threeTimes,
		maxPlays: 0,
		strokes: false,
		snackShare: 0,
		discipline: 0,
	},
	{
		...base,
		kind: "style",
		id: "nachteule",
		label: "Nachteule",
		earlyBed: false,
		weekday: evenings,
		weekend: evenings,
	},

	// Geschwister (M3.13, AX5): wie das Schulkind, nur ein anderer Liebling. Sie zeigen, ob
	// der Geschmack allein zu einem anderen Mochipo führt.
	...(
		[
			["geschwister-draussen", "Geschwister: flink", "nimble"],
			["geschwister-entdecker", "Geschwister: neugierig", "curious"],
			["geschwister-bad", "Geschwister: Wasserratte", "waterbaby"],
			["geschwister-turnen", "Geschwister: fleißig", "diligent"],
		] as const
	).map(
		([id, label, taste]): Profile => ({
			...base,
			kind: "sibling",
			id,
			label,
			taste,
			weekday: SCHOOL_WEEKDAY,
			weekend: SCHOOL_WEEKEND,
		}),
	),
];

/** Der Liebling eines Lebens: fest aus dem Profil, sonst gewürfelt; `null`: keiner. */
export function tasteOf(
	profile: Pick<Profile, "taste">,
	roll: () => number,
): PreferenceId | null {
	if (profile.taste !== undefined) return profile.taste;
	return PREFERENCE_IDS[Math.floor(roll() * PREFERENCE_IDS.length)] ?? null;
}

/** Zufall der Bots: einfach und reproduzierbar (Mulberry32). Nicht der Zufall des Spiels. */
export function dice(seed: number): () => number {
	let s = seed >>> 0;
	return () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let x = s;
		x = Math.imul(x ^ (x >>> 15), x | 1);
		x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
		return ((x ^ (x >>> 14)) >>> 0) / 4_294_967_296;
	};
}

/** Ein Besuch: Ortstag ab Spielbeginn (0 = Montag), Uhrzeit am Ort, Pause an oder aus. */
export interface Visit {
	readonly day: number;
	readonly time: number;
	readonly pause?: "start" | "end";
}

const isWeekend = (day: number) => day % 7 >= 5;

/**
 * Die Besuche eines Profils, Tag für Tag. Am Tag 0 beginnt das Spiel mit dem ersten
 * Besuch; der fällt nie aus und verschiebt sich nicht.
 */
export function* visits(
	profile: Profile,
	roll: () => number,
): Generator<Visit> {
	for (let day = 0; ; day++) {
		const times = isWeekend(day) ? profile.weekend : profile.weekday;
		const skipDay = day > 0 && roll() < profile.skipDay;
		let previous = -1;
		for (const [i, planned] of times.entries()) {
			const first = day === 0 && i === 0;
			const shift = first
				? 0
				: Math.round((roll() * 2 - 1) * profile.jitterMinutes);
			const skipped = !first && (skipDay || roll() < profile.skipVisit);
			// Nie vor den vorigen Besuch und nie über Mitternacht
			const time = Math.min(Math.max(planned + shift, previous + 1), 1439);
			previous = time;
			const last = i === times.length - 1;
			// Die Pause wird nie vergessen: Sie gehört zum Plan, nicht zur Laune.
			const pause = !profile.weekendPause
				? undefined
				: last && day % 7 === 4
					? "start"
					: last && day % 7 === 6
						? "end"
						: undefined;
			const paused =
				profile.weekendPause && (day % 7 === 5 || (day % 7 === 6 && !last));
			if (paused || (skipped && !pause)) continue;
			yield pause ? { day, time, pause } : { day, time };
		}
	}
}
