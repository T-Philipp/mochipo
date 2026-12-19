/**
 * Quengelblase (M2.4, seit M3.15 nach BA und BD): Mochipo will etwas, das gerade nicht gut
 * ist. Die Blase ist zackig und zittert – klar anders als ein freundlicher Wunsch. Ein Tipp
 * auf die Blase heißt Ja, also Nachgeben; das ✕ daneben heißt Nein.
 *
 * Was die Blase zeigt, ist das, was Mochipo lieber möchte (Philipp, 2026-12-18, BE2): den
 * Kuchen beim Naschen, sonst den Ball – lieber spielen statt schlafen, baden oder Medizin.
 */
import type { WhineWish } from "../../core/types";
import { t } from "../../i18n";
import { ItemSymbol } from "./ItemSymbol";
import { NoButton } from "./NoButton";

export interface WishProps {
	readonly wants: WhineWish;
	/** Tipp auf die Blase: nachgeben. */
	readonly onGiveIn: () => void;
	/** Das ✕: Nein sagen. */
	readonly onNo: () => void;
	/** Position über Mochipo, in Pixeln des Fensters; ohne Angabe eine feste Höhe. */
	readonly top: number | undefined;
}

/** Die Blase wackelt seitwärts; startet neu, auch wenn sie gerade wackelt. */
export function wobble(bubble: HTMLElement) {
	bubble.classList.remove("wish-hint");
	void bubble.offsetWidth;
	bubble.classList.add("wish-hint");
}

/** Zackiger Rand der Quengelblase: eine Ellipse mit Zacken, im Maß der Blase (92 × 76). */
const EDGE = (() => {
	const spikes = 14;
	const points: string[] = [];
	for (let i = 0; i < spikes * 2; i++) {
		const angle = (Math.PI * i) / spikes;
		const reach = i % 2 === 0 ? 1 : 0.84;
		const x = 46 + Math.cos(angle) * 44 * reach;
		const y = 38 + Math.sin(angle) * 36 * reach;
		points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
	}
	return points.join(" ");
})();

export function Wish(props: WishProps) {
	return (
		<>
			<button
				type="button"
				class="wish whiny"
				style={props.top === undefined ? undefined : `top:${props.top}px`}
				aria-label={t(`home.whine.${props.wants}`)}
				onClick={props.onGiveIn}
			>
				<span class="wish-cloud whiny-cloud" aria-hidden="true">
					<svg class="whiny-edge" viewBox="0 0 92 76" aria-hidden="true">
						<polygon points={EDGE} />
					</svg>
					<ItemSymbol id={props.wants === "snack" ? "snack" : "ball"} />
				</span>
			</button>
			<NoButton label={t("home.no")} top={props.top} onPress={props.onNo} />
		</>
	);
}
