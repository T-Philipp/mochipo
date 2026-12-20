/**
 * Maße der Szene, geteilt von der Bühne (WebGL) und dem Dokument (CSS): Beide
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
 * neben dem Baby; die Bühne zeigt sie um so viel größer (Platzhalter).
 */
export const PROP_SCALE = 1.6;

/**
 * Hintergründe: je einer als Vektorbild unter `backdrops/`. Jeder Ort hat eine Fassung mit
 * Licht und eine ohne (`-dark`); welcher Ort welche zeigt, steht in `src/ui/game/places.ts`.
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

/** Zeigt der Hintergrund den Ort ohne Licht? */
export const isDark = (backdrop: BackdropName) => backdrop.endsWith("-dark");

/**
 * Farbe von Mochipos Schatten je Hintergrund, 0..1: dunkler Ton dessen, worauf es
 * steht – mint auf dem Teppich im Zimmer, warm auf der Matte der Küche, kühl im Bad, grün auf
 * der Wiese, im Dunkeln nachtblau. Platzhalter.
 */
export const GROUND_SHADE: Readonly<
	Record<BackdropName, readonly [number, number, number]>
> = {
	// Im Zimmer steht Mochipo meist auf dem mintgrünen Teppich
	room: [0.16, 0.38, 0.34],
	"room-dark": [0.06, 0.07, 0.17],
	kitchen: [0.47, 0.32, 0.17],
	"kitchen-dark": [0.06, 0.07, 0.17],
	bath: [0.22, 0.36, 0.48],
	"bath-dark": [0.06, 0.07, 0.17],
	meadow: [0.14, 0.34, 0.14],
	"meadow-dark": [0.05, 0.08, 0.12],
};
