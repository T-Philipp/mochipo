/**
 * Stimmungen im Ausdrucks-Baukasten (M0.6): Eine Stimmung ist nur eine Kombination
 * aus Haltung, Augen, Mund und Effekt-Elementen. Reine Daten und Funktionen.
 */
import { CLIPS, type ClipName } from "./clips";
import { EFFECTS, type EffectName } from "./effects";
import { EYE_STATES, type EyeState, MOUTHS, type MouthName } from "./face";

export interface Mood {
	readonly clip: ClipName;
	readonly eyes: EyeState;
	readonly mouth: MouthName;
	readonly effects: readonly EffectName[];
	/** Der Mund öffnet und schließt sich mit dem Atem um diesen Betrag. */
	readonly breathe?: number;
	/** So blass, 0..1: Die Farbe verliert an Sättigung (M3.16, krank und kritisch). */
	readonly pale?: number;
}

export const MOODS = {
	content: { clip: "idle", eyes: "open", mouth: "smile", effects: [] },
	happy: {
		clip: "bounce",
		eyes: "happy",
		mouth: "grin",
		effects: ["sparkles"],
	},
	love: { clip: "sway", eyes: "happy", mouth: "smile", effects: ["hearts"] },
	awkward: { clip: "idle", eyes: "happy", mouth: "grin", effects: ["sweat"] },
	relieved: { clip: "relax", eyes: "closed", mouth: "smile", effects: [] },
	// Groß-feucht seit M3.17 (BT): gerührt, traurig, geknickt
	touched: { clip: "idle", eyes: "wet", mouth: "smile", effects: ["tear"] },
	sad: { clip: "droop", eyes: "wet", mouth: "frown", effects: ["tear"] },
	/**
	 * Geknickt nach einem verlorenen Spiel (M3.22, BI): hält den Kopf hin wie im stolzen
	 * Moment, aber traurig – Streicheln tröstet. Feinschliff in M3.16.
	 */
	downcast: { clip: "offer", eyes: "wet", mouth: "frown", effects: ["tear"] },
	/**
	 * Beleidigt (M3.16, BN): Wer da ist und ein Bedürfnis übergeht, dem dreht Mochipo den
	 * Rücken halb zu. Nie wegen Abwesenheit (R3); das entscheidet die Regie.
	 */
	sulky: { clip: "sulk", eyes: "closed", mouth: "flat", effects: [] },
	tired: {
		clip: "nod",
		eyes: "open",
		mouth: "tiny",
		effects: [],
		breathe: 0.5,
	},
	asleep: {
		clip: "sleep",
		eyes: "closed",
		mouth: "tiny",
		effects: ["sleep"],
		breathe: 0.35,
	},
	/**
	 * Quengelig, trotzig (seit M3.17, BT): will nicht baden oder keine Medizin – kneift die
	 * Augen zusammen und dampft.
	 */
	whiny: { clip: "huff", eyes: "squint", mouth: "frown", effects: ["steam"] },
	/**
	 * Bettelnd (M3.17, BT): will naschen oder aufbleiben – große, feuchte Augen statt Trotz.
	 * So unterscheiden Kinder, was Mochipo gerade will.
	 */
	begging: { clip: "sway", eyes: "wet", mouth: "tiny", effects: [] },
	/**
	 * Stolz (M2.4, seit M3.15 c): hält den Kopf hin und strahlt – der Moment, in dem ein
	 * Antippen lobt. Feinschliff in M3.16.
	 */
	proud: {
		clip: "offer",
		eyes: "happy",
		mouth: "smile",
		effects: ["sparkles"],
	},
	sick: {
		clip: "shiver",
		eyes: "spiral",
		mouth: "wavy",
		effects: [],
		pale: 0.3,
	},
	/** Kritisch (M3.16): sehr blass, kaum Bewegung, halb zu, Schweißtropfen. */
	critical: {
		clip: "faint",
		eyes: "open",
		mouth: "wavy",
		effects: ["sweat"],
		pale: 0.7,
	},
	/** Hungrig: sackt etwas zusammen, der Mund geht auf und zu. */
	hungry: {
		clip: "relax",
		eyes: "open",
		mouth: "tiny",
		effects: [],
		breathe: 0.55,
	},
} as const satisfies Record<string, Mood>;

export type MoodName = keyof typeof MOODS;

const pick = <T>(items: readonly T[], random: () => number): T =>
	items[Math.min(items.length - 1, Math.floor(random() * items.length))] as T;

/** Würfelt eine beliebige Kombination aus dem Baukasten. `random` liefert Zahlen in 0..1. */
export function randomMood(random: () => number): Mood {
	const loops = (Object.keys(CLIPS) as ClipName[]).filter(
		(name) => CLIPS[name].loop,
	);
	const effects = Object.keys(EFFECTS) as EffectName[];
	return {
		clip: pick(loops, random),
		eyes: pick(EYE_STATES, random),
		mouth: pick(Object.keys(MOUTHS) as MouthName[], random),
		effects: random() < 0.25 ? [] : [pick(effects, random)],
	};
}
