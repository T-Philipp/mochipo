/**
 * Spiel „Verstecken“ auf der Wiese. Regeln in `hide.ts`, die Zahlen in
 * `BALANCE.hideAndSeek`.
 *
 * Mochipo lädt mit einem Wunsch ein (Gedankenblase mit Busch, `FriendlyWish.tsx`); ein Tipp
 * startet die Runde. Die Büsche ploppen vorn auf der Wiese auf. Ein Blätterregen nimmt kurz
 * die Sicht, Mochipo verschwindet und sitzt danach geduckt hinter einem Busch – der raschelt ab und
 * zu (je nach Können seltener oder gar nicht). Tippt man den richtigen Busch an, schrumpfen
 * alle weg, und Mochipo freut sich. Daneben: Der Busch wackelt leer, Mochipo kichert; manchmal
 * wechselt es heimlich das Versteck. Nach dem letzten Fehlversuch zeigt es sich von selbst.
 *
 * Ende: wie „Blüten fangen“ – ins Log nur, wenn die Laune nicht voll ist, sonst Freude oder
 * kurze Enttäuschung; wer abbricht (Ort verlassen, einschlafen, krank), schreibt nichts.
 */
import { useRef } from "preact/hooks";
import { BALANCE } from "../../core/balance";
import { t } from "../../i18n";
import { pickOther } from "../../scene/math";
import type { Reaction } from "../../scene/reactions";
import type { PropPlacement } from "../../scene/stage";
import type { Game } from "./game";
import {
	bushAt,
	firstSeek,
	guess,
	nextHide,
	resultOf,
	rustleSeconds,
	type Seek,
	switches,
} from "./hide";
import { nextSkill, type Skill, useRound } from "./rounds";
import { PropButton } from "./SceneItem";

/** So lange nimmt der Blätterregen die Sicht (ms, Platzhalter). */
const COVER_MS = 1300;
/** Ab hier ist Mochipo ausgeblendet, bis es hinter dem Busch sitzt (ms). */
const HIDE_AT_MS = 300;
/** So lange freut sich Mochipo über das Gefundenwerden, bevor es sich neu versteckt (ms). */
const SHOW_MS = 1700;
/** Nach dem Ende: so lange, bevor es zurück in die Mitte hüpft und die Büsche gehen (ms). */
const AFTER_MS = 1800;
/** Erst ploppen die Büsche auf, so lange danach beginnt der Blätterregen (ms). */
const BUSHES_MS = 400;
/** So viele Blätter fallen, und so lange (Sekunden). */
const LEAVES = 16;
const LEAF_FALL = 1.2;
/** Büsche vorn auf der Wiese: Anteil der halben Bühnenbreite, höchstens `SPREAD_MAX`; z ≥ 0 liegt vor Mochipo. */
const SPREAD = 0.66;
const SPREAD_MAX = 0.9;
const BUSH_Z = 0.05;
/** Mochipo verschwindet im Blätterregen: ein Kichern. */
const GIGGLE: Reaction = { seconds: 0.6, eyes: "happy", sound: "giggle" };
/** Nach dem letzten Fehlversuch zeigt sich Mochipo selbst, ein bisschen frech. */
const CHEEKY: Reaction = {
	seconds: 1.2,
	eyes: "happy",
	mouth: "grin",
	clip: "hop",
	sound: "eheh",
};
/** Daneben getippt: Mochipo kichert im Versteck. */
const MISSED_BUSH: Reaction = { seconds: 0.5, sound: "giggle" };

type Phase = "cover" | "seek" | "show" | "done";

export interface HideRound {
	readonly phase: Phase;
	readonly seek: Seek;
	/** Wo die Büsche stehen (Szenen-Einheiten von der Mitte). */
	readonly spots: readonly number[];
	/** Blätter, die gerade fallen (Namen); jede Welle hat neue Namen. */
	readonly leaves: readonly { name: string; x: number }[];
}

export interface Hide {
	readonly round: HideRound | undefined;
	/** Büsche und Blätter für die Bühne. */
	readonly props: readonly PropPlacement[];
	start(): void;
	/** Tipp auf einen Busch. */
	tap(spot: number): void;
}

const bushName = (spot: number) => `bush-${spot}`;

/** Wohin sich Mochipo versteckt: nie zweimal hintereinander hinter denselben Busch. */
const nextSpot = (previous: number | undefined) =>
	pickOther(BALANCE.hideAndSeek.spots, previous, Math.random());

/** Lagen der Büsche: gleichmäßig von `-spread` bis `spread`. */
function spotsOf(count: number, spread: number): number[] {
	if (count <= 1) return [0];
	return Array.from(
		{ length: count },
		(_, i) => -spread + (2 * spread * i) / (count - 1),
	);
}

