/**
 * An welchem Tag Mochipo zuletzt von sich aus „üben?“ gefragt hat: höchstens einmal am Tag,
 * gemerkt nur auf diesem Gerät (`device.ts`).
 */
import { deviceNote } from "./device";
import type { Game } from "./game";

const PRACTICE_KEY = "mochipo-wunsch-ueben";

export function practiceAskedOn(
	game: Pick<Game, "timelapse">,
): number | undefined {
	const value = Number(deviceNote(game, PRACTICE_KEY).read());
	return Number.isFinite(value) && value > 0 ? value : undefined;
}

export function rememberPracticeAsked(
	game: Pick<Game, "timelapse">,
	day: number,
): void {
	deviceNote(game, PRACTICE_KEY).write(String(day));
}
