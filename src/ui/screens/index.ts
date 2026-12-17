import type { ComponentType } from "preact";
import type { Game } from "../game/game";
import type { Screen, ScreenProps } from "../nav";
import { Companions } from "./Companions";
import { Evolve } from "./Evolve";
import { Farewell } from "./Farewell";
import { Hatch } from "./Hatch";
import { Minigame } from "./Minigame";
import { Settings } from "./Settings";
import { Status } from "./Status";

/**
 * Zu jedem Screen des Zustandsautomaten (`nav.ts`) die Ansicht. Fehlt eine, meldet es die
 * Typprüfung. Der Hauptbildschirm (`Home.tsx`) steht nicht hier: Er braucht das Spiel und
 * wird von der App selbst gezeigt. Jeder Screen bekommt das laufende Spiel; wer es nicht
 * braucht, lässt es weg.
 */
export const VIEWS: Record<
	Exclude<Screen, "home">,
	ComponentType<ScreenProps & { game: Game }>
> = {
	status: Status,
	minigame: Minigame,
	hatch: Hatch,
	evolve: Evolve,
	farewell: Farewell,
	companions: Companions,
	settings: Settings,
};
