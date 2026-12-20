/**
 * Kleine Ereignisse auf der Bühne. Regeln und Reaktionen in `events.ts`, das Wetter auf der
 * Wiese in `weather.ts`.
 *
 * - Vogel: fliegt ins Zimmer und setzt sich auf den Lampenschirm. Antippen: Er zwitschert,
 *   Mochipo winkt mit einem Hüpfer, der Vogel fliegt davon.
 * - Schmetterling: flattert um Mochipo herum. Antippen: Er setzt sich kurz auf Mochipos
 *   Blättchen, Herzen, dann fliegt er weiter.
 * - Marienkäfer: fliegt herein und setzt sich auf Mochipo. Antippen kitzelt, Mochipo kichert,
 *   der Käfer fliegt weiter.
 * - Traum: nach der Nacht schwebt noch eine Traumblase über Mochipo. Antippen: Sie platzt,
 *   Mochipo kichert verschlafen.
 * - Jubel: an runden Lebenstagen feiert Mochipo nach der Begrüßung, einmal je Tag.
 *
 * Ohne Antippen geht jedes Ereignis nach einer Weile von selbst. Ein Spiel, der Schlaf
 * oder ein Ortswechsel beendet es sofort; nichts davon schreibt ins Log.
 */
import { useEffect, useRef, useState } from "preact/hooks";
import { BALANCE } from "../../core/balance";
import { t } from "../../i18n";
import type { PropPlacement, ScreenPoint } from "../../scene/stage";
import { IconHeart } from "../icons";
import { deviceNote } from "./device";
import {
	BIRD_COLORS,
	BUTTERFLY_COLORS,
	DREAMS,
	DREAMT,
	type Dream,
	type EventId,
	type Happening,
	isEventId,
	JUBILEE,
	jubileeOn,
	NOTICE,
	pickEvent,
	secondComes,
	TICKLED,
	VISITED,
	WAVE,
} from "./events";
import type { Game } from "./game";
import { ItemSymbol } from "./ItemSymbol";
import { pickAt } from "./pick";
import type { PlaceName } from "./places";
import { PropButton } from "./SceneItem";
import { livedDays } from "./status";
import { useTimers } from "./timers";
import { useWeather } from "./weather";

const { events: TIMES } = BALANCE;
const BIRD = "event-bird";
const BUTTERFLY = "event-butterfly";
const LADYBUG = "event-ladybug";
/** Name des Gasts auf der Bühne. */
const GUESTS: Partial<Record<Happening, string>> = {
	bird: BIRD,
	butterfly: BUTTERFLY,
	ladybug: LADYBUG,
};
/** So lange fliegt ein Gast herein und wieder hinaus (s). */
const GUEST_FLIGHT = 1.6;
/** So lange flattert der Schmetterling von Punkt zu Punkt (s). */
const BUTTERFLY_HOP = 2.2;
/** So lange braucht der Marienkäfer, um Mochipo nachzukrabbeln (s). */
const LADYBUG_CRAWL = 0.6;
/** So lange fliegt der Schmetterling aufs Blättchen (s), und so lange sitzt er dort (ms). */
const BUTTERFLY_LAND = 1;
const BUTTERFLY_REST_MS = 2400;
/** Erst muss der Gast auf der Bühne sein, dann fliegt er los (ms). */
const ENTER_MS = 60;
/** Nach dem Antippen: so lange bleibt der Käfer, der Vogel (ms). */
const LADYBUG_STAYS_MS = 900;
const BIRD_STAYS_MS = 1100;
/** Erst der Ruf des Vogels, so viel später winkt Mochipo (ms): zwei Laute nie zugleich. */
const WAVE_AFTER_MS = 350;
/** So lange steht die Zeile zum Lebenstag (ms). */
const JUBILEE_MS = 4500;
/** Steht das erste Ereignis noch aus, wird so oft nachgesehen, ob es jetzt passt (ms). */
const ARRIVAL_RETRY_MS = 3000;

/**
 * Das zuletzt gezeigte Ereignis bleibt über einen Neustart der App hinweg (nur auf diesem
 * Gerät): sonst käme nach jedem Öffnen wieder dasselbe.
 */
const LAST_KEY = "mochipo-letztes-ereignis";
/** Jubel einmal je Tier und Lebenstag, auch nach einem Neustart der App. */
const JUBILEE_KEY = "mochipo-jubel";

type Phase = "in" | "here" | "visit" | "out";

interface Current {
	readonly id: Happening;
	readonly phase: Phase;
	/** Farbe des Vogels oder Schmetterlings. */
	readonly color: string;
	/** Bild im Traum. */
	readonly dream: Dream;
	/** Von welcher Seite es kommt: −1 links, 1 rechts. */
	readonly side: number;
	/** Wo es erscheint, knapp außerhalb des Bildes (Szenen-Einheiten). */
	readonly x: number;
	/** Jubel: der wievielte Lebenstag. */
	readonly day: number;
}

