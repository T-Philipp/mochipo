import { useEffect, useRef } from "preact/hooks";
import type { Level, PetState } from "../../core/types";
import { t } from "../../i18n";
import type { PropPlacement } from "../../scene/stage";
import type { Game } from "../game/game";
import { TIMELAPSE_SPEEDS } from "../game/game";
import {
	HOME,
	ITEMS,
	type Item,
	type ItemName,
	isDone,
	itemsAt,
	levelOf,
	NEEDS,
	type Need,
	PLACES,
	placeOf,
} from "../game/places";
import { SceneItem, useBoundProp } from "../game/SceneItem";
import { Wish } from "../game/Wish";
import {
	Ball,
	Egg,
	IconClean,
	IconCompanions,
	IconFood,
	IconHeart,
	IconHome,
	IconPlay,
	IconSettings,
	IconSleep,
	Lamp,
	Meal,
	Medicine,
	Poop,
	Snack,
	Sponge,
} from "../icons";
import type { Screen, ScreenProps } from "../nav";
import { TITLES } from "./titles";
import "../game/game.css";

/** Screens, die noch keinen Einstieg im Spiel haben (M2.6, M2.7); nur im Zeitraffer erreichbar. */
const WITHOUT_ENTRY: readonly Screen[] = [
	"minigame",
	"hatch",
	"evolve",
	"farewell",
];

/**
 * Plätze der Häufchen links neben Mochipo: Abstand von der Mitte und Reihe nach vorn, in
 * Szenen-Einheiten. Außerhalb des Körpers, damit sie dem Streicheln keinen Tipp wegnehmen.
 */
const POOP_SPOTS = [
	{ x: -0.3, row: 0.02 },
	{ x: -0.42, row: 0.03 },
	{ x: -0.24, row: 0.14 },
	{ x: -0.38, row: 0.16 },
] as const;

/** Nach einem Treffer zählt der nächste erst nach dieser Pause (ms): Ein Ball springt oft mehrmals. */
const HIT_PAUSE_MS = 1500;

/** Nachdem das Bedürfnis eines Orts gestillt ist, so lange bis zur Rückkehr (ms, Platzhalter). */
const RETURN_AFTER_MS = 600;

const NEED_ICONS = {
	hunger: IconFood,
	mood: IconPlay,
	clean: IconClean,
	sleep: IconSleep,
} as const;

const ITEM_ICONS: Readonly<Record<ItemName, () => preact.JSX.Element>> = {
	meal: Meal,
	snack: Snack,
	medicine: Medicine,
	sponge: Sponge,
	ball: Ball,
	toy: Ball,
	lamp: Lamp,
};

/** Bedürfnis-Blase: zeigt den Füllstand und führt an den passenden Ort. */
function NeedBubble(props: {
	need: Need;
	level: Level;
	here: boolean;
	onPress: () => void;
}) {
	const Icon = NEED_ICONS[props.need];
	return (
		<button
			type="button"
			class="need"
			data-kind={props.need}
			data-low={props.level <= 1}
			aria-current={props.here ? "location" : undefined}
			style={`--fill:${props.level * 25}%`}
			aria-label={t(`home.need.${props.need}`)}
			aria-description={t(`home.level.${props.need}`, { level: props.level })}
			onClick={props.onPress}
		>
			<Icon />
		</button>
	);
}

function itemLabel(name: ItemName, state: PetState): string {
	if (name === "lamp")
		return state.lightOn ? t("home.item.lampOn") : t("home.item.lampOff");
	return t(`home.item.${name}`);
}

/** Ein Häufchen auf der Bühne; antippen macht sauber. */
function PoopButton(props: { game: Game; index: number }) {
	const button = useRef<HTMLButtonElement>(null);
	useBoundProp(props.game, `poop-${props.index}`, button);
	const spot = POOP_SPOTS[props.index] ?? POOP_SPOTS[0];
	return (
		<button
			ref={button}
			type="button"
			class="scene-item poop"
			style={`--x:${spot.x};--y:${spot.row}`}
			aria-label={t("home.poop")}
			onClick={() => {
				props.game.director.perform("clean");
			}}
		>
			<div class="scene-item-art">
				<Poop />
			</div>
		</button>
	);
}

