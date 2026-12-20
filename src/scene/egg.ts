/**
 * Das Ei auf der Bühne: Es kippelt statt zu atmen, das Baby darin schläft, schaut beim
 * Antippen kurz heraus und drückt ab dem zweiten Riss gegen die Schale. Ein neuer Riss kommt mit
 * Ruck und Splittern, das Schlüpfen mit Rütteln, Licht in den Rissen und einem Moment Stille.
 * Reine Funktionen und Zahlen, ohne Browser; die Bühne (`stage.ts`) setzt sie um.
 *
 * Alle Zahlen sind Platzhalter.
 */
import { clamp } from "../core/math";
import { smoothstep } from "./math";

/** Ordnername der Figur des Eis. */
export const EGG_FIGURE = "egg";

/** Fassungen des Babys im Ei: die Auswahl der Ebene `inside` (`blender/figuren.py`). */
export type Inside = "asleep" | "awake" | "push";

export const EGG = {
	/** Kippeln von selbst: Abstand in Sekunden, je Rissstufe 0 bis 3 [von, bis]. */
	rockEvery: [
		[5, 9],
		[4, 7],
		[2.4, 4.2],
		[1.5, 2.8],
	],
	/** Stoß beim Kippeln von selbst, in Bogenmaß je Sekunde, je Rissstufe. */
	rockKick: [0.7, 0.9, 1.25, 1.6],
	/** Antippen: Stoß weg von der Hand. */
	tapKick: 2.4,
	/** Ein neuer Riss: Stoß zur Seite. */
	crackKick: 2.8,
	/** Feder des Kippelns: Steifigkeit und Dämpfung. Schwingt ein-, zweimal nach. */
	stiffness: 70,
	damping: 4,
	/** So weit kippt es höchstens, in Bogenmaß. */
	maxRock: 0.32,
	/** Nach dem Antippen schaut das Baby so lange heraus, in Sekunden. */
	peekSeconds: 1.6,
	/** Ab dieser Rissstufe ist das Baby wach. */
	awakeFrom: 2,
	/**
	 * Wach drückt es ab und zu gegen die Schale: so lange, so viel seltener als das Kippeln von
	 * selbst, und es kippelt dabei so viel schwächer.
	 */
	pushSeconds: 0.7,
	pushSlower: 1.3,
	pushKick: 0.6,
	/** Licht in den Rissen verlischt so schnell, wenn das Schlüpfen abbricht (je Sekunde). */
	lightFade: 4,
	/** Splitter je neuem Riss und wie lange sie liegen, in Sekunden. */
	shards: 3,
	shardSeconds: 3.2,
} as const;

/** Rissstufe aus der Wahl der Ebene `cracks` („none“, „1“ bis „3“). */
export function crackStage(choice: string | undefined): number {
	const stage = Number(choice);
	return Number.isInteger(stage) && stage > 0 ? Math.min(3, stage) : 0;
}

/** Sekunden bis zum nächsten Kippeln von selbst; `random` in 0..1. */
export function rockDelay(stage: number, random: number): number {
	const [from, to] = EGG.rockEvery[clamp(stage, 0, 3)] ?? [5, 9];
	return from + random * (to - from);
}

/** Stoß beim Kippeln von selbst; die Seite würfelt `random` (0..1). */
export function rockKick(stage: number, random: number): number {
	const strength = EGG.rockKick[clamp(stage, 0, 3)] ?? 0.7;
	return random < 0.5 ? -strength : strength;
}

/** Stoß beim Antippen: weg von der Hand. `side` < 0 heißt, der Finger traf links. */
export function tapKick(side: number): number {
	return side < 0 ? EGG.tapKick : -EGG.tapKick;
}

/** Was das Baby gerade tut. */
export function insideOf(
	stage: number,
	time: number,
	peekUntil: number,
	pushUntil: number,
): Inside {
	if (time < pushUntil) return "push";
	if (stage >= EGG.awakeFrom || time < peekUntil) return "awake";
	return "asleep";
}

/**
 * Ablauf des Schlüpfens ab dem letzten Riss, in Sekunden: Rütteln mit Licht in den
 * Rissen, ein Moment Stille, dann springt die Schale auf. Danach blinzelt das Baby, schaut sich
 * um und gibt seinen ersten Laut (die Regie, `director.ts`).
 */
export const HATCH = {
	/** Das Ei rüttelt immer heftiger. */
	rattle: 2.6,
	/** Ab hier dringt Licht durch die Risse. */
	lightFrom: 0.8,
	/** Kurze Stille: Das Ei steht fast still und leuchtet. */
	hush: 0.7,
	/** Splitter rieseln zu diesen Zeiten, so viele auf einmal. */
	shardsAt: [0.9, 1.9],
	shards: 2,
	/** Rütteln: Ausschlag in Bogenmaß und Schläge je Sekunde, am Anfang und am Ende. */
	amplitude: [0.05, 0.15],
	frequency: [3, 7],
	/** So hell wird das Ei in der Stille (1 = weiß). */
	bright: 0.45,
	/** Das Baby wechselt beim Rütteln so oft zwischen Drücken und Schauen. */
	pushEvery: 0.35,
} as const;

/** Wann die Schale aufspringt, in Sekunden ab dem Beginn. */
export const HATCH_BURST = HATCH.rattle + HATCH.hush;

