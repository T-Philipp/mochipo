/**
 * Mochipo lebt sichtbar: Lässt man es eine Weile in Ruhe und geht es ihm gut, tut es von
 * sich aus etwas – hüpft herum und später zurück, spielt allein mit dem Ball, versteckt sich im
 * Zimmer hinter der Lampe und lugt hervor, döst nach längerer Ruhe kurz ein, auch auf der
 * Turnmatte, zeigt manchmal ein gelerntes Kunststück. Jede Berührung oder
 * Handlung setzt die Ruhe zurück. Unterhält beim Zusehen; der Kern merkt davon nichts.
 */
import { effect, type ReadonlySignal } from "@preact/signals";
import { BALANCE } from "../../core/balance";
import { type Reaction, TRICK_SHOWS } from "../../scene/reactions";
import type { Stage } from "../../scene/stage";
import type { Game } from "./game";
import { pickAt } from "./pick";
import { ITEMS, itemsAt, PLACES, type PlaceName } from "./places";
import { createTimers } from "./timers";
import { learned, pickShow } from "./tricks";

export type LifeAct = "wander" | "ball" | "peek" | "doze" | "nap";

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
/** So lange braucht Mochipo hinter die Lampe oder auf die Matte (ms). */
const TO_SPOT_MS = 900;
/** So lange bleibt es hinter der Lampe geduckt, dann lugt es hervor (ms). */
const PEEK_MS = 2200;
/** Danach steht es noch so lange dort, bevor es zurückhüpft (ms). */
const PEEKED_MS = 1500;
/** So lange bleibt es beim Herumhüpfen an der ersten Stelle (ms). */
const STROLL_MS = 2800;
/** An der neuen Stelle sieht es sich um: so lange nach dem Loshüpfen, so lange (ms, s). */
const LOOK_AFTER_MS = 1100;
const LOOK_SECONDS = 1.2;
/** Orte mit viel Platz: Hier hüpft Mochipo weiter herum. */
const WIDE: readonly PlaceName[] = ["room", "meadow"];
/** Bis hierher (Szenen-Einheiten von der Mitte) steht Mochipo noch in der Mitte. */
export const MIDDLE = 0.05;

/** Was am Ort gerade da ist. */
export interface Around {
	readonly ball: boolean;
	readonly lamp: boolean;
	readonly mat: boolean;
}

/**
 * Ein Einfall: Was geht hier gerade? `quietFor`: ms seit der letzten Berührung. Herumhüpfen
 * und der Ball kommen doppelt so oft wie das Übrige; gedöst wird auf der Matte, wenn es eine
 * gibt, sonst in der Mitte.
 */
export function pickLifeAct(
	roll: number,
	quietFor: number,
	{ ball, lamp, mat }: Around,
): LifeAct {
	const acts: LifeAct[] = ["wander", "wander"];
	if (ball) acts.push("ball", "ball");
	if (lamp) acts.push("peek");
	if (quietFor >= LIFE_TIMES.dozeAfter) acts.push(mat ? "nap" : "doze");
	return pickAt(acts, roll) ?? "wander";
}

/**
 * Wie weit zur Seite (Szenen-Einheiten von der Mitte): `reach` ist die halbe Breite der Bühne,
 * `wide`, ob hier viel Platz ist.
 */
