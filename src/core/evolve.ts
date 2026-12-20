/**
 * Entwicklung: Stufenwechsel, Wahl der Form und Reifungen – alles nach dem
 * Katalog in `forms.ts`, nichts davon fest verdrahtet. Reine Funktionen.
 *
 * So wird beim Eintritt in eine Stufe die Form gewählt:
 * 1. Geheimformen in der Reihenfolge des Katalogs: Die erste, deren Bedingungen alle
 *    erfüllt sind, gewinnt.
 * 2. Sonst die Form mit der stärksten Neigung – wenn sie die Schwellen der Stufe
 *    erreicht. Hat die Stufe keine Schwellen, zählt allein der Vergleich. Bei
 *    Gleichstand gewinnt der frühere Eintrag.
 * 3. Sticht keine heraus, entscheidet die Erziehung: die Form der Erziehung mit der
 *    stärksten Neigung (brav, frech), wenn sie stark genug ist.
 * 4. Sonst der Ersatz der Stufe.
 *
 * Annahme, nicht entschieden: Eine fällige Entwicklung wartet, bis Mochipo wach ist. Beim
 * Stufenwechsel bleibt der Anteil am Normalgewicht, und die Blöcke der Pflegefehler für
 * Hunger, Laune und Schmutz beginnen neu. Das angeborene Temperament zählt für die
 * gewöhnlichen Formen, nicht für die Geheimformen und Reifungen – mit einer Ausnahme:
 * Die Erziehung zu Beginn ist angeboren und zählt überall mit, sie ist ein sichtbarer
 * Wert.
 */
import { BALANCE, type Balance } from "./balance";
import {
	CATALOG,
	fallbackForm,
	formsOf,
	PREFERENCE_IDS,
	stageOf,
} from "./forms";
import { stageIsOver } from "./lifespan";
import { keepsakeOf } from "./likes";
import { isSleepTime } from "./sleep";
import { affectionDays, careMistakes, strokesIn } from "./state";
import { learnedTraitsOf, traitsOf } from "./traits";
import type {
	Affinity,
	Born,
	Catalog,
	Condition,
	FormDef,
	PetState,
	StageId,
	Traits,
} from "./types";
import { rescaled } from "./weight";

/** Spielraum für Rundung: 0,9 − 0,8 ist im Rechner knapp weniger als 0,1. */
const EPSILON = 1e-9;

/** Ist eine Bedingung erfüllt? Unbekannte Arten und Züge gelten als nicht erfüllt. */
export function holds(
	condition: Condition,
	state: PetState,
	traits: Traits,
): boolean {
	switch (condition.kind) {
		case "trait-at-least":
			return (traits[condition.trait] ?? Number.NaN) >= condition.value;
		case "discipline-at-least":
			return state.discipline >= condition.value;
		case "varied-at-least":
			return (
				PREFERENCE_IDS.filter((id) => (traits[id] ?? 0) >= condition.value)
					.length >= condition.count
			);
		case "care-mistakes-at-most":
			return careMistakes(state, condition.stages) <= condition.value;
		case "affection-days-at-least":
			return affectionDays(state, condition.stages) >= condition.value;
		case "strokes-at-least":
			return strokesIn(state, condition.stages) >= condition.value;
		default:
			return false;
	}
}

/** Wie stark die Charakterzüge für eine Form sprechen, von 0 bis zum größten Gewicht. */
export function affinityOf(affinity: Affinity, traits: Traits): number {
	const weighted = affinity.traits.map(
		({ trait, weight }) => weight * (traits[trait] ?? 0),
	);
	if (weighted.length === 0) return 0;
	if (affinity.combine === "strongest") return Math.max(...weighted);
	const weights = affinity.traits.reduce((sum, { weight }) => sum + weight, 0);
	return weights > 0
		? weighted.reduce((sum, value) => sum + value, 0) / weights
		: 0;
}

