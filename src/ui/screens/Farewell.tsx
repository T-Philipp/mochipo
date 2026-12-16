import type { ScreenProps } from "../nav";
import { ScreenFrame } from "./ScreenFrame";

/** Abschied mit Erinnerungskarte und neuem Ei. Inhalt in M2.7. */
export function Farewell({ nav }: ScreenProps) {
	return <ScreenFrame id="farewell" nav={nav} />;
}
