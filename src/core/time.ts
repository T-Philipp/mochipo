/**
 * Ortszeit für den Spielkern. Der Kern kennt keine Uhr und keine Zeitzone: Er rechnet
 * aus dem Zeitpunkt, zu dem das Ei erschien, der Uhr-Minute und dem Abstand zu UTC, den
 * die Oberfläche ins Log schreibt.
 */
import { DAY } from "./balance";
import type { Born, DayCount, PetState } from "./types";

/** Millisekunden je Minute: Zeitpunkte kommen als Unix-Zeit in ms herein. */
export const MS_PER_MINUTE = 60_000;

/** Der Teil des Zustands, der sagt, wann und wo er steht. */
type Moment = Pick<PetState, "minute" | "utcOffsetMinutes">;

/** Minuten seit 1970 in Ortszeit für den Moment, in dem die Uhr-Minute erreicht ist. */
const localMinutes = (
	pet: Born,
	minute: number,
	utcOffsetMinutes: number,
): number =>
	Math.floor(pet.createdAt / MS_PER_MINUTE) + minute + utcOffsetMinutes;

/** Bringt Minuten auf eine Uhrzeit des Tages (0 bis 1439), auch von negativen Werten aus. */
export const wrapDay = (minutes: number): number =>
	((minutes % DAY) + DAY) % DAY;

/**
 * Uhrzeit am Ort als Minuten seit Mitternacht (0 bis 1439) für den Moment, in dem
 * die genannte Uhr-Minute erreicht ist. Sekunden fallen weg: Erschien das Ei mitten in
 * einer Minute, beginnt jede Uhr-Minute des Tiers bis zu 59 Sekunden nach der vollen.
 */
export function minuteOfDay(
	pet: Born,
	minute: number,
	utcOffsetMinutes: number,
): number {
	return wrapDay(localMinutes(pet, minute, utcOffsetMinutes));
}

/** Der Kalendertag am Ort, fortlaufend gezählt – nur zum Vergleichen gedacht. */
export function localDay(
	pet: Born,
	minute: number,
	utcOffsetMinutes: number,
): number {
	return Math.floor(localMinutes(pet, minute, utcOffsetMinutes) / DAY);
}

/** Die Uhrzeit am Ort in der Minute, in der der Zustand steht (wie `minuteOfDay`). */
export const timeOf = (state: Moment, pet: Born): number =>
	minuteOfDay(pet, state.minute, state.utcOffsetMinutes);

/** Der Kalendertag am Ort in der Minute, in der der Zustand steht (wie `localDay`). */
export const dayOf = (state: Moment, pet: Born): number =>
	localDay(pet, state.minute, state.utcOffsetMinutes);

/**
 * Liegt eine Uhrzeit in der Spanne von `from` (einschließlich) bis `to`
 * (ausschließlich)? Die Spanne darf über Mitternacht gehen.
 */
export const inSpan = (time: number, from: number, to: number): boolean =>
	from <= to ? time >= from && time < to : time >= from || time < to;

// ── Einmal oder ein paarmal je Kalendertag ───────────────────────────────────

/**
 * Ist `day` noch der zuletzt gezählte Tag `last`? Springt der Tag durch eine
 * Zeitumstellung zurück, gilt er als derselbe: Er zählt nicht noch einmal.
 */
export const sameDay = (
	day: number,
	last: number | null | undefined,
): boolean => last !== null && last !== undefined && day <= last;

/** Wie oft an diesem Tag schon gezählt wurde. */
export const countOn = (
	day: number,
	last: DayCount | null | undefined,
): number => (last && sameDay(day, last.day) ? last.count : 0);

/** Zählt an diesem Tag eins weiter; ein neuer Tag beginnt bei eins. */
export const countedOn = (
	day: number,
	last: DayCount | null | undefined,
): DayCount => ({
	day: last && sameDay(day, last.day) ? last.day : day,
	count: countOn(day, last) + 1,
});
