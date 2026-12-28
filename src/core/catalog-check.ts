/**
 * Prüfung des Katalogs: findet Widersprüche in den Daten aus `forms.ts`. So fällt ein
 * fehlerhafter Eintrag im Test auf und nicht erst im Spiel. Reine Funktionen.
 */
import { DAY } from "./balance";
import {
	CATALOG,
	findStage,
	formsOf,
	PREFERENCE_IDS,
	TRAIT_IDS,
} from "./forms";
import type {
	Catalog,
	Condition,
	PreferenceId,
	SleepWindow,
	StageId,
} from "./types";

const ID_PATTERN = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

const duplicates = (ids: readonly string[]) =>
	[...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))].sort();

const validWindow = (span: SleepWindow) =>
	[span.from, span.to].every(
		(minute) => Number.isInteger(minute) && minute >= 0 && minute < DAY,
	) && span.from !== span.to;

const knowsStage = (catalog: Catalog, id: StageId) =>
	catalog.stages.some((stage) => stage.id === id);

/** IDs: stabile Schreibweise, keine doppelt. */
function idProblems(catalog: Catalog): string[] {
	const problems: string[] = [];
	const stageIds = catalog.stages.map((stage) => stage.id);
	const formIds = catalog.forms.map((form) => form.id);
	const growthIds = catalog.growths.map((growth) => growth.id);
	for (const id of [...stageIds, ...formIds, ...growthIds])
		if (!ID_PATTERN.test(id))
			problems.push(`ID „${id}“: nur Kleinbuchstaben, Ziffern und Bindestrich`);
	for (const id of duplicates(stageIds))
		problems.push(`Stufe „${id}“ kommt doppelt vor`);
	for (const id of duplicates(formIds))
		problems.push(`Form „${id}“ kommt doppelt vor`);
	for (const id of duplicates(growthIds))
		problems.push(`Reifung „${id}“ kommt doppelt vor`);
	return problems;
}

/** Start-Stufe und Ersatz-Stufe gibt es, und die Ersatz-Stufe hat eigene Formen. */
function anchorProblems(catalog: Catalog): string[] {
	const problems: string[] = [];
	if (!knowsStage(catalog, catalog.start))
		problems.push(`Start-Stufe „${catalog.start}“ fehlt`);
	if (!knowsStage(catalog, catalog.fallbackStage))
		problems.push(`Ersatz-Stufe „${catalog.fallbackStage}“ fehlt`);
	if (findStage(catalog.fallbackStage, catalog)?.keepsForm)
		problems.push(
			`Ersatz-Stufe „${catalog.fallbackStage}“ braucht eigene Formen`,
		);
	return problems;
}

/** Bedingungen einer Geheimform oder Reifung: mit Zahl, bekannten Zügen und Stufen. */
function conditionProblems(
	catalog: Catalog,
	owner: string,
	conditions: readonly Condition[],
): string[] {
	const problems: string[] = [];
	for (const condition of conditions) {
		if (!Number.isFinite(condition.value))
			problems.push(`${owner}: Bedingung ohne Zahl`);
		if (
			condition.kind === "varied-at-least" &&
			!(Number.isInteger(condition.count) && condition.count > 0)
		)
			problems.push(`${owner}: Vielseitig braucht eine Anzahl größer als 0`);
		if (
			condition.kind === "trait-at-least" &&
			!TRAIT_IDS.includes(condition.trait)
		)
			problems.push(`${owner}: Zug „${condition.trait}“ ist unbekannt`);
		if (
			condition.kind === "share-at-least" &&
			!PREFERENCE_IDS.includes(condition.preference)
		)
			problems.push(
				`${owner}: Vorliebe „${condition.preference}“ ist unbekannt`,
			);
		if (
			condition.kind === "care-mistakes-at-most" ||
			condition.kind === "affection-days-at-least" ||
			condition.kind === "strokes-at-least"
		) {
			if (condition.stages.length === 0)
				problems.push(`${owner}: Bedingung ohne Stufe`);
			for (const stage of condition.stages)
				if (!knowsStage(catalog, stage))
					problems.push(`${owner}: Stufe „${stage}“ ist unbekannt`);
		}
	}
	return problems;
}