/** Abschied, Platzhalter bis M2.7: Ursache, Alter – und ein neues Ei. */
function Farewell(props: { state: PetState; onNewEgg: () => void }) {
	const { death, livedMinutes } = props.state;
	if (!death) return null;
	const cause = death.cause === "old-age" ? "oldAge" : death.cause;
	return (
		<div class="card farewell" role="dialog" aria-labelledby="farewell-title">
			<h2 id="farewell-title">{t("home.farewell.title")}</h2>
			<p>{t(`home.farewell.${cause}`)}</p>
			<p>
				{t("home.farewell.days", { count: Math.floor(livedMinutes / 1440) })}
			</p>
			<button type="button" class="pill" onClick={props.onNewEgg}>
				{t("home.farewell.newEgg")}
			</button>
		</div>
	);
}

/**
 * Hauptbildschirm (M2.4): Szene mit Mochipo, unten die vier Bedürfnis-Blasen. Jede Blase
 * zeigt ihren Füllstand und führt an ihren Ort (`places.ts`); gepflegt wird dort mit der
 * Hand. Antippen von Mochipo ist Streicheln, im stolzen Moment Loben. Quengelt es, steht
 * ein Wunsch über ihm: wegwischen heißt Nein. Liegt ein Overlay darüber, bleibt der
 * Hauptbildschirm sichtbar, ist aber nicht bedienbar (`inert`).
 */
