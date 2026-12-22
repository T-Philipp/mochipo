/**
 * Spiel „Verstecken“ auf der Wiese, ein Hütchenspiel. Regeln in `hide.ts`, die Zahlen in
 * `BALANCE.hideAndSeek`.
 *
 * Mochipo lädt mit einem Wunsch ein (Gedankenblase mit Busch, `FriendlyWish.tsx`); ein Tipp
 * startet die Runde. Die Büsche ploppen vorn auf der Wiese auf, Mochipo hüpft sichtbar hinter
 * einen davon und duckt sich. Dann huschen die Büsche durcheinander, einer trägt Mochipo mit.
 * Stehen sie still, hat man einen Versuch: Richtig, und alle schrumpfen weg und Mochipo freut
 * sich. Daneben wackelt der Busch leer, und Mochipo zeigt sich selbst, ein bisschen frech.
 *
 * Solange die Büsche huschen, ist Mochipo ausgeblendet: Sonst schaute es über den Busch, der
 * vorn vorbeizieht.
 *
 * Ende: wie „Blüten fangen“ – ins Log nur, wenn die Laune nicht voll ist, sonst Freude oder
 * kurze Enttäuschung; wer abbricht (Ort verlassen, einschlafen, krank), schreibt nichts.
 */
import { useEffect } from "preact/hooks";
import { BALANCE } from "../../core/balance";
import { t } from "../../i18n";
import { pickOther } from "../../scene/math";
import type { Reaction } from "../../scene/reactions";
import type { PropPlacement } from "../../scene/stage";
import type { Game } from "./game";
import {
	bushAt,
	FIRST_ORDER,
	firstSeek,
	guess,
	nextHide,
	planSwaps,
	resultOf,
	type Seek,
	swapped,
	swapSeconds,
} from "./hide";
import { settleSkill, skillOf, useRound } from "./rounds";
import { PropButton } from "./SceneItem";

/** Erst ploppen die Büsche auf, so lange danach hüpft Mochipo los (ms). */
const BUSHES_MS = 500;
/** So lange hüpft es zu seinem Busch, dann duckt es sich (ms). */
const HOP_MS = 750;
/** So lange braucht das Ducken, bis es ganz verschwunden ist und die Büsche loshuschen (ms). */
const DUCK_MS = 550;
/** Pause zwischen zwei Tauschen (ms). */
const PAUSE_MS = 70;
/** So lange zeigt sich Mochipo, bevor es sich neu versteckt (ms). */
const SHOW_MS = 1700;
/** Daneben: so lange wackelt der leere Busch, bevor sich Mochipo zeigt (ms). */
const EMPTY_MS = 450;
/** Nach dem Ende: so lange, bevor es zurück in die Mitte hüpft (ms). */
const AFTER_MS = 1800;
/** Büsche vorn auf der Wiese: Anteil der halben Bühnenbreite, höchstens `SPREAD_MAX`; z ≥ 0 liegt vor Mochipo. */
const SPREAD = 0.66;
const SPREAD_MAX = 0.9;
const BUSH_Z = 0.05;
/** Beim Tauschen zieht der eine vorn vorbei, der andere hinten (Szenen-Einheiten). */
const BOW = { front: 0.13, back: -0.04 } as const;
/** Mochipo duckt sich hinter den Busch: ein Kichern. */
const GIGGLE: Reaction = { seconds: 0.5, eyes: "happy", sound: "giggle" };
/** Daneben getippt: Mochipo zeigt sich selbst, ein bisschen frech. */
const CHEEKY: Reaction = {
	seconds: 1.2,
	eyes: "happy",
	mouth: "grin",
	clip: "hop",
	sound: "eheh",
};

/** `hide`: Mochipo hüpft in sein Versteck; `shuffle`: die Büsche tauschen; `seek`: man ist dran. */
type Phase = "hide" | "shuffle" | "seek" | "show" | "done";

