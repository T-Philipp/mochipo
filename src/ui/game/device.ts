/**
 * Kleine Merker im Gerät (`localStorage`), die nicht zum Spielstand gehören: Sie gelten nur auf
 * diesem Gerät. Ohne Speicher (privates Fenster) gelten sie bis zum nächsten Start.
 */
import type { Game } from "./game";

export interface DeviceNote {
	read(): string | null;
	write(value: string): void;
}

/**
 * Merker unter `key`. Der Zeitraffer hat seine eigene Uhr und darum eigene Merker mit
 * „-zeitraffer“ am Schlüssel; beim Neubeginn des Zeitraffers vergisst `createGame` alle
 * Schlüssel, die mit „mochipo“ beginnen und „zeitraffer“ enthalten.
 */
export function deviceNote(
	game: Pick<Game, "timelapse">,
	key: string,
): DeviceNote {
	const stored = game.timelapse ? `${key}-zeitraffer` : key;
	return {
		read() {
			try {
				return localStorage.getItem(stored);
			} catch {
				return null;
			}
		},
		write(value) {
			try {
				localStorage.setItem(stored, value);
			} catch {
				// Ohne Speicher eben nur bis zum nächsten Start
			}
		},
	};
}
