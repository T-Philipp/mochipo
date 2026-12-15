import { signal } from "@preact/signals";
import type { ComponentChildren } from "preact";
import { useEffect } from "preact/hooks";
import { fmt, t } from "../i18n";
import { moodFor, REACTIONS, speaks } from "./expression";
import {
	IconAge,
	IconBench,
	IconClean,
	IconClose,
	IconFood,
	IconHeart,
	IconMedicine,
	IconPlay,
	IconPraise,
	IconScold,
	IconSleep,
	IconSnack,
	IconSound,
	IconWeight,
	Lamp,
	Poop,
} from "./icons";
import {
	act,
	cleanliness,
	isAsleep,
	isLow,
	type Level,
	type MockAction,
	mockAgeDays,
	mockWeight,
	tick,
} from "./mock";
import type { MoodName } from "./moods";
import {
	benchScene,
	game,
	live,
	mode,
	mood,
	muted,
	ready,
	scene,
} from "./state";
import "./game.css";

/** Ein Takt der Attrappe in Millisekunden: schnell, damit man alles in einer Minute sieht. */
const TICK_MS = 4000;
/** So lange zeigt die Szene nach dem Spielen die Wiese. */
const PLAY_MS = 3600;

/**
 * Plätze der Häufchen links neben Mochipo: Abstand von der Mitte und Reihe nach vorn,
 * in Szenen-Einheiten. Sie liegen außerhalb des Körpers der großen Form (Rand bei 0,25),
 * damit sie dem Streicheln keinen Tipp wegnehmen.
 */
const POOP_SPOTS = [
	{ x: -0.33, row: 0 },
	{ x: -0.43, row: 0 },
	{ x: -0.38, row: 0.07 },
] as const;

const chooser = signal(false);
const statusOpen = signal(false);
let shownMood: MoodName | undefined;
let playUntil = 0;
/** Solange eine Reaktion läuft, wartet ein Stimmungswechsel: Sonst bräche er sie ab. */
let busyUntil = 0;
const timers = new Set<number>();

function later(action: () => void, milliseconds: number) {
	const id = window.setTimeout(() => {
		timers.delete(id);
		action();
	}, milliseconds);
	timers.add(id);
}

/**
 * Bringt Stimmung und Szene auf den Stand der Attrappe.
 * `quiet`: ohne Stimmungslaut, weil gleich eine Reaktion mit eigenem Laut folgt.
 * `now`: auch während einer laufenden Reaktion (bei einer neuen Aktion).
 */
function sync(quiet = false, now = false) {
	if (mode.value !== "game") return;
	const state = game.value;
	if (isAsleep(state)) scene.value = "night";
	else scene.value = performance.now() < playUntil ? "meadow" : "room";

	const next = moodFor(state);
	if (next === shownMood || !live.stage) return;
	const wait = busyUntil - performance.now();
	if (!now && wait > 0) {
		later(sync, wait + 50);
		return;
	}
	shownMood = next;
	live.stage.setMood(next, quiet);
}

function perform(action: MockAction) {
	chooser.value = false;
	const { state, outcome } = act(game.value, action);
	game.value = state;
	const reaction = REACTIONS[outcome];
	if (outcome === "played") {
		playUntil = performance.now() + PLAY_MS;
		later(sync, PLAY_MS + 50);
	}
	// Erst die Stimmung, dann die Reaktion darüber – und nie zwei Laute zugleich
	sync(speaks(reaction), true);
	if (reaction) {
		busyUntil = performance.now() + reaction.seconds * 1000;
		live.stage?.react(reaction);
	}
}

/** Verlässt den Entwurf: Zeitgeber stoppen, Werkbank so zeigen, wie sie war. */
function leave() {
	for (const id of timers) window.clearTimeout(id);
	timers.clear();
	chooser.value = false;
	statusOpen.value = false;
	shownMood = undefined;
	busyUntil = 0;
	playUntil = 0;
	mode.value = "bench";
	scene.value = benchScene.value;
	if (mood.value) live.stage?.setMood(mood.value);
}

interface NeedProps {
	readonly kind: string;
	readonly level: Level;
	readonly label: string;
	/** Füllstand in Worten, für Vorlesehilfen. */
	readonly filled: string;
	/** Bei Blasen, die eine Auswahl öffnen: ob sie gerade offen ist. */
	readonly expanded?: boolean;
	readonly onPress: () => void;
	readonly children: ComponentChildren;
}

/** Bedürfnis-Blase: zeigt den Füllstand und öffnet die passende Pflege. */
function Need(props: NeedProps) {
	return (
		<button
			type="button"
			class="game-need"
			data-kind={props.kind}
			data-low={isLow(props.level)}
			style={`--fill:${props.level * 25}%`}
			aria-label={props.label}
			aria-description={props.filled}
			aria-expanded={props.expanded}
			onClick={props.onPress}
		>
			{props.children}
		</button>
	);
}

/** Füllstand als vier Punkte, für den Status. */
function Pips(props: { level: Level }) {
	return (
		<span class="game-pips" aria-hidden="true">
			{[1, 2, 3, 4].map((step) => (
				<i key={step} data-on={props.level - step + 1 > 0} />
			))}
		</span>
	);
}

/**
 * Entwurf des Hauptbildschirms (M0.6): vier Bedürfnis-Blasen unten, dazu Anfassen in der
 * Szene (Lampe, Häufchen, Mochipo selbst). Erziehen und Medizin erscheinen nur im
 * passenden Moment. Dahinter läuft eine Attrappe, nicht der Spielkern.
 */
