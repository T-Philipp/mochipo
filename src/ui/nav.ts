/**
 * Screen-Navigation als Zustandsautomat.
 *
 * Die Screens hängen nicht am Browser-Verlauf: Ein Wechsel ist nur ein neuer Wert im Signal,
 * die Adresse bleibt, und die Zurück-Geste des Geräts hat im Spiel keine Aufgabe. Wer neu
 * lädt, beginnt auf dem Hauptbildschirm.
 *
 * Der Hauptbildschirm (`ROOT`) liegt immer unter allem. Jeder andere Screen ist ein Ort, den
 * der Spieler aufsucht und selbst wieder verlässt, mit einer Darstellung (`look`) als Daten:
 * - `overlay`: eine Karte über dem Hauptbildschirm, der dahinter sichtbar bleibt
 * - `popover`: eine schmale Karte unter ihrem Knopf; der Hauptbildschirm bleibt bedienbar,
 *   Mochipo lässt sich weiter anfassen (Status)
 *
 * Momente (Schlüpfen, Entwicklung, Abschied) sind keine Screens, sie spielen in der Szene.
 */
import { type ReadonlySignal, signal } from "@preact/signals";
import type { Game } from "./game/game";

export const SCREENS = {
	status: { look: "popover" },
	companions: { look: "overlay" },
	settings: { look: "overlay" },
} as const satisfies Record<string, { look: "overlay" | "popover" }>;

/** Der Hauptbildschirm. */
export const ROOT = "home";

export type Screen = typeof ROOT | keyof typeof SCREENS;

export type Nav = {
	/** Der Screen, der gerade zu sehen ist. */
	readonly screen: ReadonlySignal<Screen>;
	/** Öffnet einen Screen. */
	go(screen: Screen): void;
	/** Zurück zum Hauptbildschirm. */
	home(): void;
};

/** Was jeder Screen bekommt: die Navigation und das laufende Spiel. */
export type ScreenProps = { nav: Nav; game: Game };

export function createNav(): Nav {
	const screen = signal<Screen>(ROOT);
	const go = (to: Screen) => {
		screen.value = to;
	};
	return { screen, go, home: () => go(ROOT) };
}
