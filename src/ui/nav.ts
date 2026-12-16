/**
 * Screen-Navigation als Zustandsautomat (M2.1).
 *
 * Die Screens hängen nicht am Browser-Verlauf (Philipp, 2026-12-16): Ein Wechsel ist nur
 * ein neuer Wert im Signal, die Adresse bleibt, und die Zurück-Geste des Geräts hat im
 * Spiel keine Aufgabe. Wer neu lädt, beginnt auf dem Hauptbildschirm.
 *
 * Drei Arten von Screens, als Daten:
 * - `root`: der Hauptbildschirm
 * - `place`: ein Ort, den der Spieler aufsucht und selbst wieder verlässt
 * - `moment`: ein Moment, den das Spiel auslöst und der mit „Weiter“ endet
 *
 * Die Einteilung ist ein Platzhalter und lässt sich hier ändern.
 */
import { type ReadonlySignal, signal } from "@preact/signals";

export const SCREENS = {
	home: "root",
	status: "place",
	minigame: "place",
	companions: "place",
	settings: "place",
	hatch: "moment",
	evolve: "moment",
	farewell: "moment",
} as const satisfies Record<string, "root" | "place" | "moment">;

export type Screen = keyof typeof SCREENS;

export const ROOT: Screen = "home";

export type Nav = {
	/** Der Screen, der gerade zu sehen ist. */
	readonly screen: ReadonlySignal<Screen>;
	/** Öffnet einen Screen. */
	go(screen: Screen): void;
	/** Zurück zum Hauptbildschirm. */
	home(): void;
};

/** Was jeder Screen bekommt. */
export type ScreenProps = { nav: Nav };

export function createNav(start: Screen = ROOT): Nav {
	const screen = signal<Screen>(start);
	const go = (to: Screen) => {
		screen.value = to;
	};
	return { screen, go, home: () => go(ROOT) };
}