export function Game() {
	const state = game.value;
	const asleep = isAsleep(state);
	// Füllstände in Worten, für Vorlesehilfen: Die Blasen zeigen sie sonst nur als Farbe
	const levels = {
		hunger: t("game.level.hunger", { level: state.fullness }),
		mood: t("game.level.mood", { level: state.mood }),
		clean: t("game.level.clean", { level: cleanliness(state) }),
		sleep: t("game.level.sleep", { level: state.energy }),
	};

	useEffect(() => {
		const timer = window.setInterval(() => {
			game.value = tick(game.value);
			// Ein neuer Moment (Quengeln, Krankheit) darf nicht hinter der Status-Karte liegen
			if (game.value.whining || game.value.sick) statusOpen.value = false;
			sync();
		}, TICK_MS);
		return () => {
			window.clearInterval(timer);
			for (const id of timers) window.clearTimeout(id);
			timers.clear();
		};
	}, []);

	// Neue Bühne (etwa nach einem Formwechsel): Stimmung neu setzen
	const stageNumber = ready.value;
	useEffect(() => {
		if (stageNumber === 0) return;
		shownMood = undefined;
		sync();
	}, [stageNumber]);

	return (
		<div class="game">
			<div class="game-top">
				<button
					type="button"
					class="game-round"
					aria-label={t("game.status")}
					aria-expanded={statusOpen.value}
					onClick={() => {
						statusOpen.value = !statusOpen.value;
					}}
				>
					<IconHeart />
				</button>
				<span class="game-gap" />
				<button
					type="button"
					class="game-round"
					aria-label={t("spike.sound")}
					aria-pressed={!muted.value}
					onClick={() => {
						muted.value = !muted.value;
					}}
				>
					<IconSound />
				</button>
				<button
					type="button"
					class="game-round"
					aria-label={t("game.bench")}
					onClick={leave}
				>
					<IconBench />
				</button>
			</div>

			<button
				type="button"
				class="game-lamp"
				data-on={state.lightOn}
				aria-label={t("game.light")}
				aria-pressed={state.lightOn}
				onClick={() => perform("light")}
			>
				<Lamp />
			</button>

			{POOP_SPOTS.slice(0, state.poops).map((spot) => (
				<button
					key={spot.x}
					type="button"
					class="game-poop"
					style={`--spot:${spot.x};--row:${spot.row}`}
					aria-label={t("game.clean")}
					onClick={() => perform("clean")}
				>
					<Poop />
				</button>
			))}

			{state.whining && !asleep && (
				<div class="game-moment">
					<button
						type="button"
						class="game-round"
						aria-label={t("game.scold")}
						onClick={() => perform("scold")}
					>
						<IconScold />
					</button>
					<button
						type="button"
						class="game-round"
						aria-label={t("game.praise")}
						onClick={() => perform("praise")}
					>
						<IconPraise />
					</button>
				</div>
			)}
			{state.sick && !asleep && (
				<div class="game-moment">
					<button
						type="button"
						class="game-round game-urgent"
						aria-label={t("game.medicine")}
						onClick={() => perform("medicine")}
					>
						<IconMedicine />
					</button>
				</div>
			)}

			<div class="game-needs">
				<div class="game-cell">
					{chooser.value && (
						<div class="game-chooser">
							<button
								type="button"
								class="game-round"
								aria-label={t("game.meal")}
								onClick={() => perform("meal")}
							>
								<IconFood />
							</button>
							<button
								type="button"
								class="game-round"
								aria-label={t("game.snack")}
								onClick={() => perform("snack")}
							>
								<IconSnack />
							</button>
						</div>
					)}
					<Need
						kind="hunger"
						level={state.fullness}
						label={t("game.feed")}
						filled={levels.hunger}
						expanded={chooser.value}
						onPress={() => {
							chooser.value = !chooser.value;
						}}
					>
						<IconFood />
					</Need>
				</div>
				<div class="game-cell">
					<Need
						kind="mood"
						level={state.mood}
						label={t("game.play")}
						filled={levels.mood}
						onPress={() => perform("play")}
					>
						<IconPlay />
					</Need>
				</div>
				<div class="game-cell">
					<Need
						kind="clean"
						level={cleanliness(state)}
						label={t("game.clean")}
						filled={levels.clean}
						onPress={() => perform("clean")}
					>
						<IconClean />
					</Need>
				</div>
				<div class="game-cell">
					<Need
						kind="sleep"
						level={state.energy}
						label={t("game.sleep")}
						filled={levels.sleep}
						onPress={() => perform("light")}
					>
						<IconSleep />
					</Need>
				</div>
			</div>

			{statusOpen.value && (
				<div class="game-status">
					<button
						type="button"
						class="game-round game-close"
						aria-label={t("game.close")}
						onClick={() => {
							statusOpen.value = false;
						}}
					>
						<IconClose />
					</button>
					<ul>
						<li aria-label={levels.hunger}>
							<IconFood />
							<Pips level={state.fullness} />
						</li>
						<li aria-label={levels.mood}>
							<IconPlay />
							<Pips level={state.mood} />
						</li>
						<li aria-label={levels.clean}>
							<IconClean />
							<Pips level={cleanliness(state)} />
						</li>
						<li aria-label={levels.sleep}>
							<IconSleep />
							<Pips level={state.energy} />
						</li>
						<li>
							<IconAge />
							<span>{t("game.days", { count: mockAgeDays(state) })}</span>
						</li>
						<li>
							<IconWeight />
							<span>
								{fmt.number(mockWeight(state), { style: "unit", unit: "gram" })}
							</span>
						</li>
					</ul>
				</div>
			)}
		</div>
	);
}
