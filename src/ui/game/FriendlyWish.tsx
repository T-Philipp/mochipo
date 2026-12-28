/**
 * Mochipos Wünsche, wie bei den Sims: eine freundliche Gedankenblase mit Symbol. Ein Spiel-Wunsch startet per Tipp; einen Handlungs-Wunsch
 * erfüllt man, indem man es tut – ein Tipp auf die Blase lässt sie nur wackeln. Erfüllt:
 * Mochipo freut sich mit Herzen. Regeln in `wishes.ts`.
 */
import { useEffect, useRef, useState } from "preact/hooks";
import { weightBand } from "../../core/weight";
import { t } from "../../i18n";
import { WISH_GRANTED } from "../../scene/reactions";
import { IconHeart, IconMirror } from "../icons";
import type { Game } from "./game";
import { ItemSymbol } from "./ItemSymbol";
import { NoButton } from "./NoButton";
import type { PlaceName } from "./places";
import { useTimers } from "./timers";
import {
	fulfills,
	type MiniGame,
	pickWish,
	ROUND_WISHES,
	WISH_TIMES,
	WISHES,
	type Wish,
	type WishId,
} from "./wishes";

/** So lange nach der Handlung kommt die Freude über den erfüllten Wunsch (ms). */
const GRANTED_AFTER_MS = 900;

export interface Wishes {
	readonly wish: Wish | undefined;
	/** Tipp auf die Blase: Spiel starten (Handlungs-Wünsche erfüllt man durch Tun). */
	accept(): void;
	/** Das ✕: nicht jetzt – ohne Folgen. */
	dismiss(): void;
}

/**
 * Wünscht ab und zu etwas, solange `ready` (wach, gesund, kein Spiel läuft). `games`: die
 * Spiele, die es an diesem Ort gibt, und wie sie starten.
 */
export function useWishes(
	game: Game,
	place: PlaceName,
	ready: boolean,
	games: Partial<Record<MiniGame, () => void>>,
): Wishes {
	const [wish, setWish] = useState<Wish | undefined>(undefined);
	const previous = useRef<WishId | undefined>(undefined);
	const startable = useRef(games);
	startable.current = games;
	/** Mit dem ✕ weggeschickt: Nur der nächste Wunsch kommt wie nach einem abgelaufenen. */
	const [dismissed, setDismissed] = useState(0);
	const justDismissed = useRef(false);

	useEffect(() => {
		if (!ready) {
			setWish(undefined);
			return;
		}
		let timer = window.setTimeout(
			function show() {
				const offered = WISHES.filter(
					(candidate) => !candidate.game || startable.current[candidate.game],
				);
				// Rundlich wünscht sich Mochipo öfter Bewegung, und früher
				const state = game.session.state.value;
				const round = state ? weightBand(state) === "round" : false;
				const again = WISH_TIMES.again * (round ? ROUND_WISHES.againShare : 1);
				const next = pickWish(
					place,
					Math.random(),
					previous.current,
					offered,
					round,
				);
				if (!next) {
					timer = window.setTimeout(show, again);
					return;
				}
				previous.current = next.id;
				setWish(next);
				timer = window.setTimeout(
					() => {
						setWish(undefined);
						timer = window.setTimeout(show, again);
					},
					next.game ? WISH_TIMES.game : WISH_TIMES.act,
				);
			},
			justDismissed.current ? WISH_TIMES.again : WISH_TIMES.first,
		);
		justDismissed.current = false;
		return () => window.clearTimeout(timer);
	}, [ready, place, dismissed]);

	// Erfüllt durch die passende Handlung: Freude mit Herzen. Der Zeitgeber hängt nicht an der
	// Handlung: Eine weitere gleich danach (zweimal streicheln) nimmt die Freude nicht weg
	const timers = useTimers();
	const acted = game.director.acted.value;
	useEffect(() => {
		if (!wish || !acted || !fulfills(wish, acted.act)) return;
		setWish(undefined);
		timers.later(() => game.director.react(WISH_GRANTED), GRANTED_AFTER_MS);
	}, [acted]);

	return {
		wish,
		accept() {
			if (!wish?.game) return;
			const start = startable.current[wish.game];
			setWish(undefined);
			start?.();
		},
		dismiss() {
			setWish(undefined);
			justDismissed.current = true;
			setDismissed((count) => count + 1);
		},
	};
}

/** Die Blase wackelt seitwärts; startet neu, auch wenn sie gerade wackelt. */
function wobble(bubble: HTMLElement) {
	bubble.classList.remove("wish-hint");
	void bubble.offsetWidth;
	bubble.classList.add("wish-hint");
}

const ICONS: Readonly<Record<WishId, () => preact.JSX.Element>> = {
	pet: IconHeart,
	ball: () => <ItemSymbol id="ball" />,
	hide: () => <ItemSymbol id="bush" />,
	blossoms: () => <ItemSymbol id="petal" />,
	bubbles: () => <ItemSymbol id="bubble" />,
	snack: () => <ItemSymbol id="snack" />,
	practice: () => <ItemSymbol id="mat" />,
	recipe: () => <ItemSymbol id="pot" />,
	mirror: IconMirror,
};

/** Die Gedankenblase über Mochipo. */
export function FriendlyWish(props: {
	wish: Wish;
	top: number | undefined;
	onAccept: () => void;
	onDismiss: () => void;
}) {
	const Icon = ICONS[props.wish.id];
	return (
		<>
			<button
				key={props.wish.id}
				type="button"
				class="wish invite"
				style={props.top === undefined ? undefined : `top:${props.top}px`}
				aria-label={t(`home.wishes.${props.wish.id}`)}
				onClick={(event) => {
					if (props.wish.game) props.onAccept();
					else wobble(event.currentTarget);
				}}
			>
				<span class="wish-cloud" aria-hidden="true">
					<Icon />
				</span>
			</button>
			<NoButton
				label={t("home.notNow")}
				top={props.top}
				onPress={props.onDismiss}
			/>
		</>
	);
}
