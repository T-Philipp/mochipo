import { signal } from "@preact/signals";
import type { ComponentChildren } from "preact";
import { useEffect } from "preact/hooks";
import { isProud } from "../core/actions";
import type { SimulationEvent } from "../core/events";
import { traitsOf } from "../core/traits";
import type { CareKind, Level, PetState } from "../core/types";
import { fmt, t } from "../i18n";
import {
	backdropFor,
	characterFor,
	cleanliness,
	GROWN,
	isLow,
	moodFor,
	outcomeOf,
	REACTIONS,
	restLevel,
	speaks,
} from "../scene/expression";
import { type Look, lookFor } from "../scene/looks";
import type { MoodName } from "../scene/moods";
import {
	Egg,
	IconAge,
	IconBench,
	IconClean,
	IconClose,
	IconFood,
	IconHeart,
	IconInspect,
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
} from "../ui/icons";
import { Inspector } from "./Inspector";
import { current, newEgg, pet, refresh, takeEvents, write } from "./life";
import {
	benchCharacter,
	benchLook,
	benchScene,
	character,
	live,
	look,
	mode,
	mood,
	muted,
	ready,
	scene,
} from "./state";
import "./game.css";

/** So oft rechnet die Werkbank bis jetzt; im Zeitraffer ×3600 sind das 15 Spielminuten. */
const REFRESH_MS = 250;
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
	{ x: -0.48, row: 0.07 },
] as const;

type Chooser = "food" | "play" | undefined;
const chooser = signal(undefined as Chooser);
const statusOpen = signal(false);
const inspectorOpen = signal(false);
let shownMood: MoodName | undefined;
let playUntil = 0;
/** Solange eine Reaktion läuft, wartet ein Stimmungswechsel: Sonst bräche er sie ab. */
let busyUntil = 0;
/** Freude über Schlüpfen, neue Stufe oder Reifung, sobald die Figur geladen ist. */
let grownPending = false;
const timers = new Set<number>();

function later(action: () => void, milliseconds: number) {
	const id = window.setTimeout(() => {
		timers.delete(id);
		action();
	}, milliseconds);
	timers.add(id);
}

function react(reaction: NonNullable<(typeof REACTIONS)["ate"]>) {
	busyUntil = performance.now() + reaction.seconds * 1000;
	live.stage?.react(reaction);
}

/** Besondere Momente, die die Szene feiert – gemeldet vom Kern (M1.10). */
function isMoment(event: SimulationEvent): boolean {
	return (
		event.kind === "hatched" ||
		event.kind === "evolved" ||
		event.kind === "matured"
	);
}

const sameLook = (a: Look | undefined, b: Look | undefined) =>
	a?.figure === b?.figure &&
	a?.hue === b?.hue &&
	a?.saturation === b?.saturation;

/** Figur und Charakter passend zum Zustand; ein besonderer Moment wird gefeiert. */
function follow(state: PetState) {
	// Das Ei hat noch keine Figur: Die Bühne bleibt leer, das Ei ist ein gezeichnetes Bild
	const shown = lookFor(state.form, state.stage, state.growths);
	if (!sameLook(look.value, shown)) look.value = shown;
	const next = characterFor(traitsOf(state));
	if (character.value !== next) {
		character.value = next;
		live.stage?.setCharacter(next);
	}
	if (takeEvents().some(isMoment) && !state.death) grownPending = true;
}

/**
 * Bringt Stimmung und Szene auf den Stand des Kerns.
 * `quiet`: ohne Stimmungslaut, weil gleich eine Reaktion mit eigenem Laut folgt.
 * `now`: auch während einer laufenden Reaktion (bei einer neuen Aktion).
 */
function sync(quiet = false, now = false) {
	const state = current.value;
	const who = pet.value;
	if (mode.value !== "game" || !state || !who) return;
	follow(state);
	scene.value = backdropFor(
		state,
		!state.asleep && performance.now() < playUntil ? "meadow" : "room",
	);

	if (!live.stage) return;
	if (grownPending) {
		grownPending = false;
		shownMood = moodFor(state, who);
		live.stage.setMood(shownMood, true);
		react(GROWN);
		return;
	}
	const next = moodFor(state, who);
	if (next === shownMood) return;
	const wait = busyUntil - performance.now();
	if (!now && wait > 0) {
		later(sync, wait + 50);
		return;
	}
	shownMood = next;
	live.stage.setMood(next, quiet);
}

