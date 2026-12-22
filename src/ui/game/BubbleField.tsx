/**
 * Spiel „Seifenblasen“ im Bad. Regeln in `bubbles.ts`.
 *
 * Mochipo wünscht es sich (Gedankenblase, `FriendlyWish.tsx`); ein Tipp startet die Runde.
 * Blasen aus Blender steigen schaukelnd vom Boden auf (`bubble` in `props.ts`). Wer eine
 * antippt, lässt sie platzen; oben entwischt sie. Oben zählt eine Zahl mit. Drei Treffer kurz
 * nacheinander: Dort steigt eine große auf, die beim Platzen alle in der Nähe mitnimmt.
 *
 * Ende: wie die anderen Spiele – ins Log nur, wenn die Laune nicht voll ist, sonst Freude
 * oder kurze Enttäuschung; wer abbricht (Ort oder App verlassen, einschlafen, krank),
 * schreibt nichts. Wer gewinnt, bekommt beim nächsten Mal schnellere Blasen.
 */
import { useEffect, useRef } from "preact/hooks";
import { BALANCE } from "../../core/balance";
import { t } from "../../i18n";
import type { Reaction } from "../../scene/reactions";
import type { PropPlacement } from "../../scene/stage";
import {
	type Bubble,
	type Chain,
	chained,
	goalOf,
	nearBig,
	planBubbles,
	resultOf,
	riseSeconds,
} from "./bubbles";
import { type Game, useLanded } from "./game";
import { ItemSymbol } from "./ItemSymbol";
import { type Result, settleSkill, skillOf, useRound } from "./rounds";
import { PropButton } from "./SceneItem";

/** Nach dem Ende: so lange freut sich Mochipo, bevor das Spielfeld geht (ms). */
const AFTER_MS = 1600;
/** Platzen: ein kurzer Laut, ohne Mochipos Gesicht zu ändern. */
const POP: Reaction = { seconds: 0.25, sound: "blub" };
/** Die große platzt: Mochipo staunt. */
const BIG_POP: Reaction = {
	seconds: 0.8,
	eyes: "happy",
	mouth: "round",
	effects: ["sparkles"],
	sound: "blub",
};
/** Was die große mitnimmt, platzt nacheinander in diesem Abstand (ms). */
const CASCADE_MS = 70;
/** Die Blasen steigen ein wenig vor der Mitte auf. */
const BUBBLE_Z = 0.02;

export interface BubbleRound {
	/** So viele geplatzte braucht der Sieg. */
	readonly goal: number;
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
	const gone = round.rising.find((bubble) => bubble.name === name);
	if (round.result || !gone) return round;
	// Die große ist eine Zugabe: Sie zählt weder geplatzt noch entwischt
	if (gone.bigFrom !== undefined)
		return { ...round, rising: round.rising.filter((each) => each !== gone) };
	const counts = {
		popped: round.popped + (popped ? 1 : 0),
		escaped: round.escaped + (popped ? 0 : 1),
	};
	const result = resultOf(counts.popped, counts.escaped, round.goal);
	return {
		...round,
		...counts,
		rising: result ? [] : round.rising.filter((bubble) => bubble !== gone),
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
	const play = useRound<BubbleRound>(game, active, { timed: true });
	const { round, timers } = play;
	const rounds = useRef(0);
	const settled = useRef(false);
	const rise = useRef(riseSeconds(0));
	const chain = useRef<Chain>([]);
	const bigs = useRef(0);

	function start() {
		const stage = play.ready()?.stage;
		if (!stage) return;
		timers.clear();
		settled.current = false;
		stage.attend();
		chain.current = [];
		const skill = skillOf(game.session.pet.value, "bubbles");
		rise.current = riseSeconds(skill);
		const bubbles = planBubbles(stage.reach(), Math.random, rounds.current++);
		play.set({
			goal: goalOf(skill),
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
		// Vorher merken: Danach verlässt die Blase die Bühne
		const stage = game.stage.value;
		const spot = stage?.propSpot(name);
		const next = without(now, name, true);
		if (next === now) return;
		play.set(next);
		if (now.rising.some((each) => each.name === name && each.bigFrom)) {
			game.director.react(BIG_POP);
			if (!stage || !spot) return;
			next.rising
				.filter((each) => {
					const at = stage.propSpot(each.name);
					return at && nearBig(spot, at);
				})
				.forEach((each, index) => {
					timers.later(
						() => play.update((round) => without(round, each.name, true)),
						(index + 1) * CASCADE_MS,
					);
				});
			return;
		}
		game.director.react(POP);
		const link = chained(chain.current, performance.now());
		chain.current = link.chain;
		if (!link.full || !spot || next.result) return;
		const big: Bubble = {
			name: `bubble-big-${bigs.current++}`,
			at: 0,
			x: spot.x,
			bigFrom: Math.max(0.01, spot.h),
		};
		play.set({ ...next, rising: [...next.rising, big] });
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
		settleSkill(game, "bubbles", result);
		game.director.endRound(result, "bubbles");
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
		rise:
			rise.current *
			(bubble.bigFrom === undefined ? 1 : BALANCE.bubbles.chain.slower),
		...(bubble.bigFrom === undefined
			? {}
			: { h: bubble.bigFrom, size: BALANCE.bubbles.chain.size }),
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
				data-won={round.popped >= round.goal || undefined}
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
					{t("home.bubbles.goal", { count: round.goal })}
				</span>
			</p>
			{round.rising.map((bubble) => (
				<PropButton
					key={bubble.name}
					game={game}
					name={bubble.name}
					label={t(
						bubble.bigFrom === undefined
							? "home.bubbles.pop"
							: "home.bubbles.big",
					)}
					instant
					onPress={() => bubbles.pop(bubble.name)}
				/>
			))}
		</>
	);
}
