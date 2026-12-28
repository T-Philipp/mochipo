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
 *    Ist die Erziehung deutlich, treten ihre Formen (brav, frech) mit eigenem Gewicht an.
 *    Sticht so nichts heraus, zählt der Vergleich ohne das Angeborene.
 * 3. Sticht auch dann nichts heraus, entscheidet eine deutliche Erziehung.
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
import { keepsakeOf, shareOf } from "./likes";
import { isSleepTime } from "./sleep";
import { affectionDays, careMistakes, strokesIn } from "./state";
import { giftOf } from "./temperament";
import { learnedTraitsOf, traitsOf } from "./traits";
import type {
	Affinity,
	Born,
	Catalog,
	Condition,
	FormDef,
	PetState,
	PreferenceId,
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
	balance: Balance = BALANCE,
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
		case "share-at-least":
			return shareOf(state, balance)[condition.preference] >= condition.value;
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
		form.requires?.every((condition) =>
			holds(condition, state, learned, balance),
		),
	);
	if (secret) return secret;

	const { choice } = stageDef;
	const { upbringingWeight, upbringingMin } = balance.formChoice;
	/** Nach Neigung geordnet; bei Gleichstand bleibt die Reihenfolge des Katalogs. */
	const rank = (by: Traits) =>
		candidates
			.flatMap((form) => {
				if (!form.affinity || form.requires) return [];
				const score = affinityOf(form.affinity, by);
				if (!form.upbringing) return [{ form, score }];
				// Erst eine deutliche Erziehung tritt gegen die Vorlieben an
				return score + EPSILON >= upbringingMin
					? [{ form, score: score * upbringingWeight }]
					: [];
			})
			.sort((a, b) => b.score - a.score);
	/** Die Form, die heraussticht. */
	const standout = (by: Traits): FormDef | undefined => {
		const [best, second] = rank(by);
		return best &&
			choice &&
			best.score + EPSILON >= choice.minScore &&
			best.score - (second?.score ?? 0) + EPSILON >= choice.minLead
			? best.form
			: undefined;
	};
	const [best] = rank(traits);
	if (best && !choice) return best.form;
	return (
		standout(traits) ??
		// Begabung und Spielen gleichauf: Dann zählt, was man mit Mochipo getan hat
		standout(learned) ??
		// Sticht keine Vorliebe heraus, entscheidet eine deutliche Erziehung; sonst der Ersatz
		rank(learned).find(({ form }) => form.upbringing)?.form ??
		fallbackForm(stageDef.id, catalog)
	);
}

/**
 * Die Begabung, wenn sie der Grund für diese Form ist: Die Form lebt von ihr, und gespielt
 * wurde etwas anderes oder kaum etwas davon.
 */
function giftBehind(
	form: FormDef,
	stage: StageId,
	state: PetState,
	catalog: Catalog,
	balance: Balance,
): PreferenceId | null {
	const gift = giftOf(state, balance);
	const { affinity } = form;
	if (!gift || !affinity || form.requires) return null;
	const traits = traitsOf(state, catalog, balance);
	const own = affinity.traits.find(({ trait }) => trait === gift);
	const carries =
		own !== undefined &&
		affinity.traits.every(
			({ trait, weight }) =>
				weight * (traits[trait] ?? 0) <= own.weight * traits[gift],
		);
	if (!carries) return null;
	const learned = learnedTraitsOf(state, catalog, balance);
	if (learned[gift] < balance.formChoice.minScore) return gift;
	// Auch am liebsten gespielt: Dann war es das Spielen
	if (PREFERENCE_IDS.every((id) => learned[id] <= learned[gift])) return null;
	const without = { ...state, temperament: {} };
	return chooseForm(stage, without, catalog, balance).id === form.id
		? null
		: gift;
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
	const chosen = to.keepsForm
		? null
		: chooseForm(to.id, state, catalog, balance);
	return {
		...state,
		keepsakes: keepsake ? [...state.keepsakes, keepsake] : state.keepsakes,
		stage: to.id,
		form: chosen ? chosen.id : state.form,
		formGift: chosen
			? giftBehind(chosen, to.id, state, catalog, balance)
			: state.formGift,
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
				growth.requires.every((condition) =>
					holds(condition, state, traits, balance),
				),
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
