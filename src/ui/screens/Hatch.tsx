import type { ScreenProps } from "../nav";
import { ScreenFrame } from "./ScreenFrame";

/** Schlüpfen mit Namensvergabe. Inhalt in M2.7. */
export function Hatch({ nav }: ScreenProps) {
	return <ScreenFrame id="hatch" nav={nav} />;
}
