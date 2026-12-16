import type { ScreenProps } from "../nav";
import { ScreenFrame } from "./ScreenFrame";

/** Minispiel „Blüten fangen“. Inhalt in M2.6. */
export function Minigame({ nav }: ScreenProps) {
	return <ScreenFrame id="minigame" nav={nav} />;
}
