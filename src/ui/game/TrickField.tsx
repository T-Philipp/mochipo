/**
 * Kunststücke üben auf der Turnmatte im Zimmer (M2.17, Philipp 2026-12-18, AO). Regeln in
 * `tricks.ts`.
 *
 * Ein Tipp auf die Matte: Mochipo hüpft hin und versucht das Kunststück, das gerade dran
 * ist, dreimal. Jedes Mal holt es Schwung und sinkt tief ein; ein Ring um Mochipo zieht sich
 * zusammen und leuchtet, wenn der richtige Moment da ist. Wer dann tippt, hilft ihm: Es
 * gelingt so gut, wie Mochipo es schon kann (wackelig, fast, sitzt). Zu früh oder zu spät:
 * Mochipo plumpst kichernd zur Seite. Bei zwei Treffern zählt die Übung für heute.
 *
 * Je Tag zählt eine Übung; danach geht es weiter, nur zum Spaß. Gezählt ist sie auch
 * Zuwendung (ein Streicheln im Log, AO2). Wer abbricht (Ort verlassen, einschlafen, krank),
 * schreibt nichts. Ist alles gelernt, zeigt Mochipo auf der Matte eins zum Spaß.
 */
import { useEffect, useRef, useState } from "preact/hooks";
import { BALANCE } from "../../core/balance";
import { localDay } from "../../core/time";
import { t } from "../../i18n";
import {
	CHARGE,
	MISSED,
	PRACTISED,
	TRICK_LEARNED,
	TRICK_SHOWS,
} from "../../scene/expression";
import { heftOf, slowness } from "../../scene/heft";
import { canPlay } from "./blossoms";
import type { Game } from "./game";
import { ITEMS } from "./places";
import {
	counts,
	currentTrick,
	daysToLearnAt,
	inTime,
	learned,
	levelOf,
	pickShow,
	practisedOn,
	type TrickId,
	type TrickLevel,
} from "./tricks";

/** So lange hüpft Mochipo zur Matte, bevor es Schwung holt (ms). */
const TO_MAT_MS = 900;
/** Nach dem Kunststück oder dem Plumps: so lange bis zum nächsten Versuch (ms). */
const BETWEEN_MS = 350;
/** Nach dem Ende: so lange, bis ein rundliches Mochipo schnauft (ms, M2.18). */
const PANT_AFTER_MS = 2100;
/** Nach dem Ende: so lange steht die Zeile da, dann hüpft Mochipo zurück (ms). */
const AFTER_MS = 2600;
const { attempts, moment } = BALANCE.tricks;

type Phase = "move" | "charge" | "trick" | "done";

export interface TrickRound {
	readonly trick: TrickId;
	readonly level: TrickLevel;
	readonly phase: Phase;
	/** Ergebnis je Versuch, so weit schon versucht. */
	readonly hits: readonly boolean[];
	/** Heute schon gezählt: Diese Übung ist nur zum Spaß. */
	readonly fun: boolean;
	/** So viel länger holt Mochipo Schwung (M2.18): 1 bei Normalgewicht. */
	readonly slow: number;
	/** Der richtige Moment ist da: Der Ring leuchtet. */
	readonly ripe: boolean;
	/** Zeile am Ende. */
	readonly line: string | undefined;
}

export interface Tricks {
	readonly round: TrickRound | undefined;
	start(): void;
	stop(): void;
	/** Tipp im richtigen Moment, oder eben nicht. */
	tap(): void;
}

const MAT_X = ITEMS.mat.x;

