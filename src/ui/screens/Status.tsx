import type { ScreenProps } from "../nav";
import { ScreenFrame } from "./ScreenFrame";

/** Status: Sattheit, Laune, Alter, Gewicht, Erziehung, Stufe. Inhalt in M2.5. */
export function Status({ nav }: ScreenProps) {
	return <ScreenFrame id="status" nav={nav} />;
}
