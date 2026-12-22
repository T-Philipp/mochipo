/**
 * Minispiel „Blüten fangen“ auf der Wiese. Planung in `blossoms.ts`.
 *
 * Der Blütenbaum startet eine Runde: Er schüttelt sich, die Blüten trudeln vom Himmel (die
 * Bühne zeichnet sie, `props.ts`), immer schneller, ab und zu eine goldene. Mochipo hüpft zur
 * Seite – mit dem Finger ziehen, daneben tippen oder die Pfeiltasten. Berührt eine Blüte
 * Mochipo, ist sie gefangen, sonst landet sie im Gras und kostet ein Herz. Oben stehen die
 * Punkte und die Herzen.
 *
 * Ende: Mochipo freut sich oder ist kurz enttäuscht, hüpft zurück in die Mitte, der Baum
 * wackelt einladend. Ins Log kommt die Runde nur, wenn die Laune nicht schon voll ist; wer
 * abbricht (Ort verlassen, App verlassen, einschlafen, krank), schreibt nichts.
 *
 * Wer gewinnt, beginnt die nächste Runde schneller, wer verliert, wieder ruhiger. Der Rekord
 * gilt je Mochipo; fällt er, zeigt eine Zeile ihn an.
 */
import { useEffect, useRef } from "preact/hooks";
import { BALANCE } from "../../core/balance";
import { t } from "../../i18n";
import type { Reaction } from "../../scene/reactions";
import type { PropPlacement } from "../../scene/stage";
import { IconHeart } from "../icons";
import {
	beatsRecord,
	type Drop,
	planDrops,
	pointsOf,
	resultOf,
} from "./blossoms";
import { type Game, useLanded } from "./game";
import { ItemSymbol } from "./ItemSymbol";
import { type Result, settleSkill, skillOf, useRound } from "./rounds";
import { TAP_PX } from "./SceneItem";

const { lives: LIVES, toWin: TO_WIN } = BALANCE.minigame;
/** Ein Tipp neben Mochipo oder eine Pfeiltaste: so weit hüpft es (Szenen-Einheiten, Platzhalter). */
const STEP = 0.3;
/** Nach dem Ende: so lange freut sich Mochipo, bevor es zurück in die Mitte hüpft (ms). */
const AFTER_MS = 1800;
/** Bei einem neuen Rekord etwas länger, damit man die Zeile lesen kann (ms). */
const RECORD_AFTER_MS = 2800;
/** Danach wackelt der Baum zweimal einladend (ms nach dem Zurückhüpfen). */
const INVITE_MS = [400, 2600] as const;
/** Goldene Blüten sind etwas größer, damit man sie früh erkennt. */
const GOLDEN_SIZE = 1.35;
/** Eine Blüte gefangen. */
const CAUGHT: Reaction = { seconds: 0.6, eyes: "happy", mouth: "grin" };
/** Eine goldene gefangen, oder genug zum Sieg: dazu Sternchen. */
const CAUGHT_GOLD: Reaction = {
	seconds: 0.9,
	eyes: "happy",
	mouth: "grin",
	effects: ["stars"],
};
/** Eine verpasst: ein kurzer Schreck, ohne das Hüpfen zu stören. */
const MISSED_ONE: Reaction = { seconds: 0.5, mouth: "wavy" };

export interface BlossomRound {
	/** Rekord dieses Mochipo vor der Runde; `undefined` vor der ersten. */
	readonly best: number | undefined;
	/** Ist der Rekord in dieser Runde gefallen? */
	readonly record: boolean;
	/** Blüten, die gerade fallen. */
	readonly falling: readonly Drop[];
	readonly points: number;
	readonly missed: number;
	/** So viele Blüten sind noch nicht unten. */
	readonly left: number;
	readonly result: Result | undefined;
}

export interface Blossoms {
	readonly round: BlossomRound | undefined;
	/** Die Blüten, die die Bühne gerade zeigen soll. */
	readonly petals: readonly PropPlacement[];
	start(): void;
}