/** Jede Stufe für sich: Zahlen, Schlafzeit, Hilfe, Ersatz. */
function stageProblems(catalog: Catalog): string[] {
	const problems: string[] = [];
	for (const stage of catalog.stages) {
		const name = `Stufe „${stage.id}“`;
		const forms = formsOf(stage.id, catalog);
		if (stage.next !== null && !knowsStage(catalog, stage.next))
			problems.push(`${name}: nächste Stufe „${stage.next}“ fehlt`);
		if (stage.sleep && !validWindow(stage.sleep))
			problems.push(`${name}: Schlafzeit ist ungültig`);
		if (stage.duration.kind === "fixed" && !(stage.duration.minutes > 0))
			problems.push(`${name}: Dauer muss größer als 0 sein`);
		if (stage.duration.kind !== "fixed" && stage.duration.kind !== "by-care")
			problems.push(`${name}: Art der Dauer ist unbekannt`);
		for (const minutes of Object.values(stage.help ?? {}))
			if (!(Number.isInteger(minutes) && minutes > 0))
				problems.push(`${name}: Hilfe muss ganze Minuten sparen, mehr als 0`);
		if (stage.help && stage.next === null)
			problems.push(`${name}: Die letzte Stufe lässt sich nicht verkürzen`);
		if (stage.duration.kind === "by-care") {
			const { duration } = stage;
			const sane =
				duration.daysPerMistake >= 0 &&
				duration.maxPenaltyDays >= 0 &&
				duration.maxBonusDays >= 0 &&
				duration.affectionDaysPerBonusDay > 0 &&
				duration.baseDays - duration.maxPenaltyDays > 0;
			if (!sane) problems.push(`${name}: Dauer nach Pflege ist ungültig`);
		}
		if (!(stage.normalWeight > 0))
			problems.push(`${name}: Normalgewicht muss größer als 0 sein`);
		if (
			stage.choice &&
			!(stage.choice.minScore >= 0 && stage.choice.minLead >= 0)
		)
			problems.push(`${name}: Schwellen der Formwahl sind ungültig`);
		for (const [what, value] of [
			["Abbau der Sattheit", stage.fullnessEveryMinutes],
			["Abbau der Laune", stage.moodEveryMinutes],
			["Verdauung", stage.poopAfterMinutes],
		] as const)
			if (value !== null && !(value > 0))
				problems.push(`${name}: ${what} muss größer als 0 sein`);

		if (stage.keepsForm) {
			if (forms.length > 0)
				problems.push(`${name} behält die Form und darf keine eigenen haben`);
			if (stage.id === catalog.start)
				problems.push(`${name}: Die Start-Stufe braucht eine eigene Form`);
			continue;
		}
		const fallbacks = forms.filter((form) => form.fallback);
		if (fallbacks.length !== 1)
			problems.push(
				`${name} braucht genau einen Ersatz, hat ${fallbacks.length}`,
			);
	}
	return problems;
}

/** Die Kette ab der Start-Stufe erreicht jede Stufe und endet. */
function chainProblems(catalog: Catalog): string[] {
	const problems: string[] = [];
	const visited = new Set<StageId>();
	let current: StageId | null = catalog.start;
	while (current !== null && knowsStage(catalog, current)) {
		if (visited.has(current)) {
			problems.push(`Die Stufen laufen ab „${current}“ im Kreis`);
			break;
		}
		visited.add(current);
		current = findStage(current, catalog)?.next ?? null;
	}
	for (const { id } of catalog.stages)
		if (!visited.has(id))
			problems.push(`Stufe „${id}“ ist vom Start aus nicht erreichbar`);
	return problems;
}

