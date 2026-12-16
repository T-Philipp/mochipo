import type { ComponentType } from "preact";
import type { Screen, ScreenProps } from "../nav";
import { Companions } from "./Companions";
import { Evolve } from "./Evolve";
import { Farewell } from "./Farewell";
import { Hatch } from "./Hatch";
import { Home } from "./Home";
import { Minigame } from "./Minigame";
import { Settings } from "./Settings";
import { Status } from "./Status";

/** Zu jedem Screen des Zustandsautomaten (`nav.ts`) die Ansicht. Fehlt eine, meldet es die Typprüfung. */
export const VIEWS: Record<Screen, ComponentType<ScreenProps>> = {
	home: Home,
	status: Status,
	minigame: Minigame,
	hatch: Hatch,
	evolve: Evolve,
	farewell: Farewell,
	companions: Companions,
	settings: Settings,
};