export interface Events {
	readonly current: Current | undefined;
	/** Dinge für die Bühne: Vogel, Schmetterling, Marienkäfer, Wetter. */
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
	/** Zeitgeber des laufenden Ereignisses: Ein Antippen oder Ende verwirft sie. */
	const timers = useTimers();
	/** Zeitgeber des Besuchs: das erste Ereignis und vielleicht ein zweites. */
	const visit = useTimers();
	const lastNote = deviceNote(game, LAST_KEY);
	const jubileeNote = deviceNote(game, JUBILEE_KEY);
	const last = useRef<EventId | undefined>(undefined);
	if (last.current === undefined) {
		const remembered = lastNote.read();
		last.current = remembered && isEventId(remembered) ? remembered : undefined;
	}
	/** Das erste Ereignis des Besuchs steht noch aus: ab wann, und ob Mochipo geschlafen hat. */
	const arrival = useRef<{ readyAt: number; slept: boolean } | undefined>(
		undefined,
	);
	const arrivalTimer = useRef<number | undefined>(undefined);
	const secondTimer = useRef<number | undefined>(undefined);
	const freeRef = useRef(free);
	freeRef.current = free;
	const hereRef = useRef(here);
	hereRef.current = here;
	const weather = useWeather(game, here, free, timers);

	function update(next: Current | undefined) {
		now.current = next;
		setCurrent(next);
	}

	/** Das Ereignis ist sofort weg; das Wetter hat seinen eigenen Takt. */
	function endEvent() {
		timers.clear();
		update(undefined);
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

	/** Das Ereignis geht: Ein Gast fliegt hinaus, sonst ist es gleich weg. */
	function leave(after = 0) {
		timers.later(() => {
			const on = now.current;
			if (!on) return;
			const name = GUESTS[on.id];
			if (!name) {
				update(undefined);
				return;
			}
			update({ ...on, phase: "out" });
			game.stage.value?.flyProp(name, offstage(-on.side), GUEST_FLIGHT);
			timers.later(() => update(undefined), GUEST_FLIGHT * 1000 + 100);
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
		timers.later(() => flutter(step + 1), BUTTERFLY_HOP * 1000);
	}

	/** Der Marienkäfer bleibt auf Mochipo, auch wenn es sich bewegt: krabbelt immer wieder hin. */
	function crawl() {
		const on = now.current;
		if (on?.id !== "ladybug" || on.phase !== "here") return;
		const top = onTop();
		if (top) game.stage.value?.flyProp(LADYBUG, top, LADYBUG_CRAWL);
		timers.later(crawl, LADYBUG_CRAWL * 1000);
	}

	/** Über Mochipos Blättchen: knapp über der Oberkante der Figur. */
	function onTop(): ScreenPoint | undefined {
		const located = game.stage.value?.locate();
		if (!located) return undefined;
		const body = located.body;
		return { x: (body.left + body.right) / 2, y: located.top + 4 };
	}

	/** Ein Gast ist gelandet: Mochipo sieht ihn. */
	function landed(then?: () => void) {
		timers.later(() => {
			const on = now.current;
			if (on?.phase !== "in") return;
			update({ ...on, phase: "here" });
			game.director.react(NOTICE);
			then?.();
		}, GUEST_FLIGHT * 1000);
	}

	function start(id: Happening, day = 0) {
		last.current = id;
		lastNote.write(id);
		const side = Math.random() < 0.5 ? -1 : 1;
		const next: Current = {
			id,
			phase: id === "dream" ? "here" : "in",
			color:
				id === "bird"
					? pickAt(BIRD_COLORS, Math.random())
					: pickAt(BUTTERFLY_COLORS, Math.random()),
			dream: pickAt(DREAMS, Math.random()),
			side: id === "bird" ? 1 : side,
			x: entryX(id === "bird" ? 1 : side),
			day,
		};
		update(next);
		if (id === "dream") {
			leave(TIMES.staySeconds * 1000);
			return;
		}
		if (id === "jubilee") {
			game.director.react(JUBILEE);
			leave(JUBILEE_MS);
			return;
		}
		timers.later(() => {
			const stage = game.stage.value;
			const on = now.current;
			if (!stage || !on) return;
			if (id === "bird") {
				const perch = stage.propTop("lamp");
				if (!perch) {
					update(undefined);
					return;
				}
				stage.flyProp(BIRD, perch, GUEST_FLIGHT);
				landed();
			} else if (id === "ladybug") {
				// Der Marienkäfer landet auf Mochipos Kopf
				const top = onTop();
				if (!top) {
					update(undefined);
					return;
				}
				stage.flyProp(LADYBUG, top, GUEST_FLIGHT);
				landed(crawl);
			} else {
				update({ ...on, phase: "here" });
				flutter(0);
			}
			leave(TIMES.staySeconds * 1000);
		}, ENTER_MS);
	}

	function tap() {
		const on = now.current;
		if (on?.phase !== "here") return;
		const top = onTop();
		if (on.id === "butterfly" && !top) return;
		timers.clear();
		if (on.id === "dream") {
			game.director.react(DREAMT);
			update(undefined);
		} else if (on.id === "ladybug") {
			game.director.react(TICKLED);
			update({ ...on, phase: "visit" });
			leave(LADYBUG_STAYS_MS);
		} else if (on.id === "bird") {
			game.sound.chirp();
			timers.later(() => game.director.react(WAVE), WAVE_AFTER_MS);
			update({ ...on, phase: "visit" });
			leave(BIRD_STAYS_MS);
		} else if (top) {
			game.stage.value?.flyProp(BUTTERFLY, top, BUTTERFLY_LAND);
			update({ ...on, phase: "visit" });
			timers.later(() => game.director.react(VISITED), BUTTERFLY_LAND * 1000);
			leave(BUTTERFLY_LAND * 1000 + BUTTERFLY_REST_MS);
		}
	}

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
			planArrival(Math.max(wait, ARRIVAL_RETRY_MS));
			return;
		}
		arrival.current = undefined;
		// Runder Lebenstag: einmal je Tier und Tag
		const state = game.session.state.value;
		const pet = game.session.pet.value;
		const day = state ? livedDays(state.livedMinutes) : 0;
		const key = `${pet?.id ?? ""}:${day}`;
		const jubilee = jubileeOn(day) && jubileeNote.read() !== key;
		const event = pickEvent(
			{
				place: "room",
				arrival: true,
				slept: pending.slept,
				month: new Date().getMonth(),
				last: last.current,
				jubilee,
			},
			Math.random(),
		);
		if (event === "jubilee") jubileeNote.write(key);
		if (event) start(event, day);
		// Selten ein zweites, später und auch an anderen Orten
		visit.cancel(secondTimer.current);
		secondTimer.current = visit.later(() => {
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
			if (second) start(second);
		}, TIMES.secondAfterSeconds * 1000);
	}

	function planArrival(milliseconds: number) {
		visit.cancel(arrivalTimer.current);
		arrivalTimer.current = visit.later(arrive, milliseconds);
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
		visit.cancel(secondTimer.current);
		arrival.current = {
			readyAt: performance.now() + delay,
			// Eine Zeile zur Begrüßung gibt es nur über den Schlaf
			slept,
		};
		planArrival(delay + 50);
	}, [greeted?.at]);

