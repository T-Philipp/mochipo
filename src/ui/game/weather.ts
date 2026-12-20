/**
 * Wetter auf der Wiese: im Winter Schnee, im Herbst Blätter, manchmal ein kurzer Schauer mit
 * Pfütze danach, in die Mochipo hüpft. Einmal je Besuch (`weatherHere` in `events.ts`), mit
 * eigenem Takt: Ein Ereignis oder ein Antippen stoppt es nicht, nur das Verlassen der Wiese,
 * ein Spiel, der Schlaf oder Quengeln. Nichts davon schreibt ins Log.
 */
import { useEffect, useRef, useState } from "preact/hooks";
import { BALANCE } from "../../core/balance";
import { traitsOf } from "../../core/traits";
import { showing } from "../../scene/quirks";
import type { PropPlacement } from "../../scene/stage";
import {
	LEAFED,
	RAINED,
	SNOWED,
	SPLASH,
	SPLASH_LOVE,
	type Weather,
	weatherHere,
} from "./events";
import { type Game, useLanded } from "./game";
import { pickAt } from "./pick";
import { type PlaceName, REACH } from "./places";
import { type Timers, useTimers } from "./timers";

const { events: TIMES } = BALANCE;
const PUDDLE = "event-puddle";
/** Zwischen zwei Staunen über Flocken oder Blätter mindestens so lange (ms). */
const LANDED_PAUSE_MS = 3500;
/** So viel liegt höchstens gleichzeitig in der Luft. */
const AIRBORNE_MAX = 60;
/** Nach dem Schauer: so lange, bis Mochipo in die Pfütze hüpft (ms). */
const SPLASH_AFTER_MS = 900;
const LEAF_SPRITES = ["leaf-orange", "leaf-red"] as const;

/** Je Wetter: wie lange, wie oft etwas fällt, wie schnell, wie viel je Schub und welches Bild. */
const FALLS: Readonly<
	Record<
		Weather,
		{
			readonly seconds: number;
			readonly every: number;
			readonly fall: number;
			/** Regen kommt in Schüben zu zwei Tropfen: halb so oft neu zeichnen. */
			readonly batch: number;
			readonly sprite: () => string;
		}
	>
> = {
	snow: {
		seconds: TIMES.snowSeconds,
		every: TIMES.flakeEvery,
		fall: TIMES.flakeFall,
		batch: 1,
		sprite: () => "snowflake",
	},
	leaves: {
		seconds: TIMES.snowSeconds,
		every: TIMES.leafEvery,
		fall: TIMES.leafFall,
		batch: 1,
		sprite: () => pickAt(LEAF_SPRITES, Math.random()),
	},
	rain: {
		seconds: TIMES.rainSeconds,
		every: TIMES.dropEvery,
		fall: TIMES.dropFall,
		batch: 2,
		sprite: () => "raindrop",
	},
};

interface Flake {
	readonly name: string;
	readonly x: number;
	readonly sprite: string;
	readonly fall: number;
}

/**
 * Wetter eines Besuchs; `free`: wach, gesund genug, kein Spiel, kein Quengeln. `guests`: die
 * Zeitgeber der Ereignisse. Der Hüpfer in die Pfütze hängt daran: Wer einen Gast antippt,
 * geht vor.
 */
