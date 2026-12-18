/**
 * Kleine Ereignisse auf der Bühne (M2.17 Schritt 2, Philipp 2026-12-18, AQ). Regeln in
 * `events.ts`.
 *
 * - Vogel: fliegt ins Zimmer und setzt sich auf den Lampenschirm. Antippen: Er zwitschert,
 *   Mochipo winkt mit einem Hüpfer, der Vogel fliegt davon.
 * - Schmetterling: flattert um Mochipo herum. Antippen: Er setzt sich kurz auf Mochipos
 *   Blättchen, Herzen, dann fliegt er weiter.
 * - Traum: nach der Nacht schwebt noch eine Traumblase über Mochipo. Antippen: Sie platzt,
 *   Mochipo kichert verschlafen.
 * - Schnee: im Winter rieseln Flocken auf der Wiese; landet eine auf Mochipo, staunt es.
 *
 * Ohne Antippen geht jedes Ereignis nach einer Weile von selbst. Ein Spiel, der Schlaf
 * oder ein Ortswechsel beendet es sofort; nichts davon schreibt ins Log.
 */
import { useEffect, useRef, useState } from "preact/hooks";
import { BALANCE } from "../../core/balance";
import { t } from "../../i18n";
import type { Reaction } from "../../scene/character";
import { BIRD_CHIRP } from "../../scene/sounds";
import type { PropPlacement, ScreenPoint } from "../../scene/stage";
import { Ball, Blossom, IconHeart, Snack } from "../icons";
import {
	BIRD_COLORS,
	BUTTERFLY_COLORS,
	DREAMS,
	type Dream,
	type EventId,
	pickEvent,
	secondComes,
	snowsHere,
	variantOf,
} from "./events";
import type { Game } from "./game";
import type { PlaceName } from "./places";
import { useBoundProp } from "./SceneItem";

const { events: TIMES } = BALANCE;
const BIRD = "event-bird";
const BUTTERFLY = "event-butterfly";
/** So lange fliegt der Vogel herein und wieder hinaus, der Schmetterling von Punkt zu Punkt (s). */
const BIRD_FLIGHT = 1.6;
const BUTTERFLY_HOP = 2.2;
/** So lange sitzt der Schmetterling auf dem Blättchen (ms). */
const BUTTERFLY_REST_MS = 2400;

/** Mochipo sieht den Vogel landen. */
const NOTICE: Reaction = {
	seconds: 1.2,
	eyes: "open",
	mouth: "round",
	sound: "hmhm",
};
/** Der Vogel zwitschert: Mochipo winkt mit einem Hüpfer. */
const WAVE: Reaction = {
	seconds: 1.5,
	eyes: "happy",
	mouth: "grin",
	clip: "hop",
	sound: "giggle",
};
/** Der Schmetterling sitzt auf dem Blättchen. */
const VISITED: Reaction = {
	seconds: 2.2,
	eyes: "happy",
	mouth: "smile",
	effects: ["hearts"],
	sound: "coo",
};
/** Der Traum platzt: verschlafenes Kichern. */
const DREAMT: Reaction = {
	seconds: 1.6,
	eyes: "closed",
	mouth: "smile",
	effects: ["sparkles"],
	sound: "giggle",
};
/** Eine Schneeflocke landet auf Mochipo: staunen. */
const SNOWED: Reaction = {
	seconds: 1.4,
	eyes: "open",
	mouth: "round",
	effects: ["sparkles"],
	clip: "wiggle",
	sound: "coo",
};
/** Steht das erste Ereignis noch aus, wird so oft nachgesehen, ob es jetzt passt (ms). */
const ARRIVAL_RETRY_MS = 3000;
/** Zwischen zwei Staunen über Flocken mindestens so lange (ms). */
const SNOW_PAUSE_MS = 3500;

/**
 * Das zuletzt gezeigte Ereignis bleibt über einen Neustart der App hinweg (nur auf diesem
 * Gerät): sonst käme nach jedem Öffnen wieder dasselbe.
 */
