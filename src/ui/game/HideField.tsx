/**
 * Spiel „Verstecken“ auf der Wiese (M2.15 a2, Philipp 2026-12-17, AD). Regeln in `hide.ts`.
 *
 * Mochipo lädt mit einem Wunsch ein (Gedankenblase mit Busch); ein Tipp startet die Runde.
 * Drei Büsche ploppen vorn auf der Wiese auf. Ein Blätterregen nimmt kurz die Sicht, Mochipo
 * verschwindet und sitzt danach hinter einem Busch – der raschelt ab und zu (je nach Können
 * seltener oder gar nicht). Tippt man den richtigen Busch an, schrumpft er weg, und Mochipo
 * freut sich. Daneben: Der Busch wackelt leer, Mochipo kichert; manchmal wechselt es heimlich
 * das Versteck. Nach drei Fehlversuchen zeigt es sich von selbst.
 *
 * Ende: wie „Blüten fangen“ – ins Log nur, wenn die Laune nicht voll ist (AD2), sonst Freude
 * oder kurze Enttäuschung; wer abbricht (Ort verlassen, einschlafen, krank), schreibt nichts.
 */
import { useEffect, useRef, useState } from "preact/hooks";
import { t } from "../../i18n";
import type { PropPlacement } from "../../scene/stage";
import { Bush } from "../icons";
import { canPlay, counts } from "./blossoms";
import type { Game } from "./game";
import {
	firstSeek,
	guess,
	nextHide,
	nextSkill,
	nextSpot,
	resultOf,
	rustleSeconds,
	type Seek,
	type Skill,
	switches,
} from "./hide";
import { useBoundProp } from "./SceneItem";

/** So lange nimmt der Blätterregen die Sicht (ms, Platzhalter). */
const COVER_MS = 1300;
/** Ab hier ist Mochipo ausgeblendet, bis es hinter dem Busch sitzt (ms). */
const HIDE_AT_MS = 300;
/** So lange freut sich Mochipo über das Gefundenwerden, bevor es sich neu versteckt (ms). */
const SHOW_MS = 1700;
/** Nach dem Ende: so lange, bevor es zurück in die Mitte hüpft und die Büsche gehen (ms). */
const AFTER_MS = 1800;
/** So viele Blätter fallen, und so lange (Sekunden). */
const LEAVES = 16;
const LEAF_FALL = 1.2;
/** Büsche vorn auf der Wiese, Anteil der halben Bühnenbreite; z ≥ 0 liegt vor Mochipo. */
const SPREAD = 0.66;
const BUSH_Z = 0.05;

type Phase = "cover" | "seek" | "show" | "done";

export interface HideRound {
	readonly phase: Phase;
	readonly seek: Seek;
	/** Wo die Büsche stehen (Szenen-Einheiten von der Mitte). */
	readonly spots: readonly number[];
	readonly result: "won" | "lost" | undefined;
	/** Blätter, die gerade fallen (Namen); jede Welle hat neue Namen. */
	readonly leaves: readonly { name: string; x: number }[];
}

export interface Hide {
	readonly round: HideRound | undefined;
	/** Büsche und Blätter für die Bühne. */
	readonly props: readonly PropPlacement[];
	start(): void;
	stop(): void;
	/** Tipp auf einen Busch. */
	tap(spot: number): void;
}

const bushName = (spot: number) => `bush-${spot}`;