/** Eine Runde auf der Wiese; `active`: man ist auf der Wiese und Mochipo kann spielen. */
export function useHide(game: Game, active: boolean): Hide {
	const play = useRound<HideRound>(game, active, {
		leads: true,
		onStop: () => {
			const stage = game.stage.value;
			stage?.setHidden(false);
			stage?.setDucked(false);
			stage?.moveTo(0);
		},
	});
	const { round, timers } = play;
	const rustle = useRef<number | undefined>(undefined);
	const skill = useRef<Skill>(0);
	const wave = useRef(0);

	function stopRustle() {
		timers.cancel(rustle.current);
		rustle.current = undefined;
	}

	/** Das Versteck raschelt ab und zu: Der Busch wackelt, ohne Laut. */
	function startRustle(spot: number) {
		stopRustle();
		const seconds = rustleSeconds(skill.current);
		if (seconds === undefined) return;
		const again = () => {
			game.stage.value?.wiggleProp(bushName(spot));
			rustle.current = timers.later(again, seconds * 1000);
		};
		rustle.current = timers.later(again, seconds * 1000);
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
		play.update((now) => ({ ...now, phase: "cover", seek, leaves }));
		game.director.react(GIGGLE);
		timers.later(() => {
			game.stage.value?.setHidden(true);
			game.stage.value?.setDucked(true);
		}, HIDE_AT_MS);
		timers.later(() => {
			const on = game.stage.value;
			on?.placeAt(spots[seek.spot] ?? 0);
			on?.setHidden(false);
			play.update((now) => ({ ...now, phase: "seek", leaves: [] }));
			startRustle(seek.spot);
		}, COVER_MS);
	}

	function start() {
		const stage = play.ready()?.stage;
		if (!stage) return;
		timers.clear();
		rustle.current = undefined;
		stage.attend();
		const spread = Math.min(stage.reach() * SPREAD, SPREAD_MAX);
		const spots = spotsOf(BALANCE.hideAndSeek.spots, spread);
		const seek = firstSeek(nextSpot(undefined));
		play.set({ phase: "cover", seek, spots, leaves: [] });
		timers.later(() => cover(seek, spots), BUSHES_MS);
	}

	function finish(seek: Seek) {
		const result = resultOf(seek);
		stopRustle();
		play.update((now) => ({ ...now, phase: "done", seek }));
		game.director.endRound(result, "hide");
		skill.current = nextSkill(skill.current, result);
		timers.later(() => {
			play.set(undefined);
			game.stage.value?.moveTo(0);
		}, AFTER_MS);
	}

	/** Gefunden oder von selbst gezeigt: kurz zeigen, dann neu verstecken oder Ende. */
	function shown(seek: Seek, spots: readonly number[]) {
		stopRustle();
		game.stage.value?.setDucked(false);
		play.update((now) => ({ ...now, phase: "show", seek }));
		timers.later(() => {
			const next = nextHide(seek, nextSpot(seek.spot));
			if (next) cover(next, spots);
			else finish(seek);
		}, SHOW_MS);
	}

	function tap(spot: number) {
		const now = play.current();
		if (now?.phase !== "seek") return;
		const result = guess(now.seek, spot);
		if (result.kind === "found") {
			game.director.joy();
			shown(result.seek, now.spots);
			return;
		}
		game.stage.value?.wiggleProp(bushName(spot));
		if (result.kind === "reveal") {
			game.director.react(CHEEKY);
			shown(result.seek, now.spots);
			return;
		}
		// Daneben: Mochipo kichert; manchmal wechselt es heimlich das Versteck
		game.director.react(MISSED_BUSH);
		let seek = result.seek;
		if (switches(skill.current, Math.random())) {
			seek = { ...seek, spot: nextSpot(seek.spot) };
			game.stage.value?.placeAt(now.spots[seek.spot] ?? 0);
			startRustle(seek.spot);
		}
		play.set({ ...now, seek });
	}

	const props: PropPlacement[] = [];
	if (round) {
		// Gefunden: Alle Büsche schrumpfen weg, bis Mochipo sich neu versteckt. Bliebe der Nachbar
		// stehen, verdeckte er am Rand das halbe Gesicht
		if (round.phase === "cover" || round.phase === "seek")
			round.spots.forEach((x, spot) => {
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
	return { round, props, start, tap };
}

/** Beschriftung der Büsche, von links nach rechts. */
const SPOT_LABELS = ["left", "middle", "right"] as const;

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
			{round.spots.map((_, spot) => (
				<PropButton
					key={spot}
					game={game}
					name={bushName(spot)}
					label={t(`home.hide.${SPOT_LABELS[spot] ?? "middle"}`)}
					disabled={round.phase !== "seek"}
					onPress={(x) =>
						hide.tap(
							bushAt(
								spot,
								x,
								round.spots.map(
									(_, each) => game.stage.value?.propAt(bushName(each))?.x,
								),
							),
						)
					}
				/>
			))}
		</>
	);
}
