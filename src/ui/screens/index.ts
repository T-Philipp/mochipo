import type { ComponentType } from "preact";
import type { ROOT, Screen, ScreenProps } from "../nav";
import { Companions } from "./Companions";
import { Settings } from "./Settings";
import { Status } from "./Status";

/**
 * Zu jedem Screen des Zustandsautomaten (`nav.ts`) die Ansicht. Fehlt eine, meldet es die
 * Typprüfung. Der Hauptbildschirm (`Home.tsx`) steht nicht hier: Die App zeigt ihn selbst,
 * immer unter dem offenen Screen. Jeder Screen bekommt das laufende Spiel; wer es nicht
 * braucht, lässt es weg.
 */
export const VIEWS: Record<
	Exclude<Screen, typeof ROOT>,
	ComponentType<ScreenProps>
> = {
	status: Status,
	companions: Companions,
	settings: Settings,
};
