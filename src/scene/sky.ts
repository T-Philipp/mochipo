/**
 * Himmel der Wiese nach der Uhr am Ort: Morgenrot, Tag, Abendrot. Zeiten je Jahreszeit in
 * `BALANCE.sky`. Nach dem Abendrot bleibt es dabei, bis das Licht ausgeht (dann zeigt die Wiese
 * ihre dunkle Fassung) oder der Morgen kommt. Reine Funktion.
 */
import { BALANCE } from "../core/balance";

export type Sky = "dawn" | "day" | "dusk";

/** `minute`: Minuten seit Mitternacht am Ort; `month`: Monat wie in JavaScript, ab 0. */
export function skyAt(minute: number, month: number): Sky {
	const times = BALANCE.sky.find((entry) => entry.months.includes(month));
	if (!times || (minute >= times.day && minute < times.dusk)) return "day";
	return minute >= times.dawn && minute < times.day ? "dawn" : "dusk";
}