const LAST_KEY = "mochipo-letztes-ereignis";
const EVENT_IDS: readonly string[] = ["bird", "butterfly", "dream", "snow"];
/** Der Zeitraffer hat seine eigene Uhr und darum einen eigenen Schlüssel. */
const lastKey = (game: Game) =>
	game.timelapse ? `${LAST_KEY}-zeitraffer` : LAST_KEY;

function lastShown(game: Game): EventId | undefined {
	try {
		const value = localStorage.getItem(lastKey(game));
		return value && EVENT_IDS.includes(value) ? (value as EventId) : undefined;
	} catch {
		return undefined;
	}
}

function rememberShown(game: Game, id: EventId) {
	try {
		localStorage.setItem(lastKey(game), id);
	} catch {
		// Ohne Speicher eben nur bis zum nächsten Start
	}
}

type Phase = "in" | "here" | "visit" | "out";

interface Current {
	readonly id: Exclude<EventId, "snow">;
	readonly phase: Phase;
	/** Farbe des Vogels oder Schmetterlings. */
	readonly color: string;
	/** Bild im Traum. */
	readonly dream: Dream;
	/** Von welcher Seite es kommt: −1 links, 1 rechts. */
	readonly side: number;
	/** Wo es erscheint, knapp außerhalb des Bildes (Szenen-Einheiten). */
	readonly x: number;
}

export interface Events {
	readonly current: Current | undefined;
	/** Dinge für die Bühne: Vogel, Schmetterling, Flocken. */
	readonly props: readonly PropPlacement[];
	/** Antippen des Ereignisses. */
	tap(): void;
	/** Im Zimmer steht das erste Ereignis des Besuchs noch aus: Wünsche warten so lange. */
	readonly waiting: boolean;
}

/**
 * Ereignisse eines Besuchs; `free`: wach, gesund genug, kein Spiel, kein Quengeln.
 * `here`: der Ort, an dem man gerade ist.
 */
