/**
 * Uhr der Werkbank mit Zeitraffer (M1.12). Reine Funktionen.
 *
 * Die Werkbank rechnet mit einer eigenen Spielzeit, die schneller laufen oder springen
 * kann. Gemerkt wird ein Anker: welche Spielzeit zu welcher echten Zeit galt und wie
 * schnell sie seitdem läuft. Alle Zeiten in ms.
 */
export const SPEEDS = [1, 60, 3600] as const;
export type Speed = (typeof SPEEDS)[number];

export interface BenchClock {
	/** Echte Zeit beim Setzen des Ankers. */
	readonly real: number;
	/** Spielzeit beim Setzen des Ankers. */
	readonly game: number;
	readonly speed: Speed;
}

/** Eine Uhr, die mit der echten Zeit beginnt. */
export const startClock = (real: number, speed: Speed = 1): BenchClock => ({
	real,
	game: real,
	speed,
});

/** Spielzeit zur echten Zeit `real`. Läuft nie rückwärts, auch wenn `real` zurückspringt. */
export const gameTime = (clock: BenchClock, real: number): number =>
	clock.game + Math.max(0, real - clock.real) * clock.speed;

/** Andere Geschwindigkeit ab jetzt; die Spielzeit springt dabei nicht. */
export const withSpeed = (
	clock: BenchClock,
	speed: Speed,
	real: number,
): BenchClock => ({ real, game: gameTime(clock, real), speed });

/** Setzt die Spielzeit auf `game`, etwa nach einem Sprung. Nie zurück. */
export const jumpTo = (
	clock: BenchClock,
	game: number,
	real: number,
): BenchClock => ({
	real,
	game: Math.max(game, gameTime(clock, real)),
	speed: clock.speed,
});
