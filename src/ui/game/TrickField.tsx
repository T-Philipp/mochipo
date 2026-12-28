/**
 * Kunststücke üben auf der Turnmatte im Zimmer. Regeln in `tricks.ts`.
 *
 * Ein Tipp auf die Matte: Mochipo hüpft hin und versucht das Kunststück, das gerade dran
 * ist, dreimal. Jedes Mal holt es Schwung und sinkt tief ein; ein Ring um Mochipo zieht sich
 * zusammen und leuchtet, wenn der richtige Moment da ist. Wer dann tippt, hilft ihm: Es
 * gelingt so gut, wie Mochipo es schon kann (wackelig, fast, sitzt). Zu früh oder zu spät:
 * Mochipo plumpst kichernd zur Seite. Bei zwei Treffern zählt die Übung für heute.
 *
 * Je Tag zählt eine Übung; danach geht es weiter, nur zum Spaß. Eine gezählte Übung ist auch
 * Zuwendung (der Eintrag `exercise`). Wer abbricht (Ort verlassen, einschlafen, krank),
 * schreibt nichts.
 *
 * Ist alles gelernt, turnt Mochipo die Kür des Tages: eine Folge aus seinen Kunststücken, bei
 * der es von Schritt zu Schritt schneller Schwung holt und der richtige Moment kürzer wird. Die
 * erste geschaffte am Tag feiert es groß; jede geschaffte zählt wie eine Übung.
 */
import { useEffect, useRef } from "preact/hooks";
import { BALANCE } from "../../core/balance";
import { dayOf } from "../../core/time";
import { t } from "../../i18n";
import { heftOf, slowness } from "../../scene/heft";
import {
	CHARGE,
	MISSED,
	PRACTISED,
	RECITAL_DONE,
	type Reaction,
	TRICK_LEARNED,
	TRICK_SHOWS,
} from "../../scene/reactions";
import type { Game } from "./game";
import { ITEMS } from "./places";
import { useRound } from "./rounds";
import {
	counts,
	currentTrick,
	daysToLearnAt,
	inTime,
	learned,
	type Moment,
	practisedOn,
	recitalDone,
	recitalOf,
	recitalStep,
	type TrickId,
	type TrickLevel,
	trickLevel,
} from "./tricks";

/** So lange hüpft Mochipo zur Matte, bevor es Schwung holt (ms). */
const TO_MAT_MS = 900;
/** Nach dem Kunststück oder dem Plumps: so lange bis zum nächsten Versuch (ms). */
const BETWEEN_MS = 350;
/** Etwas Spielraum, bevor ein ausgebliebener Tipp als verpasst gilt (ms). */
const MISS_GRACE_MS = 50;
/** Nach dem Ende: so lange, bis ein rundliches Mochipo schnauft (ms). */
const PANT_AFTER_MS = 2100;
/** Nach dem Ende: so lange steht die Zeile da, dann hüpft Mochipo zurück (ms). */
const AFTER_MS = 2600;
/** Fast geschafft: Mochipo freut sich trotzdem. */
const ALMOST: Reaction = {
	seconds: 1.2,
	eyes: "happy",
	mouth: "smile",
	sound: "hmhm",
};
const { attempts, moment } = BALANCE.tricks;
/** Beim Üben hat jeder Versuch dasselbe Tempo. */
const PRACTICE_STEP = { pace: 1, moment } as const;

type Phase = "move" | "charge" | "trick" | "done";

export interface TrickRound {
	/** Das Kunststück je Versuch: beim Üben dreimal dasselbe, bei der Kür die Folge des Tages. */
	readonly steps: readonly TrickId[];
	readonly recital: boolean;
	/** Ortstag beim Start: Geht die Kür über Mitternacht, zählt sie für diesen Tag. */
	readonly day: number;
	readonly level: TrickLevel;
	readonly phase: Phase;
	/** Ergebnis je Versuch, so weit schon versucht. */
	readonly hits: readonly boolean[];
	/** Heute schon gezählt: Diese Übung ist nur zum Spaß. */
	readonly fun: boolean;
	/** Der richtige Moment dieses Versuchs, in Sekunden nach Beginn des Schwungholens. */
	readonly moment: Moment;
	/** Der richtige Moment ist da: Der Ring leuchtet. */
	readonly ripe: boolean;
	/** Zeile am Ende. */
	readonly line: string | undefined;
}