export function useEvents(
	game: Game,
	here: PlaceName,
	free: boolean,
	/** Steht gerade ein Wunsch über Mochipo? Dann wartet ein neues Ereignis. */
	wishing: () => boolean,
): Events {
	const [current, setCurrent] = useState<Current | undefined>(undefined);
	const now = useRef<Current | undefined>(undefined);
	const [flakes, setFlakes] = useState<readonly { name: string; x: number }[]>(
		[],
	);
	const timers = useRef(new Set<number>());
	/** Der Schnee hat seinen eigenen Takt: Ein Ereignis oder ein Antippen stoppt ihn nicht, nur das Verlassen der Wiese. */
	const snowTimer = useRef<number | undefined>(undefined);
	const last = useRef<EventId | undefined>(lastShown(game));
	/** Das erste Ereignis des Besuchs steht noch aus: ab wann, und ob Mochipo geschlafen hat. */
	const arrival = useRef<{ readyAt: number; slept: boolean } | undefined>(
		undefined,
	);
	const arrivalTimer = useRef<number | undefined>(undefined);
	const secondTimer = useRef<number | undefined>(undefined);
	/** In diesem Besuch hat es schon geschneit. */
	const visitSnowed = useRef(false);
	const flakeCount = useRef(0);
	const snowedAt = useRef(0);
	const freeRef = useRef(free);
	freeRef.current = free;
	const hereRef = useRef(here);
	hereRef.current = here;

	function update(next: Current | undefined) {
		now.current = next;
		setCurrent(next);
	}

	function later(action: () => void, milliseconds: number) {
		const id = window.setTimeout(() => {
			timers.current.delete(id);
			action();
		}, milliseconds);
		timers.current.add(id);
		return id;
	}

	function clear() {
		for (const id of timers.current) window.clearTimeout(id);
		timers.current.clear();
	}

	/** Das Ereignis ist sofort weg (Ortswechsel), der Schnee rieselt weiter. */
	function endEvent() {
		clear();
		update(undefined);
	}

	/** Alles sofort weg, auch der Schnee (Spiel, Schlaf, Quengeln). */
	function end() {
		endEvent();
		window.clearTimeout(snowTimer.current);
		setFlakes([]);
	}

	/** Darf jetzt ein Ereignis beginnen? Wach und frei, sichtbar, keine Regie, kein Wunsch. */
	function ready(): boolean {
		return (
			freeRef.current &&
			!now.current &&
			document.visibilityState === "visible" &&
			game.director.idle() &&
			game.director.settled() &&
			!wishing()
		);
	}

	/** Ein Punkt außerhalb der Bühne, oben auf dieser Seite. */
	function offstage(side: number): ScreenPoint {
		return {
			x: side < 0 ? -60 : window.innerWidth + 60,
			y: window.innerHeight * 0.18,
		};
	}

	/** Wo ein Gast erscheint: knapp außerhalb des Bildes, auch im Querformat (Szenen-Einheiten). */
	function entryX(side: number): number {
		return game.stage.value?.sceneX(offstage(side).x) ?? side * 1.2;
	}

	/** Das Ereignis geht: hinausfliegen, dann weg. */
	function leave(after = 0) {
		later(() => {
			const on = now.current;
			if (!on) return;
			if (on.id === "dream") {
				update(undefined);
				return;
			}
			update({ ...on, phase: "out" });
			const name = on.id === "bird" ? BIRD : BUTTERFLY;
			game.stage.value?.flyProp(name, offstage(-on.side), BIRD_FLIGHT);
			later(() => update(undefined), BIRD_FLIGHT * 1000 + 100);
		}, after);
	}

	/** Der Schmetterling flattert zu einem Punkt neben Mochipos Kopf. */
	function flutter(step: number) {
		const on = now.current;
		const stage = game.stage.value;
		const body = stage?.locate()?.body;
		if (on?.id !== "butterfly" || on.phase !== "here" || !stage || !body)
			return;
		const width = body.right - body.left;
		const target = {
			x:
				(body.left + body.right) / 2 +
				(step % 2 === 0 ? 1 : -1) * width * (0.45 + Math.random() * 0.3),
			y: body.top - width * (0.1 + Math.random() * 0.35),
		};
		stage.flyProp(BUTTERFLY, target, BUTTERFLY_HOP);
		later(() => flutter(step + 1), BUTTERFLY_HOP * 1000);
	}

	function start(id: Exclude<EventId, "snow">) {
		last.current = id;
		rememberShown(game, id);
		const side = Math.random() < 0.5 ? -1 : 1;
		const next: Current = {
			id,
			phase: id === "dream" ? "here" : "in",
			color:
				id === "bird"
					? variantOf(BIRD_COLORS, Math.random())
					: variantOf(BUTTERFLY_COLORS, Math.random()),
			dream: variantOf(DREAMS, Math.random()),
			side: id === "bird" ? 1 : side,
			x: entryX(id === "bird" ? 1 : side),
		};
		update(next);
		if (id === "dream") {
			leave(TIMES.staySeconds * 1000);
			return;
		}
		// Erst muss der Gast auf der Bühne sein, dann fliegt er los
		later(() => {
			const stage = game.stage.value;
			const on = now.current;
			if (!stage || !on) return;
			if (id === "bird") {
				const perch = stage.propTop("lamp");
				if (!perch) {
					update(undefined);
					return;
				}
				stage.flyProp(BIRD, perch, BIRD_FLIGHT);
				later(() => {
					const landed = now.current;
					if (landed?.phase !== "in") return;
					update({ ...landed, phase: "here" });
					game.director.react(NOTICE);
				}, BIRD_FLIGHT * 1000);
			} else {
				update({ ...on, phase: "here" });
				flutter(0);
			}
			leave(TIMES.staySeconds * 1000);
		}, 60);
	}

	function tap() {
		const on = now.current;
		if (on?.phase !== "here") return;
		const located = game.stage.value?.locate();
		if (on.id === "butterfly" && !located) return;
		clear();
		if (on.id === "dream") {
			game.director.react(DREAMT);
			update(undefined);
		} else if (on.id === "bird") {
			// Erst der Ruf, dann winkt Mochipo: zwei Laute nie zugleich
			game.sound.chirp(BIRD_CHIRP);
			later(() => game.director.react(WAVE), 350);
			update({ ...on, phase: "visit" });
			leave(1100);
		} else if (located) {
			// Auf das Blättchen: knapp über der Oberkante der Figur
			const body = located.body;
			game.stage.value?.flyProp(
				BUTTERFLY,
				{ x: (body.left + body.right) / 2, y: located.top + 4 },
				1,
			);
			update({ ...on, phase: "visit" });
			later(() => game.director.react(VISITED), 1000);
			leave(1000 + BUTTERFLY_REST_MS);
		}
	}

	function snow() {
		visitSnowed.current = true;
		const until = performance.now() + TIMES.snowSeconds * 1000;
		const fall = () => {
			if (performance.now() > until || hereRef.current !== "meadow") return;
			const reach = game.stage.value?.reach() ?? 0.6;
			flakeCount.current += 1;
			const name = `flake-${flakeCount.current}`;
			const x = (Math.random() * 2 - 1) * reach;
			setFlakes((list) => [...list.slice(-40), { name, x }]);
			snowTimer.current = window.setTimeout(fall, TIMES.flakeEvery * 1000);
		};
		window.clearTimeout(snowTimer.current);
		fall();
	}

	// Flocken, die auf Mochipo landen, lassen es staunen; am Boden schmelzen sie
	useEffect(() => {
		const listener = (name: string, caught: boolean) => {
			if (!name.startsWith("flake-")) return;
			setFlakes((list) => list.filter((flake) => flake.name !== name));
			const at = performance.now();
			if (caught && freeRef.current && at - snowedAt.current > SNOW_PAUSE_MS) {
				snowedAt.current = at;
				game.director.react(SNOWED);
			}
		};
		game.petalListeners.add(listener);
		return () => {
			game.petalListeners.delete(listener);
		};
	}, []);

	/**
	 * Das erste Ereignis des Besuchs, sobald man im Zimmer ist und Mochipo frei: gleich nach
	 * der Begrüßung oder später, wer zuerst in die Küche gelaufen ist.
	 */
	function arrive() {
		const pending = arrival.current;
		if (!pending) return;
		const wait = pending.readyAt - performance.now();
		if (wait > 0 || !ready() || hereRef.current !== "room") {
			// Zu früh, oder gerade läuft etwas: später noch einmal. Ein Ortswechsel plant ohnehin neu
			window.clearTimeout(arrivalTimer.current);
			arrivalTimer.current = window.setTimeout(
				arrive,
				Math.max(wait, ARRIVAL_RETRY_MS),
			);
			return;
		}
		arrival.current = undefined;
		const event = pickEvent(
			{
				place: "room",
				arrival: true,
				slept: pending.slept,
				month: new Date().getMonth(),
				last: last.current,
			},
			Math.random(),
		);
		if (event && event !== "snow") start(event);
		// Selten ein zweites, später und auch an anderen Orten
		window.clearTimeout(secondTimer.current);
		secondTimer.current = window.setTimeout(() => {
			if (!ready() || !secondComes(Math.random())) return;
			const second = pickEvent(
				{
					place: hereRef.current,
					arrival: false,
					slept: false,
					month: new Date().getMonth(),
					last: last.current,
				},
				Math.random(),
			);
			if (second && second !== "snow") start(second);
		}, TIMES.secondAfterSeconds * 1000);
	}

	// Ein neuer Besuch beginnt mit der Begrüßung
	const greeted = game.director.greeted.value;
	useEffect(() => {
		if (!greeted) return;
		// Nach einer Nacht kommt der Traum, und der wartet, bis die Zeile zum Schlaf weg ist
		const slept = greeted.line !== undefined;
		const delay =
			Math.max(
				greeted.seconds + TIMES.afterGreetingSeconds,
				slept ? TIMES.dreamAfterSeconds : 0,
			) * 1000;
		visitSnowed.current = false;
		window.clearTimeout(secondTimer.current);
		arrival.current = {
			readyAt: performance.now() + delay,
			// Eine Zeile zur Begrüßung gibt es nur über den Schlaf
			slept,
		};
		window.clearTimeout(arrivalTimer.current);
		arrivalTimer.current = window.setTimeout(arrive, delay + 50);
	}, [greeted?.at]);

	// Zurück im Zimmer oder wieder frei: das ausstehende erste Ereignis, kurz danach
	useEffect(() => {
		if (!arrival.current) return;
		window.clearTimeout(arrivalTimer.current);
		arrivalTimer.current = window.setTimeout(
			arrive,
			TIMES.afterGreetingSeconds * 1000,
		);
	}, [here, free]);

	// Auf der Wiese im Winter: einmal je Besuch Schnee
	useEffect(() => {
		if (free && snowsHere(here, new Date().getMonth(), visitSnowed.current))
			snow();
	}, [here, free]);

	// Spiel, Schlaf oder Quengeln: Ereignis und Schnee enden sofort
	useEffect(() => {
		if (!free) end();
	}, [free]);
	useEffect(() => {
		const on = now.current;
		if (!on) return;
		// Der Schmetterling darf mitkommen, Vogel und Traum gehören ins Zimmer
		if (on.id !== "butterfly") endEvent();
	}, [here]);
	// Schnee gibt es nur auf der Wiese: Wer geht, nimmt keine Flocken mit
	useEffect(() => {
		if (here !== "meadow") {
			window.clearTimeout(snowTimer.current);
			setFlakes([]);
		}
	}, [here]);
	useEffect(
		() => () => {
			clear();
			window.clearTimeout(snowTimer.current);
			window.clearTimeout(arrivalTimer.current);
			window.clearTimeout(secondTimer.current);
		},
		[],
	);

	const props: PropPlacement[] = [];
	if (current?.id === "bird")
		props.push({
			name: BIRD,
			sprite: `bird-sit-${current.color}`,
			flying: `bird-fly-${current.color}`,
			kind: "flyer",
			x: current.x,
			z: -0.02,
			h: 0.7,
		});
	if (current?.id === "butterfly")
		props.push({
			name: BUTTERFLY,
			sprite: `butterfly-open-${current.color}`,
			flap: `butterfly-closed-${current.color}`,
			kind: "flyer",
			x: current.x,
			z: 0.06,
			h: 0.5,
		});
	for (const flake of flakes)
		props.push({
			name: flake.name,
			sprite: "snowflake",
			kind: "petal",
			x: flake.x,
			z: 0.02,
			fall: TIMES.flakeFall,
			quiet: true,
		});
	return {
		current,
		props,
		tap,
		waiting: arrival.current !== undefined && here === "room",
	};
}

