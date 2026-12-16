import type { ScreenProps } from "../nav";
import { ScreenFrame } from "./ScreenFrame";

/** Entwicklungsmoment mit dem Namen der neuen Form. Inhalt in M2.7. */
export function Evolve({ nav }: ScreenProps) {
	return <ScreenFrame id="evolve" nav={nav} />;
}
