import { signal } from "@preact/signals";
import type { ComponentChildren } from "preact";
import { useEffect } from "preact/hooks";
import { fmt, t } from "../i18n";
import type { Reaction } from "./character";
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
	moodFor,
	type Outcome,
	tick,
} from "./mock";
import type { MoodName } from "./moods";
import { game, live, mode, mood, muted, ready, scene } from "./state";
import "./game.css";

/** Ein Takt der Attrappe in Millisekunden: schnell, damit man alles in einer Minute sieht. */
const TICK_MS = 4000;
/** So lange zeigt die Szene nach dem Spielen die Wiese. */
const PLAY_MS = 3600;

/** Mochipos Reaktion je Ergebnis einer Aktion. Katalog der Szene, nicht der Spiellogik. */
const REACTIONS: Readonly<Partial<Record<Outcome, Reaction>>> = {
	ate: { seconds: 1.7, mouth: "tiny", clip: "chew" },
	snacked: { seconds: 1.7, eyes: "happy", mouth: "tiny", clip: "chew" },
	refused: { seconds: 1.4, mouth: "flat", clip: "wiggle" },
	played: {
		seconds: 2.8,
		eyes: "happy",
		mouth: "grin",
		effects: ["sparkles"],
		clip: "hop",
		sound: "giggle",
	},
	cleaned: {
		seconds: 2.2,
		eyes: "closed",
		mouth: "smile",
		effects: ["sleep", "sparkles"],
		sound: "hum",
	},
	healed: {
		seconds: 2.2,
		eyes: "closed",
		mouth: "smile",
		effects: ["sparkles"],
		sound: "sigh",
	},
	scolded: { seconds: 1.8, eyes: "closed", mouth: "flat", sound: "whimper" },
	praised: {
		seconds: 2.2,
		eyes: "happy",
		mouth: "smile",
		effects: ["hearts"],
		sound: "coo",
	},
};

/** Plätze der Häufchen neben Mochipo, in Szenen-Einheiten ab der Mitte. */
const POOP_SPOTS = [-0.36, -0.22, -0.44] as const;

const chooser = signal(false);
const statusOpen = signal(false);
let shownMood: MoodName | undefined;
let playUntil = 0;

/** Bringt Stimmung und Szene auf den Stand der Attrappe. */
function sync() {
	const state = game.value;
	const next = moodFor(state);
	if (next !== shownMood && live.stage) {
		shownMood = next;
		live.stage.setMood(next);
	}
	if (isAsleep(state)) scene.value = "night";
	else scene.value = performance.now() < playUntil ? "meadow" : "room";
}

function perform(action: MockAction) {
	chooser.value = false;
	const { state, outcome } = act(game.value, action);
	game.value = state;
	if (outcome === "played") {
		playUntil = performance.now() + PLAY_MS;
		window.setTimeout(sync, PLAY_MS + 50);
	}
	sync();
	const reaction = REACTIONS[outcome];
	if (reaction) live.stage?.react(reaction);
}

interface NeedProps {
	readonly kind: string;
	readonly level: Level;
	readonly label: string;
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

	useEffect(() => {
		const timer = window.setInterval(() => {
			game.value = tick(game.value);
			sync();
		}, TICK_MS);
		return () => window.clearInterval(timer);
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
					onClick={() => {
						// Zurück in der Werkbank gilt wieder die dort gewählte Stimmung
						mode.value = "bench";
						shownMood = undefined;
						if (mood.value) live.stage?.setMood(mood.value);
					}}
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
					key={spot}
					type="button"
					class="game-poop"
					style={`--spot:${spot}`}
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
						onPress={() => perform("clean")}
					>
						<IconClean />
					</Need>
				</div>
				<div class="game-cell">
					<Need
						kind="sleep"
						level={state.energy}
						label={t("game.light")}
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
						<li>
							<IconFood />
							<Pips level={state.fullness} />
						</li>
						<li>
							<IconPlay />
							<Pips level={state.mood} />
						</li>
						<li>
							<IconClean />
							<Pips level={cleanliness(state)} />
						</li>
						<li>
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
								{t("game.grams", { grams: fmt.number(mockWeight(state)) })}
							</span>
						</li>
					</ul>
				</div>
			)}
		</div>
	);
}