const DREAM_ICONS: Readonly<Record<Dream, () => preact.JSX.Element>> = {
	ball: Ball,
	blossom: Blossom,
	snack: Snack,
	heart: IconHeart,
};

/** Knöpfe über dem Gast und die Traumblase. */
export function EventField(props: {
	game: Game;
	events: Events;
	top: number | undefined;
}) {
	const { game, events } = props;
	const current = events.current;
	if (!current) return null;
	if (current.id === "dream") {
		const Icon = DREAM_ICONS[current.dream];
		return (
			<button
				type="button"
				class="wish invite dream"
				style={props.top === undefined ? undefined : `top:${props.top}px`}
				aria-label={t("home.events.dream")}
				onClick={events.tap}
			>
				<span class="wish-cloud dream-cloud" aria-hidden="true">
					<Icon />
				</span>
			</button>
		);
	}
	return (
		<GuestButton
			game={game}
			name={current.id === "bird" ? BIRD : BUTTERFLY}
			label={t(`home.events.${current.id}`)}
			disabled={current.phase !== "here"}
			onTap={events.tap}
		/>
	);
}

/** Unsichtbarer Knopf über Vogel oder Schmetterling, wandert mit. */
function GuestButton(props: {
	game: Game;
	name: string;
	label: string;
	disabled: boolean;
	onTap: () => void;
}) {
	const button = useRef<HTMLButtonElement>(null);
	useBoundProp(props.game, props.name, button);
	return (
		<button
			ref={button}
			type="button"
			class="scene-item event-guest"
			aria-label={props.label}
			aria-disabled={props.disabled}
			onClick={() => {
				if (!props.disabled) props.onTap();
			}}
		/>
	);
}