/** Eine Runde auf der Wiese; `active`: man ist auf der Wiese und Mochipo kann spielen. */
export function useBlossoms(game: Game, active: boolean): Blossoms {
	const play = useRound<BlossomRound>(game, active, {
		leads: true,
		timed: true,
		onStop: () => game.stage.value?.moveTo(0),
	});
	const { round, timers } = play;
	const rounds = useRef(0);
	const settled = useRef(false);

	function start() {
		const stage = play.ready()?.stage;
		if (!stage) return;
		timers.clear();
		settled.current = false;
		stage.wiggleProp("tree");
		stage.attend();
		const pet = game.session.pet.value;
		const drops = planDrops(
			skillOf(pet, "blossoms"),
			stage.reach(),
			Math.random,
			rounds.current++,
		);
		play.set({
			best: pet?.bestBlossoms,
			record: false,
			falling: [],
			points: 0,
			missed: 0,
			left: drops.length,
			result: undefined,
		});
		for (const drop of drops)
			timers.later(
				() =>
					play.update((now) => ({ ...now, falling: [...now.falling, drop] })),
				drop.at,
			);
	}

	// Gefangen oder gelandet: Die Blüte zählt und verlässt die Bühne. Nur Blüten dieser Runde
	useLanded(game, "petal", (name, caught) => {
		const now = play.current();
		const drop = now?.falling.find((each) => each.name === name);
		if (!now || !drop) return;
		const points = now.points + (caught ? pointsOf(drop) : 0);
		const missed = now.missed + (caught ? 0 : 1);
		const left = now.left - 1;
		const result = resultOf({ points, missed, left });
		const reached = points >= TO_WIN && now.points < TO_WIN;
		if (!result)
			game.director.react(
				caught ? (drop.golden || reached ? CAUGHT_GOLD : CAUGHT) : MISSED_ONE,
			);
		// Vorbei: Was noch in der Luft ist oder kommen sollte, verschwindet
		if (result) timers.clear();
		play.set({
			...now,
			falling: result ? [] : now.falling.filter((each) => each !== drop),
			points,
			missed,
			left,
			result,
		});
	});

	// Ende der Runde: Eintrag (wenn die Laune nicht voll ist), Freude oder Enttäuschung
	const result = round?.result;
	useEffect(() => {
		if (!round || !result || settled.current) return;
		settled.current = true;
		settleSkill(game, "blossoms", result);
		const { points } = round;
		const record = beatsRecord(points, round.best);
		game.session.noteBlossoms(points);
		game.director.endRound(result, "blossoms");
		// Im selben Bild abgebrochen (`useRound`): Dann gilt nur, was schon geschah
		if (play.current() === undefined) return;
		// Gefeiert wird mit der Zeile; Mochipo reagiert wie sonst auf Sieg oder Niederlage
		if (record) play.update((now) => ({ ...now, record: true }));
		timers.later(
			() => {
				play.set(undefined);
				game.stage.value?.moveTo(0);
				for (const wait of INVITE_MS)
					timers.later(() => game.stage.value?.wiggleProp("tree"), wait);
			},
			record ? RECORD_AFTER_MS : AFTER_MS,
		);
	}, [result]);

	const petals: PropPlacement[] = (round?.falling ?? []).map((drop) => ({
		name: drop.name,
		sprite: "petal",
		kind: "petal",
		x: drop.x,
		z: 0,
		fall: drop.fall,
		golden: drop.golden,
		...(drop.golden ? { size: GOLDEN_SIZE } : {}),
	}));
	return { round, petals, start };
}

/**
 * Während einer Runde: oben Punkte und Herzen, darunter das Spielfeld für Finger und Tastatur.
 * Das Feld liegt über der Szene, damit kein Tipp Mochipo streichelt.
 */
export function BlossomField(props: { game: Game; round: BlossomRound }) {
	const { game, round } = props;
	const drag = useRef<
		{ pointer: number; startX: number; moved: boolean } | undefined
	>(undefined);

	function hopTo(clientX: number) {
		const stage = game.stage.value;
		if (stage) stage.moveTo(stage.sceneX(clientX));
	}
	function step(direction: number) {
		const stage = game.stage.value;
		if (stage) stage.moveTo(stage.standing() + direction * STEP);
	}

	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			if (event.key === "ArrowLeft") step(-1);
			else if (event.key === "ArrowRight") step(1);
			else return;
			event.preventDefault();
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, []);

	return (
		<>
			<p class="visually-hidden">{t("home.blossoms.field")}</p>
			<div
				class="blossom-count"
				role="img"
				data-won={round.points >= TO_WIN || undefined}
				aria-label={t("home.blossoms.count", {
					points: round.points,
					lives: LIVES - round.missed,
				})}
			>
				<ItemSymbol id="petal" />
				{/* Neuer Schlüssel je Stand: Die Zahl hüpft bei jeder Blüte */}
				<b key={round.points}>{round.points}</b>
				<span class="blossom-lives">
					{Array.from({ length: LIVES }, (_, i) => (
						<span key={i} data-lost={i >= LIVES - round.missed || undefined}>
							<IconHeart />
						</span>
					))}
				</span>
			</div>
			{/* Für Vorlesehilfen immer da; nicht jede Blüte, sonst redeten sie ununterbrochen */}
			<p class="visually-hidden" role="status">
				{round.record
					? t("home.blossoms.record", { count: round.points })
					: round.points >= TO_WIN
						? t("home.blossoms.enough")
						: round.missed > 0
							? t("home.blossoms.lives", { count: LIVES - round.missed })
							: ""}
			</p>
			{round.record ? (
				<p class="blossom-best" data-record aria-hidden="true">
					{t("home.blossoms.record", { count: round.points })}
				</p>
			) : (
				round.best !== undefined &&
				!round.result && (
					<p class="blossom-best">
						{t("home.blossoms.best", { count: round.best })}
					</p>
				)
			)}
			<div
				class="blossom-field"
				aria-hidden="true"
				onPointerDown={(event) => {
					if (drag.current || event.button !== 0) return;
					event.currentTarget.setPointerCapture(event.pointerId);
					drag.current = {
						pointer: event.pointerId,
						startX: event.clientX,
						moved: false,
					};
				}}
				onPointerMove={(event) => {
					const current = drag.current;
					if (!current || current.pointer !== event.pointerId) return;
					if (
						!current.moved &&
						Math.abs(event.clientX - current.startX) < TAP_PX
					)
						return;
					current.moved = true;
					hopTo(event.clientX);
				}}
				onPointerUp={(event) => {
					const current = drag.current;
					if (!current || current.pointer !== event.pointerId) return;
					drag.current = undefined;
					if (current.moved) return;
					// Ein Tipp: einen Hüpfer in diese Richtung
					const stage = game.stage.value;
					if (!stage) return;
					const side = stage.sceneX(event.clientX) - stage.standing();
					if (Math.abs(side) > STEP / 4) step(Math.sign(side));
				}}
				onPointerCancel={() => {
					drag.current = undefined;
				}}
			/>
		</>
	);
}