/** Übungen auf der Matte; `active`: man ist im Zimmer und Mochipo kann. */
export function useTricks(game: Game, active: boolean): Tricks {
	const [round, setRound] = useState<TrickRound | undefined>(undefined);
	const current = useRef<TrickRound | undefined>(undefined);
	const chargedAt = useRef(0);
	/** Wie viel länger Mochipo gerade Schwung holt (M2.18): 1 bei Normalgewicht. */
	const slow = useRef(1);
	const timers = useRef(new Set<number>());
	const missTimer = useRef<number | undefined>(undefined);

	function update(next: TrickRound | undefined) {
		current.current = next;
		setRound(next);
	}

	function later(action: () => void, milliseconds: number) {
		const id = window.setTimeout(() => {
			timers.current.delete(id);
			action();
		}, milliseconds);
		timers.current.add(id);
		return id;
	}

	function clear() {
		for (const id of timers.current) window.clearTimeout(id);
		timers.current.clear();
		missTimer.current = undefined;
	}

	function stop() {
		clear();
		update(undefined);
		game.stage.value?.moveTo(0);
	}

	/** Ein Versuch: Schwung holen, der Ring zieht sich zusammen. */
	function attempt() {
		const now = current.current;
		if (!now) return;
		// Rundlich holt Mochipo länger Schwung (M2.18, AS3); die Bühne spielt im selben
		// Maß langsamer, der richtige Moment kommt entsprechend später
		const state = game.session.state.value;
		slow.current = state ? slowness(heftOf(state)) : 1;
		update({ ...now, phase: "charge", ripe: false, slow: slow.current });
		chargedAt.current = performance.now();
		game.director.react({ ...CHARGE, seconds: CHARGE.seconds * slow.current });
		later(
			() => {
				const on = current.current;
				if (on?.phase === "charge") update({ ...on, ripe: true });
			},
			moment[0] * 1000 * slow.current,
		);
		missTimer.current = later(
			() => resolve(false),
			moment[1] * 1000 * slow.current + 50,
		);
	}

	/** Getroffen oder nicht: Kunststück oder Plumps, dann der nächste Versuch oder das Ende. */
	function resolve(hit: boolean) {
		const now = current.current;
		if (now?.phase !== "charge") return;
		if (missTimer.current !== undefined) {
			window.clearTimeout(missTimer.current);
			timers.current.delete(missTimer.current);
			missTimer.current = undefined;
		}
		const hits = [...now.hits, hit];
		const reaction = hit ? TRICK_SHOWS[now.trick][now.level] : MISSED;
		update({ ...now, phase: "trick", ripe: false, hits });
		game.director.react(reaction);
		later(
			() => {
				if (hits.length < attempts) attempt();
				else finish(hits);
			},
			reaction.seconds * 1000 + BETWEEN_MS,
		);
	}

	function finish(hits: readonly boolean[]) {
		const now = current.current;
		if (!now) return;
		const { session, director } = game;
		const hitCount = hits.filter(Boolean).length;
		let line: string | undefined;
		// Eine gelungene Übung nimmt ab wie ein Spiel, auch die zum Spaß (M2.18, AU1); danach
		// ist ein rundliches Mochipo außer Puste (AU2)
		if (counts(hitCount)) {
			session.write({ kind: "exercise", activity: now.trick });
			director.breathless(PANT_AFTER_MS);
		}
		if (counts(hitCount) && !now.fun) {
			const result = session.practise(now.trick);
			// Die Zuwendung (AO2) steckt seit M3.13 in der Übung selbst (`exercise` oben)
			director.sync();
			const name = t(`trick.${now.trick}`);
			if (result === "learned") {
				director.react(TRICK_LEARNED);
				line = t("home.tricks.learned", { trick: name });
			} else if (result === "counted") {
				director.react(PRACTISED);
				const days = session.pet.value?.tricks?.[now.trick]?.days ?? 0;
				line = t("home.tricks.progress", {
					trick: name,
					count: days,
					// Ist die Erziehung inzwischen gestiegen, nie „3 von 2“
					total: Math.max(
						days,
						daysToLearnAt(session.state.value?.discipline ?? 0),
					),
				});
			}
		} else if (now.fun) {
			director.joy();
			line = t("home.tricks.again");
		} else {
			director.react({
				seconds: 1.2,
				eyes: "happy",
				mouth: "smile",
				sound: "hmhm",
			});
			line = t("home.tricks.almost");
		}
		update({ ...now, phase: "done", line });
		later(() => {
			update(undefined);
			game.stage.value?.moveTo(0);
		}, AFTER_MS);
	}

	function start() {
		const stage = game.stage.value;
		const state = game.session.state.value;
		const pet = game.session.pet.value;
		if (!stage || !state || !pet || current.current || !canPlay(state)) return;
		const trick = currentTrick(pet.tricks, state.stage);
		if (!trick) {
			// Alles gelernt: Mochipo zeigt eins zum Spaß
			// Erst wenn das vorige zu Ende ist, sonst bräche es mitten in der Drehung ab
			const show = pickShow(learned(pet.tricks), Math.random());
			if (show && game.director.idle())
				game.director.react(TRICK_SHOWS[show][2]);
			return;
		}
		clear();
		// Sonst bliebe der Fokusrahmen der Matte über Mochipo stehen
		if (document.activeElement instanceof HTMLElement)
			document.activeElement.blur();
		stage.attend();
		stage.moveTo(MAT_X);
		const day = localDay(pet, state.minute, state.utcOffsetMinutes);
		update({
			trick,
			level: levelOf(pet.tricks, trick, daysToLearnAt(state.discipline)),
			phase: "move",
			hits: [],
			fun: practisedOn(pet.tricks, trick, day),
			slow: 1,
			ripe: false,
			line: undefined,
		});
		later(attempt, TO_MAT_MS);
	}

	function tap() {
		const now = current.current;
		if (now?.phase !== "charge") return;
		const seconds = (performance.now() - chargedAt.current) / 1000;
		resolve(inTime(seconds / slow.current));
	}

	// Ort verlassen, einschlafen, krank: Abbruch ohne Eintrag
	useEffect(() => {
		if (!active && round) stop();
	}, [active, round !== undefined]);
	useEffect(() => () => clear(), []);

	return { round, start, stop, tap };
}

