import { signal } from "@preact/signals";
import { useEffect, useRef, useState } from "preact/hooks";
import { BALANCE } from "../../core/balance";
import { localDay } from "../../core/time";
import type { Level, PetState } from "../../core/types";
import { fmt, formName, formReason, t } from "../../i18n";
import { moodFor } from "../../scene/expression";
import {
	FAVORITE,
	FOUND,
	PUSH,
	REACTIONS,
	TIDY,
	TRICK_SHOWS,
} from "../../scene/reactions";
import type { PropPlacement } from "../../scene/stage";
import { BlossomField, useBlossoms } from "../game/BlossomField";
import { BubbleField, useBubbles } from "../game/BubbleField";
import { bathingOf } from "../game/bath";
import { canPlay } from "../game/blossoms";
import type { DemoMoment, Memory } from "../game/director";
import { EventField, useEvents } from "../game/EventField";
import { FriendlyWish, useWishes } from "../game/FriendlyWish";
import {
	FINDS,
	type Find,
	findSpot,
	isLate,
	pickFind,
	SHELF,
	shelfHere,
	shelfSpot,
} from "../game/finds";
import { type Game, TIMELAPSE_SPEEDS } from "../game/game";
import type { AwayLine } from "../game/greeting";
import { HideField, useHide } from "../game/HideField";
import { InstallCard, useInstallHint } from "../game/InstallHint";
import { startLife } from "../game/life";
import { dishesOf, favoriteOf, mealOf } from "../game/meals";
import {
	callsOf,
	HOME,
	ITEMS,
	type Item,
	type ItemName,
	itemsAt,
	levelOf,
	NEEDS,
	type Need,
	PLACES,
	type PlaceName,
	placeOf,
} from "../game/places";
import { RecipeField, useRecipe } from "../game/RecipeField";
import { SceneItem, useBoundProp } from "../game/SceneItem";
import { livedDays, vacationDaysLeft } from "../game/status";
import { TrickField, useTricks } from "../game/TrickField";
import { currentTrick, learned, pickShow, practisedOn } from "../game/tricks";
import { Wish } from "../game/Wish";
import { gameAt } from "../game/wishes";
import {
	IconClean,
	IconCompanions,
	IconFood,
	IconHeart,
	IconHome,
	IconLight,
	IconPlay,
	IconSettings,
	IconSleep,
	IconSuitcase,
} from "../icons";
import { ROOT, type ScreenProps } from "../nav";
import { TITLES } from "./titles";
import "../game/game.css";

/**
 * Plätze der Häufchen im Zimmer: Abstand von der Mitte und Reihe nach vorn, in
 * Szenen-Einheiten. Vorn am Boden links und rechts von Mochipo, außerhalb des Körpers (sonst
 * nähmen sie dem Streicheln einen Tipp weg), nicht auf der Turnmatte (x −0,3, weiter hinten),
 * nicht unter der Lampe (x 0,38) oder dem Ball (x −0,36) und nicht bei den Fundstücken ganz
 * vorn (Philipp, 2026-12-19: Er traf die Matte statt der Häufchen). Ihre Knöpfe stehen im
 * Dokument nach denen der Gegenstände und gehen deshalb vor, auch wenn der Ball dazurollt.
 */
const POOP_SPOTS = [
	{ x: 0.22, row: 0.2 },
	{ x: -0.2, row: 0.22 },
	{ x: 0.16, row: 0.3 },
	{ x: -0.14, row: 0.31 },
] as const;

/** Nach einem Treffer zählt der nächste erst nach dieser Pause (ms): Ein Ball springt oft mehrmals. */
const HIT_PAUSE_MS = 1500;
/** Kurze Vibration, wenn eine Blase neu ruft (Android, M2.10): zweimal 40 ms (Platzhalter). */
const CALL_VIBRATION = [40, 60, 40];
/** So lange nach dem Schlüpfen gilt der Fingerzeig der Hunger-Blase. */
const HINT_MS = 4000;
/** So lange nach dem Sieg zeigt Mochipo seinen Fund: erst freut es sich über den Sieg (ms). */
const FIND_AFTER_MS = 3000;
/** So lange nach einem eigenen Stups zählt ein Balltreffer nicht (ms). */
const SELF_NUDGE_MS = 4000;
/** So lange steht der Name der neuen Form über Mochipo (Platzhalter). */
const NAME_MS = 3500;
/** So lange, wenn der Grund darunter steht (BZ, Platzhalter, wie in `game.css`): Zeit zum Lesen. */
const REASON_MS = 6500;
/** So lange steht die kleine Zeile der Begrüßung über Mochipo (Platzhalter, wie in `game.css`). */
const LINE_MS = 5000;
/** So lange gilt die Rückfrage „Wirklich neu?“ im Zeitraffer (ms). */
const RESTART_SURE_MS = 4000;

