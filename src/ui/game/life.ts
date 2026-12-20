/**
 * Mochipo lebt sichtbar: Lässt man es eine Weile in Ruhe und geht es ihm gut, tut es von
 * sich aus etwas – hüpft zur Seite und später zurück, spielt allein mit dem Ball, döst nach
 * längerer Ruhe kurz ein, zeigt manchmal ein gelerntes Kunststück. Jede Berührung oder
 * Handlung setzt die Ruhe zurück. Unterhält beim Zusehen; der Kern merkt davon nichts.
 */
import { effect, type ReadonlySignal } from "@preact/signals";
import { BALANCE } from "../../core/balance";
import { type Reaction, TRICK_SHOWS } from "../../scene/reactions";
import type { Game } from "./game";
import { pickAt } from "./pick";
import { ITEMS, PLACES, type PlaceName } from "./places";
import { createTimers } from "./timers";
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

/** So oft sieht Mochipo nach, ob ein Einfall dran ist (ms). */
const TICK_MS = 500;
/** So lange braucht Mochipo zum Ball, bevor es ihn stupst (ms). */
const TO_BALL_MS = 900;
/** Bis hierher (Szenen-Einheiten von der Mitte) steht Mochipo noch in der Mitte. */
export const MIDDLE = 0.05;

/**
 * Ein Einfall: Was geht hier gerade? `quietFor`: ms seit der letzten Berührung. Herumhüpfen
 * und der Ball kommen doppelt so oft wie das Dösen.
 */
export function pickLifeAct(
	roll: number,
	quietFor: number,
	ballHere: boolean,
): LifeAct {
	const acts: LifeAct[] = ["wander", "wander"];
	if (ballHere) acts.push("ball", "ball");
	if (quietFor >= LIFE_TIMES.dozeAfter) acts.push("doze");
	return pickAt(acts, roll) ?? "wander";
}

/** Der Ball dieses Orts, falls es einen gibt. */
export function ballOf(place: PlaceName): string | undefined {
	return PLACES[place].items.find((item) => ITEMS[item].prop.kind === "ball");
}

/** Kurz eingedöst: Augen zu, Schlaf-Bläschen, ein leises Schnarchen. */
const DOZE: Reaction = {
	seconds: 5,
	eyes: "closed",
	mouth: "tiny",
	effects: ["sleep"],
	sound: "snore",
};

/** Allein mit dem Ball: ein Stups und ein Kichern. */
const NUDGE: Reaction = {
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
	/** Ein Einfall hat Mochipo aus der Mitte geführt; `backTimer` holt es zurück. */
	let away = false;
	let backTimer: number | undefined;
	const timers = createTimers();

	function home() {
		timers.cancel(backTimer);
		backTimer = undefined;
		away = false;
		if (ready.value) game.stage.value?.moveTo(0);
	}

	/**
	 * Ein Spiel, ein Moment, Hunger, Quengeln, Schlaf oder ein Gast: Alles Angefangene bricht
	 * ab. Stand Mochipo dafür an der Seite, kommt es zurück in die Mitte, dorthin, wo Blasen und
	 * Schildchen über ihm stehen. Stellt ein Spiel es gerade selbst hin (`Game.led`), bleibt es,
	 * wo das Spiel es haben will.
	 */
	function cancel() {
		timers.clear();
		backTimer = undefined;
		if (!away) return;
		away = false;
		if (!game.led.peek()) game.stage.peek()?.moveTo(0);
	}

	/** Mochipo geht zur Seite: später zurück in die Mitte. */
	function goAside(x: number) {
		const stage = game.stage.value;
		if (!stage) return;
		stage.moveTo(x);
		away = true;
		timers.cancel(backTimer);
		backTimer = timers.later(home, LIFE_TIMES.backAfter);
	}

	function act() {
		const stage = game.stage.value;
		if (!stage) return;
		const now = performance.now();
		const ball = ballOf(place.value);
		const choice = pickLifeAct(Math.random(), now - lastTouch, Boolean(ball));
		// Ein gelerntes Kunststück vorzeigen, nur in der Mitte: Unterwegs hüpft es schon
		const show = pickShow(
			learned(game.session.pet.value?.tricks),
			Math.random(),
		);
		if (
			show &&
			choice !== "doze" &&
			Math.abs(stage.standing()) < MIDDLE &&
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
				// richtet sich nach Mochipos Breite: Ein Baby ist schmaler als ein Erwachsener
				const side = stage.sceneX(at.x) >= 0 ? 1 : -1;
				const touching =
					(body.right - body.left) / 2 + Math.max(0, at.y - top.y);
				// Gestellt wird der Standpunkt; die Körpermitte liegt nicht immer genau darauf
				const offset =
					stage.sceneX((body.left + body.right) / 2) - stage.standing();
				goAside(stage.sceneX(at.x - side * touching) - offset);
				timers.later(() => {
					if (!ready.value) return;
					nudged = Date.now();
					game.stage.value?.nudgeProp(ball, side);
					game.director.react(NUDGE);
				}, TO_BALL_MS);
				return;
			}
		}
		// Zur Seite hüpfen und sich umsehen; später zurück in die Mitte
		const reach = stage.reach();
		const side = stage.standing() > 0 ? -1 : 1;
		// Nicht zu weit: sonst steht es in der Lampe oder am Rand
		goAside(side * (0.15 + Math.random() * 0.2) * reach);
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
	}, TICK_MS);

	// Jede Handlung über die Regie zählt als Berührung
	const disposeActed = effect(() => {
		if (game.director.acted.value) touch();
	});
	// Sofort abbrechen, nicht erst im nächsten Takt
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
			// Beim Abbau bleibt Mochipo, wo es ist
			timers.clear();
			away = false;
			disposeActed();
			disposeReady();
			document.removeEventListener("visibilitychange", onVisible);
		},
	};
}
