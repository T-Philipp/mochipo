import { t } from "../../i18n";
import type { Game } from "./game";
import { PropButton } from "./SceneItem";

/** Ein Häufchen auf der Bühne; antippen macht sauber. Gezeichnet wird es von der Bühne. */
export function PoopButton(props: { game: Game; index: number }) {
	return (
		<PropButton
			game={props.game}
			name={`poop-${props.index}`}
			label={t("home.poop")}
			onPress={() => props.game.director.perform("clean")}
		/>
	);
}
