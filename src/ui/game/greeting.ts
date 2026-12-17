/**
 * Begrüßung beim Öffnen (M2.8, Philipp 2026-12-17, R1 b): Statt einer Karte „Während du
 * weg warst …“ freut sich Mochipo in der Szene, dass du da bist – je länger die Pause,
 * desto größer. Dazu eine kleine Zeile, die nur Schönes sagt. Reine Funktionen.
 *
 * Gemessen wird ab „zuletzt hingesehen“ (`Pet.seen`), in Uhr-Minuten des Tiers.
 */
import { BALANCE } from "../../core/balance";
import type { SimulationEvent } from "../../core/events";
import { clockMinute } from "../../core/simulate";
import type { Pet, PetState } from "../../core/types";
import type { GreetSize } from "../../scene/expression";

/**
 * Ab so vielen Minuten Pause begrüßt Mochipo dich, und ab wann größer (Platzhalter):
 * ab 30 Minuten, ab sechs Stunden, ab einem Tag.
 */
export const GREET_AFTER: Readonly<Record<GreetSize, number>> = {
	small: BALANCE.greeting.smallMinutes,
	big: BALANCE.greeting.bigMinutes,
	huge: BALANCE.greeting.hugeMinutes,
};

/** Größe der Begrüßung nach einer Pause von `minutes`; zu kurz: keine. */
export function greetSize(minutes: number): GreetSize | undefined {
	if (minutes >= GREET_AFTER.huge) return "huge";
	if (minutes >= GREET_AFTER.big) return "big";
	if (minutes >= GREET_AFTER.small) return "small";
	return undefined;
}

/** Was die kleine Zeile sagt. Nur Schönes, keine Versäumnisse (R1 b). */
export type AwayLine =
	/** Hat in der Pause geschlafen, zusammen so viele Stunden. */
	| { readonly kind: "slept"; readonly hours: number }
	/** Ist in der Pause eingeschlafen und schläft noch. */
	| { readonly kind: "sleeping"; readonly hours: number };

/** Ereignisse, aus denen die Zeile entsteht: Schlafen, Aufwachen und das Ende einer Pause. */
export type AwayEvent = Extract<
	SimulationEvent,
	{ kind: "fell-asleep" | "woke-up" | "vacation-over" }
>;

export const isAwayEvent = (event: SimulationEvent): event is AwayEvent =>
	event.kind === "fell-asleep" ||
	event.kind === "woke-up" ||
	event.kind === "vacation-over";

/**
 * Die Zeile zur Pause von Minute `from` bis `to`. `asleepAtFrom`: Mochipo schlief beim
 * Weggehen, dann zählt sein Schlaf ab `from`. Fehlt der Beginn eines Schlafs sonst (ein
 * Aufwachen ohne Einschlafen davor), zählt er nicht. „Schläft seit“ nur, wenn Mochipo in
 * der Pause eingeschlafen ist. Lag ein Urlaub in der Pause, sagt die Zeile nichts: Dort
 * ruhte die Zeit. Weniger als eine Stunde ist keine Zeile wert.
 */
export function awayLine(
	events: readonly AwayEvent[],
	from: number,
	to: number,
	asleepAtFrom: boolean,
	asleepNow: boolean,
): AwayLine | undefined {
	const inside = events
		.filter((event) => event.minute > from && event.minute <= to)
		.sort((a, b) => a.minute - b.minute);
	if (inside.some((event) => event.kind === "vacation-over")) return undefined;
	let since: number | undefined = asleepAtFrom ? from : undefined;
	let fellAsleep = false;
	let total = 0;
	for (const event of inside) {
		if (event.kind === "fell-asleep") {
			since = event.minute;
			fellAsleep = true;
		} else if (since !== undefined) {
			total += event.minute - since;
			since = undefined;
		}
	}
	if (asleepNow) {
		if (since === undefined || !fellAsleep) return undefined;
		const hours = Math.floor((to - since) / 60);
		return hours >= 1 ? { kind: "sleeping", hours } : undefined;
	}
	const hours = Math.round(total / 60);
	return hours >= 1 ? { kind: "slept", hours } : undefined;
}

/** Eine geplante Begrüßung: wie groß und was die Zeile sagt. */
export interface GreetingPlan {
	readonly size: GreetSize;
	readonly line: AwayLine | undefined;
}

/**
 * Plant die Begrüßung beim Hinsehen. Keine, wenn nie weggesehen wurde (frisches Ei,
 * Tier von vor M2.8), als Ei, nach dem Abschied, wenn ein Moment ansteht (R4) oder die
 * Pause zu kurz war. Im Urlaub keine Zeile.
 */
export function planGreeting(
	state: PetState,
	pet: Pick<Pet, "createdAt" | "seen">,
	events: readonly AwayEvent[],
	momentPending: boolean,
): GreetingPlan | undefined {
	const seen = pet.seen;
	if (!seen || state.death || state.form === "egg" || momentPending)
		return undefined;
	const from = clockMinute(pet, seen.at);
	const size = greetSize(state.minute - from);
	if (!size) return undefined;
	return {
		size,
		line: state.vacation
			? undefined
			: awayLine(events, from, state.minute, seen.asleep, state.asleep),
	};
}
