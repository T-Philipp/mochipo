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
 * schreibt nichts. Ist alles gelernt, zeigt Mochipo auf der Matte eins zum Spaß.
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
	pickShow,
	practisedOn,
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

type Phase = "move" | "charge" | "trick" | "done";

export interface TrickRound {
	readonly trick: TrickId;
	readonly level: TrickLevel;
	readonly phase: Phase;
	/** Ergebnis je Versuch, so weit schon versucht. */
	readonly hits: readonly boolean[];
	/** Heute schon gezählt: Diese Übung ist nur zum Spaß. */
	readonly fun: boolean;
	/** So viel länger holt Mochipo Schwung: 1 bei Normalgewicht. */
	readonly slow: number;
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
		play.set({ ...now, phase: "charge", ripe: false, slow });
		chargedAt.current = performance.now();
		game.director.react({ ...CHARGE, seconds: CHARGE.seconds * slow });
		timers.later(
			() => {
				const on = play.current();
				if (on?.phase === "charge") play.set({ ...on, ripe: true });
			},
			moment[0] * 1000 * slow,
		);
		missTimer.current = timers.later(
			() => resolve(false),
			moment[1] * 1000 * slow + MISS_GRACE_MS,
		);
	}

	/** Getroffen oder nicht: Kunststück oder Plumps, dann der nächste Versuch oder das Ende. */
	function resolve(hit: boolean) {
		const now = play.current();
		if (now?.phase !== "charge") return;
		timers.cancel(missTimer.current);
		missTimer.current = undefined;
		const hits = [...now.hits, hit];
		const reaction = hit ? TRICK_SHOWS[now.trick][now.level] : MISSED;
		play.set({ ...now, phase: "trick", ripe: false, hits });
		game.director.react(reaction);
		timers.later(
			() => {
				if (hits.length < attempts) attempt();
				else finish(hits);
			},
			reaction.seconds * 1000 + BETWEEN_MS,
		);
	}

	function finish(hits: readonly boolean[]) {
		const now = play.current();
		if (!now) return;
		const { session, director } = game;
		const counted = counts(hits.filter(Boolean).length);
		let line: string | undefined;
		// Eine gelungene Übung nimmt ab wie ein Spiel, auch die zum Spaß; danach ist ein
		// rundliches Mochipo außer Puste
		if (counted) {
			session.write({ kind: "exercise", activity: now.trick });
			director.breathless(PANT_AFTER_MS);
		}
		if (counted && !now.fun) {
			const result = session.practise(now.trick);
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
			director.react(ALMOST);
			line = t("home.tricks.almost");
		}
		play.set({ ...now, phase: "done", line });
		timers.later(() => {
			play.set(undefined);
			game.stage.value?.moveTo(0);
		}, AFTER_MS);
	}

	function start() {
		const ready = play.ready();
		const pet = game.session.pet.value;
		if (!ready || !pet) return;
		const { stage, state } = ready;
		const trick = currentTrick(pet.tricks, state);
		if (!trick) {
			// Alles gelernt: Mochipo zeigt eins zum Spaß, aber erst, wenn das vorige zu Ende
			// ist, sonst bräche es mitten in der Drehung ab
			const show = pickShow(learned(pet.tricks), Math.random());
			if (show && game.director.idle())
				game.director.react(TRICK_SHOWS[show][2]);
			return;
		}
		timers.clear();
		// Sonst bliebe der Fokusrahmen der Matte über Mochipo stehen
		if (document.activeElement instanceof HTMLElement)
			document.activeElement.blur();
		stage.attend();
		stage.moveTo(MAT_X);
		play.set({
			trick,
			level: trickLevel(pet.tricks, trick, daysToLearnAt(state.discipline)),
			phase: "move",
			hits: [],
			fun: practisedOn(pet.tricks, trick, dayOf(state, pet)),
			slow: 1,
			ripe: false,
			line: undefined,
		});
		timers.later(attempt, TO_MAT_MS);
	}

	function tap() {
		const now = play.current();
		if (now?.phase !== "charge") return;
		const seconds = (performance.now() - chargedAt.current) / 1000;
		resolve(inTime(seconds / now.slow));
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
	const line = round.line ?? (round.fun ? t("home.tricks.fun") : undefined);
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
