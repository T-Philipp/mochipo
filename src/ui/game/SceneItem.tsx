/**
 * Gegenstand mit Handgriff: zum Mund ziehen, rubbeln, werfen, antippen; Antippen und Tastatur
 * tun dasselbe wie die Geste. Die Bühne zeichnet und bewegt den Gegenstand (`props.ts`), der
 * Knopf liegt unsichtbar darüber und wandert mit. Dazu `PropButton`: derselbe unsichtbare Knopf
 * über Dingen der Spiele und Ereignisse.
 */
import { useEffect, useRef } from "preact/hooks";
import {
	type Reaction,
	ROUSED,
	SOAPED,
	SPOTLESS,
	UNWILLING,
} from "../../scene/reactions";
import type { Located, ScreenPoint, Stage } from "../../scene/stage";
import {
	type Bathing,
	bathingOf,
	FOAM_EVERY_PX,
	NO_SCRUB,
	scrub,
	scrubbedShare,
	willBalk,
} from "./bath";
import type { Game } from "./game";
import { ITEMS, type Item, type ItemName } from "./places";
import { useTimers } from "./timers";

/** Unterhalb dieser Strecke in Pixeln ist es ein Tipp, kein Ziehen. */
export const TAP_PX = 10;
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
	/** Hier wartet heute noch etwas: ein Funkeln über dem Gegenstand. */
	readonly sparkle?: boolean;
	/** Der Handgriff geht gerade nicht: ein Zeichen am Gegenstand, mit diesem Text für Vorlesehilfen. */
	readonly refused?: string | undefined;
}

interface Drag {
	readonly pointer: number;
	readonly startX: number;
	readonly startY: number;
	moved: number;
	lastX: number;
	lastY: number;
	/** Der Schwamm liegt gerade auf Mochipo. */
	onBody: boolean;
}

/** Mochipos Antwort, wenn der Schwamm gerade nichts bewirkt. */
const NO_BATH = {
	unwilling: UNWILLING,
	asleep: ROUSED,
	clean: SPOTLESS,
} as const satisfies Record<Exclude<Bathing, "scrub">, Reaction>;

const inside = (point: ScreenPoint, body: Located["body"]) =>
	point.x >= body.left &&
	point.x <= body.right &&
	point.y >= body.top &&
	point.y <= body.bottom;

const middleOf = (body: Located["body"]): ScreenPoint => ({
	x: (body.left + body.right) / 2,
	y: body.top + (body.bottom - body.top) * 0.45,
});

/**
 * Knopf über einem Ding der Bühne: bindet sich an es, solange es da ist. Die Bühne setzt Lage
 * und Größe; ohne Bild bleibt der Knopf unsichtbar (`data-drawn`).
 */
export function useBoundProp(
	game: Game,
	name: string,
	button: { current: HTMLButtonElement | null },
) {
	const stage = game.stage.value;
	useEffect(() => {
		if (!stage || !button.current) return;
		stage.bindProp(name, button.current);
		return () => stage.bindProp(name, undefined);
	}, [stage, name]);
}

/**
 * Unsichtbarer Knopf über einem Ding der Bühne (Busch, Gast, Seifenblase, Zutat), wandert mit
 * ihm. `instant`: zählt schon beim Aufsetzen des Fingers, für Dinge, die gleich weg sind.
 * `onPress` bekommt die Stelle des Tipps (`clientX`), bei der Tastatur `undefined`.
 */
export function PropButton(props: {
	readonly game: Game;
	readonly name: string;
	readonly label: string;
	readonly disabled?: boolean;
	readonly instant?: boolean;
	readonly onPress: (x?: number) => void;
}) {
	const { disabled, instant, onPress } = props;
	const button = useRef<HTMLButtonElement>(null);
	useBoundProp(props.game, props.name, button);
	return (
		<button
			ref={button}
			type="button"
			class="scene-item"
			aria-label={props.label}
			aria-disabled={disabled}
			onPointerDown={
				instant
					? (event) => {
							event.preventDefault();
							onPress();
						}
					: undefined
			}
			onClick={(event) => {
				// Mit `instant` ist der Finger schon behandelt; hier kommt nur die Tastatur an
				if (instant ? event.detail === 0 : !disabled)
					onPress(event.detail === 0 ? undefined : event.clientX);
			}}
		/>
	);
}

