/**
 * Eigenheiten: Wie sich die Charakterzüge zeigen, ohne starre Charaktere. Die
 * drei Bewegungs-Charaktere (`character.ts`) bleiben; dazu bringt jede Vorliebe eigene
 * Einfälle und kleine optische Merkmale mit, je stärker, desto deutlicher. Züge mischen
 * sich: Ein Mochipo kann neugierig und Genießer zugleich sein. Dazu wird der Senior mit
 * jedem Tag ruhiger, und ein braves Mochipo zeigt kleine gute Gewohnheiten.
 *
 * Reine Daten und Funktionen. Alle Zahlen hier sind Darstellung, keine Spielregeln, und
 * Platzhalter bis nach der Testwoche.
 */
import { BALANCE, DAY } from "../core/balance";
import { PREFERENCE_IDS } from "../core/forms";
import { clamp } from "../core/math";
import type { PetState, PreferenceId, Traits } from "../core/types";
import type { EffectName } from "./effects";
import type { Reaction } from "./reactions";

/** Was die Bühne aus den Eigenheiten macht. 1 heißt bei Faktoren: wie sonst. */
export interface StageQuirks {
	/** Stärke von Stauchen, Neigen und Springen. */
	readonly bounce: number;
	/** Wabbeligkeit. */
	readonly softness: number;
	/** Tempo der Bewegungen. */
	readonly tempo: number;
	/** Haltung in Ruhe: so viel höher (straffer), Anteil der Körperhöhe. */
	readonly upright: number;
	/** Bäckchen: so viel kräftiger, 0..1. */
	readonly blush: number;
	/** Zeit zwischen zwei Blinzlern: Faktor. Wer seltener blinzelt, wirkt wacher. */
	readonly blinkEvery: number;
	/** Pause zwischen zwei Einfällen: Faktor. */
	readonly idleEvery: number;
	/** Effekte, die dauerhaft leise mitlaufen, mit ihrer Stärke 0..1. */
	readonly effects: Readonly<Partial<Record<EffectName, number>>>;
	/** Einfälle der Vorlieben mit ihrem Gewicht; der Rest sind die des Bewegungs-Charakters. */
	readonly acts: readonly {
		readonly reaction: Reaction;
		readonly weight: number;
	}[];
}

export const NO_QUIRKS: StageQuirks = {
	bounce: 1,
	softness: 1,
	tempo: 1,
	upright: 0,
	blush: 0,
	blinkEvery: 1,
	idleEvery: 1,
	effects: {},
	acts: [],
};

/** Ab dieser Stärke zeigt sich eine Vorliebe; bei 1 voll. */
const SHOWS_FROM = 0.3;
/** So oft wählt Mochipo höchstens einen Einfall seiner Vorlieben statt eines eigenen. */
const MAX_LIKE_SHARE = 0.6;

/**
 * Einfälle je Vorliebe: Was Mochipo von sich aus tut. Flink hüpft, neugierig späht umher,
 * die Wasserratte macht Bläschen, fleißig übt ein Stück Purzelbaum, der Genießer leckt sich
 * die Lippen, verschmust wiegt sich mit Herzen.
 */
export const LIKE_ACTS: Readonly<Record<PreferenceId, Reaction>> = {
	nimble: { seconds: 1.1, eyes: "happy", mouth: "grin", clip: "hop" },
	curious: { seconds: 2.2, eyes: "open", mouth: "round", clip: "peek" },
	waterbaby: {
		seconds: 2.0,
		eyes: "happy",
		mouth: "round",
		effects: ["sleep"],
		sound: "blub",
	},
	diligent: { seconds: 1.9, eyes: "open", mouth: "tiny", clip: "roll-0" },
	gourmet: {
		seconds: 1.7,
		eyes: "happy",
		mouth: "tiny",
		clip: "chew",
		sound: "hmhm",
	},
	cuddly: {
		seconds: 2.2,
		eyes: "closed",
		mouth: "smile",
		effects: ["hearts"],
		clip: "sway",
	},
};

