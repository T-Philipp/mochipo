/**
 * Stimmungen im Ausdrucks-Baukasten: Eine Stimmung ist nur eine Kombination
 * aus Haltung, Augen, Mund, Effekt-Elementen und Laut. Reine Daten und Funktionen.
 */
import type { ClipName } from "./clips";
import type { EffectName } from "./effects";
import type { EyeState, MouthName } from "./face";
import type { CueName } from "./sounds";

export interface Mood {
	readonly clip: ClipName;
	readonly eyes: EyeState;
	readonly mouth: MouthName;
	readonly effects: readonly EffectName[];
	/** Laut beim Wechsel in die Stimmung. */
	readonly cue: CueName;
	/** Der Laut erklingt bei jedem Durchlauf der Haltung erneut (Schlaf-Atem). */
	readonly repeat?: boolean;
	/** Der Mund öffnet und schließt sich mit dem Atem um diesen Betrag. */
	readonly breathe?: number;
	/** So blass, 0..1: Die Farbe verliert an Sättigung (krank und kritisch). */
	readonly pale?: number;
}

export const MOODS = {
	content: {
		clip: "idle",
		eyes: "open",
		mouth: "smile",
		effects: [],
		cue: "hum",
	},
	happy: {
		clip: "bounce",
		eyes: "happy",
		mouth: "grin",
		effects: ["sparkles"],
		cue: "giggle",
	},
	awkward: {
		clip: "idle",
		eyes: "happy",
		mouth: "grin",
		effects: ["sweat"],
		cue: "eheh",
	},
	sad: {
		clip: "droop",
		eyes: "wet",
		mouth: "frown",
		effects: ["tear"],
		cue: "whimper",
	},
	/**
	 * Geknickt nach einem verlorenen Spiel: hält den Kopf hin wie im stolzen Moment, aber
	 * traurig – Streicheln tröstet.
	 */
	downcast: {
		clip: "offer",
		eyes: "wet",
		mouth: "frown",
		effects: ["tear"],
		cue: "whimper",
	},
	/**
	 * Beleidigt: Wer da ist und ein Bedürfnis übergeht, dem dreht Mochipo den Rücken halb zu.
	 * Nie wegen Abwesenheit; das entscheidet die Regie.
	 */
	sulky: {
		clip: "sulk",
		eyes: "closed",
		mouth: "flat",
		effects: [],
		cue: "hmhm",
	},
	tired: {
		clip: "nod",
		eyes: "open",
		mouth: "tiny",
		effects: [],
		breathe: 0.5,
		cue: "yawn",
	},
	asleep: {
		clip: "sleep",
		eyes: "closed",
		mouth: "tiny",
		effects: ["sleep"],
		breathe: 0.35,
		cue: "snore",
		repeat: true,
	},
	/**
	 * Quengelig, trotzig: will nicht baden oder keine Medizin – kneift die
	 * Augen zusammen und dampft.
	 */
	whiny: {
		clip: "huff",
		eyes: "squint",
		mouth: "frown",
		effects: ["steam"],
		cue: "grumble",
	},
	/**
	 * Bettelnd: will naschen oder aufbleiben – große, feuchte Augen statt Trotz.
	 * So unterscheiden Kinder, was Mochipo gerade will.
	 */
	begging: {
		clip: "sway",
		eyes: "wet",
		mouth: "tiny",
		effects: [],
		cue: "whimper",
	},
	/**
	 * Stolz: hält den Kopf hin und strahlt – der Moment, in dem ein Antippen lobt.
	 */
	proud: {
		clip: "offer",
		eyes: "happy",
		mouth: "smile",
		effects: ["sparkles"],
		cue: "eheh",
	},
	sick: {
		clip: "shiver",
		eyes: "spiral",
		mouth: "wavy",
		effects: [],
		pale: 0.3,
		cue: "woozy",
	},
	/** Kritisch: sehr blass, kaum Bewegung, halb zu, Schweißtropfen. */
	critical: {
		clip: "faint",
		eyes: "open",
		mouth: "wavy",
		effects: ["sweat"],
		pale: 0.7,
		cue: "whimper",
	},
	/** Hungrig: sackt etwas zusammen, der Mund geht auf und zu. */
	hungry: {
		clip: "relax",
		eyes: "open",
		mouth: "tiny",
		effects: [],
		breathe: 0.55,
		cue: "hmhm",
	},
} as const satisfies Record<string, Mood>;

export type MoodName = keyof typeof MOODS;