/** Eine Runde auf der Wiese; `active`: man ist auf der Wiese und Mochipo kann spielen. */
export function useHide(game: Game, active: boolean): Hide {
	const [round, setRound] = useState<HideRound | undefined>(undefined);
	const timers = useRef(new Set<number>());
	const rustle = useRef<number | undefined>(undefined);
	const skill = useRef<Skill>(0);
	const wave = useRef(0);

	function later(action: () => void, milliseconds: number) {
		const id = window.setTimeout(() => {
			timers.current.delete(id);
			action();
		}, milliseconds);
		timers.current.add(id);
	}

	function stopRustle() {
		if (rustle.current !== undefined) window.clearInterval(rustle.current);
		rustle.current = undefined;
	}

	function clear() {
		for (const id of timers.current) window.clearTimeout(id);
		timers.current.clear();
		stopRustle();
	}

	function stop() {
		clear();
		setRound(undefined);
		const stage = game.stage.value;
		stage?.setHidden(false);
		stage?.moveTo(0);
	}

	/** Das Versteck raschelt ab und zu; Mochipo kichert leise dahinter. */
	function startRustle(spot: number) {
		stopRustle();
		const seconds = rustleSeconds(skill.current);
		if (seconds === undefined) return;
		rustle.current = window.setInterval(() => {
			game.stage.value?.wiggleProp(bushName(spot));
		}, seconds * 1000);
	}

	/** Blätterregen, Mochipo verschwindet und sitzt danach hinter dem Busch `spot`. */
	function cover(seek: Seek, spots: readonly number[]) {
		const stage = game.stage.value;
		if (!stage) return;
		stopRustle();
		const reach = stage.reach();
		wave.current += 1;
		const leaves = Array.from({ length: LEAVES }, (_, i) => ({
			name: `leaf-${wave.current}-${i}`,
			x: (Math.random() * 2 - 1) * reach,
		}));
		setRound((current) =>
			current ? { ...current, phase: "cover", seek, leaves } : current,
		);
		game.director.react({ seconds: 0.6, eyes: "happy", sound: "giggle" });
		later(() => game.stage.value?.setHidden(true), HIDE_AT_MS);
		later(() => {
			const on = game.stage.value;
			on?.placeAt(spots[seek.spot] ?? 0);
			on?.setHidden(false);
			setRound((current) =>
				current ? { ...current, phase: "seek", leaves: [] } : current,
			);
			startRustle(seek.spot);
		}, COVER_MS);
	}

	function start() {
		const stage = game.stage.value;
		const state = game.session.state.value;
		if (!stage || !state || round || !canPlay(state)) return;
		clear();
		stage.attend();
		const reach = stage.reach();
		const spread = Math.min(reach * SPREAD, 0.9);
		const spots = [-spread, 0, spread];
		const seek = firstSeek(nextSpot(Math.random(), undefined));
		setRound({ phase: "cover", seek, spots, result: undefined, leaves: [] });
		// Erst die Büsche ploppen lassen, dann der Blätterregen
		later(() => cover(seek, spots), 400);
	}

	function finish(seek: Seek) {
		const result = resultOf(seek);
		stopRustle();
		setRound((current) =>
			current ? { ...current, phase: "done", seek, result } : current,
		);
		const state = game.session.state.value;
		if (state && counts(state)) game.director.perform("play", result);
		else if (result === "won") game.director.joy();
		else game.director.react({ seconds: 1.2, eyes: "closed", mouth: "frown" });
		skill.current = nextSkill(skill.current, result);
		later(() => {
			setRound(undefined);
			game.stage.value?.moveTo(0);
		}, AFTER_MS);
	}

	/** Gefunden oder von selbst gezeigt: kurz zeigen, dann neu verstecken oder Ende. */
	function shown(seek: Seek, spots: readonly number[]) {
		stopRustle();
		setRound((current) =>
			current ? { ...current, phase: "show", seek } : current,
		);
		later(() => {
			const next = nextHide(seek, nextSpot(Math.random(), seek.spot));
			if (next) cover(next, spots);
			else finish(seek);
		}, SHOW_MS);
	}

	function tap(spot: number) {
		if (!round || round.phase !== "seek") return;
		const result = guess(round.seek, spot);
		if (result.kind === "found") {
			game.director.joy();
			shown(result.seek, round.spots);
			return;
		}
		game.stage.value?.wiggleProp(bushName(spot));
		if (result.kind === "reveal") {
			// Mochipo zeigt sich selbst, ein bisschen frech
			game.director.react({
				seconds: 1.2,
				eyes: "happy",
				mouth: "grin",
				clip: "hop",
				sound: "eheh",
			});
			shown(result.seek, round.spots);
			return;
		}
		// Daneben: Mochipo kichert; manchmal wechselt es heimlich das Versteck
		game.director.react({ seconds: 0.5, sound: "giggle" });
		let seek = result.seek;
		if (switches(skill.current, Math.random())) {
			seek = { ...seek, spot: nextSpot(Math.random(), seek.spot) };
			game.stage.value?.placeAt(round.spots[seek.spot] ?? 0);
			startRustle(seek.spot);
		}
		setRound({ ...round, seek });
	}

	// Ort verlassen, einschlafen, krank: Abbruch ohne Eintrag
	useEffect(() => {
		if (!active && round) stop();
	}, [active, round !== undefined]);
	useEffect(() => () => clear(), []);

	const props: PropPlacement[] = [];
	if (round) {
		round.spots.forEach((x, spot) => {
			// Gefunden: Der Busch schrumpft weg, bis Mochipo sich neu versteckt
			const open =
				(round.phase === "show" || round.phase === "done") &&
				spot === round.seek.spot;
			if (!open)
				props.push({
					name: bushName(spot),
					sprite: "bush",
					kind: "thing",
					x,
					z: BUSH_Z,
				});
		});
		for (const leaf of round.leaves)
			props.push({
				name: leaf.name,
				sprite: "leaf",
				kind: "petal",
				x: leaf.x,
				z: 0,
				fall: LEAF_FALL,
			});
	}
	return { round, props, start, stop, tap };
}

