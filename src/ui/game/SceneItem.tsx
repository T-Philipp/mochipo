/**
 * Gegenstand in der Szene mit seinem Handgriff (M2.4, `places.ts`).
 *
 * Seit 2026-12-17 zeichnet die Bühne die Gegenstände mit Schwerkraft, Schwung und Schatten
 * (`src/scene/props.ts`). Dieser Knopf liegt unsichtbar darüber, wandert mit und nimmt
 * Finger, Tastatur und Vorlesehilfe an; fehlt das Bild, zeigt er sein Ersatzbild.
 *
 * - `feed`: Futter oder Medizin zum Mund ziehen; Mochipo schaut hin und öffnet den Mund.
 *   Woanders losgelassen, fällt es herunter
 * - `rub`: mit dem Schwamm über Mochipo rubbeln, es schäumt
 * - `toss`: werfen – mit dem Schwung des Fingers. Trifft der Ball Mochipo, meldet die Bühne
 *   das (`Game.propHit`)
 * - `press`: antippen (Lampe, Blütenbaum); die Bühne zeichnet sie, sie lassen sich nicht ziehen
 *
 * Antippen bewirkt bei jedem Handgriff dasselbe wie die Geste: Das Futter fliegt im Bogen
 * zum Mund, der Ball zu Mochipo, der Schwamm rubbelt von selbst. Mit der Tastatur genauso.
 */
import type { ComponentChildren } from "preact";
import { useEffect, useRef } from "preact/hooks";
import type { Located, ScreenPoint, Stage } from "../../scene/stage";
import type { Game } from "./game";
import { ITEMS, type Item, type ItemName } from "./places";

/** Unterhalb dieser Strecke in Pixeln ist es ein Tipp, kein Ziehen. */
const TAP_PX = 10;
/** So weit muss man rubbeln, in Körperbreiten. */
const RUB_WIDTHS = 2.4;
/** Alle so viele Pixel Rubbeln entsteht ein Schaumbläschen. */
const FOAM_EVERY_PX = 16;
/** Flugzeit beim Antippen (Sekunden, Platzhalter). */
const FEED_FLIGHT = 0.55;
const TOSS_FLIGHT = 0.5;
const AUTO_RUB_MS = 1400;
/** So lange, bis gegessenes Futter wieder dasteht (`PHYSICS` in `props.ts`). */
const REFILL_MS = 900;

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

const middleOf = (body: Located["body"]): ScreenPoint => ({
	x: (body.left + body.right) / 2,
	y: body.top + (body.bottom - body.top) * 0.45,
});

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

/** Knopf über einem Gegenstand der Bühne: bindet sich an ihn, solange er da ist. */
export function useBoundProp(
	game: Game,
	name: string,
	button: { current: HTMLButtonElement | null },
) {
	const stage = game.stage.value;
	useEffect(() => {
		if (!stage || !button.current || !name) return;
		stage.bindProp(name, button.current);
		return () => stage.bindProp(name, undefined);
	}, [stage, name]);
}

