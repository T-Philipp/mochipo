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
 * Anteil der Szenen-Einheit, den das Bild der Figur einnimmt: klein genug, dass Mochipo wie
 * ein kleines Wesen in seinem Zimmer wirkt (docs/design.md, „Größe der Figur“). Die Welt der
 * Gegenstände hängt daran: Wer die Zahl ändert, prüft `PROP_SCALE`, `--overhead` in
 * `src/ui/app.css`, Schwerkraft und Tempo in `props.ts`, `egg.ts` und `stage.ts`, die Schwellen
 * in `feel.ts` und das Wandbrett in `src/ui/game/finds.ts` mit.
 */
export const FIGURE_SCALE = 0.56;

/**
 * Gegenstände (Schale, Ball …) in Blender-Größe wirken neben Mochipo zu klein, besonders
 * neben dem Baby; die Bühne zeigt sie um so viel größer (Platzhalter).
 */
export const PROP_SCALE = 1.85;

/**
 * Was darüber hinaus größer sein muss: Hinter den Busch passt auch ein erwachsenes Mochipo,
 * wenn es sich duckt (`FEEL.duck`). Drei nebeneinander überlappen auf dem Handy wie eine Hecke.
 */
export const PROP_EXTRA: Readonly<Record<string, number>> = { bush: 1.35 };

/**
 * Hintergründe: je einer als Vektorbild unter `backdrops/`. Jeder Ort hat eine Fassung mit
 * Licht und eine ohne (`-dark`), die Wiese dazu Morgenrot und Abendrot; welcher Ort welche zeigt, steht in `src/ui/game/places.ts`.
 */
export const BACKDROPS = [
	"room",
	"room-dark",
	"kitchen",
	"kitchen-dark",
	"bath",
	"bath-dark",
	"meadow",
	"meadow-dawn",
	"meadow-dusk",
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
	"meadow-dawn": [0.18, 0.32, 0.17],
	"meadow-dusk": [0.22, 0.27, 0.18],
	"meadow-dark": [0.05, 0.08, 0.12],
};
