/**
 * Aussehen je Form (M2.3, seit M3.12 mit eigener Figur je Form): welche Figur, welche
 * Fassung des Blättchens, wie verblasst. Reine Daten und Funktionen.
 *
 * Fortschritt soll erkennbar sein (Philipp, 2026-12-16): Größe, Silhouette, Merkmale und
 * das Blättchen stecken in den Figuren aus Blender (`blender/formen.py`). Hier wird nur
 * noch gewählt.
 */
import { FIGURES } from "./figure";

export interface Look {
	/** Ordner der Figur unter `public/figuren/`. */
	readonly figure: string;
	/** Drehung des Farbtons in Grad, 0 = wie gerendert. Für Skins. */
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
 * Risse des Eis (seit M2.7): ab diesem Fortschritt der Stufe die nächste Fassung der
 * Ebene `cracks` (`blender/durchstich.py`, Stufen 1 bis 3). Platzhalter.
 */
export const EGG_CRACKS = [0.25, 0.5, 0.75] as const;

/** Fassung der Risse zum Fortschritt des Eis, 0 bis 1: `none` oder `1` bis `3`. */
export function cracksFor(progress: number): string {
	const stage = EGG_CRACKS.filter((from) => progress >= from).length;
	return stage === 0 ? "none" : String(stage);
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

/** Die Figur, wie sie gerendert wurde. */
export const plainLook = (figure: string): Look => ({
	figure,
	hue: 0,
	saturation: 1,
	scale: 1,
	choices: {},
});

/** Anteile von Rot, Grün und Blau an der Helligkeit, wie in den Farbfiltern von SVG und CSS. */
const LUMA = [0.213, 0.715, 0.072] as const;

/**
 * Farbmatrix für eine Drehung des Farbtons und eine Sättigung, zeilenweise (3 × 3) –
 * dieselbe Rechnung wie `hue-rotate()` und `saturate()` in CSS. Grau bleibt Grau, die
 * Helligkeit bleibt erhalten. Sie wirkt auch auf Farben mit vormultipliziertem Alpha,
 * weil sie linear ist.
 */
export function tintMatrix(hue: number, saturation: number): number[] {
	const angle = (hue * Math.PI) / 180;
	const cos = Math.cos(angle) * saturation;
	const sin = Math.sin(angle) * saturation;
	const [r, g, b] = LUMA;
	return [
		r + cos * (1 - r) + sin * -r,
		g + cos * -g + sin * -g,
		b + cos * -b + sin * (1 - b),
		r + cos * -r + sin * 0.143,
		g + cos * (1 - g) + sin * 0.14,
		b + cos * -b + sin * -0.283,
		r + cos * -r + sin * -(1 - r),
		g + cos * -g + sin * g,
		b + cos * (1 - b) + sin * b,
	];
}

/** Wendet eine Farbmatrix auf eine Farbe an (0..255), begrenzt auf den gültigen Bereich. */
export function tintColor(
	matrix: readonly number[],
	color: readonly [number, number, number],
): [number, number, number] {
	const row = (i: number) =>
		Math.min(
			255,
			Math.max(
				0,
				(matrix[i] ?? 0) * color[0] +
					(matrix[i + 1] ?? 0) * color[1] +
					(matrix[i + 2] ?? 0) * color[2],
			),
		);
	return [row(0), row(3), row(6)];
}
