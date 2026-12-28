/**
 * Spiegelspiel im Bad: reine Planung, damit sich der Ablauf prüfen lässt; Zufall kommt als
 * Funktion herein. Ablauf und Bühne: `MirrorField.tsx`.
 *
 * Eine Runde: Mochipo macht kurz ein Gesicht und schaut dann wieder neutral. Man stellt es
 * nach, Augen und Mund getrennt. Erst kommen Gefühle, die Mochipo auch sonst zeigt
 * (`MOODS`), mit dem Können Grimassen, die zu keinem Gefühl gehören und dem Gesicht davor ähneln. Einmal danebenliegen ist
 * erlaubt. Für Erwachsene (Katalog des Kerns, `mirror`), zahlt auf „verschmust“ ein und
 * ändert das Gewicht nicht.
 */
import { BALANCE } from "../../core/balance";
import type { EyeState, MouthName } from "../../scene/face";
import { MOODS, type MoodName } from "../../scene/moods";
import type { CueName } from "../../scene/sounds";
import { pickAt } from "./pick";
import type { Result, Skill } from "./rounds";

/**
 * Augen und Münder in der Reihenfolge, in der ein Tipp sie wechselt. Spiralaugen und
 * Wellenmund fehlen: So sieht Mochipo krank aus, und das ist kein Spiel.
 */
export const FACE_EYES = [
	"open",
	"happy",
	"closed",
	"wet",
	"squint",
] as const satisfies readonly EyeState[];
export const FACE_MOUTHS = [
	"smile",
	"grin",
	"round",
	"tiny",
	"flat",
	"frown",
] as const satisfies readonly MouthName[];

export interface Face {
	readonly eyes: (typeof FACE_EYES)[number];
	readonly mouth: (typeof FACE_MOUTHS)[number];
}

/** Ein Gesicht zum Nachmachen, mit seinem Laut. */
export interface ShownFace extends Face {
	readonly sound: CueName;
}

/** Damit beginnt man jedes Mal; es wird nie gefragt. */
export const NEUTRAL: Face = { eyes: "open", mouth: "smile" };

export const sameFace = (a: Face, b: Face) =>
	a.eyes === b.eyes && a.mouth === b.mouth;

/** Gefühle, die im Spiel vorkommen; krank und kritisch nie. */
const FEELING_MOODS = [
	"happy",
	"sad",
	"begging",
	"whiny",
	"sulky",
	"proud",
	"hungry",
] as const satisfies readonly MoodName[];

/** Die Gefühle als Gesichter, so wie Mochipo sie auch sonst zeigt. */
export const FEELINGS: readonly ShownFace[] = FEELING_MOODS.map((name) => {
	const { eyes, mouth, cue } = MOODS[name];
	return { eyes, mouth, sound: cue };
});

/** Grimassen: alle übrigen Gesichter. */
export const GRIMACES: readonly ShownFace[] = FACE_EYES.flatMap((eyes) =>
	FACE_MOUTHS.map((mouth) => ({ eyes, mouth, sound: "eheh" as const })),
).filter(
	(face) =>
		!sameFace(face, NEUTRAL) &&
		!FEELINGS.some((feeling) => sameFace(face, feeling)),
);

/** Unterscheiden sich die beiden nur in den Augen oder nur im Mund? */
export const similar = (a: Face, b: Face) =>
	(a.eyes === b.eyes) !== (a.mouth === b.mouth);

/**
 * Die Gesichter einer Runde, keins doppelt: erst Gefühle, am Ende die Grimassen. Eine Grimasse
 * hat Augen oder Mund mit dem Gesicht davor gemeinsam, so verwechselt man sie leichter.
 */
export function planFaces(
	random: () => number,
	skill: Skill,
): readonly ShownFace[] {
	const { faces, grimaces } = BALANCE.mirror;
	const plan: ShownFace[] = [];
	while (plan.length < faces[skill]) {
		const silly = plan.length >= faces[skill] - grimaces[skill];
		const last = plan.at(-1);
		const open = (silly ? GRIMACES : FEELINGS).filter(
			(face) =>
				!plan.includes(face) && (!silly || !last || similar(face, last)),
		);
		const next = pickAt(open, random());
		if (!next) break;
		plan.push(next);
	}
	return plan;
}

/** Der nächste Eintrag nach einem Tipp, am Ende wieder der erste. */
function after<T>(list: readonly T[], current: T): T {
	return list[(list.indexOf(current) + 1) % list.length] ?? current;
}

/** Ein Tipp auf Augen oder Mund wechselt sie. */
export const turned = (face: Face, part: keyof Face): Face =>
	part === "eyes"
		? { ...face, eyes: after(FACE_EYES, face.eyes) }
		: { ...face, mouth: after(FACE_MOUTHS, face.mouth) };

/** Nach diesen Ergebnissen: weiter (`undefined`), gewonnen oder verloren. */
export function mirrorResult(
	hits: readonly boolean[],
	total: number,
): Result | undefined {
	if (hits.filter((hit) => !hit).length > BALANCE.mirror.misses) return "lost";
	return hits.length >= total ? "won" : undefined;
}

/** Wie Mochipo ein erfundenes Gesicht im Spiegel findet: traurig, fröhlich oder albern. */
export function tasteOf(face: Face): "sad" | "glad" | "silly" {
	if (face.eyes === "wet") return "sad";
	const smiles = face.mouth === "smile" || face.mouth === "grin";
	return smiles && (face.eyes === "happy" || face.eyes === "open")
		? "glad"
		: "silly";
}
