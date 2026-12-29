/**
 * Das laufende Spiel: Sitzung, Regie, Bühne, Ort und – nur unter `/?zeitraffer` – der
 * Zeitraffer. Entsteht einmal in `main.tsx` und wird an App und Hauptbildschirm gereicht.
 */
import { type ReadonlySignal, type Signal, signal } from "@preact/signals";
import { deleteDB } from "idb";
import { useEffect, useRef } from "preact/hooks";
import { createSound, type Sound } from "../../scene/audio";
import type { Stage } from "../../scene/stage";
import { DB_NAME } from "../../store/schema";
import { DEFAULT_SETTINGS, openStore, type Settings } from "../../store/store";
import { type GameClock, gameTime, startClock, withSpeed } from "./clock";
import { createDirector, type Director } from "./director";
import { HOME, type PlaceName } from "./places";
import { createSession, type Session } from "./session";

/** Eigene Datenbank für den Zeitraffer: Der echte Spielstand bekommt nie Zeiten aus der Zukunft. */
const TIMELAPSE_DB = `${DB_NAME}-zeitraffer`;
/** Geschwindigkeiten des Zeitraffers. */
export const TIMELAPSE_SPEEDS = [1, 60, 600] as const;

export interface Timelapse {
	readonly speed: ReadonlySignal<number>;
	setSpeed(speed: number): void;
	/** Spielzeit jetzt (ms). Sie läuft dem echten Tag voraus und steht sonst nirgends. */
	now(): number;
	/**
	 * Beginnt den Zeitraffer neu: Spielstand und Uhr des Zeitraffers werden beim Neuladen
	 * gelöscht, es gibt ein neues Ei. Das echte Spiel bleibt unberührt.
	 */
	restart(): void;
}

export interface Game {
	readonly session: Session;
	readonly director: Director;
	/** Die Bühne der Szene, sobald die erste Figur geladen ist. */
	readonly stage: Signal<Stage | undefined>;
	/** Wo man gerade ist. */
	readonly place: Signal<PlaceName>;
	/** So oft rechnet das Spiel bis jetzt (ms). */
	readonly refreshMs: number;
	/** Nur unter `/?zeitraffer`. */
	readonly timelapse: Timelapse | undefined;
	/** Zuletzt hat ein Ball Mochipo getroffen (Name aus `places.ts`, Zeitpunkt). */
	readonly propHit: Signal<{ name: string; at: number } | undefined>;
	/**
	 * Wer hören will, wenn etwas Fallendes oder Steigendes die Bühne verlässt: eine Blüte
	 * gefangen oder gelandet, eine Seifenblase oben entwischt,
	 * Flocken, Herbstblätter und Tropfen des Wetters (`caught`: auf Mochipo gelandet). Ein Satz
	 * statt eines Signals: Zwei im selben Bild gehen sonst eines verloren. Anmelden mit
	 * `useLanded`.
	 */
	readonly petalListeners: Set<(name: string, caught: boolean) => void>;
	/**
	 * Ein Spiel stellt Mochipo gerade selbst hin (Blüten fangen, Verstecken, Turnmatte):
	 * Mochipos eigene Einfälle holen es dann nicht in die Mitte zurück (`life.ts`).
	 */
	readonly led: Signal<boolean>;
	/** Der Klang der Szene. Zu hören erst nach der ersten Berührung. */
	readonly sound: Sound;
	/** Die Einstellungen, wie sie gerade gelten (Vorgaben, bis der Speicher geantwortet hat). */
	readonly settings: ReadonlySignal<Settings>;
	/** Ändert Einstellungen, wendet sie an und merkt sie sich. */
	setSettings(changes: Partial<Settings>): void;
}

/**
 * Hört, solange die Komponente da ist, auf alles, was mit `prefix` beginnt und die Bühne
 * verlässt (`Game.petalListeners`).
 */
export function useLanded(
	game: Game,
	prefix: string,
	handler: (name: string, caught: boolean) => void,
) {
	const latest = useRef(handler);
	latest.current = handler;
	useEffect(() => {
		const listener = (name: string, caught: boolean) => {
			if (name.startsWith(prefix)) latest.current(name, caught);
		};
		game.petalListeners.add(listener);
		return () => {
			game.petalListeners.delete(listener);
		};
	}, []);
}

/** Hier merkt sich der Zeitraffer seine Spielzeit über ein Neuladen hinweg. */
const TIMELAPSE_CLOCK_KEY = "mochipo-zeitraffer-uhr";
/** Steht dieser Schlüssel, beginnt der Zeitraffer beim Laden neu (`Timelapse.restart`). */
const TIMELAPSE_RESTART_KEY = "mochipo-zeitraffer-neu";

