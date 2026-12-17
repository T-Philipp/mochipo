/**
 * Gegenstand in der Szene mit seinem Handgriff (M2.4, `places.ts`).
 *
 * - `feed`: Futter oder Medizin zum Mund ziehen; Mochipo schaut hin und öffnet den Mund
 * - `rub`: mit dem Schwamm über Mochipo rubbeln, es schäumt
 * - `toss`: den Ball zu Mochipo werfen (oder im Zimmer anstoßen)
 * - `press`: antippen (Lampe)
 *
 * Antippen bewirkt bei jedem Handgriff dasselbe wie die Geste: Das Futter fliegt von
 * selbst, der Schwamm rubbelt von selbst. Mit der Tastatur genauso (Enter, Leertaste).
 */
import type { ComponentChildren } from "preact";
import { useEffect, useRef } from "preact/hooks";
import type { Located, ScreenPoint } from "../../scene/stage";
import type { Game } from "./game";
import { ITEMS, type ItemName } from "./places";

/** Unterhalb dieser Strecke in Pixeln ist es ein Tipp, kein Ziehen. */
const TAP_PX = 10;
/** So weit muss man rubbeln, in Körperbreiten. */
const RUB_WIDTHS = 2.4;
/** Alle so viele Pixel Rubbeln entsteht ein Schaumbläschen. */
const FOAM_EVERY_PX = 16;
const FLIGHT_MS = 450;
const AUTO_RUB_MS = 1400;

export interface SceneItemProps {
	readonly name: ItemName;
	readonly game: Game;
	readonly label: string;
	/** Der Handgriff ist getan. */
	readonly onUse: (name: ItemName) => void;
	readonly children: ComponentChildren;
}

interface Drag {
	readonly pointer: number;
	readonly startX: number;
	readonly startY: number;
	/** Mitte des Gegenstands beim Aufsetzen, in Pixeln des Fensters. */
	readonly origin: ScreenPoint;
	moved: number;
	rubbed: number;
	sinceFoam: number;
	lastX: number;
	lastY: number;
}

const inside = (point: ScreenPoint, body: Located["body"]) =>
	point.x >= body.left &&
	point.x <= body.right &&
	point.y >= body.top &&
	point.y <= body.bottom;

/** Ein Schaumbläschen an einer Stelle des Fensters; verschwindet von selbst. */
export function foam(at: ScreenPoint, near: Element) {
	const layer = near.closest(".shell") ?? document.body;
	const bubble = document.createElement("span");
	bubble.className = "foam";
	const size = 10 + Math.random() * 16;
	bubble.style.cssText = `left:${at.x}px;top:${at.y}px;width:${size}px;height:${size}px`;
	layer.append(bubble);
	window.setTimeout(() => bubble.remove(), 1100);
}

