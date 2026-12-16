import type { ScreenProps } from "../nav";
import { ScreenFrame } from "./ScreenFrame";

/** Bisherige Gefährten: Liste und Galerie. Inhalt in M2.7. */
export function Companions({ nav }: ScreenProps) {
	return <ScreenFrame id="companions" nav={nav} />;
}