/** Pflege: ins Log schreiben, rechnen, Mochipo reagieren lassen. */
function perform(kind: Exclude<CareKind, "play">): void;
function perform(kind: "play", result: "won" | "lost"): void;
function perform(kind: CareKind, result?: "won" | "lost") {
	chooser.value = undefined;
	const refused =
		kind === "play"
			? write({ kind, result: result ?? "won" })
			: write({ kind } as { kind: Exclude<CareKind, "play"> });
	const outcome = outcomeOf(kind, refused !== undefined, result);
	const reaction = REACTIONS[outcome];
	if (outcome === "played" || outcome === "lost") {
		playUntil = performance.now() + PLAY_MS;
		later(sync, PLAY_MS + 50);
	}
	// Erst die Stimmung, dann die Reaktion darüber – und nie zwei Laute zugleich
	sync(speaks(reaction), true);
	if (reaction) react(reaction);
}

/** Lampe und Schlaf-Blase schalten das Licht um. */
function toggleLight(state: PetState) {
	perform(state.lightOn ? "light-off" : "light-on");
}

/** Antippen in der Szene ist Streicheln; abgelehnt zeigt Mochipo keine Freude. */
function stroke(): boolean {
	const refused = write({ kind: "stroke" });
	sync();
	return refused === undefined;
}