export function strollTo(roll: number, reach: number, wide: boolean): number {
	const [from, to] = wide ? life.far : life.near;
	return (from + roll * (to - from)) * Math.min(reach, life.farMost);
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

/** Hinter der Lampe hervorgelugt: ein Kichern. */
const PEEK: Reaction = {
	seconds: 1.4,
	eyes: "happy",
	mouth: "grin",
	clip: "hop",
	sound: "eheh",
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
 * gestupst hat, `home` holt es zurück in die Mitte, `stop` räumt auf. `bubbled`: Gerade steht
 * eine Gedankenblase über der Mitte; dann bleibt Mochipo in ihrer Nähe.
 */
export function startLife(
	game: Game,
	ready: ReadonlySignal<boolean>,
	place: ReadonlySignal<PlaceName>,
	bubbled: () => boolean = () => false,
): { touch(): void; home(): void; stop(): void; nudgedAt(): number } {
	let lastTouch = performance.now();
	/** Wann Mochipo zuletzt selbst den Ball gestupst hat (Date.now, wie `propHit`). */
	let nudged = 0;
	let nextAt = lastTouch + LIFE_TIMES.quiet;
	/** Ein Einfall hat Mochipo aus der Mitte geführt; `backTimer` holt es zurück. */
	let away = false;
	let backTimer: number | undefined;
	/** Mochipo steckt gerade hinter der Lampe. */
	let peeking = false;
	const timers = createTimers();

	/** Wieder vor der Lampe und aufgerichtet. */
	function endPeek() {
		if (!peeking) return;
		peeking = false;
		game.stage.peek()?.setDucked(false);
		game.stage.peek()?.setBehind(undefined);
	}

	/** Zurück in die Mitte; was noch kommen sollte, entfällt. */
	function home() {
		timers.clear();
		backTimer = undefined;
		endPeek();
		if (!away) return;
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
		endPeek();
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
		const state = game.session.state.value;
		const here = state ? itemsAt(place.value, state) : [];
		const near = bubbled();
		const choice = pickLifeAct(Math.random(), now - lastTouch, {
			ball: Boolean(ball),
			lamp: here.includes("lamp") && !near,
			mat: here.includes("mat") && !near,
		});
		// Ein gelerntes Kunststück vorzeigen, nur in der Mitte: Unterwegs hüpft es schon
		const show = pickShow(
			learned(game.session.pet.value?.tricks),
			Math.random(),
		);
		if (
			show &&
			choice !== "doze" &&
			choice !== "nap" &&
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
		if (choice === "nap") {
			goAside(ITEMS.mat.x);
			timers.later(() => {
				if (ready.value) game.director.react(DOZE);
			}, TO_SPOT_MS);
			return;
		}
		if (choice === "peek") {
			peek(stage);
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
		// Zur Seite hüpfen und sich umsehen, manchmal gleich noch woandershin; später zurück
		const wide = WIDE.includes(place.value) && !near;
		const side = stage.standing() > 0 ? -1 : 1;
		stroll(stage, side, wide);
		if (!wide || Math.random() >= life.strollChance) return;
		timers.later(() => {
			if (ready.value) stroll(stage, -side, wide);
		}, STROLL_MS);
	}

	/** Zur Seite hüpfen und sich dort umsehen. */
	function stroll(stage: Stage, side: number, wide: boolean) {
		goAside(side * strollTo(Math.random(), stage.reach(), wide));
		timers.later(() => {
			if (ready.value) game.stage.value?.glance(side, LOOK_SECONDS);
		}, LOOK_AFTER_MS);
	}

	/**
	 * Hinter die Lampe hüpfen und sich ducken; der schmale Fuß verdeckt fast nichts, und Mochipo
	 * hält sich für unsichtbar. Dann lugt es kichernd hervor und kommt zurück.
	 */
	function peek(stage: Stage) {
		peeking = true;
		stage.setBehind("lamp");
		goAside(ITEMS.lamp.x);
		timers.later(() => game.stage.value?.setDucked(true), TO_SPOT_MS);
		timers.later(() => {
			game.stage.value?.setDucked(false);
			game.director.react(PEEK);
		}, TO_SPOT_MS + PEEK_MS);
		timers.later(home, TO_SPOT_MS + PEEK_MS + PEEKED_MS);
	}

	const tick = window.setInterval(() => {
		if (!ready.value) {
			touch();
			return;
		}
		const now = performance.now();
		// Nicht, während die Regie eine Reaktion oder einen Moment zeigt. Die Ruhe läuft dabei
		// weiter: Auch eigene Einfälle sind Reaktionen, und Mochipo käme sonst nie zum Dösen
		if (!game.director.idle() || !game.director.settled()) {
			nextAt = Math.max(nextAt, now + LIFE_TIMES.quiet);
			return;
		}
		if (now < nextAt) return;
		act();
		const [from, to] = LIFE_TIMES.every;
		nextAt = now + from + Math.random() * (to - from);
	}, TICK_MS);

	// Jede Handlung über die Regie zählt als Berührung
	const disposeActed = effect(() => {
		if (!game.director.acted.value) return;
		touch();
		// Ertappt: Wer es hinter der Lampe streichelt, holt es hervor
		if (peeking) home();
	});
	// Woanders gibt es andere Dinge: Angefangenes endet mit dem Ort
	const disposePlace = effect(() => {
		if (place.value) cancel();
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
		home,
		nudgedAt: () => nudged,
		stop() {
			window.clearInterval(tick);
			// Beim Abbau bleibt Mochipo, wo es ist
			timers.clear();
			endPeek();
			away = false;
			disposePlace();
			disposeActed();
			disposeReady();
			document.removeEventListener("visibilitychange", onVisible);
		},
	};
}
