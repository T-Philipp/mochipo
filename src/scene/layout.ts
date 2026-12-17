/**
 * Maße der Szene (M2.3), geteilt von der Bühne (WebGL) und dem Dokument (CSS): Beide
 * müssen sich einig sein, wo der Boden liegt und wie groß die Figur ist.
 *
 * Eine Szenen-Einheit ist so breit wie ein Handy im Hochformat: die Breite der Fläche,
 * höchstens aber 9/16 ihrer Höhe (Querformat, Desktop). In CSS heißt sie `--unit`.
 */

/** Boden, auf dem die Figur steht: Anteil der Höhe von oben. */
export const GROUND = 0.62;
/** Breite einer Szenen-Einheit im Verhältnis zur Höhe der Fläche. */
export const FIGURE_PER_HEIGHT = 9 / 16;
/**
 * Anteil der Szenen-Einheit, den das Bild der Figur einnimmt. Vorläufig: Bei voller
 * Breite wäre von der Umgebung nichts zu sehen (docs/design.md, „Größe der Figur“).
 */
export const FIGURE_SCALE = 0.72;

/**
 * Gegenstände (Schale, Ball …) in Blender-Größe wirken neben Mochipo zu klein, besonders
 * neben dem Baby; die Bühne zeigt sie um so viel größer (Platzhalter, 2026-12-17).
 */
export const PROP_SCALE = 1.6;

/**
 * Hintergründe: je einer als Vektorbild unter `backdrops/`. Jeder Ort hat eine Fassung mit
 * Licht und eine ohne (`-dark`, Philipp, 2026-12-17); welcher Ort welche zeigt, steht in
 * `src/ui/game/places.ts`.
 */
export const BACKDROPS = [
	"room",
	"room-dark",
	"kitchen",
	"kitchen-dark",
	"bath",
	"bath-dark",
	"meadow",
	"meadow-dark",
] as const;
export type BackdropName = (typeof BACKDROPS)[number];