/** Während einer Runde: oben die drei Verstecke als Zähler, über den Büschen die Knöpfe. */
export function HideField(props: { game: Game; hide: Hide }) {
	const { game, hide } = props;
	const round = hide.round;
	if (!round) return null;
	return (
		<>
			<ol class="hide-count" aria-label={t("home.hide.count")}>
				{[0, 1, 2].map((i) => (
					<li key={i} data-found={round.seek.found[i]} />
				))}
			</ol>
			{round.spots.map((_, spot) => (
				<BushButton
					key={spot}
					game={game}
					spot={spot}
					disabled={round.phase !== "seek"}
					onTap={() => hide.tap(spot)}
				/>
			))}
		</>
	);
}

const SPOT_LABELS = ["left", "middle", "right"] as const;

function BushButton(props: {
	game: Game;
	spot: number;
	disabled: boolean;
	onTap: () => void;
}) {
	const button = useRef<HTMLButtonElement>(null);
	useBoundProp(props.game, bushName(props.spot), button);
	return (
		<button
			ref={button}
			type="button"
			class="scene-item hide-bush"
			aria-label={t(`home.hide.${SPOT_LABELS[props.spot] ?? "middle"}`)}
			aria-disabled={props.disabled}
			onClick={() => {
				if (!props.disabled) props.onTap();
			}}
		/>
	);
}

/** So lange steht die Einladung da, und so lange dauert es bis zur nächsten (ms, Platzhalter). */
const INVITE_SHOW_MS = 9000;
const INVITE_FIRST_MS = 5000;
const INVITE_AGAIN_MS = 45_000;

/**
 * Mochipos Wunsch (AD1, der erste Wunsch aus M2.15 b): eine freundliche Gedankenblase mit
 * einem Busch. Ein Tipp startet „Verstecken“; nach ein paar Sekunden geht sie von selbst.
 */
export function useInvite(ready: boolean): {
	readonly shown: boolean;
	accept(): void;
} {
	const [shown, setShown] = useState(false);
	useEffect(() => {
		if (!ready) {
			setShown(false);
			return;
		}
		let timer = window.setTimeout(function show() {
			setShown(true);
			timer = window.setTimeout(() => {
				setShown(false);
				timer = window.setTimeout(show, INVITE_AGAIN_MS);
			}, INVITE_SHOW_MS);
		}, INVITE_FIRST_MS);
		return () => window.clearTimeout(timer);
	}, [ready]);
	return { shown, accept: () => setShown(false) };
}

export function Invite(props: {
	top: number | undefined;
	label: string;
	onAccept: () => void;
}) {
	return (
		<button
			type="button"
			class="wish invite"
			style={props.top === undefined ? undefined : `top:${props.top}px`}
			aria-label={props.label}
			onClick={props.onAccept}
		>
			<span class="wish-cloud" aria-hidden="true">
				<Bush />
			</span>
		</button>
	);
}
