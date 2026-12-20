/**
 * Minispiel „Blüten fangen“ auf der Wiese.
 *
 * Der Blütenbaum startet eine Runde: Er schüttelt sich, die Blüten trudeln einzeln vom
 * Himmel (die Bühne zeichnet sie, `props.ts`). Mochipo hüpft zur Seite – mit dem Finger
 * ziehen, daneben tippen oder die Pfeiltasten. Berührt eine Blüte Mochipo, ist sie
 * gefangen, sonst landet sie im Gras. Oben zählt eine Reihe aus Blüten mit.
 *
 * Ende: Mochipo freut sich oder ist kurz enttäuscht, hüpft zurück in die Mitte, der Baum
 * wackelt einladend. Ins Log kommt die Runde nur, wenn die Laune nicht schon voll ist; wer
 * abbricht (Ort verlassen, einschlafen, krank), schreibt nichts.
 *
 * Wer gewinnt, bekommt mehr und schnellere Blüten, wer verliert, wieder weniger. Der Rekord
 * gilt je Mochipo; fällt er, zeigt eine Zeile ihn an.
 */
import { useEffect, useRef } from "preact/hooks";
import { t } from "../../i18n";
import type { Reaction } from "../../scene/reactions";
import type { PropPlacement } from "../../scene/stage";
import {
	beatsRecord,
	caughtOf,
	type Drop,
	planDrops,
	type Rules,
	resultOf,
	rulesFor,
} from "./blossoms";
import { type Game, useLanded } from "./game";
import { ItemSymbol } from "./ItemSymbol";
import { nextSkill, type Result, type Skill, useRound } from "./rounds";
import { TAP_PX } from "./SceneItem";

/** Ein Tipp neben Mochipo oder eine Pfeiltaste: so weit hüpft es (Szenen-Einheiten, Platzhalter). */
const STEP = 0.3;
/** Nach dem Ende: so lange freut sich Mochipo, bevor es zurück in die Mitte hüpft (ms). */
const AFTER_MS = 1800;
/** Bei einem neuen Rekord etwas länger, damit man die Zeile lesen kann (ms). */
const RECORD_AFTER_MS = 2800;
/** Danach wackelt der Baum zweimal einladend (ms nach dem Zurückhüpfen). */
const INVITE_MS = [400, 2600] as const;
/** Eine Blüte gefangen. */
const CAUGHT: Reaction = { seconds: 0.6, eyes: "happy", mouth: "grin" };

type Mark = "caught" | "missed" | undefined;

export interface BlossomRound {
	/** Regeln dieser Runde, nach der Stufe des Könnens. */
	readonly rules: Rules;
	/** Rekord dieses Mochipo vor der Runde; `undefined` vor der ersten. */
	readonly best: number | undefined;
	/** Ist der Rekord in dieser Runde gefallen? */
	readonly record: boolean;
	readonly drops: readonly Drop[];
	/** Blüten, die gerade fallen. */
	readonly falling: readonly Drop[];
	/** Je Blüte, wie sie gelandet ist. */
	readonly marks: readonly Mark[];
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
		onStop: () => game.stage.value?.moveTo(0),
	});
	const { round, timers } = play;
	const rounds = useRef(0);
	const skill = useRef<Skill>(0);
	const settled = useRef(false);

	function start() {
		const stage = play.ready()?.stage;
		if (!stage) return;
		timers.clear();
		settled.current = false;
		stage.wiggleProp("tree");
		stage.attend();
		const rules = rulesFor(skill.current);
		const drops = planDrops(
			rules,
			stage.reach(),
			Math.random,
			rounds.current++,
		);
		play.set({
			rules,
			best: game.session.pet.value?.bestBlossoms,
			record: false,
			drops,
			falling: [],
			marks: drops.map(() => undefined),
			result: undefined,
		});
		for (const drop of drops)
			timers.later(
				() =>
					play.update((now) =>
						now.drops.includes(drop)
							? { ...now, falling: [...now.falling, drop] }
							: now,
					),
				drop.at,
			);
	}

	// Gefangen oder gelandet: Die Blüte zählt und verlässt die Bühne. Nur Blüten dieses
	// Spiels; Blätter beim Verstecken fallen auch
	useLanded(game, "petal", (name, caught) => {
		if (caught) game.director.react(CAUGHT);
		play.update((now) => {
			const index = now.drops.findIndex((drop) => drop.name === name);
			if (index < 0 || now.marks[index]) return now;
			const marks = now.marks.map((mark, at) =>
				at === index ? (caught ? "caught" : "missed") : mark,
			);
			const missed = marks.filter((mark) => mark === "missed").length;
			return {
				...now,
				falling: now.falling.filter((drop) => drop.name !== name),
				marks,
				result: resultOf({ caught: caughtOf(marks), missed }, now.rules),
			};
		});
	});

	// Ende der Runde: Eintrag (wenn die Laune nicht voll ist), Freude oder Enttäuschung
	const result = round?.result;
	useEffect(() => {
		if (!round || !result || settled.current) return;
		settled.current = true;
		skill.current = nextSkill(skill.current, result);
		const caught = caughtOf(round.marks);
		const record = beatsRecord(caught, round.best);
		game.session.noteBlossoms(caught);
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

	const fall = round?.rules.fallSeconds ?? 0;
	const petals: PropPlacement[] = (round?.falling ?? []).map((drop) => ({
		name: drop.name,
		sprite: "petal",
		kind: "petal",
		x: drop.x,
		z: 0,
		fall,
	}));
	return { round, petals, start };
}

/**
 * Während einer Runde: oben der Zähler, darunter das Spielfeld für Finger und Tastatur.
 * Das Feld liegt über der Szene, damit kein Tipp Mochipo streichelt.
 */
export function BlossomField(props: { game: Game; round: BlossomRound }) {
	const { game, round } = props;
	const drag = useRef<
		{ pointer: number; startX: number; moved: boolean } | undefined
	>(undefined);
	const caught = caughtOf(round.marks);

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
				role="status"
				aria-label={t("home.blossoms.count", {
					caught,
					total: round.drops.length,
				})}
			>
				{round.marks.map((mark, index) => (
					<span key={round.drops[index]?.name} data-mark={mark ?? "open"}>
						<ItemSymbol id="petal" />
					</span>
				))}
			</div>
			{/* Für Vorlesehilfen immer da, damit der neue Rekord angesagt wird */}
			<p class="visually-hidden" role="status">
				{round.record ? t("home.blossoms.record", { count: caught }) : ""}
			</p>
			{round.record ? (
				<p class="blossom-best" data-record aria-hidden="true">
					{t("home.blossoms.record", { count: caught })}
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
