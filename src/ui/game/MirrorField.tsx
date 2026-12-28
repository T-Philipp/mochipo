/**
 * Spiegelspiel im Bad, für Erwachsene. Regeln in `mirror.ts`.
 *
 * Der runde Spiegel über Mochipo gehört zum Hintergrund; darüber liegt ein Knopf. Ein Tipp
 * (oder Mochipos Wunsch) startet die Runde: Mochipo macht kurz ein Gesicht und schaut wieder
 * neutral. Tipps auf Augen und Mund wechseln sie, am Mochipo selbst; ein Tipp auf den Spiegel
 * heißt „fertig“. Stimmt es nicht, zeigt Mochipo das richtige noch einmal.
 *
 * Ende: wie die anderen Spiele – ins Log nur, wenn die Laune nicht voll ist, sonst Freude
 * oder kurze Enttäuschung; wer abbricht (Ort oder App verlassen, einschlafen, krank),
 * schreibt nichts. Nach einem Sieg kommt eine Zugabe ohne Folgen: Man erfindet ein Gesicht,
 * und Mochipo sieht sich damit im Spiegel.
 */
import { useEffect, useRef } from "preact/hooks";
import { BALANCE } from "../../core/balance";
import { t } from "../../i18n";
import type { EffectName } from "../../scene/effects";
import { COMFORTED, type Reaction } from "../../scene/reactions";
import type { CueName } from "../../scene/sounds";
import { IconCheck, IconTurn } from "../icons";
import type { Game } from "./game";
import {
	type Face,
	mirrorResult,
	NEUTRAL,
	planFaces,
	type ShownFace,
	sameFace,
	tasteOf,
	turned,
} from "./mirror";
import { settleSkill, skillOf, useRound } from "./rounds";

/** Vor jedem Gesicht so lange neutral (ms). */
const LEAD_MS = 700;
/** Nach dem Sieg so lange Freude, bevor die Zugabe beginnt (ms); kurz danach käme ein Fund. */
const JOY_MS = 3300;
/** Gab es einen Fund, wartet die Zugabe noch so lange, bis seine Zeile verschwunden ist (ms). */
const FOUND_MS = 3400;
/** Stimmt es, freut sich Mochipo so lange; daneben zeigt es das richtige so lange noch einmal (ms). */
const HIT_MS = 1200;
const MISS_MS = 1800;
/** Nach einer verlorenen Runde: so lange bleibt das Spielfeld (ms). */
const AFTER_MS = 1800;
/** Zugabe: Tut so lange niemand etwas, ist sie vorbei (ms). */
const OWN_MS = 20_000;

/** Mochipo sieht das erfundene Gesicht im Spiegel. */
const TASTES: Readonly<Record<ReturnType<typeof tasteOf>, Reaction>> = {
	sad: COMFORTED,
	glad: {
		seconds: 2.2,
		eyes: "happy",
		mouth: "grin",
		effects: ["hearts"],
		clip: "hop",
		sound: "coo",
	},
	silly: {
		seconds: 2.2,
		eyes: "squint",
		mouth: "grin",
		effects: ["sparkles"],
		clip: "wiggle",
		sound: "giggle",
	},
};

/**
 * Feuchte Augen bekommen im Spiel immer Kullertränen, sonst sind sie von offenen kaum zu
 * unterscheiden.
 */
const effectsOf = ({ eyes }: Face): readonly EffectName[] =>
	eyes === "wet" ? ["weep"] : [];

type Phase =
	/** Kurz neutral, gleich kommt ein Gesicht. */
	| "wait"
	/** Mochipo macht das Gesicht vor. */
	| "show"
	/** Man stellt es nach. */
	| "copy"
	/** Mochipo zeigt, ob es stimmt. */
	| "judge"
	/** Zugabe: ein eigenes Gesicht. */
	| "own"
	| "done";

export interface MirrorRound {
	readonly faces: readonly ShownFace[];
	/** Ergebnis je Gesicht, so weit schon nachgestellt. */
	readonly hits: readonly boolean[];
	readonly phase: Phase;
	/** Das Gesicht, das man gerade einstellt. */
	readonly face: Face;
	readonly showMs: number;
}