export interface HideRound {
	readonly phase: Phase;
	readonly seek: Seek;
	/** Plätze der Büsche (Szenen-Einheiten von der Mitte). */
	readonly places: readonly number[];
	/** Welcher Busch an welchem Platz steht. */
	readonly order: readonly number[];
}

export interface Hide {
	readonly round: HideRound | undefined;
	/** Büsche für die Bühne. */
	readonly props: readonly PropPlacement[];
	start(): void;
	/** Tipp auf einen Busch. */
	tap(bush: number): void;
}

const bushName = (bush: number) => `bush-${bush}`;

/** Der Busch, hinter den sich Mochipo versteckt: nicht der am Platz, an dem es gerade steht. */
const nextSpot = (standing: number | undefined) =>
	pickOther(BALANCE.hideAndSeek.spots, standing, Math.random());

/** Plätze der Büsche: gleichmäßig von `-spread` bis `spread`. */
function placesOf(count: number, spread: number): number[] {
	if (count <= 1) return [0];
	return Array.from(
		{ length: count },
		(_, i) => -spread + (2 * spread * i) / (count - 1),
	);
}

/** Wo dieser Busch gerade steht. */
const placeOf = (round: HideRound, bush: number) =>
	round.places[round.order.indexOf(bush)] ?? 0;