	// Zurück im Zimmer oder wieder frei: das ausstehende erste Ereignis, kurz danach
	useEffect(() => {
		if (arrival.current) planArrival(TIMES.afterGreetingSeconds * 1000);
	}, [here, free]);

	// Spiel, Schlaf oder Quengeln: Das Ereignis endet sofort
	useEffect(() => {
		if (!free) endEvent();
	}, [free]);
	useEffect(() => {
		const on = now.current;
		if (!on) return;
		// Der Schmetterling darf überallhin mitkommen, der Marienkäfer nur zwischen Zimmer und
		// Wiese; Vogel, Traum und Jubel gehören ins Zimmer
		const stays =
			on.id === "butterfly" ||
			(on.id === "ladybug" && (here === "room" || here === "meadow"));
		if (!stays) endEvent();
	}, [here]);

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
	if (current?.id === "ladybug")
		props.push({
			name: LADYBUG,
			sprite: "ladybug",
			kind: "flyer",
			x: current.x,
			z: 0.06,
			h: 0.6,
		});
	props.push(...weather);
	return {
		current,
		props,
		tap,
		waiting: arrival.current !== undefined && here === "room",
	};
}

const DREAM_ICONS: Readonly<Record<Dream, () => preact.JSX.Element>> = {
	ball: () => <ItemSymbol id="ball" />,
	blossom: () => <ItemSymbol id="petal" />,
	snack: () => <ItemSymbol id="snack" />,
	heart: IconHeart,
};

/** Knopf über dem Gast, die Traumblase oder die Zeile zum Lebenstag. */
export function EventField(props: {
	game: Game;
	events: Events;
	top: number | undefined;
}) {
	const { game, events } = props;
	const current = events.current;
	if (!current) return null;
	if (current.id === "jubilee")
		return (
			<p class="jubilee" role="status">
				{t("home.events.jubilee", { day: current.day })}
			</p>
		);
	if (current.id === "dream") {
		const Icon = DREAM_ICONS[current.dream];
		return (
			<button
				type="button"
				class="wish invite"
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
		<PropButton
			game={game}
			name={GUESTS[current.id] ?? BUTTERFLY}
			label={t(`home.events.${current.id}`)}
			disabled={current.phase !== "here"}
			onPress={events.tap}
		/>
	);
}
