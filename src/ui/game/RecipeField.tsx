/**
 * Küchenspiel „Rezept“. Regeln in `recipe.ts`.
 *
 * Mochipo wünscht es sich in der Küche (Gedankenblase, `FriendlyWish.tsx`), ab der Jugend;
 * ein Tipp startet die Runde. Schalen und Kuchen gehen weg, links steht der Topf, vorn die
 * vier Zutaten. Mochipo denkt nacheinander an die Zutaten des Rezepts, dann wirft man sie
 * per Tipp in derselben Reihenfolge in den Topf. Eine falsche beendet die Runde; ist alles
 * drin, kostet Mochipo.
 *
 * Ende: wie die anderen Spiele – ins Log nur, wenn die Laune nicht voll ist, sonst Freude
 * oder kurze Enttäuschung; wer abbricht (Ort verlassen, einschlafen, krank), schreibt
 * nichts. Wer gewinnt, bekommt beim nächsten Mal ein längeres Rezept.
 */
import { useEffect, useRef, useState } from "preact/hooks";
import { t } from "../../i18n";
import type { Reaction } from "../../scene/reactions";
import type { PropPlacement } from "../../scene/stage";
import type { Game } from "./game";
import { ItemSymbol } from "./ItemSymbol";
import { REACH } from "./places";
import {
	afterPick,
	INGREDIENTS,
	type Ingredient,
	ingredientSpot,
	POT,
	planRecipe,
	showTimes,
	spriteOf,
} from "./recipe";
import { nextSkill, type Result, type Skill, useRound } from "./rounds";
import { PropButton } from "./SceneItem";

/** Nach dem Ende: so lange bleibt das Spielfeld (ms); beim Sieg kostet Mochipo vorher. */
const AFTER_MS = 1600;
const TASTE_MS = 1800;
/** So lange fliegt eine Zutat in den Topf (s). */
const FLIGHT = 0.5;
/** Nach der letzten Zutat so lange, bis Mochipo kostet (ms). */
const BEFORE_TASTE_MS = 200;
/** Eine Zutat landet im Topf: ein Blubbern. */
const PLOP: Reaction = { seconds: 0.3, sound: "blub" };
/** Mochipo denkt an eine Zutat: ein kleines Summen. */
const THINK: Reaction = { seconds: 0.6, sound: "hmhm" };
/** Das Rezept ist fertig: Mochipo kostet mit geschlossenen Augen, Herzen. */
const TASTE: Reaction = {
	seconds: TASTE_MS / 1000,
	eyes: "closed",
	mouth: "smile",
	effects: ["hearts"],
	clip: "chew",
	sound: "hmhm",
};

const POT_NAME = "recipe-pot";
const nameOf = (ingredient: Ingredient) => `recipe-${ingredient}`;

export interface RecipeRound {
	readonly recipe: readonly Ingredient[];
	/** Mochipo denkt gerade an diese Zutat (Stelle im Rezept). */
	readonly showing: number | undefined;
	/** Man ist dran. */
	readonly cooking: boolean;
	/** Schon im Topf oder auf dem Weg dorthin, in dieser Reihenfolge. */
	readonly picked: readonly Ingredient[];
	readonly result: Result | undefined;
}

export interface Recipe {
	readonly round: RecipeRound | undefined;
	readonly props: readonly PropPlacement[];
	start(): void;
	pick(ingredient: Ingredient): void;
}

