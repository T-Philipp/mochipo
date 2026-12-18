/**
 * Mochipo lebt sichtbar (M2.15 d, aus M3.4 vorgezogen): Lässt man es eine Weile in Ruhe
 * und geht es ihm gut, tut es von sich aus etwas – hüpft zur Seite und später zurück,
 * spielt allein mit dem Ball, döst nach längerer Ruhe kurz ein. Jede Berührung oder
 * Handlung setzt die Ruhe zurück. Unterhält beim Zusehen; der Kern merkt davon nichts. Seit
 * M2.17 zeigt es manchmal ein gelerntes Kunststück.
 */
import { effect, type ReadonlySignal } from "@preact/signals";
import { BALANCE } from "../../core/balance";
import type { Reaction } from "../../scene/character";
import { TRICK_SHOWS } from "../../scene/expression";
import type { Game } from "./game";
import { ITEMS, PLACES, type PlaceName } from "./places";
import { learned, pickShow } from "./tricks";

export type LifeAct = "wander" | "ball" | "doze";

const { life } = BALANCE;

/** Zeiten in ms, aus `BALANCE.life`. */
export const LIFE_TIMES = {
	quiet: life.quietSeconds * 1000,
	every: [life.everySeconds[0] * 1000, life.everySeconds[1] * 1000],
	dozeAfter: life.dozeAfterSeconds * 1000,
	backAfter: life.backAfterSeconds * 1000,
} as const;

/** Ein Einfall: Was geht hier gerade? `quietFor`: ms seit der letzten Berührung. */
export function pickLifeAct(
	roll: number,
	quietFor: number,
	ballHere: boolean,
): LifeAct {
	const acts: LifeAct[] = ["wander", "wander"];
	if (ballHere) acts.push("ball", "ball");
	if (quietFor >= LIFE_TIMES.dozeAfter) acts.push("doze");
	return (
		acts[Math.min(acts.length - 1, Math.floor(roll * acts.length))] ?? "wander"
	);
}

/** Der Ball dieses Orts, falls es einen gibt. */
export function ballOf(place: PlaceName): string | undefined {
	return PLACES[place].items.find((item) => ITEMS[item].prop?.kind === "ball");
}

/** Kurz eingedöst: Augen zu, Schlaf-Bläschen, ein leises Schnarchen. */
export const DOZE: Reaction = {
	seconds: 5,
	eyes: "closed",
	mouth: "tiny",
	effects: ["sleep"],
	sound: "snore",
};

/** Allein mit dem Ball: ein Stups und ein Kichern. */
export const NUDGE: Reaction = {
	seconds: 1.2,
	eyes: "happy",
	mouth: "grin",
	clip: "hop",
	sound: "giggle",
};

/**
 * Läuft, solange `ready` (Signal: wach, zufrieden, kein Spiel). `touch` setzt die Ruhe
 * zurück (bei jeder Berührung), `nudgedAt` sagt, wann Mochipo zuletzt selbst den Ball
 * gestupst hat, `stop` räumt auf.
 */
