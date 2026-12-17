/**
 * Gedankenblase beim Quengeln (M2.4, Philipp, 2026-12-17, I1): Mochipo wünscht sich etwas.
 * Die Blase wegwischen heißt „Nein“ – das ist Schimpfen. Ein Tipp lässt sie nur wackeln
 * und zeigt, wie es geht; mit der Tastatur (Enter, Leertaste) ist es das „Nein“.
 */
import { useRef } from "preact/hooks";
import { Ball, Snack } from "../icons";

/** So weit muss man wischen, in Pixeln. */
const SWIPE_PX = 56;
const AWAY_MS = 320;

export interface WishProps {
	/** Was sich Mochipo wünscht; nur zur Abwechslung, ohne Wirkung. */
	readonly wants: "snack" | "ball";
	readonly label: string;
	/** Weggewischt: Nein gesagt. */
	readonly onRefuse: () => void;
	/** Position über Mochipo, in Pixeln des Fensters; ohne Angabe eine feste Höhe. */
	readonly top: number | undefined;
}

/** Die Blase wackelt seitwärts und zeigt, wie es geht; startet neu, auch wenn sie gerade wackelt. */
export function wobble(bubble: HTMLElement) {
	bubble.classList.remove("wish-hint");
	void bubble.offsetWidth;
	bubble.classList.add("wish-hint");
}

export function Wish(props: WishProps) {
	const element = useRef<HTMLButtonElement>(null);
	const drag = useRef<{ pointer: number; x: number; dx: number }>(undefined);
	const gone = useRef(false);

	function move(dx: number, milliseconds = 0) {
		const bubble = element.current;
		if (!bubble) return;
		bubble.style.transition =
			milliseconds > 0
				? `transform ${milliseconds}ms ease-out, opacity ${milliseconds}ms`
				: "none";
		bubble.style.transform = `translateX(calc(-50% + ${dx}px)) rotate(${dx / 12}deg)`;
	}

	function away(direction: number) {
		const bubble = element.current;
		if (!bubble || gone.current) return;
		gone.current = true;
		move(direction * window.innerWidth * 0.6, AWAY_MS);
		bubble.style.opacity = "0";
		window.setTimeout(props.onRefuse, AWAY_MS);
	}

	return (
		<button
			ref={element}
			type="button"
			class="wish"
			style={props.top === undefined ? undefined : `top:${props.top}px`}
			aria-label={props.label}
			onPointerDown={(event) => {
				if (drag.current || gone.current) return;
				element.current?.setPointerCapture(event.pointerId);
				drag.current = { pointer: event.pointerId, x: event.clientX, dx: 0 };
			}}
			onPointerMove={(event) => {
				const current = drag.current;
				if (!current || current.pointer !== event.pointerId) return;
				current.dx = event.clientX - current.x;
				move(current.dx);
			}}
			onPointerUp={(event) => {
				const current = drag.current;
				if (!current || current.pointer !== event.pointerId) return;
				drag.current = undefined;
				if (Math.abs(current.dx) >= SWIPE_PX) away(Math.sign(current.dx));
				else {
					move(0, 200);
					if (Math.abs(current.dx) < 8 && element.current)
						wobble(element.current);
				}
			}}
			onPointerCancel={() => {
				drag.current = undefined;
				move(0, 200);
			}}
			onClick={(event) => {
				// Nur die Tastatur: Ein Tipp mit dem Finger erklärt nur
				if (event.detail === 0) away(1);
			}}
		>
			<span class="wish-cloud" aria-hidden="true">
				{props.wants === "snack" ? <Snack /> : <Ball />}
			</span>
		</button>
	);
}