export function Home({
	nav,
	game,
	inert = false,
}: ScreenProps & { game: Game; inert?: boolean }) {
	const { session, director, place } = game;
	const state = session.state.value;
	const pet = session.pet.value;
	const phase = session.phase.value;
	const here = place.value;
	const returning = useRef<number | undefined>(undefined);
	const lastHit = useRef(0);

	useEffect(
		() => () => {
			window.clearTimeout(returning.current);
		},
		[],
	);

	// Ein Ball hat Mochipo getroffen: Auf der Wiese ist das Spielen, im Zimmer nur Freude
	const hit = game.propHit.value;
	useEffect(() => {
		if (!hit || hit.at - lastHit.current < HIT_PAUSE_MS) return;
		lastHit.current = hit.at;
		if (hit.name === "ball" || hit.name === "toy") use(hit.name);
	}, [hit]);

	// Was auf der Bühne liegt: die Gegenstände des Orts und im Zimmer die Häufchen
	const stage = game.stage.value;
	const onStage: PropPlacement[] = [];
	if (state && !state.death && state.stage !== "egg") {
		for (const name of itemsAt(here, state)) {
			const { prop, x, y }: Item = ITEMS[name];
			if (prop)
				onStage.push({ name, sprite: prop.sprite, kind: prop.kind, x, z: y });
		}
		if (PLACES[here].poops)
			POOP_SPOTS.slice(0, state.poops).forEach((spot, index) => {
				onStage.push({
					name: `poop-${index}`,
					sprite: "poop",
					kind: "thing",
					x: spot.x,
					z: spot.row,
				});
			});
	}
	const placements = onStage.map((prop) => prop.name).join(" ");
	useEffect(() => {
		stage?.setProps(onStage);
	}, [stage, placements]);

	// Escape führt von einem Ort zurück ins Zimmer
	useEffect(() => {
		if (here === HOME || inert) return;
		const onKey = (event: KeyboardEvent) => {
			if (event.key === "Escape" && !event.defaultPrevented) goTo(HOME);
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [here, inert]);

	function goTo(next: typeof here) {
		window.clearTimeout(returning.current);
		place.value = next;
		game.stage.value?.attend();
	}

	/** Nach einer Pflege: Ist das Bedürfnis des Orts gestillt, geht es zurück ins Zimmer. */
	function afterCare(seconds: number) {
		const now = session.state.value;
		const who = session.pet.value;
		if (!now || !who || !isDone(place.value, now, who)) return;
		window.clearTimeout(returning.current);
		returning.current = window.setTimeout(
			() => {
				place.value = HOME;
			},
			seconds * 1000 + RETURN_AFTER_MS,
		);
	}

	function use(name: ItemName) {
		const current = session.state.value;
		if (!current) return;
		const { care } = ITEMS[name];
		if (care === undefined) {
			// Der Ball im Zimmer: nur Freude, kein Eintrag im Log
			director.react({
				seconds: 1.4,
				eyes: "happy",
				mouth: "grin",
				clip: "hop",
			});
			return;
		}
		if (care === "light") {
			director.perform(current.lightOn ? "light-off" : "light-on");
			return;
		}
		const { outcome, seconds } =
			care === "play"
				? director.perform("play", "won")
				: director.perform(care);
		if (outcome !== "refused") afterCare(seconds);
	}

	if (phase === "broken")
		return (
			<section class="column home" inert={inert}>
				<h1 class="visually-hidden" tabIndex={-1}>
					{TITLES.home()}
				</h1>
				<p class="card notice" role="alert">
					{t("home.broken")}
				</p>
			</section>
		);
	if (!state || !pet) return null;

	const egg = state.stage === "egg";
	const alive = !state.death;
	const awake = alive && !state.asleep && !state.vacation;
	const located = game.stage.value?.locate();
	const wishTop = located ? located.body.top - 40 : undefined;
	const items = alive && !egg ? itemsAt(here, state) : [];

	return (
		<section class="column home" inert={inert} data-place={here}>
			<h1 class="visually-hidden" tabIndex={-1}>
				{TITLES.home()}
			</h1>

			<div class="home-top">
				{here !== HOME && (
					<button
						type="button"
						class="round"
						aria-label={t("home.back")}
						onClick={() => goTo(HOME)}
					>
						<IconHome />
					</button>
				)}
				<button
					type="button"
					class="round"
					aria-label={t("home.status")}
					onClick={() => nav.go("status")}
				>
					<IconHeart />
				</button>
				<span class="home-gap" />
				<button
					type="button"
					class="round"
					aria-label={TITLES.companions()}
					onClick={() => nav.go("companions")}
				>
					<IconCompanions />
				</button>
				<button
					type="button"
					class="round"
					aria-label={TITLES.settings()}
					onClick={() => nav.go("settings")}
				>
					<IconSettings />
				</button>
			</div>

			{phase === "unsaved" && (
				<p class="notice-pill" role="status">
					{t("home.unsaved")}
				</p>
			)}

			{game.timelapse && (
				<Timelapse game={game} onScreen={(screen) => nav.go(screen)} />
			)}

			{egg && (
				<button
					type="button"
					class="egg"
					aria-label={t("home.egg")}
					onClick={(event) => {
						session.write({ kind: "stroke" });
						director.sync();
						const shell = event.currentTarget;
						shell.classList.remove("egg-wobble");
						void shell.offsetWidth;
						shell.classList.add("egg-wobble");
					}}
				>
					<Egg />
				</button>
			)}

			{PLACES[here].poops &&
				alive &&
				POOP_SPOTS.slice(0, state.poops).map((spot, index) => (
					<PoopButton key={spot.x} game={game} index={index} />
				))}

			{items.map((name) => {
				const Icon = ITEM_ICONS[name];
				return (
					<SceneItem
						key={`${here}-${name}`}
						name={name}
						game={game}
						label={itemLabel(name, state)}
						onUse={use}
					>
						<div
							class="scene-item-art"
							data-on={name === "lamp" && state.lightOn}
						>
							<Icon />
						</div>
					</SceneItem>
				);
			})}

			{awake && state.whining && (
				<Wish
					key={state.whining.since}
					wants={state.whining.since % 2 === 0 ? "snack" : "ball"}
					label={t("home.wish")}
					top={wishTop}
					onRefuse={() => {
						director.perform("scold");
					}}
				/>
			)}

			{alive && !egg && (
				<nav class="needs" aria-label={t("screen.home")}>
					{NEEDS.map((need) => (
						<NeedBubble
							key={need}
							need={need}
							level={levelOf(need, state, pet)}
							here={placeOf(need) === here}
							onPress={() => {
								const target = placeOf(need);
								goTo(target === here && target !== HOME ? HOME : target);
							}}
						/>
					))}
				</nav>
			)}

			{!alive && (
				<Farewell
					state={state}
					onNewEgg={() => {
						place.value = HOME;
						void session.newEgg();
					}}
				/>
			)}
		</section>
	);
}

/** Zeitraffer, nur unter `/?zeitraffer`: Geschwindigkeit und die Screens ohne Einstieg. */
function Timelapse(props: { game: Game; onScreen: (screen: Screen) => void }) {
	const timelapse = props.game.timelapse;
	if (!timelapse) return null;
	return (
		<fieldset class="timelapse" aria-label={t("home.timelapse.label")}>
			{TIMELAPSE_SPEEDS.map((speed) => (
				<button
					key={speed}
					type="button"
					class="chip"
					aria-pressed={timelapse.speed.value === speed}
					onClick={() => timelapse.setSpeed(speed)}
				>
					{t("home.timelapse.speed", { speed })}
				</button>
			))}
			<details>
				<summary>{t("home.timelapse.screens")}</summary>
				{WITHOUT_ENTRY.map((screen) => (
					<button
						key={screen}
						type="button"
						class="chip"
						onClick={() => props.onScreen(screen)}
					>
						{TITLES[screen]()}
					</button>
				))}
			</details>
		</fieldset>
	);
}
