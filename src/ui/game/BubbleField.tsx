/**
 * Spiel „Seifenblasen“ im Bad. Regeln in `bubbles.ts`.
 *
 * Mochipo wünscht es sich (Gedankenblase, `FriendlyWish.tsx`); ein Tipp startet die Runde.
 * Blasen aus Blender steigen schaukelnd vom Boden auf (`bubble` in `props.ts`). Wer eine
 * antippt, lässt sie platzen; oben entwischt sie. Oben zählt eine Reihe mit.
 *
 * Ende: wie die anderen Spiele – ins Log nur, wenn die Laune nicht voll ist, sonst Freude
 * oder kurze Enttäuschung; wer abbricht (Ort verlassen, einschlafen, krank), schreibt
 * nichts. Wer gewinnt, bekommt beim nächsten Mal schnellere Blasen.
 */
import { useEffect, useRef } from "preact/hooks";
import { BALANCE } from "../../core/balance";
import { t } from "../../i18n";
import type { Reaction } from "../../scene/reactions";
import type { PropPlacement } from "../../scene/stage";
import { type Bubble, planBubbles, resultOf, riseSeconds } from "./bubbles";
import { type Game, useLanded } from "./game";
import { ItemSymbol } from "./ItemSymbol";
import { nextSkill, type Result, type Skill, useRound } from "./rounds";
import { PropButton } from "./SceneItem";

/** Nach dem Ende: so lange freut sich Mochipo, bevor das Spielfeld geht (ms). */
const AFTER_MS = 1600;
/** Platzen: ein kurzer Laut, ohne Mochipos Gesicht zu ändern. */
const POP: Reaction = { seconds: 0.25, sound: "blub" };
/** Die Blasen steigen ein wenig vor der Mitte auf. */
const BUBBLE_Z = 0.02;

export interface BubbleRound {
	readonly bubbles: readonly Bubble[];
	/** Blasen, die gerade aufsteigen. */
	readonly rising: readonly Bubble[];
	readonly popped: number;
	readonly escaped: number;
	readonly result: Result | undefined;
}

/**
 * Die Blase `name` ist weg, geplatzt oder oben entwischt. Steht das Ergebnis damit fest,
 * verschwinden die übrigen samt Knöpfen. Ohne aufsteigende Blase dieses Namens bleibt alles.
 */
function without(
	round: BubbleRound,
	name: string,
	popped: boolean,
): BubbleRound {
	if (round.result || !round.rising.some((bubble) => bubble.name === name))
		return round;
	const counts = {
		popped: round.popped + (popped ? 1 : 0),
		escaped: round.escaped + (popped ? 0 : 1),
	};
	const result = resultOf(counts.popped, counts.escaped);
	return {
		...round,
		...counts,
		rising: result ? [] : round.rising.filter((bubble) => bubble.name !== name),
		result,
	};
}

export interface Bubbles {
	readonly round: BubbleRound | undefined;
	readonly props: readonly PropPlacement[];
	start(): void;
	pop(name: string): void;
}

/** Eine Runde im Bad; `active`: man ist im Bad und Mochipo kann spielen. */
export function useBubbles(game: Game, active: boolean): Bubbles {
	const play = useRound<BubbleRound>(game, active);
	const { round, timers } = play;
	const rounds = useRef(0);
	const skill = useRef<Skill>(0);
	const settled = useRef(false);
	const rise = useRef(riseSeconds(0));

	function start() {
		const stage = play.ready()?.stage;
		if (!stage) return;
		timers.clear();
		settled.current = false;
		stage.attend();
		rise.current = riseSeconds(skill.current);
		const bubbles = planBubbles(stage.reach(), Math.random, rounds.current++);
		play.set({
			bubbles,
			rising: [],
			popped: 0,
			escaped: 0,
			result: undefined,
		});
		for (const bubble of bubbles)
			timers.later(
				() =>
					play.update((now) =>
						now.bubbles.includes(bubble) && !now.result
							? { ...now, rising: [...now.rising, bubble] }
							: now,
					),
				bubble.at,
			);
	}

	function pop(name: string) {
		const now = play.current();
		if (!now) return;
		const next = without(now, name, true);
		if (next === now) return;
		play.set(next);
		game.director.react(POP);
	}

	// Oben entwischt: Die Bühne meldet es wie eine verlorene Blüte
	useLanded(game, "bubble", (name) => {
		play.update((now) => without(now, name, false));
	});

	// Ende der Runde: Eintrag (wenn die Laune nicht voll ist), Freude oder Enttäuschung
	const result = round?.result;
	useEffect(() => {
		if (!result || settled.current) return;
		settled.current = true;
		game.director.endRound(result, "bubbles");
		skill.current = nextSkill(skill.current, result);
		// Im selben Bild abgebrochen (`useRound`): Dann gilt nur, was schon geschah
		if (play.current() === undefined) return;
		timers.later(() => play.set(undefined), AFTER_MS);
	}, [result]);

	const props: PropPlacement[] = (round?.rising ?? []).map((bubble) => ({
		name: bubble.name,
		sprite: "bubble",
		kind: "bubble",
		x: bubble.x,
		z: BUBBLE_Z,
		rise: rise.current,
	}));
	return { round, props, start, pop };
}

/** Während einer Runde: oben der Zähler, über jeder Blase ein Knopf zum Platzenlassen. */
export function BubbleField(props: { game: Game; bubbles: Bubbles }) {
	const { game, bubbles } = props;
	const round = bubbles.round;
	if (!round) return null;
	return (
		<>
			<p
				class="bubble-count"
				role="status"
				aria-label={t("home.bubbles.label", {
					popped: round.popped,
					total: round.bubbles.length,
				})}
			>
				<ItemSymbol id="bubble" />
				<span aria-hidden="true">
					{t("home.bubbles.count", {
						popped: round.popped,
						total: round.bubbles.length,
					})}
				</span>
				<span class="visually-hidden">
					{t("home.bubbles.goal", { count: BALANCE.bubbles.toWin })}
				</span>
			</p>
			{round.rising.map((bubble) => (
				<PropButton
					key={bubble.name}
					game={game}
					name={bubble.name}
					label={t("home.bubbles.pop")}
					instant
					onPress={() => bubbles.pop(bubble.name)}
				/>
			))}
		</>
	);
}