/** Eine Runde in der Küche; `active`: man ist in der Küche und Mochipo kann spielen. */
export function useRecipe(game: Game, active: boolean): Recipe {
	/** Zutaten, die im Topf angekommen sind: Sie stehen nicht mehr auf der Bühne. */
	const [inPot, setInPot] = useState<readonly Ingredient[]>([]);
	const play = useRound<RecipeRound>(game, active, {
		onStop: () => setInPot([]),
	});
	const { round, timers } = play;
	const skill = useRef<Skill>(0);
	const settled = useRef(false);

	function start() {
		const stage = play.ready()?.stage;
		if (!stage) return;
		timers.clear();
		settled.current = false;
		stage.attend();
		const recipe = planRecipe(Math.random, skill.current);
		setInPot([]);
		play.set({
			recipe,
			showing: undefined,
			cooking: false,
			picked: [],
			result: undefined,
		});
		const times = showTimes(recipe);
		times.at.forEach((at, index) => {
			timers.later(() => {
				play.update((now) => ({ ...now, showing: index }));
				game.director.react(THINK);
			}, at);
		});
		timers.later(
			() =>
				play.update((now) => ({ ...now, showing: undefined, cooking: true })),
			times.cookAt,
		);
	}

	function pick(ingredient: Ingredient) {
		const now = play.current();
		if (!now?.cooking || now.result || now.picked.includes(ingredient)) return;
		const result = afterPick(now.recipe, now.picked, ingredient);
		play.set({ ...now, picked: [...now.picked, ingredient], result });
		const stage = game.stage.value;
		const pot = stage?.propTop(POT_NAME);
		if (stage && pot) stage.launchProp(nameOf(ingredient), pot, FLIGHT);
		timers.later(() => {
			setInPot((before) => [...before, ingredient]);
			game.director.react(PLOP);
		}, FLIGHT * 1000);
	}

	// Ende der Runde: gewonnen kostet Mochipo erst, dann Eintrag und Freude wie bei jedem Spiel
	const result = round?.result;
	useEffect(() => {
		if (!result || settled.current) return;
		settled.current = true;
		skill.current = nextSkill(skill.current, result);
		// Im selben Bild abgebrochen (`useRound`): Dann gilt nur, was schon geschah
		if (play.current() === undefined) return;
		const won = result === "won";
		const tasted = won ? FLIGHT * 1000 + BEFORE_TASTE_MS : 0;
		if (won) timers.later(() => game.director.react(TASTE), tasted);
		timers.later(
			() => game.director.endRound(result, "recipe"),
			tasted + (won ? TASTE_MS : FLIGHT * 1000),
		);
		timers.later(play.stop, tasted + (won ? TASTE_MS : 0) + AFTER_MS);
	}, [result]);

	const props: PropPlacement[] = [];
	if (round) {
		const reach = game.stage.value?.reach() ?? REACH;
		props.push({
			name: POT_NAME,
			sprite: "pot",
			kind: "thing",
			x: POT.x,
			z: POT.z,
		});
		for (const ingredient of INGREDIENTS) {
			if (inPot.includes(ingredient)) continue;
			props.push({
				name: nameOf(ingredient),
				sprite: spriteOf(ingredient),
				kind: "thing",
				...ingredientSpot(ingredient, reach),
			});
		}
	}
	return { round, props, start, pick };
}

const nameText = (ingredient: Ingredient) =>
	t(`home.recipe.ingredients.${ingredient}`);

/**
 * Während einer Runde: oben der Zähler, über Mochipo die Gedankenblase mit der Zutat, an
 * die es gerade denkt, über jeder Zutat ein Knopf.
 */
export function RecipeField(props: {
	game: Game;
	recipe: Recipe;
	top: number | undefined;
}) {
	const { game, recipe } = props;
	const round = recipe.round;
	if (!round) return null;
	const thinking =
		round.showing === undefined ? undefined : round.recipe[round.showing];
	const done = Math.min(round.picked.length, round.recipe.length);
	// Für Vorlesehilfen: eine Ansage, die die ganze Runde da ist und nur ihren Text wechselt
	const spoken = thinking
		? t("home.recipe.thinking", { ingredient: nameText(thinking) })
		: round.cooking && !round.result
			? t("home.recipe.cook")
			: "";
	return (
		<>
			<p class="visually-hidden" aria-live="polite">
				{spoken}
			</p>
			<p
				class="bubble-count"
				role="status"
				aria-label={
					round.cooking
						? t("home.recipe.label", { done, total: round.recipe.length })
						: t("home.recipe.watch")
				}
			>
				<ItemSymbol id="pot" />
				<span aria-hidden="true">
					{t("home.recipe.count", { done, total: round.recipe.length })}
				</span>
			</p>
			{thinking && (
				<div
					class="wish recipe-thought"
					style={props.top === undefined ? undefined : `top:${props.top}px`}
					aria-hidden="true"
				>
					<span class="wish-cloud" key={round.showing} aria-hidden="true">
						<ItemSymbol id={spriteOf(thinking)} />
					</span>
				</div>
			)}
			{round.cooking &&
				!round.result &&
				INGREDIENTS.filter(
					(ingredient) => !round.picked.includes(ingredient),
				).map((ingredient) => (
					<PropButton
						key={ingredient}
						game={game}
						name={nameOf(ingredient)}
						label={t("home.recipe.add", { ingredient: nameText(ingredient) })}
						instant
						onPress={() => recipe.pick(ingredient)}
					/>
				))}
		</>
	);
}