/** Jede Form für sich: wählbar auf genau einem Weg, mit gültiger Neigung. */
function formProblems(catalog: Catalog): string[] {
	const problems: string[] = [];
	for (const form of catalog.forms) {
		const name = `Form „${form.id}“`;
		if (!knowsStage(catalog, form.stage))
			problems.push(`${name}: Stufe „${form.stage}“ fehlt`);
		if (form.fallback && form.requires)
			problems.push(`${name}: Der Ersatz darf keine Bedingungen haben`);
		if (form.requires && form.affinity)
			problems.push(`${name}: entweder Bedingungen oder Neigung`);
		if (!form.requires && !form.affinity && !form.fallback)
			problems.push(`${name} kann nie gewählt werden`);
		if (form.upbringing && (!form.affinity || form.requires || form.fallback))
			problems.push(
				`${name}: Eine Form der Erziehung braucht eine Neigung, nur sie`,
			);
		if (form.requires?.length === 0)
			problems.push(`${name}: Bedingungen sind leer`);
		if (form.sleep && !validWindow(form.sleep))
			problems.push(`${name}: Schlafzeit ist ungültig`);
		if (form.requires)
			problems.push(...conditionProblems(catalog, name, form.requires));
		if (form.affinity) {
			if (form.affinity.traits.length === 0)
				problems.push(`${name}: Neigung ohne Zug`);
			if (
				form.affinity.combine !== "together" &&
				form.affinity.combine !== "strongest"
			)
				problems.push(`${name}: Art der Neigung ist unbekannt`);
			for (const { trait, weight } of form.affinity.traits) {
				if (!TRAIT_IDS.includes(trait))
					problems.push(`${name}: Zug „${trait}“ ist unbekannt`);
				if (!(weight > 0))
					problems.push(`${name}: Gewicht muss größer als 0 sein`);
			}
		}
	}
	return problems;
}

function growthProblems(catalog: Catalog): string[] {
	const problems: string[] = [];
	for (const growth of catalog.growths) {
		const name = `Reifung „${growth.id}“`;
		if (!knowsStage(catalog, growth.stage))
			problems.push(`${name}: Stufe „${growth.stage}“ fehlt`);
		if (!(growth.afterMinutes > 0))
			problems.push(`${name}: Zeitpunkt muss größer als 0 sein`);
		problems.push(...conditionProblems(catalog, name, growth.requires));
	}
	return problems;
}

/**
 * Beschäftigungen: bekannte Vorlieben, je Art genau eine allgemeine, und jede Vorliebe
 * führt zu mindestens einer Form.
 */
function activityProblems(catalog: Catalog): string[] {
	const problems: string[] = [];
	for (const id of duplicates(
		catalog.activities.map((activity) => `${activity.kind}/${activity.id}`),
	))
		problems.push(`Beschäftigung „${id}“ kommt doppelt vor`);
	for (const activity of catalog.activities) {
		const name = `Beschäftigung „${activity.id}“`;
		for (const [preference, weight] of Object.entries(activity.feeds)) {
			if (!PREFERENCE_IDS.includes(preference as PreferenceId))
				problems.push(`${name}: Vorliebe „${preference}“ ist unbekannt`);
			if (!(weight > 0))
				problems.push(`${name}: Gewicht muss größer als 0 sein`);
		}
		if (activity.from !== undefined && !knowsStage(catalog, activity.from))
			problems.push(`${name}: Stufe „${activity.from}“ fehlt`);
	}
	const kinds = new Set(catalog.activities.map((activity) => activity.kind));
	for (const kind of kinds) {
		const generic = catalog.activities.filter(
			(activity) => activity.kind === kind && activity.generic,
		);
		if (generic.length !== 1)
			problems.push(
				`Art „${kind}“ braucht genau eine allgemeine Beschäftigung, hat ${generic.length}`,
			);
	}
	const leading = new Set(
		catalog.forms.flatMap((form) => [
			...(form.affinity?.traits.map(({ trait }) => trait) ?? []),
			...(form.requires ?? []).flatMap((condition) =>
				condition.kind === "trait-at-least" ? [condition.trait] : [],
			),
		]),
	);
	for (const preference of PREFERENCE_IDS) {
		if (!leading.has(preference))
			problems.push(`Vorliebe „${preference}“ führt zu keiner Form`);
		if (
			!catalog.activities.some(
				(activity) => (activity.feeds[preference] ?? 0) > 0,
			)
		)
			problems.push(`Auf die Vorliebe „${preference}“ zahlt nichts ein`);
	}
	return problems;
}

/**
 * Prüft einen Katalog auf Widersprüche und gibt sie als Liste zurück; leer heißt:
 * in Ordnung.
 */
export function checkCatalog(catalog: Catalog = CATALOG): string[] {
	return [
		...idProblems(catalog),
		...anchorProblems(catalog),
		...stageProblems(catalog),
		...chainProblems(catalog),
		...formProblems(catalog),
		...growthProblems(catalog),
		...activityProblems(catalog),
	];
}