/** Während einer Übung: oben die Versuche, um Mochipo der Ring, darüber ein Feld für den Tipp. */
export function TrickField(props: { game: Game; tricks: Tricks }) {
	const { game, tricks } = props;
	const round = tricks.round;

	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			if (event.key !== " " && event.key !== "Enter") return;
			if (event.repeat || tricks.round?.phase !== "charge") return;
			// Ein Knopf mit Fokus bleibt bedienbar (Zurück, Einstellungen)
			const target = event.target;
			if (target instanceof HTMLElement && target.closest("button, a, input"))
				return;
			event.preventDefault();
			tricks.tap();
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [tricks]);

	if (!round) return null;
	const body = game.stage.value?.locate()?.body;
	const ring = body && round.phase === "charge" && (
		<div
			class="trick-ring"
			data-ripe={round.ripe || undefined}
			style={`--x:${(body.left + body.right) / 2}px;--y:${(body.top + body.bottom) / 2}px;--size:${Math.max(body.right - body.left, body.bottom - body.top)}px;--shrink:${moment[0] * round.slow}s`}
		/>
	);
	return (
		<>
			<p class="visually-hidden">{t("home.tricks.field")}</p>
			<div class="trick-head" role="status">
				<ol class="hide-count trick-count" aria-label={t("home.tricks.count")}>
					{Array.from({ length: attempts }, (_, i) => (
						<li key={i} data-found={round.hits[i]} />
					))}
				</ol>
				{(round.line ?? (round.fun ? t("home.tricks.fun") : undefined)) && (
					<p class="trick-line">{round.line ?? t("home.tricks.fun")}</p>
				)}
			</div>
			{ring}
			<div
				class="trick-field"
				aria-hidden="true"
				onPointerDown={(event) => {
					if (event.button !== 0) return;
					tricks.tap();
				}}
			/>
		</>
	);
}