/** Momente zum Vorführen im Zeitraffer (Q8). */
const DEMOS: readonly DemoMoment[] = [
	"hatch",
	"evolve",
	"mature",
	"age",
	"farewell",
];
/** So lange nach dem Abschied, bis „Neues Ei“ erscheint (Platzhalter). */
const NEW_EGG_MS = 3000;
/** So lange nach dem Beginn der Freude schubst Mochipo den Ball zurück (Anteil, Platzhalter). */
const PUSH_AFTER = 0.45;
/** So lange fliegt der zurückgeschubste Ball (Sekunden, Platzhalter). */
const PUSH_FLIGHT = 0.6;

const NEED_ICONS = {
	hunger: IconFood,
	mood: IconPlay,
	clean: IconClean,
	sleep: IconSleep,
} as const;

/** Bedürfnis-Blase: zeigt den Füllstand und führt an den passenden Ort. */
function NeedBubble(props: {
	need: Need;
	level: Level;
	/** Die Blase ruft: Hier ist etwas zu tun. */
	calls: boolean;
	/** Nur Schlaf: Mochipo schläft bei Licht – ein kleines Zeichen sagt es. */
	lightStillOn?: boolean;
	here: boolean;
	/** Mochipo schläft: Die Blase ist gedämpft und führt nirgendwohin (J4). */
	resting: boolean;
	/** Eben geschlüpft: Die Blase hüpft einmal, als Fingerzeig (M2.7). */
	hint?: boolean;
	onPress: () => void;
}) {
	const Icon = NEED_ICONS[props.need];
	// Zählt die Wechsel des Pegels: Mit jedem entsteht die Flüssigkeit neu und schwappt einmal
	const changes = useRef({ level: props.level, count: 0 });
	if (changes.current.level !== props.level)
		changes.current = {
			level: props.level,
			count: changes.current.count + 1,
		};
	const { count } = changes.current;
	const fill = t(`home.level.${props.need}`, { level: props.level });
	const level = props.lightStillOn
		? `${fill}. ${t("home.lightStillOn")}`
		: fill;
	return (
		<button
			type="button"
			class="need"
			data-kind={props.need}
			data-low={!props.resting && props.calls}
			data-hint={props.hint || undefined}
			aria-disabled={props.resting || undefined}
			aria-current={props.here ? "location" : undefined}
			style={`--level:${props.level / 4}`}
			aria-label={t(`home.need.${props.need}`)}
			aria-description={props.resting ? `${level}. ${t("home.asleep")}` : level}
			onClick={() => {
				if (!props.resting) props.onPress();
			}}
		>
			<span
				class="need-liquid"
				key={count}
				data-slosh={count > 0 || undefined}
			/>
			<Icon />
			{props.lightStillOn && (
				<span class="need-badge">
					<IconLight />
				</span>
			)}
		</button>
	);
}

/** An welchem Tag Mochipo zuletzt von sich aus „üben?“ gefragt hat (nur auf diesem Gerät, M2.17). */
const PRACTICE_KEY = "mochipo-wunsch-ueben";
/** Der Zeitraffer hat seine eigene Uhr und darum einen eigenen Schlüssel. */
const practiceKey = (game: Game) =>
	game.timelapse ? `${PRACTICE_KEY}-zeitraffer` : PRACTICE_KEY;

function practiceAskedOn(game: Game): number | undefined {
	try {
		const value = Number(localStorage.getItem(practiceKey(game)));
		return Number.isFinite(value) && value > 0 ? value : undefined;
	} catch {
		return undefined;
	}
}

function rememberPracticeAsked(game: Game, day: number) {
	try {
		localStorage.setItem(practiceKey(game), String(day));
	} catch {
		// Ohne Speicher fragt Mochipo eben öfter
	}
}

/** Das Gericht auf diesem Teller (M3.13, AX3); `undefined`, wenn es kein Teller ist. */
function dishOn(name: ItemName, eaten: number): string | undefined {
	const [right, left] = dishesOf(eaten);
	if (name === "meal") return right;
	if (name === "meal-2") return left;
	return undefined;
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
		></button>
	);
}

/** Text der kleinen Zeile nach der Begrüßung (M2.8). */
function awayText(line: AwayLine): string {
	return line.kind === "sleeping"
		? t("away.sleeping", { count: line.hours })
		: t("away.slept", { count: line.hours });
}

/**
 * Erinnerungskarte nach dem Abschied (M2.7 c): Form, Alter, ein freundlicher Satz und die
 * Ursache sanft gesagt. „Neues Ei“ erscheint eben nach dem Abschied erst nach ein paar
 * Sekunden, damit der Moment nicht weggeklickt wird.
 */