export interface Tricks {
	readonly round: TrickRound | undefined;
	start(): void;
	/** Tipp im richtigen Moment, oder eben nicht. */
	tap(): void;
}

const MAT_X = ITEMS.mat.x;

/** Übungen auf der Matte; `active`: man ist im Zimmer und Mochipo kann. */
export function useTricks(game: Game, active: boolean): Tricks {
	const play = useRound<TrickRound>(game, active, {
		leads: true,
		onStop: () => game.stage.value?.moveTo(0),
	});
	const { round, timers } = play;
	const chargedAt = useRef(0);
	const missTimer = useRef<number | undefined>(undefined);

	/** Ein Versuch: Schwung holen, der Ring zieht sich zusammen. */
	function attempt() {
		const now = play.current();
		if (!now) return;
		// Rundlich holt Mochipo länger Schwung; die Bühne spielt im selben Maß langsamer, der
		// richtige Moment kommt entsprechend später
		const state = game.session.state.value;
		const slow = state ? slowness(heftOf(state)) : 1;
		const step = now.recital ? recitalStep(now.hits.length) : PRACTICE_STEP;
		const [from, to] = step.moment;
		play.set({
			...now,
			phase: "charge",
			ripe: false,
			moment: [from * slow, to * slow],
		});
		chargedAt.current = performance.now();
		game.director.react({
			...CHARGE,
			seconds: (CHARGE.seconds * slow) / step.pace,
			pace: step.pace,
		});
		timers.later(
			() => {
				const on = play.current();
				if (on?.phase === "charge") play.set({ ...on, ripe: true });
			},
			from * 1000 * slow,
		);
		missTimer.current = timers.later(
			() => resolve(false),
			to * 1000 * slow + MISS_GRACE_MS,
		);
	}

	/** Getroffen oder nicht: Kunststück oder Plumps, dann der nächste Versuch oder das Ende. */
	function resolve(hit: boolean) {
		const now = play.current();
		if (now?.phase !== "charge") return;
		timers.cancel(missTimer.current);
		missTimer.current = undefined;
		const hits = [...now.hits, hit];
		const trick = now.steps[now.hits.length];
		const reaction = hit && trick ? TRICK_SHOWS[trick][now.level] : MISSED;
		play.set({ ...now, phase: "trick", ripe: false, hits });
		game.director.react(reaction);
		timers.later(
			() => {
				if (hits.length < now.steps.length) attempt();
				else finish(hits);
			},
			reaction.seconds * 1000 + BETWEEN_MS,
		);
	}

	function finish(hits: readonly boolean[]) {
		const now = play.current();
		if (!now) return;
		const { session, director } = game;
		const [trick] = now.steps;
		const counted = now.recital
			? recitalDone(hits)
			: counts(hits.filter(Boolean).length);
		let line: string | undefined;
		// Eine gelungene Übung nimmt ab wie ein Spiel, auch die zum Spaß; danach ist ein
		// rundliches Mochipo außer Puste
		if (counted) {
			// Die Kür zahlt als allgemeine Übung ein, nicht auf ein einzelnes Kunststück
			session.write(
				now.recital || !trick
					? { kind: "exercise" }
					: { kind: "exercise", activity: trick },
			);
		}
		/** So lange dauert die Freude am Ende (s): Erst danach schnauft Mochipo und geht zurück. */
		let joySeconds = 0;
		if (counted && now.recital) {
			const first = session.noteRecital(now.day);
			director.sync();
			if (first) {
				director.react(RECITAL_DONE);
				joySeconds = RECITAL_DONE.seconds;
			} else joySeconds = director.joy().seconds;
			line = t(first ? "home.tricks.recitalDone" : "home.tricks.recitalAgain");
		} else if (counted && !now.fun && trick) {
			const result = session.practise(trick);
			director.sync();
			const name = t(`trick.${trick}`);
			if (result === "learned") {
				director.react(TRICK_LEARNED);
				joySeconds = TRICK_LEARNED.seconds;
				line = t("home.tricks.learned", { trick: name });
			} else if (result === "counted") {
				director.react(PRACTISED);
				const days = session.pet.value?.tricks?.[trick]?.days ?? 0;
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
		} else if (now.fun && !now.recital) {
			director.joy();
			line = t("home.tricks.again");
		} else {
			director.react(ALMOST);
			line = t("home.tricks.almost");
		}
		if (counted)
			director.breathless(Math.max(PANT_AFTER_MS, joySeconds * 1000));
		play.set({ ...now, phase: "done", line });
		timers.later(
			() => {
				play.set(undefined);
				game.stage.value?.moveTo(0);
			},
			Math.max(AFTER_MS, joySeconds * 1000),
		);
	}

	function start() {
		const ready = play.ready();
		const pet = game.session.pet.value;
		if (!ready || !pet) return;
		const { stage, state } = ready;
		const trick = currentTrick(pet.tricks, state);
		const today = dayOf(state, pet);
		// Alles gelernt, was gerade dran ist: die Kür des Tages
		const steps = trick
			? Array.from({ length: attempts }, () => trick)
			: recitalOf(learned(pet.tricks), pet.seed, today);
		if (steps.length === 0) return;
		timers.clear();
		// Sonst bliebe der Fokusrahmen der Matte über Mochipo stehen
		if (document.activeElement instanceof HTMLElement)
			document.activeElement.blur();
		stage.attend();
		stage.moveTo(MAT_X);
		play.set({
			steps,
			recital: !trick,
			day: today,
			level: trick
				? trickLevel(pet.tricks, trick, daysToLearnAt(state.discipline))
				: 2,
			phase: "move",
			hits: [],
			fun: trick
				? practisedOn(pet.tricks, trick, today)
				: pet.recitalDay === today,
			moment,
			ripe: false,
			line: undefined,
		});
		timers.later(attempt, TO_MAT_MS);
	}

	function tap() {
		const now = play.current();
		if (now?.phase !== "charge") return;
		const seconds = (performance.now() - chargedAt.current) / 1000;
		resolve(inTime(seconds, now.moment));
	}

	return { round, start, tap };
}

/** Während einer Übung: oben die Versuche, um Mochipo der Ring, darüber ein Feld für den Tipp. */
export function TrickField(props: { game: Game; tricks: Tricks }) {
	const { game, tricks } = props;
	const round = tricks.round;
	const latest = useRef(tricks);
	latest.current = tricks;

	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			if (event.key !== " " && event.key !== "Enter") return;
			if (event.repeat || latest.current.round?.phase !== "charge") return;
			// Ein Knopf mit Fokus bleibt bedienbar (Zurück, Einstellungen)
			const target = event.target;
			if (target instanceof HTMLElement && target.closest("button, a, input"))
				return;
			event.preventDefault();
			latest.current.tap();
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, []);

	if (!round) return null;
	const line =
		round.line ??
		(round.fun
			? t("home.tricks.fun")
			: round.recital
				? t("home.tricks.recital")
				: undefined);
	const body = game.stage.value?.locate()?.body;
	const ring = body && round.phase === "charge" && (
		<div
			class="trick-ring"
			data-ripe={round.ripe || undefined}
			style={`--x:${(body.left + body.right) / 2}px;--y:${(body.top + body.bottom) / 2}px;--size:${Math.max(body.right - body.left, body.bottom - body.top)}px;--shrink:${round.moment[0]}s`}
		/>
	);
	return (
		<>
			<p class="visually-hidden">{t("home.tricks.field")}</p>
			<div class="trick-head" role="status">
				<ol class="hide-count trick-count" aria-label={t("home.tricks.count")}>
					{round.steps.map((_, i) => (
						<li key={i} data-found={round.hits[i]} />
					))}
				</ol>
				{line && <p class="trick-line">{line}</p>}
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