/** Wählt die Form für den Eintritt in eine Stufe. */
export function chooseForm(
	stage: StageId,
	state: PetState,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): FormDef {
	const stageDef = stageOf(stage, catalog);
	const candidates = formsOf(stageDef.id, catalog);
	const traits = traitsOf(state, catalog, balance);
	// Geheimformen muss man sich verdienen: Für sie zählt nur das Erworbene.
	const learned = learnedTraitsOf(state, catalog, balance);

	const secret = candidates.find((form) =>
		form.requires?.every((condition) => holds(condition, state, learned)),
	);
	if (secret) return secret;

	// Nach Neigung ordnen; bei Gleichstand bleibt die Reihenfolge des Katalogs.
	const rank = (forms: readonly FormDef[]) =>
		forms
			.flatMap((form) =>
				form.affinity && !form.requires
					? [{ form, score: affinityOf(form.affinity, traits) }]
					: [],
			)
			.sort((a, b) => b.score - a.score);
	const ranked = rank(candidates.filter((form) => !form.upbringing));
	const [best, second] = ranked;
	const { choice } = stageDef;
	if (best && !choice) return best.form;
	const standsOut =
		best !== undefined &&
		choice !== undefined &&
		best.score + EPSILON >= choice.minScore &&
		best.score - (second?.score ?? 0) + EPSILON >= choice.minLead;
	if (standsOut) return best.form;
	// Sticht keine Vorliebe heraus, entscheidet die Erziehung; sonst der Ersatz
	const [raised] = rank(candidates.filter((form) => form.upbringing));
	if (raised && raised.score + EPSILON >= balance.formChoice.upbringingMin)
		return raised.form;
	return fallbackForm(stageDef.id, catalog);
}

/** Wechselt in die nächste Stufe und wählt dabei, wenn die Stufe es verlangt, die Form. */
export function enterNextStage(
	state: PetState,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): PetState {
	const from = stageOf(state.stage, catalog);
	if (from.next === null) return state;
	const to = stageOf(from.next, catalog);
	// Ein Andenken an die Stufe, die zu Ende geht: ihre stärkste Vorliebe
	const keepsake = keepsakeOf(state, balance);
	return {
		...state,
		keepsakes: keepsake ? [...state.keepsakes, keepsake] : state.keepsakes,
		stage: to.id,
		form: to.keepsForm
			? state.form
			: chooseForm(to.id, state, catalog, balance).id,
		stageEnteredAt: state.livedMinutes,
		stageCredit: 0,
		// Die Blöcke der Pflegefehler beginnen neu: Was das schnelle Baby angesammelt
		// hat, soll nicht dem Kind als Fehler zufallen. Die Zähler selbst laufen
		// weiter – an ihnen hängt, wann Mochipo vor Hunger kritisch wird.
		timers: {
			...state.timers,
			hungryBlockFrom: state.timers.hungryMinutes,
			sadBlockFrom: state.timers.sadMinutes,
			dirtyBlockFrom: state.timers.dirtyMinutes,
		},
		// Der Anteil am Normalgewicht bleibt
		weight: rescaled(state, to.id, catalog, balance),
	};
}

/**
 * Entwicklung im Minutentakt: Reifungen (etwa die Reifeform) werden genau in ihrer
 * Minute geprüft; ist die Zeit der Stufe um und Mochipo wach, wechselt es die Stufe.
 */
export function grow(
	state: PetState,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): PetState {
	let current = state;
	const inStage = state.livedMinutes - state.stageEnteredAt;
	const due = catalog.growths.filter(
		(growth) =>
			growth.stage === state.stage &&
			growth.afterMinutes === inStage &&
			!state.growths.includes(growth.id),
	);
	if (due.length > 0) {
		const traits = learnedTraitsOf(state, catalog, balance);
		const reached = due
			.filter((growth) =>
				growth.requires.every((condition) => holds(condition, state, traits)),
			)
			.map((growth) => growth.id);
		if (reached.length > 0)
			current = { ...current, growths: [...current.growths, ...reached] };
	}

	const stage = stageOf(current.stage, catalog);
	if (stage.next !== null && !current.asleep && stageIsOver(stage, current))
		current = enterNextStage(current, catalog, balance);
	return current;
}

/**
 * Entwicklung samt Schlaf: Eine neue Stufe kann eine andere Schlafzeit haben – etwa
 * das Baby, das nachts schlüpft. Es schläft dann sofort, und zwar im Dunkeln.
 */
export function develop(
	state: PetState,
	pet: Born,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): PetState {
	const grown = grow(state, catalog, balance);
	const sleepsNow =
		grown.stage !== state.stage &&
		!grown.asleep &&
		isSleepTime(grown, pet, grown.minute, catalog);
	return sleepsNow
		? {
				...grown,
				asleep: true,
				lightOn: false,
				timers: { ...grown.timers, lightOnAsleepMinutes: 0 },
			}
		: grown;
}
