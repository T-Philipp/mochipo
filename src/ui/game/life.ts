/**
 * Mochipo lebt sichtbar (M2.15 d, aus M3.4 vorgezogen): Lässt man es eine Weile in Ruhe
 * und geht es ihm gut, tut es von sich aus etwas – hüpft zur Seite und später zurück,
 * spielt allein mit dem Ball, döst nach längerer Ruhe kurz ein. Jede Berührung oder
 * Handlung setzt die Ruhe zurück. Unterhält beim Zusehen; der Kern merkt davon nichts.
 */
import { effect, type ReadonlySignal } from "@preact/signals";
import type { Reaction } from "../../scene/character";
import type { Game } from "./game";
import { ITEMS, PLACES, type PlaceName } from "./places";

export type LifeAct = "wander" | "ball" | "doze";

/** Zeiten in ms (Platzhalter). */
export const LIFE_TIMES = {
	/** So lange Ruhe, bis Mochipo etwas von sich aus tut. */
	quiet: 8000,
	/** Abstand zwischen zwei Einfällen, von bis. */
	every: [7000, 14_000],
	/** Erst nach so viel Ruhe döst es. */
	dozeAfter: 45_000,
	/** Nach so langer Zeit an der Seite hüpft es zurück in die Mitte. */
	backAfter: 9000,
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
 * Läuft, solange `ready` (Signal: wach, zufrieden, kein Spiel). Liefert eine Funktion, die
 * die Ruhe zurücksetzt (bei jeder Berührung); räumt beim Aufruf von `stop` auf.
 */
export function startLife(
	game: Game,
	ready: ReadonlySignal<boolean>,
	place: ReadonlySignal<PlaceName>,
): { touch(): void; stop(): void } {
	let lastTouch = performance.now();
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

	function home() {
		if (backTimer !== undefined) window.clearTimeout(backTimer);
		backTimer = undefined;
		game.stage.value?.moveTo(0);
	}

	function act() {
		const stage = game.stage.value;
		if (!stage) return;
		const now = performance.now();
		const ball = ballOf(place.value);
		const choice = pickLifeAct(Math.random(), now - lastTouch, Boolean(ball));
		if (choice === "doze") {
			home();
			game.director.react(DOZE);
			return;
		}
		if (choice === "ball" && ball) {
			const at = stage.propAt(ball);
			if (at) {
				// Hin zum Ball, dann ein Stups weg von der Mitte
				const x = stage.sceneX(at.x);
				const side = x >= 0 ? 1 : -1;
				stage.moveTo(x - side * 0.18);
				later(() => {
					game.stage.value?.nudgeProp(ball, side);
					game.director.react(NUDGE);
				}, 900);
				backTimer = later(home, LIFE_TIMES.backAfter);
				return;
			}
		}
		// Zur Seite hüpfen und sich umsehen; später zurück in die Mitte
		const reach = stage.reach();
		const side = stage.standing() > 0 ? -1 : 1;
		// Nicht zu weit: sonst steht es in der Lampe oder am Rand
		stage.moveTo(side * (0.15 + Math.random() * 0.2) * reach);
		backTimer = later(home, LIFE_TIMES.backAfter);
	}

	const tick = window.setInterval(() => {
		if (!ready.value) {
			lastTouch = performance.now();
			nextAt = lastTouch + LIFE_TIMES.quiet;
			return;
		}
		const now = performance.now();
		if (now < nextAt) return;
		act();
		const [from, to] = LIFE_TIMES.every;
		nextAt = now + from + Math.random() * (to - from);
	}, 500);

	// Jede Handlung über die Regie zählt als Berührung
	const dispose = effect(() => {
		if (game.director.acted.value) touch();
	});

	function touch() {
		lastTouch = performance.now();
		nextAt = lastTouch + LIFE_TIMES.quiet;
	}

	return {
		touch,
		stop() {
			window.clearInterval(tick);
			for (const id of timers) window.clearTimeout(id);
			timers.clear();
			dispose();
		},
	};
}
