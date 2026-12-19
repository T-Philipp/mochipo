/**
 * Minispiel „Blüten fangen“ auf der Wiese (M2.6, Philipp 2026-12-17, O1 bis O7).
 *
 * Der Blütenbaum startet eine Runde: Er schüttelt sich, die Blüten trudeln einzeln vom
 * Himmel (die Bühne zeichnet sie, `props.ts`). Mochipo hüpft zur Seite – mit dem Finger
 * ziehen, daneben tippen oder die Pfeiltasten. Berührt eine Blüte Mochipo, ist sie
 * gefangen, sonst landet sie im Gras. Oben zählt eine Reihe aus Blüten mit.
 *
 * Ende: Mochipo freut sich oder ist kurz enttäuscht, hüpft zurück in die Mitte, der Baum
 * wackelt einladend. Ins Log kommt die Runde nur, wenn die Laune nicht schon voll ist
 * (O6); wer abbricht (Ort verlassen, einschlafen, krank), schreibt nichts (O7).
 *
 * Wer gewinnt, bekommt mehr und schnellere Blüten, wer verliert, wieder weniger (Stufe des
 * Könnens wie bei Verstecken). Der Rekord gilt je Mochipo; fällt er, zeigt eine Zeile ihn
 * an (AB2, Philipp 2026-12-17).
 */
import { useEffect, useRef, useState } from "preact/hooks";
import { t } from "../../i18n";
import type { PropPlacement } from "../../scene/stage";
import {
	beatsRecord,
	canPlay,
	type Drop,
	planDrops,
	type Rules,
	resultOf,
	rulesFor,
} from "./blossoms";
import type { Game } from "./game";
import { nextSkill, type Skill } from "./hide";
import { ItemSymbol } from "./ItemSymbol";

/** Unterhalb dieser Strecke in Pixeln ist es ein Tipp, kein Ziehen. */
const TAP_PX = 10;
/** Ein Tipp neben Mochipo oder eine Pfeiltaste: so weit hüpft es (Szenen-Einheiten, Platzhalter). */
const STEP = 0.3;
/** Nach dem Ende: so lange freut sich Mochipo, bevor es zurück in die Mitte hüpft (ms). */
const AFTER_MS = 1800;
/** Bei einem neuen Rekord etwas länger, damit man die Zeile lesen kann (ms). */
const RECORD_AFTER_MS = 2800;
/** Danach wackelt der Baum zweimal einladend (ms nach dem Zurückhüpfen). */
const INVITE_MS = [400, 2600] as const;

type Mark = "caught" | "missed" | undefined;

export interface Round {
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
	readonly result: "won" | "lost" | undefined;
}

export interface Blossoms {
	readonly round: Round | undefined;
	/** Die Blüten, die die Bühne gerade zeigen soll. */
	readonly petals: readonly PropPlacement[];
	start(): void;
	/** Abbrechen: ohne Eintrag, Mochipo hüpft zurück. */
	stop(): void;
}

/** Eine Runde auf der Wiese; `active`: man ist auf der Wiese und Mochipo kann spielen. */
export function useBlossoms(game: Game, active: boolean): Blossoms {
	const [round, setRound] = useState<Round | undefined>(undefined);
	const timers = useRef(new Set<number>());
	const rounds = useRef(0);
	const skill = useRef<Skill>(0);
	const settled = useRef(false);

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
		game.stage.value?.moveTo(0);
	}

	function start() {
		const stage = game.stage.value;
		const state = game.session.state.value;
		if (!stage || !state || round || !canPlay(state)) return;
		clear();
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
		setRound({
			rules,
			best: game.session.pet.value?.bestBlossoms,
			record: false,
			drops,
			falling: [],
			marks: drops.map(() => undefined),
			result: undefined,
		});
		for (const drop of drops)
			later(
				() =>
					setRound((current) =>
						current?.drops.includes(drop)
							? { ...current, falling: [...current.falling, drop] }
							: current,
					),
				drop.at,
			);
	}

	// Gefangen oder gelandet: Die Blüte zählt und verlässt die Bühne
	useEffect(() => {
		const listener = (name: string, caught: boolean) => {
			// Nur Blüten dieses Spiels; Blätter beim Verstecken fallen auch (M2.15 a2)
			if (!name.startsWith("petal")) return;
			if (caught)
				game.director.react({ seconds: 0.6, eyes: "happy", mouth: "grin" });
			setRound((current) => {
				if (!current) return current;
				const index = current.drops.findIndex((drop) => drop.name === name);
				if (index < 0 || current.marks[index]) return current;
				const marks = current.marks.map((mark, at) =>
					at === index ? (caught ? "caught" : "missed") : mark,
				);
				const caughtCount = marks.filter((mark) => mark === "caught").length;
				const missed = marks.filter((mark) => mark === "missed").length;
				return {
					...current,
					falling: current.falling.filter((drop) => drop.name !== name),
					marks,
					result: resultOf({ caught: caughtCount, missed }, current.rules),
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
		if (!round || !result || settled.current) return;
		settled.current = true;
		skill.current = nextSkill(skill.current, result);
		const caught = round.marks.filter((mark) => mark === "caught").length;
		const record = beatsRecord(caught, round.best);
		game.session.noteBlossoms(caught);
		game.director.endRound(result, "blossoms");
		// Gefeiert wird mit der Zeile; Mochipo reagiert wie sonst auf Sieg oder Niederlage
		if (record) setRound((current) => current && { ...current, record: true });
		later(
			() => {
				setRound(undefined);
				game.stage.value?.moveTo(0);
				for (const wait of INVITE_MS)
					later(() => game.stage.value?.wiggleProp("tree"), wait);
			},
			record ? RECORD_AFTER_MS : AFTER_MS,
		);
	}, [result]);

	// Abbruch: Ort verlassen, eingeschlafen, krank geworden
	useEffect(() => {
		if (!active && round) stop();
	}, [active, round !== undefined]);

	const fall = round?.rules.fallSeconds ?? 0;
	const petals: PropPlacement[] = (round?.falling ?? []).map((drop) => ({
		name: drop.name,
		sprite: "petal",
		kind: "petal",
		x: drop.x,
		z: 0,
		fall,
	}));
	return { round, petals, start, stop };
}

/**
 * Während einer Runde: oben der Zähler, darunter das Spielfeld für Finger und Tastatur.
 * Das Feld liegt über der Szene, damit kein Tipp Mochipo streichelt.
 */
export function BlossomField(props: { game: Game; round: Round }) {
	const { game, round } = props;
	const drag = useRef<
		{ pointer: number; startX: number; moved: boolean } | undefined
	>(undefined);
	const caught = round.marks.filter((mark) => mark === "caught").length;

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