/** Eine Runde auf der Wiese; `active`: man ist auf der Wiese und Mochipo kann spielen. */
export function useHide(game: Game, active: boolean): Hide {
	const play = useRound<HideRound>(game, active, {
		leads: true,
		timed: true,
		onStop: () => {
			const stage = game.stage.value;
			stage?.setHidden(false);
			stage?.setDucked(false);
			stage?.moveTo(0);
		},
	});
	const { round, timers } = play;

	// Gedreht oder Fenster gezogen: Die Plätze passen nicht mehr, Abbruch ohne Eintrag
	const running = round !== undefined;
	useEffect(() => {
		if (!running) return;
		const width = window.innerWidth;
		const onResize = () => {
			if (window.innerWidth !== width) play.stop();
		};
		window.addEventListener("resize", onResize);
		return () => window.removeEventListener("resize", onResize);
	}, [running]);

	/** Die Büsche ploppen auf, Mochipo hüpft hinter seinen und duckt sich. */
	function hide(seek: Seek) {
		play.update((now) => ({ ...now, phase: "hide", seek, order: FIRST_ORDER }));
		timers.later(() => {
			const now = play.current();
			if (now) game.stage.value?.moveTo(placeOf(now, seek.spot));
		}, BUSHES_MS);
		timers.later(() => {
			game.stage.value?.setDucked(true);
			game.director.react(GIGGLE);
		}, BUSHES_MS + HOP_MS);
		timers.later(() => shuffle(seek), BUSHES_MS + HOP_MS + DUCK_MS);
	}

	/** Die Büsche tauschen nacheinander die Plätze; danach ist man dran. */
	function shuffle(seek: Seek) {
		game.stage.value?.setHidden(true);
		play.update((now) => ({ ...now, phase: "shuffle" }));
		const skill = skillOf(game.session.pet.value, "hide");
		const seconds = swapSeconds(skill);
		const beat = seconds * 1000 + PAUSE_MS;
		const swaps = planSwaps(skill, seek.hide, Math.random);
		swaps.forEach((swap, index) => {
			timers.later(() => {
				const now = play.current();
				const stage = game.stage.value;
				if (!now || !stage) return;
				const next = { ...now, order: swapped(now.order, swap) };
				// Mal zieht der linke vorn vorbei, mal der rechte
				const [front, back] = Math.random() < 0.5 ? swap : [swap[1], swap[0]];
				for (const [place, bow] of [
					[front, BOW.front],
					[back, BOW.back],
				] as const) {
					const bush = now.order[place];
					if (bush === undefined) continue;
					stage.slideProp(bushName(bush), placeOf(next, bush), bow, seconds);
				}
				play.set(next);
			}, index * beat);
		});
		timers.later(
			() => play.update((now) => ({ ...now, phase: "seek" })),
			swaps.length * beat,
		);
	}

	function start() {
		const stage = play.ready()?.stage;
		if (!stage) return;
		timers.clear();
		stage.attend();
		const spread = Math.min(stage.reach() * SPREAD, SPREAD_MAX);
		const seek = firstSeek(nextSpot(undefined));
		play.set({
			phase: "hide",
			seek,
			places: placesOf(BALANCE.hideAndSeek.spots, spread),
			order: FIRST_ORDER,
		});
		hide(seek);
	}

	function finish(seek: Seek) {
		const result = resultOf(seek);
		play.update((now) => ({ ...now, phase: "done", seek }));
		settleSkill(game, "hide", result);
		game.director.endRound(result, "hide");
		timers.later(() => {
			play.set(undefined);
			game.stage.value?.moveTo(0);
		}, AFTER_MS);
	}

	/** Mochipo kommt hinter seinem Busch hervor; danach versteckt es sich neu, oder Ende. */
	function show(seek: Seek) {
		const now = play.current();
		const stage = game.stage.value;
		if (!now || !stage) return;
		stage.placeAt(placeOf(now, seek.spot));
		stage.setHidden(false);
		stage.setDucked(false);
		play.set({ ...now, phase: "show", seek });
		if (seek.found.at(-1)) game.director.joy();
		else game.director.react(CHEEKY);
		timers.later(() => {
			// Die Büsche ploppen wieder in der ersten Reihenfolge auf
			const next = nextHide(seek, nextSpot(now.order.indexOf(seek.spot)));
			if (next) hide(next);
			else finish(seek);
		}, SHOW_MS);
	}

	function tap(bush: number) {
		const now = play.current();
		if (now?.phase !== "seek") return;
		const seek = guess(now.seek, bush);
		if (seek.found.at(-1)) {
			show(seek);
			return;
		}
		// Daneben: Der Busch wackelt leer, der Versuch ist verbraucht
		play.set({ ...now, phase: "show" });
		game.stage.value?.wiggleProp(bushName(bush));
		timers.later(() => show(seek), EMPTY_MS);
	}

	const props: PropPlacement[] = [];
	// Gezeigt: Alle Büsche schrumpfen weg, bis Mochipo sich neu versteckt. Bliebe der Nachbar
	// stehen, verdeckte er am Rand das halbe Gesicht
	const shown =
		round?.phase === "done" ||
		(round?.phase === "show" && round.seek.found.length > round.seek.hide);
	if (round && !shown)
		for (const bush of FIRST_ORDER)
			props.push({
				name: bushName(bush),
				sprite: "bush",
				kind: "thing",
				x: placeOf(round, bush),
				z: BUSH_Z,
			});
	return { round, props, start, tap };
}

/** Beschriftung der Plätze, von links nach rechts. */
const PLACE_LABELS = ["left", "middle", "right"] as const;

/** Während einer Runde: oben die Verstecke als Zähler, über den Büschen die Knöpfe. */
export function HideField(props: { game: Game; hide: Hide }) {
	const { game, hide } = props;
	const round = hide.round;
	if (!round) return null;
	return (
		<>
			<ol class="hide-count" aria-label={t("home.hide.count")}>
				{Array.from({ length: BALANCE.hideAndSeek.hides }, (_, i) => (
					<li key={i} data-found={round.seek.found[i]} />
				))}
			</ol>
			{round.order.map((bush, place) => (
				<PropButton
					// Nach Platz, nicht nach Busch: Sonst wanderte der Fokusrahmen mit Mochipos Busch mit
					key={place}
					game={game}
					name={bushName(bush)}
					label={t(`home.hide.${PLACE_LABELS[place] ?? "middle"}`)}
					disabled={round.phase !== "seek"}
					onPress={(x) =>
						hide.tap(
							bushAt(
								bush,
								x,
								FIRST_ORDER.map(
									(each) => game.stage.value?.propAt(bushName(each))?.x,
								),
							),
						)
					}
				/>
			))}
		</>
	);
}