export function SceneItem(props: SceneItemProps) {
	const { name, game } = props;
	const item: Item = ITEMS[name];
	const button = useRef<HTMLButtonElement>(null);
	const drag = useRef<Drag | undefined>(undefined);
	/** Ein Handgriff läuft (Flug, Essen, Rubbeln): keine zweite Eingabe. */
	const busy = useRef(false);
	const timers = useRef(new Set<number>());
	const onStage = item.prop !== undefined;
	useBoundProp(game, onStage ? name : "", button);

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

	function done() {
		props.onUse(name);
	}

	/** Futter am Mund: hinein damit, Nachschub kommt von selbst. */
	function eat(stage: Stage, mouth: ScreenPoint) {
		busy.current = true;
		stage.consumeProp(name, mouth);
		stage.watch(undefined);
		done();
		later(() => {
			busy.current = false;
		}, REFILL_MS);
	}

	/** Rubbeln ohne Finger: Der Schwamm fährt im Zickzack über Mochipo und fällt dann herunter. */
	function autoRub(stage: Stage, located: Located) {
		busy.current = true;
		const element = button.current;
		const { body } = located;
		const started = performance.now();
		let sinceFoam = 0;
		let last: ScreenPoint | undefined;
		const step = (time: number) => {
			const t = Math.min(1, (time - started) / AUTO_RUB_MS);
			const at = {
				x:
					body.left +
					(body.right - body.left) * (0.5 + 0.25 * Math.sin(t * Math.PI * 6)),
				y: body.top + (body.bottom - body.top) * (0.35 + 0.35 * t),
			};
			stage.holdProp(name, at);
			if (last) sinceFoam += Math.hypot(at.x - last.x, at.y - last.y);
			last = at;
			if (sinceFoam > FOAM_EVERY_PX && element) {
				sinceFoam = 0;
				foam(at, element);
			}
			if (t < 1) requestAnimationFrame(step);
			else {
				stage.holdProp(name, undefined);
				done();
				busy.current = false;
			}
		};
		requestAnimationFrame(step);
	}

	/** Antippen (Finger oder Tastatur): Der Handgriff läuft von selbst. */
	function auto() {
		if (busy.current) return;
		const stage = game.stage.value;
		const located = stage?.locate();
		if (item.gesture === "press" || !stage || !located) {
			done();
			return;
		}
		switch (item.gesture) {
			case "feed": {
				// Im Bogen zum Mund; Mochipo sieht es kommen und macht den Mund auf
				busy.current = true;
				stage.launchProp(name, located.mouth, FEED_FLIGHT);
				stage.watch(located.mouth);
				later(() => eat(stage, located.mouth), FEED_FLIGHT * 1000);
				return;
			}
			case "toss": {
				if (item.care === undefined) {
					// Der Ball im Zimmer: ein Stups in Richtung Mochipo
					const at = stage.propAt(name);
					const middle = middleOf(located.body);
					stage.nudgeProp(name, at && at.x > middle.x ? -1 : 1);
					return;
				}
				// Der Wurf trifft Mochipo; was dann passiert, meldet die Bühne
				stage.launchProp(name, middleOf(located.body), TOSS_FLIGHT);
				return;
			}
			case "rub":
				autoRub(stage, located);
				return;
		}
	}

	function pointOf(event: PointerEvent): ScreenPoint {
		return { x: event.clientX, y: event.clientY };
	}

	function onPointerDown(event: PointerEvent) {
		if (busy.current || drag.current || event.button !== 0) return;
		const element = button.current;
		if (!element) return;
		element.setPointerCapture(event.pointerId);
		drag.current = {
			pointer: event.pointerId,
			startX: event.clientX,
			startY: event.clientY,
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
		const stage = game.stage.value;
		if (!current || event.pointerId !== current.pointer || !element || !stage)
			return;
		const step = Math.hypot(
			event.clientX - current.lastX,
			event.clientY - current.lastY,
		);
		current.lastX = event.clientX;
		current.lastY = event.clientY;
		current.moved = Math.max(
			current.moved,
			Math.hypot(
				event.clientX - current.startX,
				event.clientY - current.startY,
			),
		);
		if (current.moved < TAP_PX || item.gesture === "press") return;
		const at = pointOf(event);
		if (onStage) stage.holdProp(name, at);
		if (item.gesture === "feed") stage.watch(at);
		if (item.gesture !== "rub") return;
		const located = stage.locate();
		if (!located || !inside(at, located.body)) return;
		current.rubbed += step;
		current.sinceFoam += step;
		if (current.sinceFoam > FOAM_EVERY_PX) {
			current.sinceFoam = 0;
			foam(at, element);
			stage.attend();
		}
		const width = located.body.right - located.body.left;
		if (current.rubbed >= width * RUB_WIDTHS) {
			// Genug gerubbelt: Der Schwamm fällt aus der Hand, Mochipo ist sauber
			drag.current = undefined;
			if (element.hasPointerCapture(current.pointer))
				element.releasePointerCapture(current.pointer);
			stage.holdProp(name, undefined);
			done();
		}
	}

	function onPointerUp(event: PointerEvent) {
		const current = drag.current;
		if (!current || event.pointerId !== current.pointer) return;
		drag.current = undefined;
		const stage = game.stage.value;
		if (event.type === "pointerup" && current.moved < TAP_PX) {
			auto();
			return;
		}
		if (!stage) return;
		stage.watch(undefined);
		if (item.gesture === "feed" && event.type === "pointerup") {
			const located = stage.locate();
			const at = stage.propAt(name);
			if (located && at) {
				const width = located.body.right - located.body.left;
				const near =
					Math.hypot(at.x - located.mouth.x, at.y - located.mouth.y) <
					Math.max(48, width * 0.4);
				if (near) {
					eat(stage, located.mouth);
					return;
				}
			}
		}
		// Losgelassen: Es fällt, fliegt oder rollt mit dem Schwung des Fingers weiter
		if (onStage) stage.holdProp(name, undefined);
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
