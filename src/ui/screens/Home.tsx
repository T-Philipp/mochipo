import { useSignal } from "@preact/signals";
import { useEffect, useRef } from "preact/hooks";
import { BALANCE } from "../../core/balance";
import { dayOf } from "../../core/time";
import type { PetState } from "../../core/types";
import { t } from "../../i18n";
import { moodFor } from "../../scene/expression";
import {
	FAVORITE,
	PUSH,
	REACTIONS,
	TIDY,
	TRICK_SHOWS,
} from "../../scene/reactions";
import type { PropPlacement } from "../../scene/stage";
import { BlossomField, useBlossoms } from "../game/BlossomField";
import { BrokenCard } from "../game/BrokenCard";
import { BubbleField, useBubbles } from "../game/BubbleField";
import { bathingOf } from "../game/bath";
import { Callouts } from "../game/Callouts";
import { useCalls } from "../game/calls";
import { EventField, useEvents } from "../game/EventField";
import { FriendlyWish, useWishes } from "../game/FriendlyWish";
import { useFinds } from "../game/found";
import { HideField, useHide } from "../game/HideField";
import { HomeTop } from "../game/HomeTop";
import { InstallCard, useInstallHint } from "../game/InstallHint";
import { MIDDLE, startLife } from "../game/life";
import { MemoryCard } from "../game/MemoryCard";
import { MirrorButton, MirrorField, useMirror } from "../game/MirrorField";
import { favoriteOf, mealOf } from "../game/meals";
import { Needs } from "../game/NeedBubble";
import {
	dishOn,
	findProps,
	itemProps,
	POOP_SPOTS,
	poopProps,
} from "../game/onStage";
import { PoopButton } from "../game/PoopButton";
import {
	callsOf,
	HOME,
	ITEMS,
	type ItemName,
	itemsAt,
	NEEDS,
	PLACES,
	type PlaceName,
	placeOf,
	REACH,
} from "../game/places";
import { practiceAskedOn, rememberPracticeAsked } from "../game/practice";
import { RecipeField, useRecipe } from "../game/RecipeField";
import { canPlay } from "../game/rounds";
import { SceneItem } from "../game/SceneItem";
import { vacationDaysLeft } from "../game/status";
import { Timelapse } from "../game/Timelapse";
import { TrickField, useTricks } from "../game/TrickField";
import { useTimers } from "../game/timers";
import { learned, matOpen, pickShow } from "../game/tricks";
import { UnreachableCard } from "../game/UnreachableCard";
import { Wish } from "../game/Wish";
import { gameAt } from "../game/wishes";
import { ROOT, type ScreenProps } from "../nav";
import { TITLES } from "./titles";
import "../game/game.css";

/** Nach einem Treffer zählt der nächste erst nach dieser Pause (ms): Ein Ball springt oft mehrmals. */
const HIT_PAUSE_MS = 1500;
/** So lange hüpft eine Blase als Fingerzeig: nach dem Schlüpfen die Hunger-Blase, nach der Begrüßung die nötige (ms). */
const HINT_MS = 4000;
/** So lange nach einem eigenen Stups zählt ein Balltreffer nicht (ms). */
const SELF_NUDGE_MS = 4000;
/** So lange nach dem Beginn der Freude schubst Mochipo den Ball zurück (Anteil, Platzhalter). */
const PUSH_AFTER = 0.45;
/** So lange fliegt der zurückgeschubste Ball (Sekunden, Platzhalter). */
const PUSH_FLIGHT = 0.6;
/** So weit stehen Wunsch- und Gedankenblasen über Mochipos Körper (px). */
const WISH_ABOVE_PX = 40;

function itemLabel(name: ItemName, state: PetState): string {
	if (name === "lamp")
		return state.lightOn ? t("home.item.lampOn") : t("home.item.lampOff");
	return t(`home.item.${name}`);
}