export function SceneItem(props: SceneItemProps) {
	const { name, game } = props;
	const item = ITEMS[name];
	const button = useRef<HTMLButtonElement>(null);
	const drag = useRef<Drag | undefined>(undefined);
	/** Ein Handgriff läuft (Flug, Rubbeln): keine zweite Eingabe. */
	const busy = useRef(false);
	const timers = useRef(new Set<number>());

	useEffect(
		() => () => {
			for (const id of timers.current) window.clearTimeout(id);
			game.stage.value?.watch(undefined);
		},
		[],
	);

	function later(action: () => void, milliseconds: number) {
		const id = window.setTimeout(() => {
			timers.current.delete(id);
			action();
		}, milliseconds);
		timers.current.add(id);
	}

	function place(dx: number, dy: number, milliseconds = 0) {
		const element = button.current;
		if (!element) return;
		element.style.transition =
			milliseconds > 0
				? `transform ${milliseconds}ms cubic-bezier(0.3, 0.7, 0.4, 1), opacity 0.3s`
				: "none";
		element.style.transform = `translate(${dx}px, ${dy}px)`;
	}

	/** Zurück an den Platz; nach dem Essen erscheint der Gegenstand neu. */
	function reset(eaten: boolean) {
		const element = button.current;
		if (!element) return;
		if (!eaten) {
			place(0, 0, 350);
			return;
		}
		element.style.opacity = "0";
		later(() => {
			place(0, 0);
			element.style.opacity = "1";
			busy.current = false;
		}, 700);
	}

	function centerOf(): ScreenPoint | undefined {
		const rect = button.current?.getBoundingClientRect();
		if (!rect) return undefined;
		return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
	}

	function done() {
		game.stage.value?.watch(undefined);
		props.onUse(name);
	}

	/** Fliegt zu einem Punkt, dann ist der Handgriff getan. */
	function fly(origin: ScreenPoint, target: ScreenPoint, eaten: boolean) {
		busy.current = true;
		place(target.x - origin.x, target.y - origin.y, FLIGHT_MS);
		if (item.gesture === "feed") game.stage.value?.watch(target);
		later(() => {
			done();
			reset(eaten);
			if (!eaten) busy.current = false;
		}, FLIGHT_MS);
	}

	/** Der Ball im Zimmer: rollt ein Stück, Mochipo schaut ihm nach und hüpft. */
	function roll(origin: ScreenPoint) {
		busy.current = true;
		const stage = game.stage.value;
		const distance = Math.min(140, window.innerWidth * 0.25);
		place(distance, 0, 700);
		stage?.watch({ x: origin.x + distance, y: origin.y });
		later(() => {
			stage?.watch(undefined);
			done();
			place(0, 0, 900);
			later(() => {
				busy.current = false;
			}, 900);
		}, 700);
	}

	/** Rubbeln ohne Finger: der Schwamm fährt im Zickzack über Mochipo. */
	function autoRub(origin: ScreenPoint, located: Located) {
		busy.current = true;
		const element = button.current;
		const { body } = located;
		const started = performance.now();
		let sinceFoam = 0;
		let last: ScreenPoint | undefined;
		const step = (time: number) => {
			const t = Math.min(1, (time - started) / AUTO_RUB_MS);
			const x =
				body.left +
				(body.right - body.left) * (0.5 + 0.25 * Math.sin(t * Math.PI * 6));
			const y = body.top + (body.bottom - body.top) * (0.35 + 0.35 * t);
			place(x - origin.x, y - origin.y);
			if (last) sinceFoam += Math.hypot(x - last.x, y - last.y);
			last = { x, y };
			if (sinceFoam > FOAM_EVERY_PX && element) {
				sinceFoam = 0;
				foam({ x, y }, element);
			}
			if (t < 1) requestAnimationFrame(step);
			else {
				done();
				reset(false);
				busy.current = false;
			}
		};
		requestAnimationFrame(step);
	}

	/** Antippen (Finger oder Tastatur): der Handgriff läuft von selbst. */
	function auto() {
		if (busy.current) return;
		const origin = centerOf();
		const located = game.stage.value?.locate();
		if (!origin) return;
		switch (item.gesture) {
			case "press":
				done();
				return;
			case "feed":
				if (located) fly(origin, located.mouth, true);
				else done();
				return;
			case "toss":
				if (item.care === undefined) roll(origin);
				else if (located)
					fly(
						origin,
						{
							x: (located.body.left + located.body.right) / 2,
							y:
								located.body.top +
								(located.body.bottom - located.body.top) * 0.4,
						},
						false,
					);
				else done();
				return;
			case "rub":
				if (located) autoRub(origin, located);
				else done();
				return;
		}
	}

	function onPointerDown(event: PointerEvent) {
		if (busy.current || drag.current || event.button !== 0) return;
		const element = button.current;
		const origin = centerOf();
		if (!element || !origin) return;
		element.setPointerCapture(event.pointerId);
		drag.current = {
			pointer: event.pointerId,
			startX: event.clientX,
			startY: event.clientY,
			origin,
			moved: 0,
			rubbed: 0,
			sinceFoam: 0,
			lastX: event.clientX,
			lastY: event.clientY,
		};
		game.stage.value?.attend();
	}

	function onPointerMove(event: PointerEvent) {
		const current = drag.current;
		const element = button.current;
		if (!current || event.pointerId !== current.pointer || !element) return;
		const dx = event.clientX - current.startX;
		const dy = event.clientY - current.startY;
		const step = Math.hypot(
			event.clientX - current.lastX,
			event.clientY - current.lastY,
		);
		current.lastX = event.clientX;
		current.lastY = event.clientY;
		current.moved = Math.max(current.moved, Math.hypot(dx, dy));
		if (current.moved < TAP_PX) return;
		place(dx, dy);
		const at = { x: current.origin.x + dx, y: current.origin.y + dy };
		const stage = game.stage.value;
		if (item.gesture === "feed") stage?.watch(at);
		if (item.gesture === "rub") {
			const located = stage?.locate();
			if (!located || !inside(at, located.body)) return;
			current.rubbed += step;
			current.sinceFoam += step;
			if (current.sinceFoam > FOAM_EVERY_PX) {
				current.sinceFoam = 0;
				foam(at, element);
				stage?.attend();
			}
			const width = located.body.right - located.body.left;
			if (current.rubbed >= width * RUB_WIDTHS) {
				drag.current = undefined;
				if (element.hasPointerCapture(current.pointer))
					element.releasePointerCapture(current.pointer);
				done();
				reset(false);
			}
		}
	}

	function onPointerUp(event: PointerEvent) {
		const current = drag.current;
		if (!current || event.pointerId !== current.pointer) return;
		drag.current = undefined;
		if (event.type === "pointercancel") {
			game.stage.value?.watch(undefined);
			reset(false);
			return;
		}
		if (current.moved < TAP_PX) {
			auto();
			return;
		}
		const at = {
			x: current.origin.x + event.clientX - current.startX,
			y: current.origin.y + event.clientY - current.startY,
		};
		const located = game.stage.value?.locate();
		switch (item.gesture) {
			case "feed": {
				const width = located ? located.body.right - located.body.left : 0;
				const near =
					located &&
					Math.hypot(at.x - located.mouth.x, at.y - located.mouth.y) <
						Math.max(48, width * 0.4);
				if (near && located) {
					// Am Mund losgelassen: hinein damit
					busy.current = true;
					place(
						located.mouth.x - current.origin.x,
						located.mouth.y - current.origin.y,
						150,
					);
					later(() => {
						done();
						reset(true);
					}, 150);
				} else {
					game.stage.value?.watch(undefined);
					reset(false);
				}
				return;
			}
			case "toss":
				// Losgelassen ist geworfen: Der Ball landet bei Mochipo
				busy.current = false;
				if (item.care === undefined) {
					place(0, 0);
					roll(current.origin);
				} else if (located)
					fly(
						current.origin,
						{
							x: (located.body.left + located.body.right) / 2,
							y:
								located.body.top +
								(located.body.bottom - located.body.top) * 0.4,
						},
						false,
					);
				return;
			case "rub":
				// Zu wenig gerubbelt: Der Schwamm geht zurück, nichts passiert
				reset(false);
				return;
			case "press":
				reset(false);
				return;
		}
	}

	return (
		<button
			ref={button}
			type="button"
			class="scene-item"
			data-item={name}
			data-gesture={item.gesture}
			style={`--x:${item.x};--y:${item.y}`}
			aria-label={props.label}
			onPointerDown={onPointerDown}
			onPointerMove={onPointerMove}
			onPointerUp={onPointerUp}
			onPointerCancel={onPointerUp}
			onClick={(event) => {
				// Tipps mit dem Finger sind schon behandelt; hier kommt nur die Tastatur an
				if (event.detail === 0) auto();
			}}
		>
			{props.children}
		</button>
	);
}
