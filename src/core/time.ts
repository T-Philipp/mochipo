/**
 * Ortszeit für den Spielkern (M1.3). Der Kern kennt keine Uhr und keine Zeitzone:
 * Er rechnet aus dem Zeitpunkt, zu dem das Ei erschien, der Uhr-Minute und dem
 * Abstand zu UTC, den die Oberfläche ins Log schreibt.
 */
import { DAY } from "./balance";
import type { Pet } from "./types";

/** Millisekunden je Minute: Zeitpunkte kommen als Unix-Zeit in ms herein. */
export const MS_PER_MINUTE = 60_000;

/** Minuten seit 1970 in Ortszeit für den Moment, in dem die Uhr-Minute erreicht ist. */
const localMinutes = (
	pet: Pick<Pet, "createdAt">,
	minute: number,
	utcOffsetMinutes: number,
): number =>
	Math.floor(pet.createdAt / MS_PER_MINUTE) + minute + utcOffsetMinutes;

/**
 * Uhrzeit am Ort als Minuten seit Mitternacht (0 bis 1439) für den Moment, in dem
 * die genannte Uhr-Minute erreicht ist. Sekunden fallen weg: Erschien das Ei mitten in
 * einer Minute, beginnt jede Uhr-Minute des Tiers bis zu 59 Sekunden nach der vollen.
 */
export function minuteOfDay(
	pet: Pick<Pet, "createdAt">,
	minute: number,
	utcOffsetMinutes: number,
): number {
	const total = localMinutes(pet, minute, utcOffsetMinutes);
	return ((total % DAY) + DAY) % DAY;
}

/** Der Kalendertag am Ort, fortlaufend gezählt – nur zum Vergleichen gedacht. */
export function localDay(
	pet: Pick<Pet, "createdAt">,
	minute: number,
	utcOffsetMinutes: number,
): number {
	return Math.floor(localMinutes(pet, minute, utcOffsetMinutes) / DAY);
}

/**
 * Liegt eine Uhrzeit in der Spanne von `from` (einschließlich) bis `to`
 * (ausschließlich)? Die Spanne darf über Mitternacht gehen.
 */
export const inSpan = (time: number, from: number, to: number): boolean =>
	from <= to ? time >= from && time < to : time >= from || time < to;