/**
 * Soll der Zeitraffer neu beginnen? Dann vergisst er gleich alles, was er sich im Gerät
 * merkt (Uhr, letztes Ereignis, Tag des Wunschs „üben?“: alle Schlüssel mit
 * „zeitraffer“). Die Datenbank löscht erst `open`, bevor sie geöffnet wird; bis dahin
 * bleibt die Marke stehen, damit ein Abbruch beim nächsten Laden nachgeholt wird.
 */
function restartPending(): boolean {
	try {
		if (localStorage.getItem(TIMELAPSE_RESTART_KEY) === null) return false;
		for (const key of Object.keys(localStorage))
			if (
				key.startsWith("mochipo") &&
				key.includes("zeitraffer") &&
				key !== TIMELAPSE_RESTART_KEY
			)
				localStorage.removeItem(key);
		return true;
	} catch {
		return false;
	}
}

/**
 * Uhr des Zeitraffers beim Öffnen: dort, wo sie zuletzt stand, plus die echte Zeit
 * seitdem. Sonst läge die Spielzeit nach dem Neuladen hinter dem gespeicherten Stand.
 */
function resumeClock(real: number): GameClock {
	try {
		const saved = JSON.parse(
			localStorage.getItem(TIMELAPSE_CLOCK_KEY) ?? "null",
		) as { real?: unknown; game?: unknown } | null;
		if (typeof saved?.real === "number" && typeof saved.game === "number")
			return {
				real,
				game: Math.max(real, saved.game + Math.max(0, real - saved.real)),
				speed: 1,
			};
	} catch {
		// Kein Speicher oder Unlesbares: dann beginnt die Uhr bei der echten Zeit
	}
	return startClock(real);
}

function rememberClock(clock: GameClock, real: number) {
	try {
		// Beginnt ein anderer Tab gerade neu, schreibt dieser Tab seine alte Uhr nicht zurück
		if (localStorage.getItem(TIMELAPSE_RESTART_KEY) !== null) return;
		localStorage.setItem(
			TIMELAPSE_CLOCK_KEY,
			JSON.stringify({ real, game: gameTime(clock, real) }),
		);
	} catch {
		// Ohne Speicher beginnt der Zeitraffer beim nächsten Mal mit der echten Zeit
	}
}

/** Abstand der Ortszeit zu UTC in Minuten, wie ihn der Browser zur Zeit `at` kennt. */
const offsetAt = (at: number) => -new Date(at).getTimezoneOffset();

export function createGame(options: { readonly timelapse: boolean }): Game {
	let restart = options.timelapse && restartPending();
	const clock = signal<GameClock>(
		options.timelapse ? resumeClock(Date.now()) : startClock(Date.now()),
	);
	const now = options.timelapse
		? () => {
				const real = Date.now();
				rememberClock(clock.value, real);
				return gameTime(clock.value, real);
			}
		: () => Date.now();
	const session: Session = createSession({
		open: async () => {
			if (restart) {
				// Ein anderes Fenster mit dem Zeitraffer gibt die Datenbank frei und lädt neu
				await deleteDB(TIMELAPSE_DB);
				// Nur einmal: Geöffnet wird auch bei jedem Neuverbinden
				restart = false;
				localStorage.removeItem(TIMELAPSE_RESTART_KEY);
			}
			return openStore({
				name: options.timelapse ? TIMELAPSE_DB : DB_NAME,
				// Vom Browser beendet: neu verbinden statt neu laden, sonst fehlte das Letzte
				onLost: (reason) =>
					reason === "terminated"
						? session.connectionLost()
						: location.reload(),
			});
		},
		now,
		offsetAt,
		seed: () => crypto.getRandomValues(new Uint32Array(1))[0] ?? 0,
		newId: () => crypto.randomUUID(),
		// Zwei Fenster oder eine neuere App: still neu laden
		reload: () => location.reload(),
	});
	const speed = signal(1);
	const place = signal<PlaceName>(HOME);
	const sound = createSound();
	const settings = signal<Settings>(DEFAULT_SETTINGS);
	const apply = (next: Settings) => {
		settings.value = next;
		sound.setMuted(!next.sound);
		sound.setVolume(next.volume);
	};
	void session.settings().then(apply);
	return {
		sound,
		settings,
		setSettings(changes) {
			apply({ ...settings.value, ...changes });
			void session.saveSettings(changes);
		},
		session,
		director: createDirector(session, place),
		stage: signal(undefined),
		place,
		refreshMs: options.timelapse ? 250 : 1000,
		propHit: signal(undefined),
		petalListeners: new Set(),
		led: signal(false),
		timelapse: options.timelapse
			? {
					speed,
					setSpeed(next) {
						clock.value = withSpeed(clock.value, next, Date.now());
						speed.value = next;
					},
					now: () => gameTime(clock.value, Date.now()),
					restart() {
						try {
							localStorage.setItem(TIMELAPSE_RESTART_KEY, "1");
						} catch {
							return;
						}
						location.reload();
					},
				}
			: undefined,
	};
}
