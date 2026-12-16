/**
 * Ereignisse (M1.10): was beim Nachrechnen geschah. Reine Funktionen.
 *
 * Jedes Ereignis kommt einmal, in der Minute, in der es eintritt – nicht in jeder Minute,
 * in der es gilt. Gefunden wird es durch den Vergleich zweier Zustände: vor und nach
 * einer Minute Takt oder einem Log-Eintrag. Der Kern liefert alles ungefiltert; was die
 * Szene davon zeigt und wie, entscheidet sie selbst (M2.8, mit Philipp am 2026-12-16
 * abgestimmt: „Während du weg warst“ soll keine Liste der Versäumnisse werden).
 *
 * Die besonderen Momente – Schlüpfen, Stufenwechsel, Reifung, Abschied – stehen als
 * eigene Ereignisse in der Liste, damit die Szene sie beim nächsten Besuch spielen kann.
 */
import type { Refusal } from "./actions";
import { CATALOG } from "./forms";
import type {
	CareMistakeKind,
	Catalog,
	DeathCause,
	FormId,
	GrowthId,
	LogEntry,
	PetState,
	StageId,
} from "./types";

const MISTAKES: readonly CareMistakeKind[] = [
	"hunger",
	"mood",
	"poop",
	"light",
];

/** Alle Ereignisse tragen die Uhr-Minute, in der sie eintraten. */
export type SimulationEvent = { readonly minute: number } & (
	| {
			/** Ein Log-Eintrag wurde abgelehnt. */
			readonly kind: "refused";
			/** Stelle des Eintrags im Log. */
			readonly entry: number;
			readonly action: LogEntry["kind"];
			readonly reason: Refusal;
	  }
	/** Mochipo ist geschlüpft. */
	| { readonly kind: "hatched"; readonly stage: StageId; readonly form: FormId }
	/** Neue Stufe nach dem Schlüpfen, mit der gewählten Form. */
	| { readonly kind: "evolved"; readonly stage: StageId; readonly form: FormId }
	/** Eine Reifung ist erreicht, etwa die Reifeform. */
	| { readonly kind: "matured"; readonly growth: GrowthId }
	/** Abschied. */
	| { readonly kind: "died"; readonly cause: DeathCause }
	/** Neue Häufchen sind da. */
	| { readonly kind: "pooped"; readonly count: number }
	/** Sattheit oder Laune ist auf 0 gefallen. */
	| { readonly kind: "hungry" | "sad" }
	/** Krank geworden, kritisch geworden, wieder gesund. */
	| { readonly kind: "sick" | "critical" | "recovered" }
	| { readonly kind: "fell-asleep" | "woke-up" }
	/** Mochipo quengelt ohne Grund. */
	| { readonly kind: "whining" }
	/** Ein Pflegefehler wurde gezählt. */
	| { readonly kind: "care-mistake"; readonly mistake: CareMistakeKind }
	/** Die Pause hat ihre Höchstdauer erreicht und endete von selbst. */
	| { readonly kind: "vacation-over" }
);

/** Wurde in diesem Schritt ein Pflegefehler dieser Art gezählt? */
function mistakeCounted(
	before: PetState,
	after: PetState,
	kind: CareMistakeKind,
): boolean {
	const was = before.mistakeDays[kind];
	const is = after.mistakeDays[kind];
	return is !== undefined && (was?.day !== is.day || was.count !== is.count);
}

/**
 * Was zwischen zwei Zuständen geschah. `byTime`: Der Schritt war eine Minute Takt, kein
 * Log-Eintrag – nur dann endet eine Pause „von selbst“.
 */
export function eventsBetween(
	before: PetState,
	after: PetState,
	byTime: boolean,
	catalog: Catalog = CATALOG,
): SimulationEvent[] {
	if (before === after) return [];
	const minute = after.minute;
	if (!before.death && after.death)
		return [{ minute, kind: "died", cause: after.death.cause }];
	if (after.death) return [];

	const events: SimulationEvent[] = [];
	const add = (event: SimulationEvent) => events.push(event);

	if (byTime && before.vacation && !after.vacation)
		add({ minute, kind: "vacation-over" });

	if (after.stage !== before.stage)
		add({
			minute,
			kind: before.stage === catalog.start ? "hatched" : "evolved",
			stage: after.stage,
			form: after.form,
		});
	for (const growth of after.growths)
		if (!before.growths.includes(growth))
			add({ minute, kind: "matured", growth });

	if (after.poops > before.poops)
		add({ minute, kind: "pooped", count: after.poops - before.poops });
	if (after.fullness === 0 && before.fullness > 0)
		add({ minute, kind: "hungry" });
	if (after.mood === 0 && before.mood > 0) add({ minute, kind: "sad" });

	if (after.illness && !before.illness) add({ minute, kind: "sick" });
	if (after.health === "critical" && before.health !== "critical")
		add({ minute, kind: "critical" });
	if (after.health === "healthy" && before.health !== "healthy")
		add({ minute, kind: "recovered" });

	for (const mistake of MISTAKES)
		if (mistakeCounted(before, after, mistake))
			add({ minute, kind: "care-mistake", mistake });

	if (after.whining && !before.whining) add({ minute, kind: "whining" });
	if (after.asleep && !before.asleep) add({ minute, kind: "fell-asleep" });
	if (!after.asleep && before.asleep) add({ minute, kind: "woke-up" });
	return events;
}