/**
 * Hauptbildschirm: Szene mit Mochipo, unten die vier Bedürfnis-Blasen. Jede Blase zeigt ihren
 * Füllstand und führt an ihren Ort (`places.ts`); gepflegt wird dort mit der Hand. Antippen
 * von Mochipo ist Streicheln, im stolzen Moment Loben. Quengelt es, steht ein Wunsch über
 * ihm: Ein Tipp darauf heißt nachgeben, das ✕ daneben Nein. Liegt ein Overlay darüber,
 * bleibt der Hauptbildschirm sichtbar, ist aber nicht bedienbar (`inert`).
 *
 * `Home` liest alle Signale selbst und reicht nur Werte an seine Teile: So zeichnet es sich bei
 * jeder Änderung neu, und die Zeilen über Mochipo rechnen nach, ob sie noch stehen.
 */
export function Home({ nav, game, inert }: ScreenProps & { inert: boolean }) {
	const { session, director, place } = game;
	const state = session.state.value;
	const pet = session.pet.value;
	const phase = session.phase.value;
	const here = place.value;
	const lastHit = useRef(0);
	const timers = useTimers();
	// Spielen geht nur, solange Mochipo kann und der Hauptbildschirm bedienbar ist
	// Eine Entwicklung und das Altwerden brechen Spiele und Einfälle ab: Sonst liefen sie hinter
	// dem Busch oder der Lampe ab, und im gedimmten Raum gingen Herzen verloren
	const canPlayNow =
		!inert && state !== undefined && canPlay(state) && !director.changing.value;
	// Blüten fangen und Verstecken auf der Wiese
	const onMeadow = here === "meadow" && canPlayNow;
	const blossoms = useBlossoms(game, onMeadow);
	const hide = useHide(game, onMeadow);
	const bubbles = useBubbles(game, here === "bath" && canPlayNow);
	// Kunststücke üben auf der Turnmatte im Zimmer
	const tricks = useTricks(game, here === HOME && canPlayNow);
	// Küchenspiel „Rezept“ ab der Jugend
	const recipe = useRecipe(game, here === "kitchen" && canPlayNow);
	// Spiegelspiel im Bad für Erwachsene
	const mirror = useMirror(game, here === "bath" && canPlayNow);
	const mirrorHere = state !== undefined && gameAt("mirror", state.stage);
	const playing =
		blossoms.round !== undefined ||
		hide.round !== undefined ||
		bubbles.round !== undefined ||
		tricks.round !== undefined ||
		recipe.round !== undefined ||
		mirror.round !== undefined;
	// Einmaliger Hinweis aufs Installieren: im Zimmer, ohne Screen darüber, ohne Spiel, ohne
	// großen Moment oder Abschied, und nur, solange Mochipo lebt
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
	// Mochipo lebt sichtbar: Einfälle, wenn man es in Ruhe lässt und es ihm gut geht
	const lifeReady = useSignal(false);
	const lifePlace = useSignal<PlaceName>(here);
	lifeReady.value =
		free &&
		pet !== undefined &&
		["content", "happy"].includes(moodFor(state, pet));
	lifePlace.value = here;
	/** Gerade steht eine Gedankenblase mit einem Wunsch über Mochipo. */
	const wishShown = useRef(false);
	const life = useRef<ReturnType<typeof startLife> | undefined>(undefined);
	useEffect(() => {
		const started = startLife(
			game,
			lifeReady,
			lifePlace,
			() => wishShown.current,
		);
		life.current = started;
		const touch = () => started.touch();
		window.addEventListener("pointerdown", touch);
		return () => {
			window.removeEventListener("pointerdown", touch);
			started.stop();
		};
	}, []);

	const found = useFinds(game);

	// Kleine Ereignisse: Vogel, Schmetterling, Traum, Wetter und mehr; ein Wunsch geht vor
	const events = useEvents(game, here, free, () => wishShown.current);
	// Während ein Gast da ist, bleibt Mochipo bei ihm, statt eigene Einfälle zu haben
	if (events.current) lifeReady.value = false;
	// Kunststücke: Heute zählt noch eine Übung oder die Kür? Dann funkelt die Matte, und Mochipo fragt
	// einmal am Tag von sich aus „üben?“
	const today = state && pet ? dayOf(state, pet) : -1;
	const practiceOpen =
		here === HOME &&
		canPlayNow &&
		!state.whining &&
		pet !== undefined &&
		matOpen(pet, state, today);
	const askedToday = practiceAskedOn(game) === today;
	// Mochipos Wünsche; ein Tipp auf einen Spiel-Wunsch startet das Spiel des Orts
	const wishes = useWishes(
		game,
		here,
		free && events.current === undefined && !events.waiting,
		here === "meadow"
			? { hide: () => hide.start(), blossoms: () => blossoms.start() }
			: here === "bath"
				? {
						bubbles: () => bubbles.start(),
						...(mirrorHere ? { mirror: () => mirror.start() } : {}),
					}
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

	// Nach der Begrüßung zeigt Mochipo manchmal ein gelerntes Kunststück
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
					Math.abs(game.stage.value?.standing() ?? 1) > MIDDLE
				)
					return;
				director.react(TRICK_SHOWS[show][2]);
			},
			(greeted.seconds + 0.4) * 1000,
		);
		return () => window.clearTimeout(timer);
	}, [greetedAt]);
	wishShown.current = wishes.wish !== undefined;
	// Die Gedankenblase steht über der Mitte: Mochipo kommt dafür zurück
	useEffect(() => {
		if (wishes.wish) life.current?.home();
	}, [wishes.wish?.id]);

	// Ein Ball hat Mochipo getroffen: Auf der Wiese ist das Spielen, im Zimmer nur Freude
	const hit = game.propHit.value;
	useEffect(() => {
		if (!hit || hit.at - lastHit.current < HIT_PAUSE_MS) return;
		// Mochipo hat den Ball selbst gestupst: Ein Abpraller zählt nicht als Spielen
		if (hit.at - (life.current?.nudgedAt() ?? 0) < SELF_NUDGE_MS) return;
		lastHit.current = hit.at;
		if (hit.name === "ball" || hit.name === "toy") use(hit.name);
	}, [hit]);

	useCalls(game, state, pet, playing);

	// Zählt, was zu sehen ist: Beim Schlüpfen steht das Ei noch kurz da, obwohl der Kern weiter ist
	const egg = (director.look.value?.figure ?? "egg") === "egg";

	// Was auf der Bühne liegt: die Gegenstände des Orts, im Zimmer Häufchen und Fundstücke,
	// dazu, was die Spiele und Ereignisse mitbringen
	const stage = game.stage.value;
	const onStage: PropPlacement[] =
		state && !state.death && !egg
			? [
					...itemProps(here, state, playing),
					...poopProps(here, state.poops),
					...blossoms.petals,
					...hide.props,
					...bubbles.props,
					...events.props,
					...recipe.props,
					...(here === HOME
						? findProps(pet?.finds ?? [], state.stage, stage?.reach() ?? REACH)
						: []),
				]
			: [];
	const placements = onStage
		.map((prop) => `${prop.name}:${prop.sprite}`)
		.join(" ");
	useEffect(() => {
		stage?.setProps(onStage);
	}, [stage, placements]);

	// Flecken auf dem Gelee: Die Bühne setzt sie auf den Körper
	const spots = state && !state.death && !egg ? state.spots : 0;
	useEffect(() => {
		stage?.setSpots(spots);
	}, [stage, spots]);

	// Urlaubs-Modus: Mochipo schläft zugedeckt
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

	/** Den Ort wechselt nur, wer es will: Nach der Pflege bleibt man da. */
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
	 * Freude über den Ball, jedes Mal etwas anders; manchmal schubst Mochipo ihn zurück, zur
	 * Seite, von der er kam, und ein Stück nach vorn. So spielt man sich den Ball zu.
	 */
	function cheer(name: ItemName) {
		const { seconds, returnsBall, tidiesBall } = director.joy();
		if (tidiesBall) {
			tidy(name, seconds);
			return;
		}
		if (!returnsBall) return;
		timers.later(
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

	/** Ein braves Mochipo räumt den Ball nach dem Spielen zur Seite: ein Stups zum näheren Rand. */
	function tidy(name: ItemName, seconds: number) {
		timers.later(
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
			// Krank, im Schlaf oder als Ei startet `blossoms.start` nichts; während Verstecken auch nicht
			if (!hide.round) blossoms.start();
			return;
		}
		if (name === "mat") {
			tricks.start();
			return;
		}
		if (care === "toy") {
			// Ball im Zimmer und auf der Wiese: Jeder Treffer bringt ein wenig Laune, und Mochipo
			// freut sich jedes Mal etwas anders. Welcher Ball, zählt für die Vorlieben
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
			// Der Schalter klickt nur, wenn das Licht wirklich wechselt
			if (session.state.value?.lightOn !== current.lightOn)
				game.sound.world("switch");
			return;
		}
		if (care === "meal") {
			// Das gewählte Gericht zählt. Lieblingsessen: Nach dem Kauen genießt Mochipo mit Herzen
			const dish =
				dishOn(name, current.style.meals) ?? mealOf(current.style.meals);
			const { outcome, seconds } = director.perform("meal", undefined, dish);
			if (outcome === "ate" && pet && dish === favoriteOf(pet.seed))
				timers.later(() => director.react(FAVORITE), seconds * 900);
			return;
		}
		director.perform(care);
	}

	const heading = (
		<h1 class="visually-hidden" tabIndex={-1}>
			{TITLES.home()}
		</h1>
	);

	if (phase === "broken")
		return (
			<section class="column home" inert={inert}>
				{heading}
				<BrokenCard onStartOver={() => void session.startOver()} />
			</section>
		);
	if (phase === "unreachable")
		return (
			<section class="column home" inert={inert}>
				{heading}
				<UnreachableCard
					onTryAgain={session.tryAgain}
					onPlayUnstored={() => void session.playUnstored()}
				/>
			</section>
		);
	if (!state || !pet) return null;

	const justHatched =
		director.hatchedAt.value > 0 &&
		performance.now() - director.hatchedAt.value < HINT_MS;
	const alive = !state.death;
	const awake = alive && !state.asleep && !state.vacation;
	const located = game.stage.value?.locate();
	const wishTop = located ? located.body.top - WISH_ABOVE_PX : undefined;
	// Nach der Begrüßung hüpft die Blase dessen, was Mochipo braucht
	const greeted = director.greeted.value;
	const sinceGreeting = greeted ? performance.now() - greeted.at : Infinity;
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
			data-playing={playing || undefined}
		>
			{heading}

			<HomeTop
				nav={nav}
				away={here !== HOME}
				statusOpen={nav.screen.value === "status"}
				daysLeft={vacationDaysLeft(state)}
				onHome={() => goTo(HOME)}
			/>

			{(phase === "unsaved" || phase === "unstored") && (
				<p class="notice-pill" role="status">
					{t(`home.${phase}`)}
				</p>
			)}

			{game.timelapse && (
				<Timelapse
					game={game}
					timelapse={game.timelapse}
					onHint={installHint.show}
				/>
			)}

			{/* Ei und Mochipo stehen auf der Bühne und werden dort angetippt; der Knopf ist für Tastatur
			    und Vorlesehilfe und wirkt wie ein Tipp: Das Ei kippelt und klopft, Mochipo wird gestreichelt
			    oder im stolzen Moment gelobt. Nicht während eines Spiels: Dort zählt auch ein Tipp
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

			<Callouts
				news={director.announced.value}
				found={found}
				greeted={greeted}
				top={located?.top}
				now={performance.now()}
			/>

			{/* Gezeichnet werden die Gegenstände von der Bühne, mit ihren Bildern aus Blender */}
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

			{/* Häufchen nach den Gegenständen: Bei gleicher Ebene geht ihr Knopf vor */}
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
			{mirror.round && <MirrorField game={game} mirror={mirror} />}
			{here === "bath" && mirrorHere && canPlayNow && !playing && (
				<MirrorButton onPress={mirror.start} />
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
				<Needs
					state={state}
					pet={pet}
					here={here}
					justHatched={justHatched}
					greetingHint={greetingHint}
					onPress={(need) => {
						const target = placeOf(need, state);
						goTo(target === here && target !== HOME ? HOME : target);
					}}
				/>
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
