/**
 * Screen-Navigation als Zustandsautomat (M2.1).
 *
 * Die Screens hängen nicht am Browser-Verlauf (Philipp, 2026-12-16): Ein Wechsel ist nur
 * ein neuer Wert im Signal, die Adresse bleibt, und die Zurück-Geste des Geräts hat im
 * Spiel keine Aufgabe. Wer neu lädt, beginnt auf dem Hauptbildschirm.
 *
 * Jeder Screen hat eine Art (`kind`) und eine Darstellung (`look`), beides als Daten.
 *
 * Art:
 * - `root`: der Hauptbildschirm
 * - `place`: ein Ort, den der Spieler aufsucht und selbst wieder verlässt
 * - `moment`: ein Moment, den das Spiel auslöst und der mit „Weiter“ endet
 *
 * Darstellung (Philipp, 2026-12-16: kein Hochformat-Kasten für das Minispiel):
 * - `full`: füllt die ganze Fläche, auf dem Desktop wie auf dem Handy
 * - `overlay`: eine Karte über dem Hauptbildschirm, der dahinter sichtbar bleibt
 * - `popover`: eine schmale Karte unter ihrem Knopf; der Hauptbildschirm bleibt bedienbar,
 *   Mochipo lässt sich weiter anfassen (Status, entschieden am 2026-12-17)
 *
 * Die Einteilung ist ein Platzhalter und lässt sich hier ändern.
 */
import { type ReadonlySignal, signal } from "@preact/signals";

export type ScreenInfo = {
	kind: "root" | "place" | "moment";
	look: "full" | "overlay" | "popover";
};

export const SCREENS = {
	home: { kind: "root", look: "full" },
	status: { kind: "place", look: "popover" },
	minigame: { kind: "place", look: "full" },
	companions: { kind: "place", look: "overlay" },
	settings: { kind: "place", look: "overlay" },
	hatch: { kind: "moment", look: "full" },
	evolve: { kind: "moment", look: "full" },
	farewell: { kind: "moment", look: "full" },
} as const satisfies Record<string, ScreenInfo>;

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
