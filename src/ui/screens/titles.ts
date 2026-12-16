import { t } from "../../i18n";
import type { Screen } from "../nav";

/** Name jedes Screens, als Funktion: Der Text folgt der aktuellen Sprache. */
export const TITLES: Record<Screen, () => string> = {
	home: () => t("screen.home"),
	status: () => t("screen.status"),
	minigame: () => t("screen.minigame"),
	hatch: () => t("screen.hatch"),
	evolve: () => t("screen.evolve"),
	farewell: () => t("screen.farewell"),
	companions: () => t("screen.companions"),
	settings: () => t("screen.settings"),
};
