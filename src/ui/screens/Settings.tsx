import type { ScreenProps } from "../nav";
import { ScreenFrame } from "./ScreenFrame";

/** Einstellungen: Ton, Info-Seite, Urlaubs-Modus (M2.10), Export und Import (M2.13). */
export function Settings({ nav }: ScreenProps) {
	return <ScreenFrame id="settings" nav={nav} />;
}