export function useWeather(
	game: Game,
	here: PlaceName,
	free: boolean,
	guests: Timers,
): readonly PropPlacement[] {
	const [flakes, setFlakes] = useState<readonly Flake[]>([]);
	/** Nach dem Regen: eine Pfütze auf der Wiese, bis sie trocknet. */
	const [puddle, setPuddle] = useState(false);
	const timers = useTimers();
	const fallTimer = useRef<number | undefined>(undefined);
	const puddleTimer = useRef<number | undefined>(undefined);
	/** Die ersten Tropfen dieses Schauers haben Mochipo schon getroffen. */
	const rainedOn = useRef(false);
	/**
	 * In diesem Besuch wurde auf der Wiese schon nach dem Wetter gesehen: einmal je Besuch,
	 * nicht nach jedem Spiel neu (sonst regnete es viel öfter als `rainChance`).
	 */
	const visitWeather = useRef(false);
	const fallen = useRef(0);
	const landedAt = useRef(0);
	const freeRef = useRef(free);
	freeRef.current = free;
	const hereRef = useRef(here);
	hereRef.current = here;

	function dry() {
		timers.cancel(puddleTimer.current);
		setPuddle(false);
	}

	/** Alles sofort weg, samt Pfütze. */
	function stop() {
		timers.cancel(fallTimer.current);
		setFlakes([]);
		dry();
	}

	function start(kind: Weather) {
		rainedOn.current = false;
		const style = FALLS[kind];
		const until = performance.now() + style.seconds * 1000;
		const fall = () => {
			if (hereRef.current !== "meadow") return;
			if (performance.now() > until) {
				if (kind === "rain") puddleUp();
				return;
			}
			const reach = game.stage.value?.reach() ?? REACH;
			const batch = Array.from({ length: style.batch }, () => {
				fallen.current += 1;
				return {
					name: `flake-${kind}-${fallen.current}`,
					x: (Math.random() * 2 - 1) * reach,
					sprite: style.sprite(),
					fall: style.fall,
				};
			});
			setFlakes((list) => [...list.slice(-AIRBORNE_MAX), ...batch]);
			fallTimer.current = timers.later(fall, style.every * 1000);
		};
		timers.cancel(fallTimer.current);
		fall();
	}

	/** Nach dem Schauer: eine Pfütze vor Mochipo, es hüpft hinein; sie trocknet nach einer Weile. */
	function puddleUp() {
		setPuddle(true);
		timers.cancel(puddleTimer.current);
		puddleTimer.current = timers.later(dry, TIMES.puddleSeconds * 1000);
		guests.later(() => {
			if (!freeRef.current || hereRef.current !== "meadow") return;
			const state = game.session.state.value;
			const waterbaby = state ? showing(traitsOf(state).waterbaby) > 0 : false;
			game.director.react(waterbaby ? SPLASH_LOVE : SPLASH);
		}, SPLASH_AFTER_MS);
	}

	// Was auf Mochipo landet, lässt es staunen oder kichern; am Boden ist es weg
	useLanded(game, "flake-", (name, caught) => {
		setFlakes((list) => list.filter((flake) => flake.name !== name));
		const at = performance.now();
		if (!caught || !freeRef.current) return;
		if (name.startsWith("flake-rain-")) {
			// Nur die ersten Tropfen, sonst kichert es den ganzen Schauer lang
			if (rainedOn.current) return;
			rainedOn.current = true;
			game.director.react(RAINED);
			return;
		}
		if (at - landedAt.current <= LANDED_PAUSE_MS) return;
		landedAt.current = at;
		game.director.react(name.startsWith("flake-leaves-") ? LEAFED : SNOWED);
	});

	// Ein neuer Besuch beginnt mit der Begrüßung: Dann darf es wieder Wetter geben
	const greeted = game.director.greeted.value;
	useEffect(() => {
		if (greeted) visitWeather.current = false;
	}, [greeted?.at]);

	// Auf der Wiese einmal je Besuch: im Winter Schnee, sonst manchmal Regen, im Herbst Blätter
	useEffect(() => {
		if (!free) return;
		const kind = weatherHere(
			here,
			new Date().getMonth(),
			visitWeather.current,
			Math.random(),
		);
		if (here === "meadow") visitWeather.current = true;
		if (kind) start(kind);
	}, [here, free]);

	// Spiel, Schlaf oder Quengeln: Das Wetter endet sofort
	useEffect(() => {
		if (!free) stop();
	}, [free]);
	// Wetter gibt es nur auf der Wiese: Wer geht, nimmt keine Flocken mit, die Pfütze trocknet
	useEffect(() => {
		if (here !== "meadow") stop();
	}, [here]);

	const props: PropPlacement[] = [];
	if (puddle && here === "meadow")
		props.push({
			name: PUDDLE,
			sprite: "puddle",
			kind: "fixed",
			x: 0,
			z: 0.12,
			h: 0,
		});
	for (const flake of flakes)
		props.push({
			name: flake.name,
			sprite: flake.sprite,
			kind: "petal",
			x: flake.x,
			z: 0.02,
			fall: flake.fall,
			quiet: true,
		});
	return props;
}