export function startLife(
	game: Game,
	ready: ReadonlySignal<boolean>,
	place: ReadonlySignal<PlaceName>,
): { touch(): void; stop(): void; nudgedAt(): number } {
	let lastTouch = performance.now();
	/** Wann Mochipo zuletzt selbst den Ball gestupst hat (Date.now, wie `propHit`). */
	let nudged = 0;
	let nextAt = lastTouch + LIFE_TIMES.quiet;
	let backTimer: number | undefined;
	const timers = new Set<number>();
	const later = (action: () => void, ms: number) => {
		const id = window.setTimeout(() => {
			timers.delete(id);
			action();
		}, ms);
		timers.add(id);
		return id;
	};

	function clearBack() {
		if (backTimer === undefined) return;
		window.clearTimeout(backTimer);
		timers.delete(backTimer);
		backTimer = undefined;
	}

	function home() {
		clearBack();
		if (ready.value) game.stage.value?.moveTo(0);
	}

	/** Ein Spiel oder Moment beginnt: Alles Angefangene bricht ab, ohne Mochipo zu bewegen. */
	function cancel() {
		for (const id of timers) window.clearTimeout(id);
		timers.clear();
		backTimer = undefined;
	}

	function backLater() {
		clearBack();
		backTimer = later(home, LIFE_TIMES.backAfter);
	}

	function act() {
		const stage = game.stage.value;
		if (!stage) return;
		const now = performance.now();
		const ball = ballOf(place.value);
		const choice = pickLifeAct(Math.random(), now - lastTouch, Boolean(ball));
		// Ein gelerntes Kunststück vorzeigen (M2.17), nur in der Mitte: Unterwegs hüpft es schon
		const show = pickShow(
			learned(game.session.pet.value?.tricks),
			Math.random(),
		);
		if (
			show &&
			choice !== "doze" &&
			Math.abs(stage.standing()) < 0.05 &&
			Math.random() < BALANCE.tricks.showChance
		) {
			game.director.react(TRICK_SHOWS[show][2]);
			return;
		}
		if (choice === "doze") {
			home();
			game.director.react(DOZE);
			return;
		}
		if (choice === "ball" && ball) {
			const at = stage.propAt(ball);
			const top = stage.propTop(ball);
			const body = stage.locate()?.body;
			if (at && top && body) {
				// Hin zum Ball, bis es ihn berührt, dann ein Stups weg von der Mitte. Der Abstand
				// richtet sich nach Mochipos Breite: Ein Baby ist schmaler als ein Erwachsener (M2.17)
				const side = stage.sceneX(at.x) >= 0 ? 1 : -1;
				const touching =
					(body.right - body.left) / 2 + Math.max(0, at.y - top.y);
				// Gestellt wird der Standpunkt; die Körpermitte liegt nicht immer genau darauf
				const offset =
					stage.sceneX((body.left + body.right) / 2) - stage.standing();
				stage.moveTo(stage.sceneX(at.x - side * touching) - offset);
				later(() => {
					if (!ready.value) return;
					nudged = Date.now();
					game.stage.value?.nudgeProp(ball, side);
					game.director.react(NUDGE);
				}, 900);
				backLater();
				return;
			}
		}
		// Zur Seite hüpfen und sich umsehen; später zurück in die Mitte
		const reach = stage.reach();
		const side = stage.standing() > 0 ? -1 : 1;
		// Nicht zu weit: sonst steht es in der Lampe oder am Rand
		stage.moveTo(side * (0.15 + Math.random() * 0.2) * reach);
		backLater();
	}

	const tick = window.setInterval(() => {
		// Nicht, während die Regie eine Reaktion oder einen Moment zeigt
		if (!ready.value || !game.director.idle() || !game.director.settled()) {
			touch();
			return;
		}
		const now = performance.now();
		if (now < nextAt) return;
		act();
		const [from, to] = LIFE_TIMES.every;
		nextAt = now + from + Math.random() * (to - from);
	}, 500);

	// Jede Handlung über die Regie zählt als Berührung
	const disposeActed = effect(() => {
		if (game.director.acted.value) touch();
	});
	// Spiel oder Moment beginnt: sofort abbrechen, nicht erst im nächsten Takt
	const disposeReady = effect(() => {
		if (!ready.value) cancel();
	});
	// Zurück in der App: Die Ruhe beginnt neu, sonst handelt Mochipo mitten in der Begrüßung
	const onVisible = () => {
		if (document.visibilityState === "visible") touch();
	};
	document.addEventListener("visibilitychange", onVisible);

	function touch() {
		lastTouch = performance.now();
		nextAt = lastTouch + LIFE_TIMES.quiet;
	}

	return {
		touch,
		nudgedAt: () => nudged,
		stop() {
			window.clearInterval(tick);
			cancel();
			disposeActed();
			disposeReady();
			document.removeEventListener("visibilitychange", onVisible);
		},
	};
}