/** Wie deutlich sich eine Vorliebe zeigt, 0..1. */
export const showing = (strength: number) =>
	clamp((strength - SHOWS_FROM) / (1 - SHOWS_FROM), 0, 1);

/** So viel ruhiger wird der Senior je Tag. */
const VIGOR_PER_DAY = 0.08;
/** Ruhiger als so wird er nicht. */
export const VIGOR_LEAST = 0.6;

/**
 * Lebenskraft (Ablauf „Abschied“ in `docs/design.md`): Der Senior wird mit jedem Tag
 * ruhiger, bis auf `VIGOR_LEAST`. Sonst 1.
 */
export function vigorOf(
	state: Pick<PetState, "stage" | "livedMinutes" | "stageEnteredAt">,
): number {
	if (state.stage !== "senior") return 1;
	const days = Math.max(0, (state.livedMinutes - state.stageEnteredAt) / DAY);
	return Math.max(VIGOR_LEAST, 1 - VIGOR_PER_DAY * days);
}

/** Die Eigenheiten zu den Zügen und der Lebenskraft. */
export function quirksOf(traits: Traits, vigor = 1): StageQuirks {
	const like = (id: PreferenceId) => showing(traits[id] ?? 0);
	const total = PREFERENCE_IDS.reduce((sum, id) => sum + like(id), 0);
	// Je deutlicher die Vorlieben, desto öfter ihre Einfälle – höchstens `MAX_LIKE_SHARE`
	const share = Math.min(MAX_LIKE_SHARE, total * 0.4);
	const acts =
		total > 0
			? PREFERENCE_IDS.filter((id) => like(id) > 0).map((id) => ({
					reaction: LIKE_ACTS[id],
					weight: (share * like(id)) / total,
				}))
			: [];
	const waterbaby = like("waterbaby");
	return {
		// Flink federt mehr, der Senior weniger
		bounce: (1 + 0.25 * like("nimble")) * (0.7 + 0.3 * vigor),
		// Verschmust ist weicher
		softness: 1 + 0.3 * like("cuddly"),
		tempo: vigor,
		// Fleißig steht straffer
		upright: 0.04 * like("diligent"),
		// Der Genießer hat rosigere Bäckchen
		blush: like("gourmet"),
		// Neugierig blinzelt seltener und wirkt wacher
		blinkEvery: 1 + 0.6 * like("curious"),
		idleEvery: 1 / vigor,
		// Die Wasserratte glänzt nass, ab und zu rinnt ein Tröpfchen
		effects: waterbaby > 0 ? { glisten: waterbaby, drip: waterbaby } : {},
		acts,
	};
}

/** Ab diesem Anteil der vollen Erziehung zeigen sich brave Gewohnheiten. */
const HABITS_FROM = 0.5;
/** So oft zeigt sich eine Gewohnheit bei voller Erziehung. */
const HABITS_AT_FULL = 0.7;

/**
 * Brave Gewohnheiten (`BOW`, `GOOD_NIGHT`, `TIDY` in `reactions.ts`): ab `HABITS_FROM`
 * Erziehung, mit steigender öfter, bis `HABITS_AT_FULL` bei voller Erziehung. Darunter nie.
 */
export function habitChance(discipline: number): number {
	const full = BALANCE.discipline.max;
	const from = HABITS_FROM * full;
	if (discipline < from) return 0;
	return (
		(HABITS_AT_FULL * Math.min(full - from, discipline - from)) / (full - from)
	);
}

/** Wählt einen Einfall der Vorlieben nach ihren Gewichten; `undefined`: einen eigenen. */
export function pickQuirkAct(
	quirks: Pick<StageQuirks, "acts">,
	roll: number,
): Reaction | undefined {
	let rest = roll;
	for (const { reaction, weight } of quirks.acts) {
		rest -= weight;
		if (rest < 0) return reaction;
	}
	return undefined;
}
