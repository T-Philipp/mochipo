/**
 * Beleidigt: Ist Hunger oder Traurigkeit eine Weile zu sehen und der Spieler tut derweil
 * etwas anderes, dreht Mochipo sich weg. Nie wegen Abwesenheit: Wer zurückkommt, fängt neu an,
 * und es zählt nur, was er eben getan hat. Nur zu sehen, ohne Folgen im Kern.
 */
import { isPresent } from "../../core/state";
import type { PetState } from "../../core/types";
import type { MoodName } from "../../scene/moods";

/**
 * So lange muss Hunger oder Traurigkeit zu sehen sein, und so kurz darf das, was der Spieler
 * derweil tat, zurückliegen (ms). War die Stimmung länger als `NEEDY_GAP_MS` nicht zu sehen,
 * fängt es neu an: eine Rückkehr. Platzhalter.
 */
const SULK_AFTER_MS = 60_000;
const SULK_ACT_MS = 120_000;
const NEEDY_GAP_MS = 5 * 60_000;

export interface Sulk {
	/** Die Stimmung, wie sie zu sehen ist: beleidigt statt hungrig oder traurig, wenn es so weit ist. */
	mood(mood: MoodName, state: PetState): MoodName;
	/**
	 * Eine Pflege wurde angenommen. Was Sattheit oder Laune hebt, ist Kümmern und fängt neu an;
	 * alles andere zählt als etwas anderes, das der Spieler derweil tat.
	 */
	acted(before: PetState, after: PetState): void;
}

/**
 * `now`: die Wanduhr (ms). Sie läuft auch, während das Gerät schläft: Eine Rückkehr ist dann
 * alt.
 */
export function createSulk(now: () => number): Sulk {
	/** Seit wann Hunger oder Traurigkeit zu sehen ist. */
	let needySince: number | undefined;
	/** Wann zuletzt, um eine Rückkehr zu erkennen. */
	let needySeen = 0;
	/** Wann der Spieler zuletzt etwas anderes tat. */
	let needyActAt: number | undefined;
	return {
		mood(mood, state) {
			const at = now();
			// Wer nicht da ist (kein Besuch in den letzten Minuten), fängt beim nächsten Mal neu an
			if ((mood !== "hungry" && mood !== "sad") || !isPresent(state)) {
				needySince = undefined;
				needyActAt = undefined;
				return mood;
			}
			if (needySince === undefined || at - needySeen > NEEDY_GAP_MS) {
				needySince = at;
				needyActAt = undefined;
			}
			needySeen = at;
			const ignored =
				needyActAt !== undefined &&
				at - needyActAt <= SULK_ACT_MS &&
				at - needySince >= SULK_AFTER_MS;
			return ignored ? "sulky" : mood;
		},
		acted(before, after) {
			if (needySince === undefined) return;
			const cared =
				after.fullness > before.fullness || after.mood > before.mood;
			if (cared) needySince = undefined;
			else needyActAt = now();
		},
	};
}