export interface Mirror {
	readonly round: MirrorRound | undefined;
	start(): void;
	turn(part: keyof Face): void;
	/** Tipp auf den Spiegel: So soll es sein. */
	confirm(): void;
}

/** Eine Runde vor dem Spiegel; `active`: man ist im Bad und Mochipo kann spielen. */
export function useMirror(game: Game, active: boolean): Mirror {
	const { director } = game;
	const play = useRound<MirrorRound>(game, active, {
		timed: true,
		onStop: () => director.pose(undefined),
	});
	const { round, timers } = play;

	/** Mochipo behält dieses Gesicht, bis etwas anderes kommt. */
	const hold = (face: Face, sound?: CueName) =>
		director.pose({
			eyes: face.eyes,
			mouth: face.mouth,
			effects: effectsOf(face),
			...(sound ? { sound } : {}),
		});

	/** Kurz neutral, dann das nächste Gesicht, dann ist man dran. */
	function next() {
		hold(NEUTRAL);
		play.update((now) => ({ ...now, phase: "wait", face: NEUTRAL }));
		timers.later(() => {
			const now = play.current();
			const target = now?.faces[now.hits.length];
			if (!now || !target) return;
			play.set({ ...now, phase: "show" });
			hold(target, target.sound);
			timers.later(() => {
				hold(NEUTRAL);
				play.update((on) => ({ ...on, phase: "copy" }));
			}, now.showMs);
		}, LEAD_MS);
	}

	function start() {
		const stage = play.ready()?.stage;
		if (!stage) return;
		timers.clear();
		stage.attend();
		stage.moveTo(0);
		const skill = skillOf(game.session.pet.value, "mirror");
		play.set({
			faces: planFaces(Math.random, skill),
			hits: [],
			phase: "wait",
			face: NEUTRAL,
			showMs: BALANCE.mirror.showMs[skill],
		});
		next();
	}

	/** Zugabe nach dem Sieg: ein eigenes Gesicht. */
	function encore() {
		play.update((on) => ({ ...on, phase: "own", face: NEUTRAL }));
		hold(NEUTRAL);
		waitForOwn();
	}

	/** Zugabe: Wer nichts tut, beendet sie damit. */
	function waitForOwn() {
		timers.clear();
		timers.later(play.stop, OWN_MS);
	}

	function turn(part: keyof Face) {
		const now = play.current();
		if (now?.phase !== "copy" && now?.phase !== "own") return;
		const face = turned(now.face, part);
		play.set({ ...now, face });
		hold(face, "blub");
		if (now.phase === "own") waitForOwn();
	}

	function confirm() {
		const now = play.current();
		if (now?.phase === "own") {
			timers.clear();
			play.set({ ...now, phase: "done" });
			const taste = TASTES[tasteOf(now.face)];
			director.pose(undefined);
			director.react(taste);
			timers.later(play.stop, taste.seconds * 1000);
			return;
		}
		const target = now?.faces[now.hits.length];
		if (now?.phase !== "copy" || !target) return;
		const hit = sameFace(now.face, target);
		const hits = [...now.hits, hit];
		play.set({ ...now, phase: "judge", hits });
		const { eyes, mouth } = target;
		// Daneben: Mochipo zeigt es noch einmal, damit man sieht, was fehlte
		director.pose({
			eyes,
			mouth,
			effects: hit ? ["sparkles"] : effectsOf(target),
			clip: hit ? "hop" : "wiggle",
			sound: hit ? "giggle" : "eheh",
		});
		const result = mirrorResult(hits, now.faces.length);
		timers.later(
			() => {
				if (!result) {
					next();
					return;
				}
				play.update((on) => ({ ...on, phase: "done" }));
				director.pose(undefined);
				settleSkill(game, "mirror", result);
				director.endRound(result, "mirror");
				if (play.current() === undefined) return;
				if (result === "lost") timers.later(play.stop, AFTER_MS);
				else
					timers.later(() => {
						if (director.idle()) encore();
						else timers.later(encore, FOUND_MS);
					}, JOY_MS);
			},
			hit ? HIT_MS : MISS_MS,
		);
	}

	return { round, start, turn, confirm };
}

