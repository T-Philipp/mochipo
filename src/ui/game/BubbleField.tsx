/**
 * Spiel „Seifenblasen“ im Bad (M2.15 a3, Philipp 2026-12-17). Regeln in `bubbles.ts`.
 *
 * Mochipo wünscht es sich (Gedankenblase, `FriendlyWish.tsx`); ein Tipp startet die Runde.
 * Blasen aus Blender steigen schaukelnd vom Boden auf (`bubble` in `props.ts`). Wer eine
 * antippt, lässt sie platzen; oben entwischt sie. Oben zählt eine Reihe mit.
 *
 * Ende: wie die anderen Spiele – ins Log nur, wenn die Laune nicht voll ist, sonst Freude
 * oder kurze Enttäuschung; wer abbricht (Ort verlassen, einschlafen, krank), schreibt
 * nichts. Wer gewinnt, bekommt beim nächsten Mal schnellere Blasen.
 */
import { useEffect, useRef, useState } from "preact/hooks";
import { BALANCE } from "../../core/balance";
import { t } from "../../i18n";
import type { PropPlacement } from "../../scene/stage";
import { Bubbles as BubblesIcon } from "../icons";
import { canPlay, counts } from "./blossoms";
import { type Bubble, planBubbles, resultOf, riseSeconds } from "./bubbles";
import type { Game } from "./game";
import { nextSkill, type Skill } from "./hide";
import { useBoundProp } from "./SceneItem";

/** Nach dem Ende: so lange freut sich Mochipo, bevor das Spielfeld geht (ms). */
const AFTER_MS = 1600;
/** Platzen: ein kurzer Laut, ohne Mochipos Gesicht zu ändern. */
const POP = { seconds: 0.25, sound: "blub" } as const;

export interface BubbleRound {
	readonly bubbles: readonly Bubble[];
	/** Blasen, die gerade aufsteigen. */
	readonly rising: readonly Bubble[];
	readonly popped: number;
	readonly escaped: number;
	readonly result: "won" | "lost" | undefined;
}

export interface Bubbles {
	readonly round: BubbleRound | undefined;
	readonly props: readonly PropPlacement[];
	start(): void;
	stop(): void;
	pop(name: string): void;
}

/** Eine Runde im Bad; `active`: man ist im Bad und Mochipo kann spielen. */
export function useBubbles(game: Game, active: boolean): Bubbles {
	const [round, setRound] = useState<BubbleRound | undefined>(undefined);
	const roundRef = useRef(round);
	roundRef.current = round;
	const timers = useRef(new Set<number>());
	const rounds = useRef(0);
	const skill = useRef<Skill>(0);
	const settled = useRef(false);
	const rise = useRef(riseSeconds(0));

	function later(action: () => void, milliseconds: number) {
		const id = window.setTimeout(() => {
			timers.current.delete(id);
			action();
		}, milliseconds);
		timers.current.add(id);
	}

	function clear() {
		for (const id of timers.current) window.clearTimeout(id);
		timers.current.clear();
	}

	function stop() {
		clear();
		setRound(undefined);
	}

	function start() {
		const stage = game.stage.value;
		const state = game.session.state.value;
		if (!stage || !state || round || !canPlay(state)) return;
		clear();
		settled.current = false;
		rise.current = riseSeconds(skill.current);
		const bubbles = planBubbles(stage.reach(), Math.random, rounds.current++);
		setRound({
			bubbles,
			rising: [],
			popped: 0,
			escaped: 0,
			result: undefined,
		});
		for (const bubble of bubbles)
			later(
				() =>
					setRound((current) =>
						current?.bubbles.includes(bubble) && !current.result
							? { ...current, rising: [...current.rising, bubble] }
							: current,
					),
				bubble.at,
			);
	}

	function pop(name: string) {
		const current = roundRef.current;
		if (
			current?.result ||
			!current?.rising.some((bubble) => bubble.name === name)
		)
			return;
		setRound((now) => {
			if (now?.result || !now?.rising.some((bubble) => bubble.name === name))
				return now;
			const popped = now.popped + 1;
			const result = resultOf(popped, now.escaped);
			return {
				...now,
				// Steht das Ergebnis fest, verschwinden die übrigen Blasen samt Knöpfen
				rising: result
					? []
					: now.rising.filter((bubble) => bubble.name !== name),
				popped,
				result,
			};
		});
		game.director.react(POP);
	}

	// Oben entwischt: Die Bühne meldet es wie eine verlorene Blüte
	useEffect(() => {
		const listener = (name: string) => {
			if (!name.startsWith("bubble")) return;
			setRound((current) => {
				if (
					current?.result ||
					!current?.rising.some((bubble) => bubble.name === name)
				)
					return current;
				const escaped = current.escaped + 1;
				const result = resultOf(current.popped, escaped);
				return {
					...current,
					rising: result
						? []
						: current.rising.filter((bubble) => bubble.name !== name),
					escaped,
					result,
				};
			});
		};
		game.petalListeners.add(listener);
		return () => {
			game.petalListeners.delete(listener);
			clear();
		};
	}, []);

	// Ende der Runde: Eintrag (wenn die Laune nicht voll ist), Freude oder Enttäuschung
	const result = round?.result;
	useEffect(() => {
		if (!result || settled.current) return;
		settled.current = true;
		const state = game.session.state.value;
		if (state && counts(state)) game.director.perform("play", result);
		else if (result === "won") game.director.joy();
		else game.director.react({ seconds: 1.2, eyes: "closed", mouth: "frown" });
		// Zuletzt melden, sonst überschreibt der Eintrag der Runde den Sieg (Fundstücke, M2.15 e)
		if (result === "won") game.director.note("won");
		skill.current = nextSkill(skill.current, result);
		later(() => setRound(undefined), AFTER_MS);
	}, [result]);

	// Ort verlassen, einschlafen, krank: Abbruch ohne Eintrag
	useEffect(() => {
		if (!active && round) stop();
	}, [active, round !== undefined]);

	const props: PropPlacement[] = (
		round?.result ? [] : (round?.rising ?? [])
	).map((bubble) => ({
		name: bubble.name,
		sprite: "bubble",
		kind: "bubble",
		x: bubble.x,
		z: 0.02,
		rise: rise.current,
	}));
	return { round, props, start, stop, pop };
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
				<BubblesIcon />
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
				<BubbleButton
					key={bubble.name}
					game={game}
					name={bubble.name}
					onPop={() => bubbles.pop(bubble.name)}
				/>
			))}
		</>
	);
}

function BubbleButton(props: { game: Game; name: string; onPop: () => void }) {
	const button = useRef<HTMLButtonElement>(null);
	useBoundProp(props.game, props.name, button);
	return (
		<button
			ref={button}
			type="button"
			class="scene-item bubble"
			aria-label={t("home.bubbles.pop")}
			onPointerDown={(event) => {
				event.preventDefault();
				props.onPop();
			}}
			onClick={(event) => {
				// Tastatur: Enter oder Leertaste
				if (event.detail === 0) props.onPop();
			}}
		/>
	);
}