function MemoryCard(props: { memory: Memory; onNewEgg: () => void }) {
	const { memory } = props;
	const [ready, setReady] = useState(!memory.fresh);
	useEffect(() => {
		if (ready) return;
		const id = window.setTimeout(() => setReady(true), NEW_EGG_MS);
		return () => window.clearTimeout(id);
	}, [ready]);
	const cause = memory.cause === "old-age" ? "oldAge" : memory.cause;
	return (
		<div class="card farewell" role="dialog" aria-labelledby="farewell-title">
			<h2 id="farewell-title">{t("home.farewell.title")}</h2>
			<p class="farewell-form">{formName(memory.form)}</p>
			<p>
				{t("home.farewell.days", {
					count: livedDays(memory.livedMinutes),
				})}{" "}
				{t(`home.farewell.${cause}`)}
			</p>
			{memory.tricks.length > 0 && (
				<p>
					{t("home.farewell.tricks", {
						list: fmt.list(memory.tricks.map((trick) => t(`trick.${trick}`))),
					})}
				</p>
			)}
			<p>{t("home.farewell.thanks")}</p>
			{ready && (
				<button type="button" class="pill" onClick={props.onNewEgg}>
					{memory.demo ? t("home.farewell.back") : t("home.farewell.newEgg")}
				</button>
			)}
		</div>
	);
}

/**
 * Unlesbarer Spielstand (M2.13): Nichts ist gelöscht. Wer neu anfangen will, bestätigt es
 * einmal; verworfen wird nur das kaputte Spiel, die Erinnerungen bleiben.
 */