/** Der Spiegel, solange keine Runde läuft: Ein Tipp startet das Spiel. */
export function MirrorButton(props: { onPress: () => void }) {
	return (
		<button
			type="button"
			class="mirror"
			aria-label={t("home.mirror.start")}
			onClick={props.onPress}
		/>
	);
}

const faceText = (face: Face) => ({
	eyes: t(`home.mirror.eyes.${face.eyes}`),
	mouth: t(`home.mirror.mouths.${face.mouth}`),
});

/** Während einer Runde: der Zähler, der Spiegel und über Mochipos Gesicht zwei Knöpfe. */
export function MirrorField(props: { game: Game; mirror: Mirror }) {
	const { game, mirror } = props;
	const round = mirror.round;
	const mirrorButton = useRef<HTMLButtonElement>(null);
	// Der Knopf, der das Spiel startete, ist weg: Der Fokus geht auf den Spiegel der Runde über
	useEffect(() => {
		if (document.activeElement === document.body)
			mirrorButton.current?.focus({ preventScroll: true });
	}, []);
	if (!round) return null;
	const { phase, faces, hits } = round;
	const busy = phase === "copy" || phase === "own";
	const target = faces[hits.length];
	const line =
		phase === "own"
			? t("home.mirror.own")
			: phase === "copy"
				? t("home.mirror.copy")
				: phase === "wait" || phase === "show"
					? t("home.mirror.watch")
					: undefined;
	const now = faceText(round.face);
	const located = busy ? game.stage.value?.locate() : undefined;
	const body = located?.body;
	// Grenze zwischen Augen und Mund: ein Stück über dem Mund
	const split =
		located && body
			? located.mouth.y - (body.bottom - body.top) * 0.09
			: undefined;
	// Was Mochipo vormacht, sagt eine Ansage, bis man selbst etwas ändert: So lässt es sich auch
	// ohne Hinsehen spielen. Danach sagt sie das eigene Gesicht und ob es stimmte
	const untouched = phase === "copy" && sameFace(round.face, NEUTRAL);
	const judged = faces[hits.length - 1];
	const spoken =
		target && (phase === "show" || untouched)
			? t("home.mirror.shows", faceText(target))
			: busy
				? t("home.mirror.now", now)
				: phase === "judge" && judged
					? hits.at(-1)
						? t("home.mirror.right")
						: t("home.mirror.wrong", faceText(judged))
					: "";
	return (
		<>
			<p class="visually-hidden" aria-live="polite">
				{spoken}
			</p>
			<div class="mirror-shield" aria-hidden="true" />
			<div class="mirror-head">
				<ol class="hide-count trick-count" aria-label={t("home.mirror.count")}>
					{faces.map((_, i) => (
						<li key={i} data-found={hits[i]} />
					))}
				</ol>
				{line && (
					<p class="trick-line" key={phase === "show" ? "wait" : phase}>
						{line}
					</p>
				)}
			</div>
			<button
				type="button"
				class="mirror"
				data-ready={busy || undefined}
				ref={mirrorButton}
				aria-disabled={!busy}
				aria-label={t("home.mirror.done")}
				onClick={mirror.confirm}
			>
				{busy && <IconCheck />}
			</button>
			{body && split !== undefined && (
				<>
					<button
						type="button"
						class="mirror-part"
						style={`left:${body.left}px;width:${body.right - body.left}px;top:${body.top}px;height:${split - body.top}px`}
						aria-label={t("home.mirror.turnEyes", { eyes: now.eyes })}
						onClick={() => mirror.turn("eyes")}
					>
						<IconTurn />
					</button>
					<button
						type="button"
						class="mirror-part"
						style={`left:${body.left}px;width:${body.right - body.left}px;top:${split}px;height:${body.bottom - split}px`}
						aria-label={t("home.mirror.turnMouth", { mouth: now.mouth })}
						onClick={() => mirror.turn("mouth")}
					>
						<IconTurn />
					</button>
				</>
			)}
		</>
	);
}
