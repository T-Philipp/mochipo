/**
 * Spieluhr mit Zeitraffer (M1.12 für die Werkbank, seit M2.4 auch für `/?zeitraffer`).
 * Reine Funktionen.
 *
 * Gerechnet wird mit einer eigenen Spielzeit, die schneller laufen oder springen kann.
 * Gemerkt wird ein Anker: welche Spielzeit zu welcher echten Zeit galt und wie schnell sie
 * seitdem läuft. Alle Zeiten in ms. Im echten Spiel läuft die Uhr mit 1 und ist die echte Zeit.
 */

/** Wie viel schneller als echt die Spielzeit läuft; 1 ist echt. */
export type Speed = number;

export interface GameClock {
	/** Echte Zeit beim Setzen des Ankers. */
	readonly real: number;
	/** Spielzeit beim Setzen des Ankers. */
	readonly game: number;
	readonly speed: Speed;
}

/** Eine Uhr, die mit der echten Zeit beginnt. */
export const startClock = (real: number, speed: Speed = 1): GameClock => ({
	real,
	game: real,
	speed,
});

/** Spielzeit zur echten Zeit `real`. Läuft nie rückwärts, auch wenn `real` zurückspringt. */
export const gameTime = (clock: GameClock, real: number): number =>
	clock.game + Math.max(0, real - clock.real) * clock.speed;

/** Andere Geschwindigkeit ab jetzt; die Spielzeit springt dabei nicht. */
export const withSpeed = (
	clock: GameClock,
	speed: Speed,
	real: number,
): GameClock => ({ real, game: gameTime(clock, real), speed });

/** Setzt die Spielzeit auf `game`, etwa nach einem Sprung. Nie zurück. */
export const jumpTo = (
	clock: GameClock,
	game: number,
	real: number,
): GameClock => ({
	real,
	game: Math.max(game, gameTime(clock, real)),
	speed: clock.speed,
});
