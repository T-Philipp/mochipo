/**
 * Aussehen je Form: welche Figur, welche Fassung des Blättchens, wie verblasst. Reine Daten
 * und Funktionen.
 *
 * Fortschritt soll erkennbar sein: Größe, Silhouette, Merkmale und das Blättchen stecken in
 * den Figuren aus Blender (`blender/formen.py`). Hier wird nur gewählt.
 */
import { FIGURES, NONE } from "./figure";

export interface Look {
	/** Ordner der Figur unter `public/figuren/`. */
	readonly figure: string;
	/** Drehung des Farbtons in Grad, 0 = wie gerendert. */
	readonly hue: number;
	/** Sättigung, 1 = wie gerendert. */
	readonly saturation: number;
	/** Größe, 1 = wie gerendert. Die Größe je Stufe steckt in den Figuren. */
	readonly scale: number;
	/** Gewählte Fassung je Auswahl-Ebene, etwa `{ sprout: "bloom" }`; ohne Angabe die erste. */
	readonly choices: Readonly<Record<string, string>>;
}

/** Figur für eine Form, die (noch) keine eigene hat. */
const FALLBACK_FIGURE = "adult-balanced";
/**
 * Risse des Eis: ab diesem Fortschritt der Stufe die nächste Fassung der Ebene `cracks`
 * (`blender/figuren.py`, Stufen 1 bis 3). Platzhalter.
 */
const EGG_CRACKS = [0.25, 0.5, 0.75] as const;

/** Fassung der Risse zum Fortschritt des Eis, 0 bis 1: `none` oder `1` bis `3`. */
export function cracksFor(progress: number): string {
	const stage = EGG_CRACKS.filter((from) => progress >= from).length;
	return stage === 0 ? NONE : String(stage);
}
/** Senioren verblassen. */
const FADED_STAGES: readonly string[] = ["senior"];
const FADED = 0.6;

/** Das Blättchen: Senioren tragen die Pusteblume, die Reifeform die Blüte, sonst die erste Fassung. */
function sproutFor(
	stage: string,
	growths: readonly string[],
): Readonly<Record<string, string>> {
	if (stage === "egg") return {};
	if (FADED_STAGES.includes(stage)) return { sprout: "seed" };
	if (growths.includes("bloom")) return { sprout: "bloom" };
	return {};
}

/** Die Figur, wie sie gerendert wurde. */
const plainLook = (figure: string): Look => ({
	figure,
	hue: 0,
	saturation: 1,
	scale: 1,
	choices: {},
});

/**
 * Aussehen für eine Form in einer Stufe, mit den erreichten Reifungen. Eine Form ohne
 * eigene Figur zeigt die ausgeglichene. `progress`: Fortschritt der Stufe, 0 bis 1 – beim
 * Ei bestimmt er die Risse.
 */
export function lookFor(
	form: string,
	stage: string,
	growths: readonly string[] = [],
	progress = 0,
): Look {
	if (stage === "egg")
		return { ...plainLook("egg"), choices: { cracks: cracksFor(progress) } };
	return {
		figure: (FIGURES as readonly string[]).includes(form)
			? form
			: FALLBACK_FIGURE,
		hue: 0,
		saturation: FADED_STAGES.includes(stage) ? FADED : 1,
		scale: 1,
		choices: sproutFor(stage, growths),
	};
}