/** Verlässt den Entwurf: Zeitgeber stoppen, Werkbank so zeigen, wie sie war. */
function leave() {
	for (const id of timers) window.clearTimeout(id);
	timers.clear();
	chooser.value = undefined;
	statusOpen.value = false;
	inspectorOpen.value = false;
	shownMood = undefined;
	takeEvents();
	grownPending = false;
	busyUntil = 0;
	playUntil = 0;
	live.onPet = undefined;
	mode.value = "bench";
	scene.value = benchScene.value;
	look.value = benchLook.value;
	character.value = benchCharacter.value;
	live.stage?.setCharacter(benchCharacter.value);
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

const toggle = (which: Exclude<Chooser, undefined>) => () => {
	chooser.value = chooser.value === which ? undefined : which;
};

/** Abschied: Ursache, Alter, Form – und ein neues Ei. */
function Farewell(props: { state: PetState }) {
	const { death, livedMinutes, form: shown } = props.state;
	if (!death) return null;
	const cause =
		death.cause === "old-age" ? "oldAge" : (death.cause as "hunger");
	return (
		<div class="game-status game-farewell" role="dialog">
			<h2>{t("game.farewell.title")}</h2>
			<p>{t(`game.farewell.${cause}`)}</p>
			<p>
				{shown} · {t("game.days", { count: Math.floor(livedMinutes / 1440) })}
			</p>
			<button type="button" class="game-text" onClick={newEgg}>
				{t("game.farewell.newEgg")}
			</button>
		</div>
	);
}

/**
 * Entwurf des Hauptbildschirms (M0.6), seit M1.12 am echten Spielkern: vier
 * Bedürfnis-Blasen unten, dazu Anfassen in der Szene (Lampe, Häufchen, Mochipo selbst).
 * Erziehen und Medizin erscheinen nur im passenden Moment. Dazu die Kern-Werte mit
 * Zeitraffer (`Inspector.tsx`).
 */
export function Game() {
	const state = current.value;
	const who = pet.value;

	useEffect(() => {
		if (!current.value) newEgg();
		live.onPet = stroke;
		const update = () => {
			refresh(document.visibilityState === "visible");
			sync();
		};
		update();
		const timer = window.setInterval(update, REFRESH_MS);
		document.addEventListener("visibilitychange", update);
		return () => {
			window.clearInterval(timer);
			document.removeEventListener("visibilitychange", update);
			for (const id of timers) window.clearTimeout(id);
			timers.clear();
		};
	}, []);

	// Die Bühne ist da: Stimmung setzen
	const stageNumber = ready.value;
	useEffect(() => {
		if (stageNumber === 0) return;
		shownMood = undefined;
		sync();
	}, [stageNumber]);

	if (!state || !who) return null;
	const egg = state.stage === "egg";
	const awake = !state.asleep && !state.death && !state.vacation;
	const rest = restLevel(state, who);
	// Füllstände in Worten, für Vorlesehilfen: Die Blasen zeigen sie sonst nur als Farbe
	const levels = {
		hunger: t("game.level.hunger", { level: state.fullness }),
		mood: t("game.level.mood", { level: state.mood }),
		clean: t("game.level.clean", { level: cleanliness(state) }),
		sleep: t("game.level.sleep", { level: rest }),
	};
	function light() {
		if (state) toggleLight(state);
	}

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
				<button
					type="button"
					class="game-round"
					aria-label={t("game.inspect")}
					aria-expanded={inspectorOpen.value}
					onClick={() => {
						inspectorOpen.value = !inspectorOpen.value;
					}}
				>
					<IconInspect />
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

			{egg && (
				<button
					type="button"
					class="game-egg"
					aria-label={t("game.egg")}
					onClick={() => perform("stroke")}
				>
					<Egg />
				</button>
			)}

			<button
				type="button"
				class="game-lamp"
				data-on={state.lightOn}
				aria-label={t("game.light")}
				aria-pressed={state.lightOn}
				onClick={light}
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

			{awake && (state.whining || isProud(state) || state.illness) && (
				<div class="game-moment">
					{state.whining && (
						<button
							type="button"
							class="game-round"
							aria-label={t("game.scold")}
							onClick={() => perform("scold")}
						>
							<IconScold />
						</button>
					)}
					{isProud(state) && (
						<button
							type="button"
							class="game-round"
							aria-label={t("game.praise")}
							onClick={() => perform("praise")}
						>
							<IconPraise />
						</button>
					)}
					{state.illness && (
						<button
							type="button"
							class="game-round game-urgent"
							aria-label={t("game.medicine")}
							onClick={() => perform("medicine")}
						>
							<IconMedicine />
						</button>
					)}
				</div>
			)}

			{!egg && !state.death && (
				<div class="game-needs">
					<div class="game-cell">
						{chooser.value === "food" && (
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
							expanded={chooser.value === "food"}
							onPress={toggle("food")}
						>
							<IconFood />
						</Need>
					</div>
					<div class="game-cell">
						{/* Das Minispiel kommt in M2.6; bis dahin wählt man das Ergebnis */}
						{chooser.value === "play" && (
							<div class="game-chooser">
								<button
									type="button"
									class="game-text"
									onClick={() => perform("play", "won")}
								>
									{t("game.won")}
								</button>
								<button
									type="button"
									class="game-text"
									onClick={() => perform("play", "lost")}
								>
									{t("game.lost")}
								</button>
							</div>
						)}
						<Need
							kind="mood"
							level={state.mood}
							label={t("game.play")}
							filled={levels.mood}
							expanded={chooser.value === "play"}
							onPress={toggle("play")}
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
							level={rest}
							label={t("game.sleep")}
							filled={levels.sleep}
							onPress={light}
						>
							<IconSleep />
						</Need>
					</div>
				</div>
			)}

			{state.death && <Farewell state={state} />}

			{statusOpen.value && !state.death && (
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
							<Pips level={rest} />
						</li>
						<li>
							<IconAge />
							<span>
								{t("game.days", {
									count: Math.floor(state.livedMinutes / 1440),
								})}
							</span>
						</li>
						<li>
							<IconWeight />
							<span>
								{fmt.number(state.weight, { style: "unit", unit: "gram" })}
							</span>
						</li>
						<li aria-label={t("game.discipline")}>
							<IconPraise />
							<span>
								{fmt.number(state.discipline / 100, { style: "percent" })}
							</span>
						</li>
					</ul>
				</div>
			)}

			{inspectorOpen.value && (
				<Inspector
					state={state}
					pet={who}
					onClose={() => {
						inspectorOpen.value = false;
					}}
				/>
			)}
		</div>
	);
}