/**
 * Nach dem Aufspringen, in Sekunden: Das Baby hält die Augen zu, blinzelt, schaut nach links
 * und rechts; dann freut es sich mit seinem ersten Laut, und die Willkommensmelodie spielt.
 */
export const HATCHED_STEPS = {
	/** So lange hält es die Augen noch zu. */
	eyesClosed: 0.9,
	/** So lange schaut es zu jeder Seite. */
	glance: 0.75,
	/** Dann freut es sich: erster Laut, Herzchen, Melodie. */
	joy: 2.4,
} as const;

/** Ein Bild des Schlüpfens: Kippeln, Licht in den Rissen, Helligkeit, das Baby. */
export interface HatchFrame {
	/** Kippeln in Bogenmaß, schon mit `sway` (ruhige Bewegung) verrechnet. */
	readonly rock: number;
	/** Licht in den Rissen, 0..1. */
	readonly light: number;
	/** Aufhellen der ganzen Figur, 0..1. */
	readonly bright: number;
	readonly inside: Inside;
}

/**
 * Das Ei `age` Sekunden nach Beginn des Schlüpfens. `sway`: 1 volle Bewegung, kleiner bei
 * „Bewegung reduzieren“. Das Licht pulsiert langsam (1,5-mal je Sekunde), es flackert nicht.
 */
export function hatchFrame(age: number, sway = 1): HatchFrame {
	if (age < HATCH.rattle) {
		const t = age / HATCH.rattle;
		const [a0, a1] = HATCH.amplitude;
		const [f0, f1] = HATCH.frequency;
		// Die Phase wächst mit der steigenden Frequenz, damit das Rütteln nicht springt
		const phase = 2 * Math.PI * age * (f0 + ((f1 - f0) * t) / 2);
		const lit = smoothstep(
			(age - HATCH.lightFrom) / (HATCH.rattle - HATCH.lightFrom),
		);
		return {
			rock: (a0 + (a1 - a0) * t * t) * Math.sin(phase) * sway,
			light: lit * (0.85 + 0.15 * Math.sin(2 * Math.PI * 1.5 * age)),
			bright: 0,
			// Bei „Bewegung reduzieren“ drückt es durchgehend, statt hin und her zu wechseln
			inside:
				sway < 1 || Math.floor(age / HATCH.pushEvery) % 2 === 0
					? "push"
					: "awake",
		};
	}
	const t = (age - HATCH.rattle) / HATCH.hush;
	return {
		// Ein leises Zittern: Gleich passiert es
		rock: 0.012 * Math.sin(2 * Math.PI * 9 * age) * sway,
		light: 1,
		bright: HATCH.bright * smoothstep(t),
		inside: "push",
	};
}

/** Das Ei steht still: Ausschlag (Bogenmaß) und Tempo des Kippelns liegen darunter. */
const ROCK_STILL = { value: 0.003, velocity: 0.02 } as const;

/** Regt sich das Ei gerade: kippelt es, oder schaut oder drückt das Baby darin? */
export function eggStirring(
	rock: { readonly value: number; readonly velocity: number },
	time: number,
	peekUntil: number,
	pushUntil: number,
): boolean {
	return (
		time < peekUntil ||
		time < pushUntil ||
		Math.abs(rock.value) > ROCK_STILL.value ||
		Math.abs(rock.velocity) > ROCK_STILL.velocity
	);
}

/**
 * Splitter springen an den Rissen ab: so weit vor dem Ei, Tempo zur Seite, nach oben und
 * Drehung je [von, Spanne]. Sie rieseln am Ei herab und landen nah davor, nicht quer über die
 * Bühne. Bei „Bewegung reduzieren“ halb so kräftig (`calm`).
 */
const SHARD_THROW = {
	z: 0.03,
	vx: [0.08, 0.18],
	vh: [0.3, 0.4],
	spin: [4, 5],
	calm: 0.5,
} as const;

/** Splitter: wie weit vor dem Ei sie beginnen. */
export const SHARD_Z = SHARD_THROW.z;

/**
 * Wurf eines Splitters. `side`: −1 links, 1 rechts; `vx`, `vh`, `spin`: Würfel (0..1); `sway`: 1
 * volle Bewegung.
 */
export function shardThrow(
	side: number,
	vx: number,
	vh: number,
	spin: number,
	sway: number,
): { vx: number; vh: number; spin: number } {
	const strength = SHARD_THROW.calm + (1 - SHARD_THROW.calm) * sway;
	const [vx0, vxSpread] = SHARD_THROW.vx;
	const [vh0, vhSpread] = SHARD_THROW.vh;
	const [spin0, spinSpread] = SHARD_THROW.spin;
	return {
		vx: side * (vx0 + vx * vxSpread) * strength,
		vh: (vh0 + vh * vhSpread) * strength,
		spin: side * (spin0 + spin * spinSpread) * strength,
	};
}

/**
 * Die Schale springt auf: Die obere Hälfte fliegt hoch und zur Seite, die untere hüpft zur
 * anderen. Tempo zur Seite (mal Seite), nach oben und Drehung (mal Seite); so weit vor dem Ei,
 * und so lange liegen sie, bis sie sich wegräumen (Sekunden).
 */
export const SHELL = {
	halves: [
		{ id: "shell-top", vx: 1.1, vh: 2.6, spin: 7 },
		{ id: "shell-bottom", vx: -0.55, vh: 1.3, spin: -2.5 },
	],
	z: 0.02,
	seconds: 2.4,
} as const;