function BrokenCard(props: { onStartOver: () => void }) {
	const [sure, setSure] = useState(false);
	return (
		<div
			class="card farewell"
			role="alertdialog"
			aria-labelledby="broken-title"
		>
			<h2 id="broken-title">{t("home.broken.title")}</h2>
			<p>{sure ? t("home.broken.sure") : t("home.broken.text")}</p>
			{sure ? (
				<div class="card-actions">
					<button type="button" class="pill" onClick={() => setSure(false)}>
						{t("home.broken.cancel")}
					</button>
					<button
						type="button"
						class="pill pill-strong"
						onClick={props.onStartOver}
					>
						{t("home.broken.confirm")}
					</button>
				</div>
			) : (
				<button type="button" class="pill" onClick={() => setSure(true)}>
					{t("home.broken.startOver")}
				</button>
			)}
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
	const lastHit = useRef(0);
	// Spielen geht nur, solange Mochipo kann und der Hauptbildschirm bedienbar ist
	const canPlayNow = !inert && state !== undefined && canPlay(state);
	// Minispiel „Blüten fangen“ und Verstecken (M2.15 a2) auf der Wiese
	const onMeadow = here === "meadow" && canPlayNow;
	const blossoms = useBlossoms(game, onMeadow);
	const hide = useHide(game, onMeadow);
	// Seifenblasen im Bad (M2.15 a3)
	const bubbles = useBubbles(game, here === "bath" && canPlayNow);
	// Kunststücke üben auf der Turnmatte im Zimmer (M2.17)
	const tricks = useTricks(game, here === HOME && canPlayNow);
	// Küchenspiel „Rezept“ ab der Jugend (M3.23, BP)
	const recipe = useRecipe(game, here === "kitchen" && canPlayNow);
	const playing =
		blossoms.round !== undefined ||
		hide.round !== undefined ||
		bubbles.round !== undefined ||
		tricks.round !== undefined ||
		recipe.round !== undefined;
	// Einmaliger Hinweis aufs Installieren (CO): im Zimmer, ohne Screen darüber, ohne Spiel, ohne großen
	// Moment oder Abschied, und nur, solange Mochipo lebt
	const installHint = useInstallHint(
		game,
		!inert &&
			nav.screen.value === ROOT &&
			here === HOME &&
			!playing &&
			state !== undefined &&
			!state.death &&
			!director.staged.value &&
			!director.memory.value,
	);
	// Frei für Einfälle und Wünsche: kein Spiel, kein Quengeln, kein Schlaf
	const free = canPlayNow && !playing && !state.whining && !state.asleep;
	// Mochipo lebt sichtbar (M2.15 d): Einfälle, wenn man es in Ruhe lässt und es ihm gut geht
	const lifeReady = useRef(signal(false)).current;
	const lifePlace = useRef(signal<PlaceName>(here)).current;
	lifeReady.value =
		free &&
		pet !== undefined &&
		["content", "happy"].includes(moodFor(state, pet));
	lifePlace.value = here;
	const life = useRef<ReturnType<typeof startLife> | undefined>(undefined);
	useEffect(() => {
		const started = startLife(game, lifeReady, lifePlace);
		life.current = started;
		const touch = () => started.touch();
		window.addEventListener("pointerdown", touch);
		return () => {
			window.removeEventListener("pointerdown", touch);
			started.stop();
		};
	}, []);

	// Fundstücke (M2.15 e): Nach einer gewonnenen Runde findet Mochipo manchmal etwas Neues
	const [found, setFound] = useState<{ find: Find; at: number } | undefined>(
		undefined,
	);
	const acted = director.acted.value;
	const findTimer = useRef<number | undefined>(undefined);
	useEffect(() => () => window.clearTimeout(findTimer.current), []);
	useEffect(() => {
		if (acted?.act !== "won") return;
		// Erst nach der Freude über den Sieg; eine Berührung dazwischen hebt den Fund nicht auf
		window.clearTimeout(findTimer.current);
		findTimer.current = window.setTimeout(() => {
			const pet = session.pet.value;
			const state = session.state.value;
			if (!pet || !state) return;
			// Späte Funde nur als Erwachsener und höchstens alle paar Tage (M3.23)
			const day = localDay(pet, state.minute, state.utcOffsetMinutes);
			const find = pickFind(pet.finds ?? [], Math.random(), Math.random(), {
				stage: state.stage,
				day,
				lateFindDay: pet.lateFindDay,
			});
			if (!find) return;
			session.addFind(find, isLate(find) ? day : undefined);
			director.react(FOUND);
			setFound({ find, at: performance.now() });
		}, FIND_AFTER_MS);
	}, [acted]);

	// Mochipos Wünsche (M2.15 b); auf der Wiese starten sie Verstecken oder Blüten fangen
	// Kleine Ereignisse (M2.17 Schritt 2): Vogel, Schmetterling, Traum, Schnee; ein Wunsch geht vor
	const wishShown = useRef(false);
	const events = useEvents(game, here, free, () => wishShown.current);
	// Während ein Gast da ist, bleibt Mochipo bei ihm, statt eigene Einfälle zu haben
	if (events.current) lifeReady.value = false;
	// Kunststücke (M2.17, AO4): Heute zählt noch eine Übung? Dann funkelt die Matte, und Mochipo
	// fragt einmal am Tag von sich aus „üben?“
	const today =
		state && pet ? localDay(pet, state.minute, state.utcOffsetMinutes) : -1;
	const trickToday = state && pet ? currentTrick(pet.tricks, state) : undefined;
	const practiceOpen =
		here === HOME &&
		canPlayNow &&
		!state.whining &&
		trickToday !== undefined &&
		!practisedOn(pet?.tricks, trickToday, today);
	const askedToday = practiceAskedOn(game) === today;
	const wishes = useWishes(
		game,
		here,
		free && events.current === undefined && !events.waiting,
		here === "meadow"
			? { hide: () => hide.start(), blossoms: () => blossoms.start() }
			: here === "bath"
				? { bubbles: () => bubbles.start() }
				: here === "kitchen"
					? state && gameAt("recipe", state.stage)
						? { recipe: () => recipe.start() }
						: {}
					: practiceOpen && !askedToday
						? { tricks: () => tricks.start() }
						: {},
	);
	// Gemerkt wird erst, wenn der Wunsch vorbei ist: Solange er steht, muss ein Tipp noch starten
	const wishBefore = useRef<string | undefined>(undefined);
	useEffect(() => {
		if (wishBefore.current === "practice" && wishes.wish?.id !== "practice")
			rememberPracticeAsked(game, today);
		wishBefore.current = wishes.wish?.id;
	}, [wishes.wish?.id]);

	// Nach der Begrüßung zeigt Mochipo manchmal ein gelerntes Kunststück (M2.17, AO1)
	const greetedAt = director.greeted.value?.at;
	useEffect(() => {
		const greeted = director.greeted.value;
		if (!greeted) return;
		const timer = window.setTimeout(
			() => {
				const known = learned(session.pet.value?.tricks);
				const show = pickShow(known, Math.random());
				// Nur wach, zufrieden und in der Mitte; nach der Nacht kommt stattdessen der Traum
				if (
					!show ||
					greeted.line !== undefined ||
					Math.random() >= BALANCE.tricks.greetChance ||
					!lifeReady.value ||
					!director.idle() ||
					Math.abs(game.stage.value?.standing() ?? 1) > 0.05
				)
					return;
				director.react(TRICK_SHOWS[show][2]);
			},
			(greeted.seconds + 0.4) * 1000,
		);
		return () => window.clearTimeout(timer);
	}, [greetedAt]);
	wishShown.current = wishes.wish !== undefined;

	// Ein Ball hat Mochipo getroffen: Auf der Wiese ist das Spielen, im Zimmer nur Freude
	const hit = game.propHit.value;
	useEffect(() => {
		if (!hit || hit.at - lastHit.current < HIT_PAUSE_MS) return;
		// Mochipo hat den Ball selbst gestupst: Ein Abpraller zählt nicht als Spielen (M2.15 d)
		if (hit.at - (life.current?.nudgedAt() ?? 0) < SELF_NUDGE_MS) return;
		lastHit.current = hit.at;
		if (hit.name === "ball" || hit.name === "toy") use(hit.name);
	}, [hit]);

	// Ruft eine Blase neu, meldet sich Mochipo selbst mit seinem Laut (M4.1, CP3), und das Handy
	// vibriert kurz – nur bei offener App und eingeschalteter Vibration (M2.10)
	// `undefined`, solange der Spielstand lädt: Was beim Laden schon ruft, ist kein neuer Ruf
	const calling =
		!state || !pet
			? undefined
			: !state.death && !state.vacation
				? NEEDS.filter((need) => callsOf(need, state, pet)).join(" ")
				: "";
	const calledBefore = useRef<string | undefined>(undefined);
	useEffect(() => {
		if (calling === undefined) return;
		const before = calledBefore.current;
		calledBefore.current = calling;
		if (before === undefined) return;
		const known = before.split(" ");
		const now = calling.split(" ");
		const fresh = NEEDS.find(
			(need) => now.includes(need) && !known.includes(need),
		);
		if (!fresh || document.visibilityState !== "visible") return;
		// Nicht mitten in ein Spiel hinein
		if (!playing) director.call(fresh);
		// Vor der ersten Berührung lässt der Browser keine Vibration zu
		const touched = navigator.userActivation?.hasBeenActive ?? true;
		if (game.settings.value.vibration && touched)
			navigator.vibrate?.(CALL_VIBRATION);
	}, [calling]);

	// Zählt, was zu sehen ist: Beim Schlüpfen steht das Ei noch kurz da, obwohl der Kern weiter ist
	const egg = (director.look.value?.figure ?? "egg") === "egg";

	// Was auf der Bühne liegt: die Gegenstände des Orts und im Zimmer die Häufchen
	const stage = game.stage.value;
	const onStage: PropPlacement[] = [];
	if (state && !state.death && !egg) {
		for (const name of itemsAt(here, state, playing)) {
			const { prop, x, y }: Item = ITEMS[name];
			// Zwei Gerichte zur Wahl, sie wechseln: Reis, Suppe, Obst (M2.15 f, M3.13 AX3)
			const dish = dishOn(name, state.style.meals);
			const sprite =
				dish !== undefined
					? dish
					: !state.lightOn && prop?.dark
						? prop.dark
						: prop?.sprite;
			if (prop && sprite)
				onStage.push({
					name,
					sprite,
					kind: prop.kind,
					x,
					z: y,
				});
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
		onStage.push(
			...blossoms.petals,
			...hide.props,
			...bubbles.props,
			...events.props,
			...recipe.props,
		);
		// Fundstücke liegen im Zimmer vorn am Boden (M2.15 e); die späten stehen ab der
		// Erwachsenenzeit auf dem Wandbrett (M3.23)
		if (here === HOME) {
			const reach = stage?.reach() ?? 0.6;
			if (state && shelfHere(state.stage))
				onStage.push({
					name: "shelf",
					sprite: "shelf",
					kind: "fixed",
					x: SHELF.x * reach,
					z: SHELF.z,
					h: SHELF.h,
				});
			for (const find of pet?.finds ?? []) {
				if (!(FINDS as readonly string[]).includes(find)) continue;
				if (isLate(find)) {
					const spot = shelfSpot(find, reach);
					onStage.push({ name: find, sprite: find, kind: "fixed", ...spot });
					continue;
				}
				const spot = findSpot(find as Find, reach);
				onStage.push({
					name: find,
					sprite: find,
					kind: "thing",
					x: spot.x,
					z: spot.z,
				});
			}
		}
	}
	const placements = onStage
		.map((prop) => `${prop.name}:${prop.sprite}`)
		.join(" ");
	useEffect(() => {
		stage?.setProps(onStage);
	}, [stage, placements]);

	// Flecken auf dem Gelee (AE2): Die Bühne setzt sie auf den Körper
	const spots = state && !state.death && !egg ? state.spots : 0;
	useEffect(() => {
		stage?.setSpots(spots);
	}, [stage, spots]);

	// Urlaubs-Modus (Y3, M3.20): Mochipo schläft zugedeckt
	const tucked = Boolean(state && !state.death && !egg && state.vacation);
	useEffect(() => {
		stage?.setBlanket(tucked);
	}, [stage, tucked]);

	// Escape führt von einem Ort zurück ins Zimmer
	useEffect(() => {
		if (here === HOME || inert) return;
		const onKey = (event: KeyboardEvent) => {
			if (event.key === "Escape" && !event.defaultPrevented) goTo(HOME);
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [here, inert]);

	/** Den Ort wechselt nur, wer es will: Nach der Pflege bleibt man da (Philipp, 2026-12-17). */
	function goTo(next: PlaceName) {
		place.value = next;
		// Die Stimmung kann am Ort hängen (im Bad schmollt es, solange es sich nicht waschen lässt);
		// ein Ortswechsel bringt dafür keinen Laut
		director.sync(true);
		life.current?.touch();
		game.stage.value?.moveTo(0);
		game.stage.value?.attend();
	}

	/**
	 * Freude über den Ball, jedes Mal etwas anders (M2.15 a); manchmal schubst Mochipo ihn
	 * zurück – zur Seite, von der er kam, und ein Stück nach vorn. So spielt man sich den
	 * Ball zu.
	 */
	function cheer(name: ItemName) {
		const { seconds, returnsBall, tidiesBall } = director.joy();
		if (tidiesBall) {
			tidy(name, seconds);
			return;
		}
		if (!returnsBall) return;
		window.setTimeout(
			() => {
				const on = game.stage.value;
				const ball = on?.propAt(name);
				const body = on?.locate()?.body;
				if (!on || !ball || !body || game.place.value !== here) return;
				const side = ball.x >= (body.left + body.right) / 2 ? 1 : -1;
				const x = Math.min(
					window.innerWidth - 40,
					Math.max(40, ball.x + side * window.innerWidth * 0.3),
				);
				director.react(PUSH);
				on.launchProp(name, { x, y: ball.y + 24 }, PUSH_FLIGHT);
			},
			seconds * PUSH_AFTER * 1000,
		);
	}

	/**
	 * Brav (M3.16, BN): Mochipo räumt den Ball nach dem Spielen zur Seite – ein kleiner Stups
	 * zum näheren Rand der Bühne.
	 */
	function tidy(name: ItemName, seconds: number) {
		window.setTimeout(
			() => {
				const on = game.stage.value;
				const ball = on?.propAt(name);
				if (!on || !ball || game.place.value !== here) return;
				const right = ball.x >= window.innerWidth / 2;
				const x = right ? window.innerWidth - 48 : 48;
				director.react(TIDY);
				on.launchProp(name, { x, y: ball.y }, PUSH_FLIGHT);
			},
			seconds * PUSH_AFTER * 1000,
		);
	}

	function use(name: ItemName) {
		const current = session.state.value;
		if (!current) return;
		const { care } = ITEMS[name];
		if (name === "tree") {
			// Krank, im Schlaf oder als Ei schüttelt sich der Baum nicht (O7)
			if (!hide.round) blossoms.start();
			return;
		}
		if (name === "mat") {
			tricks.start();
			return;
		}
		if (care === "toy") {
			// Ball im Zimmer und auf der Wiese: Jeder Treffer bringt ein wenig Laune (AH), und
			// Mochipo freut sich jedes Mal etwas anders
			// Welcher Ball, zählt für die Vorlieben (M3.13)
			if (session.write({ kind: "toy", activity: name }) === undefined) {
				director.note("toy");
				director.sync();
				cheer(name);
			} else if (REACTIONS.refused) director.react(REACTIONS.refused);
			return;
		}
		if (care === undefined) return;
		if (care === "light") {
			director.perform(current.lightOn ? "light-off" : "light-on");
			// Der Schalter klickt nur, wenn das Licht wirklich wechselt (M4.1, CP6)
			if (session.state.value?.lightOn !== current.lightOn)
				game.sound.world("switch");
			return;
		}
		if (care === "meal") {
			// Das gewählte Gericht zählt (M3.13, AX3). Lieblingsessen: Nach dem Kauen genießt
			// Mochipo mit Herzen (M2.15 f)
			const dish =
				dishOn(name, current.style.meals) ?? mealOf(current.style.meals);
			const { outcome, seconds } = director.perform("meal", undefined, dish);
			if (outcome === "ate" && pet && dish === favoriteOf(pet.seed))
				window.setTimeout(() => director.react(FAVORITE), seconds * 900);
			return;
		}
		director.perform(care);
	}

	if (phase === "broken")
		return (
			<section class="column home" inert={inert}>
				<h1 class="visually-hidden" tabIndex={-1}>
					{TITLES.home()}
				</h1>
				<BrokenCard onStartOver={() => void session.startOver()} />
			</section>
		);
	if (!state || !pet) return null;

	const justHatched =
		director.hatchedAt.value > 0 &&
		performance.now() - director.hatchedAt.value < HINT_MS;
	const alive = !state.death;
	const awake = alive && !state.asleep && !state.vacation;
	const daysLeft = vacationDaysLeft(state);
	const located = game.stage.value?.locate();
	const wishTop = located ? located.body.top - 40 : undefined;
	const news = director.announced.value;
	const reason = news?.kind === "evolved" ? formReason(news.form) : undefined;
	const showName =
		news && performance.now() - news.at < (reason ? REASON_MS : NAME_MS);
	// Nach der Begrüßung (M2.8): die kleine Zeile, dann hüpft die Blase dessen, was Mochipo braucht
	const greeted = director.greeted.value;
	const sinceGreeting = greeted ? performance.now() - greeted.at : Infinity;
	const greetingLine =
		greeted?.line && sinceGreeting < LINE_MS ? greeted.line : undefined;
	const afterGreeting = sinceGreeting - (greeted?.seconds ?? 0) * 1000;
	const greetingHint =
		afterGreeting >= 0 && afterGreeting < HINT_MS
			? // Im Schlaf ruhen die anderen Blasen, nur die Schlaf-Blase führt weiter
				NEEDS.find(
					(need) =>
						callsOf(need, state, pet) && (!state.asleep || need === "sleep"),
				)
			: undefined;
	const items = alive && !egg ? itemsAt(here, state, playing) : [];

	return (
		<section
			class="column home"
			inert={inert}
			data-place={here}
			data-playing={playing || undefined}
		>
			<h1 class="visually-hidden" tabIndex={-1}>
				{TITLES.home()}
			</h1>

			<div class="home-top">
				{here !== HOME && (
					<button
						type="button"
						class="round"
						data-tone="mint"
						aria-label={t("home.back")}
						onClick={() => goTo(HOME)}
					>
						<IconHome />
					</button>
				)}
				{/* Das Herz klappt den Status auf und wieder zu (M2.5) */}
				<button
					type="button"
					class="round"
					data-tone="pink"
					aria-label={t("home.status")}
					aria-expanded={nav.screen.value === "status"}
					onClick={() =>
						nav.screen.value === "status" ? nav.home() : nav.go("status")
					}
				>
					<IconHeart />
				</button>
				{/* In der Pause: Koffer mit den restlichen Tagen; führt zu den Einstellungen (M2.10) */}
				{daysLeft !== null && (
					<button
						type="button"
						class="round vacation-badge"
						data-tone="cyan"
						aria-label={t("home.vacation", { count: daysLeft })}
						onClick={() => nav.go("settings")}
					>
						<IconSuitcase />
						<span class="vacation-days">{fmt.number(daysLeft)}</span>
					</button>
				)}
				<span class="home-gap" />
				<button
					type="button"
					class="round"
					data-tone="yellow"
					aria-label={TITLES.companions()}
					onClick={() => nav.go("companions")}
				>
					<IconCompanions />
				</button>
				<button
					type="button"
					class="round"
					data-tone="lilac"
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

			{game.timelapse && <Timelapse game={game} onHint={installHint.show} />}

			{/* Ei und Mochipo stehen auf der Bühne und werden dort angetippt; der Knopf ist für Tastatur
			    und Vorlesehilfe und wirkt wie ein Tipp: Das Ei kippelt und klopft, Mochipo wird gestreichelt
			    oder im stolzen Moment gelobt (M4.2). Nicht während eines Spiels: Dort zählt auch ein Tipp
			    auf Mochipo nicht. Lädt die Bühne noch, zählt der Druck trotzdem */}
			{alive && !playing && (
				<button
					type="button"
					class="visually-hidden"
					onClick={() => {
						const zone = egg ? "belly" : "head";
						if (game.stage.value) game.stage.value.pet(zone);
						else director.stroke(zone);
					}}
				>
					{egg ? t("home.egg") : t("home.pet")}
				</button>
			)}

			{/* Name der neuen Form, kurz über Mochipo; blendet sich selbst aus (M2.7 b) */}
			{showName && (
				<p
					key={news.at}
					class={[
						"moment-name",
						reason && "moment-reason",
						news.kind !== "aged" && "moment-evolved",
					]
						.filter(Boolean)
						.join(" ")}
					role="status"
					style={located ? `top:${located.top - 24}px` : undefined}
				>
					{news.kind === "evolved"
						? t("home.moment.evolved", { form: formName(news.form) })
						: t(`home.moment.${news.kind}`)}
					{/* Warum diese Form (BZ): klein darunter, damit man es beim nächsten Mal anders versuchen kann */}
					{reason && <span class="moment-why">{reason}</span>}
				</p>
			)}

			{/* Ein Fund, kurz über Mochipo; blendet sich selbst aus (M2.15 e) */}
			{found && performance.now() - found.at < NAME_MS && (
				<p
					key={found.at}
					class="moment-name"
					role="status"
					style={located ? `top:${located.top - 24}px` : undefined}
				>
					{t("home.found", { find: t(`home.finds.${found.find}`) })}
				</p>
			)}

			{/* Die kleine Zeile der Begrüßung, nur Schönes; blendet sich selbst aus (M2.8) */}
			{greetingLine && greeted && !showName && (
				<p
					key={greeted.at}
					class="moment-name greeting-line"
					role="status"
					style={located ? `top:${located.top - 24}px` : undefined}
				>
					{awayText(greetingLine)}
				</p>
			)}

			{/* Gezeichnet werden die Gegenstände von der Bühne, mit ihren Bildern aus Blender (W2 a) */}
			{items.map((name) => (
				<SceneItem
					key={`${here}-${name}`}
					name={name}
					game={game}
					label={itemLabel(name, state)}
					onUse={use}
					sparkle={name === "mat" && practiceOpen && !playing}
					refused={
						ITEMS[name].care === "wash" && bathingOf(state) === "unwilling"
							? t("home.unwilling")
							: undefined
					}
				/>
			))}

			{/* Häufchen nach den Gegenständen: Bei gleicher Ebene geht ihr Knopf vor (2026-12-19) */}
			{PLACES[here].poops &&
				alive &&
				POOP_SPOTS.slice(0, state.poops).map((spot, index) => (
					<PoopButton key={spot.x} game={game} index={index} />
				))}

			{blossoms.round && <BlossomField game={game} round={blossoms.round} />}
			{hide.round && <HideField game={game} hide={hide} />}
			{bubbles.round && <BubbleField game={game} bubbles={bubbles} />}
			{tricks.round && <TrickField game={game} tricks={tricks} />}
			{recipe.round && (
				<RecipeField game={game} recipe={recipe} top={wishTop} />
			)}
			{events.current && !playing && (
				<EventField game={game} events={events} top={wishTop} />
			)}
			{wishes.wish && !playing && (
				<FriendlyWish
					wish={wishes.wish}
					top={wishTop}
					onAccept={wishes.accept}
					onDismiss={wishes.dismiss}
				/>
			)}

			{awake && state.whining && !playing && (
				<Wish
					key={state.whining.since}
					wants={state.whining.wants}
					top={wishTop}
					onGiveIn={() => director.perform("give-in")}
					onNo={() => director.perform("scold")}
				/>
			)}

			{alive && !egg && (
				<nav class="needs" aria-label={t("home.needs")}>
					{NEEDS.map((need) => (
						<NeedBubble
							key={need}
							need={need}
							level={levelOf(need, state, pet)}
							calls={callsOf(need, state, pet)}
							lightStillOn={need === "sleep" && state.asleep && state.lightOn}
							here={placeOf(need, state) === here}
							resting={
								Boolean(state.vacation) || (state.asleep && need !== "sleep")
							}
							hint={(justHatched && need === "hunger") || need === greetingHint}
							onPress={() => {
								const target = placeOf(need, state);
								goTo(target === here && target !== HOME ? HOME : target);
							}}
						/>
					))}
				</nav>
			)}

			<InstallCard hint={installHint} />
			{director.memory.value && (
				<MemoryCard
					key={director.memory.value.demo ? "vorfuehrung" : pet.id}
					memory={director.memory.value}
					onNewEgg={() => {
						if (director.memory.value?.demo) {
							director.endDemo();
							return;
						}
						place.value = HOME;
						void session.newEgg();
					}}
				/>
			)}
		</section>
	);
}

/**
 * Zeitraffer, nur unter `/?zeitraffer`: Spieluhr, Geschwindigkeit und die Momente zum
 * Vorführen (Q8). Die Spieluhr läuft dem echten Tag voraus; ohne sie weiß man nicht, warum
 * Mochipo am Vormittag schläft (Frage N, 2026-12-17). Sie hat ihren eigenen Takt: Der
 * Bildschirm zeichnet sich sonst nur neu, wenn sich im Spiel etwas ändert, und die Uhr
 * stand dazwischen (Philipp, 2026-12-18). „Neu beginnen“ fragt einmal nach (Frage N, b).
 */
function Timelapse(props: {
	game: Game;
	onHint: (way: "prompt" | "ios") => void;
}) {
	const timelapse = props.game.timelapse;
	const [, setTick] = useState(0);
	const [sure, setSure] = useState(false);
	useEffect(() => {
		const timer = window.setInterval(
			() => setTick((tick) => tick + 1),
			props.game.refreshMs,
		);
		return () => window.clearInterval(timer);
	}, [props.game.refreshMs]);
	// Die Rückfrage verfällt, wenn nicht gleich bestätigt wird
	useEffect(() => {
		if (!sure) return;
		const timer = window.setTimeout(() => setSure(false), RESTART_SURE_MS);
		return () => window.clearTimeout(timer);
	}, [sure]);
	if (!timelapse) return null;
	const time = fmt.date(timelapse.now(), {
		weekday: "short",
		day: "numeric",
		month: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});
	return (
		<fieldset class="timelapse" aria-label={t("home.timelapse.label")}>
			<span class="timelapse-clock">
				<span class="visually-hidden">{t("home.timelapse.clock")} </span>
				{time}
			</span>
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
			<button
				type="button"
				class="chip"
				aria-pressed={sure}
				onClick={() => (sure ? timelapse.restart() : setSure(true))}
			>
				{t(sure ? "home.timelapse.restartSure" : "home.timelapse.restart")}
			</button>
			<details>
				<summary>{t("home.timelapse.moments")}</summary>
				{DEMOS.map((moment) => (
					<button
						key={moment}
						type="button"
						class="chip"
						onClick={() => props.game.director.demo(moment)}
					>
						{t(`home.timelapse.${moment}`)}
					</button>
				))}
				<button type="button" class="chip" onClick={() => props.onHint("ios")}>
					{t("home.timelapse.hintIos")}
				</button>
				<button
					type="button"
					class="chip"
					onClick={() => props.onHint("prompt")}
				>
					{t("home.timelapse.hintAndroid")}
				</button>
			</details>
		</fieldset>
	);
}