export function SceneItem(props: SceneItemProps) {
	const { name, game } = props;
	const item: Item = ITEMS[name];
	const button = useRef<HTMLButtonElement>(null);
	const drag = useRef<Drag | undefined>(undefined);
	/** Ein Handgriff läuft (Flug, Essen, Rubbeln): keine zweite Eingabe. */
	const busy = useRef(false);
	const { later } = useTimers();
	/** Rubbeln ohne Finger läuft Bild für Bild (`requestAnimationFrame`). */
	const frame = useRef<number | undefined>(undefined);
	/** Wie weit der nächste Fleck abgeschrubbt ist; bleibt, wenn der Finger absetzt. */
	const scrubbing = useRef(NO_SCRUB);
	useBoundProp(game, name, button);

	useEffect(
		() => () => {
			if (frame.current !== undefined) cancelAnimationFrame(frame.current);
			game.stage.value?.watch(undefined);
			game.stage.value?.scrubSpot(0);
		},
		[],
	);

	function done() {
		props.onUse(name);
	}

	/** Was der Schwamm gerade bewirkt; ohne Spielstand nichts Besonderes. */
	function bathing(): Bathing {
		const state = game.session.state.value;
		return state ? bathingOf(state) : "scrub";
	}

	/**
	 * Sträubt sich Mochipo, sobald der Schwamm es berührt? Der gezeigte Zustand kann eine Sekunde
	 * alt sein, und der Kern würfelt je Minute neu: Ein Ja gilt erst mit dem Stand von jetzt.
	 */
	function balks(): boolean {
		const will = () => {
			const state = game.session.state.value;
			const pet = game.session.pet.value;
			return Boolean(state && pet && willBalk(state, pet));
		};
		if (!will()) return false;
		game.session.refresh(true);
		return will();
	}

	/** Es sträubt sich: Der Handgriff zählt, der Fleck bleibt, das Schrubben beginnt von vorn. */
	function balk(stage: Stage) {
		scrubbing.current = NO_SCRUB;
		stage.scrubSpot(0);
		stage.rinseFoam();
		done();
	}

	/** Ein Schaumhäufchen an dieser Stelle; Mochipo kneift die Augen zusammen. */
	function lather(stage: Stage, at: ScreenPoint) {
		stage.addFoam(at);
		game.sound.world("rub");
		stage.attend();
		game.director.react(SOAPED);
	}

	/** Der Fleck ist ab: abspülen, der Handgriff zählt, der nächste Fleck beginnt von vorn. */
	function washed(stage: Stage) {
		scrubbing.current = NO_SCRUB;
		stage.scrubSpot(0);
		stage.rinseFoam();
		done();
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

	/**
	 * Rubbeln ohne Finger: Der Schwamm fährt im Zickzack über Mochipo und fällt dann herunter. Der
	 * Fleck verblasst dabei von dort, wo das Schrubben mit dem Finger stehen geblieben ist. Ohne
	 * Fleck glänzt Mochipo am Ende nur (`clean`).
	 */
	function autoRub(stage: Stage, located: Located, clean: boolean) {
		busy.current = true;
		const { body } = located;
		const width = body.right - body.left;
		const started = performance.now();
		const from = scrubbedShare(scrubbing.current);
		let sinceFoam = 0;
		let last: ScreenPoint | undefined;
		const step = (time: number) => {
			const t = Math.min(1, (time - started) / AUTO_RUB_MS);
			const at = {
				x: body.left + width * (0.5 + 0.25 * Math.sin(t * Math.PI * 6)),
				y: body.top + (body.bottom - body.top) * (0.35 + 0.35 * t),
			};
			stage.holdProp(name, at);
			if (last) sinceFoam += Math.hypot(at.x - last.x, at.y - last.y);
			last = at;
			if (sinceFoam > FOAM_EVERY_PX) {
				sinceFoam = 0;
				lather(stage, at);
			}
			if (!clean) stage.scrubSpot(from + (1 - from) * t, at);
			if (t < 1) frame.current = requestAnimationFrame(step);
			else {
				frame.current = undefined;
				stage.holdProp(name, undefined);
				if (clean) {
					stage.rinseFoam();
					game.director.react(SPOTLESS);
				} else washed(stage);
				busy.current = false;
			}
		};
		frame.current = requestAnimationFrame(step);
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
			case "toss":
				// Der Wurf trifft Mochipo; was dann passiert, meldet die Bühne
				stage.launchProp(name, middleOf(located.body), TOSS_FLIGHT);
				return;
			case "rub": {
				const now = bathing();
				if (balks()) {
					stage.nudgeProp(name, 1);
					balk(stage);
				} else if (now === "scrub" || now === "clean")
					autoRub(stage, located, now === "clean");
				// Mit dem Finger hat Mochipo es schon beim Anfassen gezeigt, mit der Tastatur erst hier
				else if (game.director.idle()) game.director.react(NO_BATH[now]);
				return;
			}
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
			lastX: event.clientX,
			lastY: event.clientY,
			onBody: false,
		};
		game.stage.value?.attend();
		// Geht der Schwamm gerade nicht, zeigt Mochipo das schon beim Anfassen: Sonst schrubbt
		// man, und nichts geschieht
		if (item.gesture === "rub") {
			const now = bathing();
			if (now === "unwilling" || now === "asleep")
				game.director.react(NO_BATH[now]);
		}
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
		stage.holdProp(name, at);
		if (item.gesture === "feed") stage.watch(at);
		if (item.gesture !== "rub") return;
		const located = stage.locate();
		const onBody = located !== undefined && inside(at, located.body);
		const wasOnBody = current.onBody;
		current.onBody = onBody;
		if (!located || !onBody) return;
		const now = bathing();
		if (now === "unwilling") {
			// Kein Schaum, kein Fortschritt: Mochipo schiebt den Schwamm weg, sobald er es berührt
			pushAway(stage, current, at, located);
			game.director.react(UNWILLING);
			return;
		}
		if (balks()) {
			// Meist schon bei der ersten Berührung; springt beim Schrubben die Minute um, sofort dann
			pushAway(stage, current, at, located);
			balk(stage);
			return;
		}
		if (now === "asleep") {
			if (!wasOnBody && game.director.idle()) game.director.react(ROUSED);
			return;
		}
		// Es zählt nur, was über den Körper gerieben wird, nicht der Weg dorthin
		if (!wasOnBody) return;
		const width = located.body.right - located.body.left;
		const next = scrub(scrubbing.current, step, width);
		scrubbing.current = next.scrub;
		if (next.foam) lather(stage, at);
		if (now === "clean") {
			// Ohne Fleck gibt es nur Schaum; nach einer Weile glänzt Mochipo
			if (!next.washed) return;
			stage.rinseFoam();
			game.director.react(SPOTLESS);
			return;
		}
		stage.scrubSpot(scrubbedShare(next.scrub), at);
		if (!next.washed) return;
		// Der Fleck ist ab: Der Schwamm fällt aus der Hand
		drag.current = undefined;
		if (element.hasPointerCapture(current.pointer))
			element.releasePointerCapture(current.pointer);
		stage.holdProp(name, undefined);
		washed(stage);
	}

	/**
	 * Mochipo will nicht gewaschen werden: Der Schwamm springt aus der Hand, weg von ihm. So ist
	 * das Nein auch ohne Ton deutlich.
	 */
	function pushAway(
		stage: Stage,
		current: Drag,
		at: ScreenPoint,
		located: Located,
	) {
		drag.current = undefined;
		const element = button.current;
		if (element?.hasPointerCapture(current.pointer))
			element.releasePointerCapture(current.pointer);
		stage.holdProp(name, undefined);
		const middle = (located.body.left + located.body.right) / 2;
		stage.nudgeProp(name, at.x < middle ? -1 : 1);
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
		stage.holdProp(name, undefined);
	}

	return (
		<button
			ref={button}
			type="button"
			class="scene-item"
			data-sparkle={props.sparkle || undefined}
			data-refused={props.refused === undefined ? undefined : ""}
			aria-label={props.label}
			aria-description={props.refused}
			onPointerDown={onPointerDown}
			onPointerMove={onPointerMove}
			onPointerUp={onPointerUp}
			onPointerCancel={onPointerUp}
			onClick={(event) => {
				// Tipps mit dem Finger sind schon behandelt; hier kommt nur die Tastatur an
				if (event.detail === 0) auto();
			}}
		/>
	);
}
