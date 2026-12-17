/**
 * Mochipos Wünsche (M2.15 b, Philipp 2026-12-17: „wie bei Sims“): eine freundliche
 * Gedankenblase mit Symbol. Ein Spiel-Wunsch startet per Tipp; einen Handlungs-Wunsch
 * erfüllt man, indem man es tut – ein Tipp auf die Blase lässt sie nur wackeln. Erfüllt:
 * Mochipo freut sich mit Herzen. Regeln in `wishes.ts`.
 */
import { useEffect, useRef, useState } from "preact/hooks";
import { t } from "../../i18n";
import { WISH_GRANTED } from "../../scene/expression";
import { Ball, Blossom, Bubbles, Bush, IconHeart, Snack } from "../icons";
import type { Game } from "./game";
import type { PlaceName } from "./places";
import {
	fulfills,
	pickWish,
	WISH_TIMES,
	WISHES,
	type Wish,
	type Game as WishGame,
	type WishId,
} from "./wishes";

/** So lange nach der Handlung kommt die Freude über den erfüllten Wunsch (ms). */
const GRANTED_AFTER_MS = 900;

export interface Wishes {
	readonly wish: Wish | undefined;
	/** Tipp auf die Blase: Spiel starten (Handlungs-Wünsche erfüllt man durch Tun). */
	accept(): void;
}

/**
 * Wünscht ab und zu etwas, solange `ready` (wach, gesund, kein Spiel läuft). `games`: die
 * Spiele, die es an diesem Ort gibt, und wie sie starten.
 */
export function useWishes(
	game: Game,
	place: PlaceName,
	ready: boolean,
	games: Partial<Record<WishGame, () => void>>,
): Wishes {
	const [wish, setWish] = useState<Wish | undefined>(undefined);
	const previous = useRef<WishId | undefined>(undefined);
	const startable = useRef(games);
	startable.current = games;

	useEffect(() => {
		if (!ready) {
			setWish(undefined);
			return;
		}
		let timer = window.setTimeout(function show() {
			const offered = WISHES.filter(
				(candidate) => !candidate.game || startable.current[candidate.game],
			);
			const next = pickWish(place, Math.random(), previous.current, offered);
			if (!next) {
				timer = window.setTimeout(show, WISH_TIMES.again);
				return;
			}
			previous.current = next.id;
			setWish(next);
			timer = window.setTimeout(
				() => {
					setWish(undefined);
					timer = window.setTimeout(show, WISH_TIMES.again);
				},
				next.game ? WISH_TIMES.game : WISH_TIMES.act,
			);
		}, WISH_TIMES.first);
		return () => window.clearTimeout(timer);
	}, [ready, place]);

	// Erfüllt durch die passende Handlung: Freude mit Herzen
	const acted = game.director.acted.value;
	useEffect(() => {
		if (!wish || !acted || !fulfills(wish, acted.act)) return;
		setWish(undefined);
		const timer = window.setTimeout(
			() => game.director.react(WISH_GRANTED),
			GRANTED_AFTER_MS,
		);
		return () => window.clearTimeout(timer);
	}, [acted]);

	return {
		wish,
		accept() {
			if (!wish?.game) return;
			const start = startable.current[wish.game];
			setWish(undefined);
			start?.();
		},
	};
}

const ICONS: Readonly<Record<WishId, () => preact.JSX.Element>> = {
	pet: IconHeart,
	ball: Ball,
	hide: Bush,
	blossoms: Blossom,
	bubbles: Bubbles,
	snack: Snack,
};

/** Die Gedankenblase über Mochipo. */
export function FriendlyWish(props: {
	wish: Wish;
	top: number | undefined;
	onAccept: () => void;
}) {
	const [wobble, setWobble] = useState(0);
	const Icon = ICONS[props.wish.id];
	return (
		<button
			key={props.wish.id}
			type="button"
			class="wish invite"
			data-wobble={wobble % 2 === 1 || undefined}
			style={props.top === undefined ? undefined : `top:${props.top}px`}
			aria-label={t(`home.wishes.${props.wish.id}`)}
			onClick={() => {
				if (props.wish.game) props.onAccept();
				else setWobble((count) => count + 1);
			}}
		>
			<span class="wish-cloud" aria-hidden="true">
				<Icon />
			</span>
		</button>
	);
}
