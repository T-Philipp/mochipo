/**
 * Der Entwicklungsbaum als Daten (M1.1): Stufen, Formen und Reifungen.
 *
 * Ein Graph, keine if-Kaskade. Die Stufen bilden eine Kette über `next`. Jede Form
 * gehört zu der Stufe, bei deren Eintritt sie zur Wahl steht; von jeder Form führt
 * ein Übergang zu jeder Form der nächsten Stufe (`successors`). Es gibt keine Pfade,
 * die etwas verbauen. Eine weitere Form oder Stufe ist ein neuer Eintrag hier – kein
 * Code verlässt sich auf eine feste Zahl von Stufen.
 *
 * So wird beim Eintritt in eine Stufe gewählt (umgesetzt in M1.8):
 * 1. Geheimformen (`requires`) in der Reihenfolge des Katalogs: Die erste, deren
 *    Bedingungen alle erfüllt sind, gewinnt.
 * 2. Sonst die Form mit der stärksten Neigung (`affinity`) – wenn sie die Schwellen
 *    der Stufe (`choice`) erreicht. Bei Gleichstand gewinnt der frühere Eintrag.
 * 3. Sonst der Ersatz der Stufe (`fallback`).
 *
 * Die Zahlen stehen in `balance.ts`. Wie die Figuren aussehen, weiß der Kern nicht.
 */
import { BALANCE, type Balance, DAY } from "./balance";
import type {
	ActivityDef,
	Affinity,
	CareKind,
	Catalog,
	Condition,
	FormDef,
	FormId,
	PreferenceId,
	SleepWindow,
	StageDef,
	StageId,
	TraitId,
} from "./types";

/**
 * Baut den Katalog aus einem Satz Zahlen. So können Tests und Werkzeuge (etwa der
 * Lebenslauf-Simulator) mit eigenen Zahlen rechnen, ohne dass hier etwas doppelt steht.
 */
export function catalogFrom(balance: Balance): Catalog {
	const { stages, formChoice, secrets, bloom, sleepByForm, likes } = balance;

	const choice = { minScore: formChoice.minScore, minLead: formChoice.minLead };

	const strongest = (...traits: Affinity["traits"]): Affinity => ({
		combine: "strongest",
		traits,
	});
	const together = (...traits: Affinity["traits"]): Affinity => ({
		combine: "together",
		traits,
	});
	/** Was man mit Mochipo tut, zählt voll. */
	const full = (trait: TraitId) => ({
		trait,
		weight: formChoice.activityWeight,
	});
	/** Brav und frech zählen schwächer. */
	const mild = (trait: TraitId) => ({
		trait,
		weight: formChoice.disciplineWeight,
	});

	return {
		start: "egg",
		fallbackStage: "adult",

		stages: [
			{ id: "egg", next: "baby", keepsForm: false, ...stages.egg },
			{ id: "baby", next: "child", keepsForm: false, ...stages.baby },
			// Kind: Es zählt allein, welche Seite überwiegt.
			// Seit M3.14 (BB) wählt auch das Kind mit Schwelle: Sticht nichts heraus, ist es ausgeglichen
			{ id: "child", next: "teen", keepsForm: false, choice, ...stages.child },
			{ id: "teen", next: "adult", keepsForm: false, choice, ...stages.teen },
			{
				id: "adult",
				next: "senior",
				keepsForm: false,
				choice,
				...stages.adult,
			},
			// Senior ist keine neue Figur, sondern eine Variante der Erwachsenenform.
			{ id: "senior", next: null, keepsForm: true, ...stages.senior },
		],

		forms: [
			{ id: "egg", stage: "egg", fallback: true },
			{ id: "baby", stage: "baby", fallback: true },

			// Formen seit M3.13 (AX4): jede Stufe eine echte Wahl. Neue Formen sind Platzhalter;
			// wie sie aussehen, entsteht in M3.18.
			// Ersatz je Stufe: „ausgeglichen“, wenn nichts heraussticht (BB, M3.14)
			{ id: "child-balanced", stage: "child", fallback: true },
			{
				id: "child-lively",
				stage: "child",
				affinity: strongest(full("nimble"), full("curious"), mild("cheeky")),
			},
			{
				id: "child-gentle",
				stage: "child",
				affinity: strongest(full("cuddly"), full("gourmet"), mild("obedient")),
			},
			{
				id: "child-splashy",
				stage: "child",
				affinity: strongest(full("waterbaby"), full("diligent")),
			},

			{ id: "teen-balanced", stage: "teen", fallback: true },
			{
				id: "teen-wild",
				stage: "teen",
				affinity: strongest(full("nimble"), mild("cheeky")),
			},
			{
				id: "teen-gentle",
				stage: "teen",
				affinity: strongest(full("cuddly"), mild("obedient")),
			},
			{
				id: "teen-round",
				stage: "teen",
				// Das Gewicht spricht mit (M2.18, AS4 b)
				affinity: strongest(full("gourmet"), full("round")),
			},
			{
				id: "teen-explorer",
				stage: "teen",
				affinity: strongest(full("curious"), full("diligent")),
			},
			{
				id: "teen-splashy",
				stage: "teen",
				affinity: strongest(full("waterbaby")),
			},

			// Geheimformen zuerst: Sie haben Vorrang, die seltenste vorn.
			{
				id: "secret-star",
				stage: "adult",
				requires: [
					{
						kind: "care-mistakes-at-most",
						stages: ["baby", "child", "teen"],
						value: secrets.starMaxCareMistakes,
					},
					{ kind: "discipline-at-least", value: secrets.starMinDiscipline },
					{
						kind: "affection-days-at-least",
						stages: ["child", "teen"],
						value: secrets.starMinAffectionDays,
					},
					// Seit M3.13: vielseitig statt verspielt und verschmust
					{
						kind: "varied-at-least",
						count: secrets.starVariedCount,
						value: secrets.starMinActivity,
					},
				],
			},
			{
				id: "secret-heart",
				stage: "adult",
				requires: [
					{
						kind: "affection-days-at-least",
						stages: ["teen"],
						value: secrets.heartMinAffectionDays,
					},
					{
						kind: "trait-at-least",
						trait: "cuddly",
						value: secrets.heartMinCuddly,
					},
					{
						kind: "strokes-at-least",
						stages: ["teen"],
						value: secrets.heartMinStrokes,
					},
				],
			},
			{
				id: "secret-moon",
				stage: "adult",
				requires: [
					{
						kind: "trait-at-least",
						trait: "night-owl",
						value: secrets.moonMinNightOwl,
					},
				],
				sleep: sleepByForm["secret-moon"],
			},
			{
				id: "adult-playful",
				stage: "adult",
				affinity: strongest(full("nimble")),
			},
			{
				id: "adult-gourmand",
				stage: "adult",
				affinity: strongest(full("gourmet"), full("round")),
			},
			{
				id: "adult-explorer",
				stage: "adult",
				affinity: strongest(full("curious")),
			},
			{
				id: "adult-swimmer",
				stage: "adult",
				affinity: strongest(full("waterbaby")),
			},
			{
				id: "adult-acrobat",
				stage: "adult",
				affinity: strongest(full("diligent")),
			},
			{
				id: "adult-cuddly",
				stage: "adult",
				affinity: strongest(full("cuddly")),
			},
			{
				// Sticht keine Vorliebe heraus, entscheidet die Erziehung (M3.13)
				id: "adult-dutiful",
				stage: "adult",
				upbringing: true,
				affinity: strongest(full("obedient")),
			},
			{
				id: "adult-rascal",
				stage: "adult",
				upbringing: true,
				affinity: strongest(full("cheeky")),
			},
			{ id: "adult-balanced", stage: "adult", fallback: true },
		],

		growths: [
			// Reifeform: Die Knospe blüht auf.
			{
				id: "bloom",
				stage: "adult",
				afterMinutes: bloom.afterMinutes,
				requires: [
					{
						kind: "care-mistakes-at-most",
						stages: ["adult"],
						value: bloom.maxCareMistakes,
					},
					{
						kind: "affection-days-at-least",
						stages: ["adult"],
						value: bloom.minAffectionDays,
					},
					{
						kind: "strokes-at-least",
						stages: ["adult"],
						value: bloom.minStrokes,
					},
					// Seit M3.15 (BD, K4): Erziehung hat Folgen für das spätere Leben
					{ kind: "discipline-at-least", value: bloom.minDiscipline },
				],
			},
		],

		// Beschäftigungen (M3.13, AX1): Was die Oberfläche anbietet, steht hier mit den
		// Vorlieben, auf die es einzahlt. Neues ist ein neuer Eintrag; ein Test prüft, dass
		// nichts fehlt (`src/ui/game/activities.test.ts`). Waschen ist Pflicht und zählt nicht
		// (AZ2); bei Gerichten zählt die Wahl schwach (AZ1).
		activities: [
			{
				id: "play",
				kind: "play",
				generic: true,
				feeds: { nimble: likes.some, curious: likes.some },
			},
			{ id: "blossoms", kind: "play", feeds: { nimble: likes.full } },
			// Ab dem Schlüpfen: Das Kind wählt seine Form nach dem Baby-Tag, dafür braucht es dort
			// für jede Vorliebe etwas (BP, 2026-12-18; Verstecken und Seifenblasen ab dem Kind
			// ließen `child-splashy` nie entstehen)
			{ id: "hide", kind: "play", feeds: { curious: likes.full } },
			{ id: "bubbles", kind: "play", feeds: { waterbaby: likes.full } },
			// Küchenspiel „Rezept“ (M3.23, BO, BP): ab der Jugend, damit es die Erwachsenenform
			// mitbestimmt, der zweite Weg zum „Genießer“ neben dem Kuchen; macht nicht satt und
			// ändert das Gewicht nicht, sonst wäre es ein zweites Füttern
			{
				id: "recipe",
				kind: "play",
				from: "teen",
				keepsWeight: true,
				feeds: { gourmet: likes.full },
			},
			{ id: "toy", kind: "toy", generic: true, feeds: { nimble: likes.full } },
			{
				id: "ball",
				kind: "toy",
				feeds: { nimble: likes.full },
			},
			// Kunststücke ab den Stufen wie in `src/ui/game/tricks.ts` (ein Test hält beides gleich)
			{
				id: "exercise",
				kind: "exercise",
				generic: true,
				from: "child",
				feeds: { diligent: likes.full },
			},
			{
				id: "roll",
				kind: "exercise",
				from: "child",
				feeds: { diligent: likes.full },
			},
			{
				id: "pancake",
				kind: "exercise",
				from: "child",
				feeds: { diligent: likes.full },
			},
			{
				id: "star",
				kind: "exercise",
				from: "teen",
				feeds: { diligent: likes.full },
			},
			// Für Erwachsene, je Woche eins (M3.23, BO); die Staffelung steht in `tricks.ts`
			{
				id: "tower",
				kind: "exercise",
				from: "adult",
				feeds: { diligent: likes.full },
			},
			{
				id: "wobble",
				kind: "exercise",
				from: "adult",
				feeds: { diligent: likes.full },
			},
			{
				id: "double",
				kind: "exercise",
				from: "adult",
				feeds: { diligent: likes.full },
			},
			{
				// Streicheln gehört zu jedem Besuch; „verschmust“ ist, wer es mehr tut als anderes
				id: "stroke",
				kind: "stroke",
				generic: true,
				feeds: { cuddly: likes.stroke },
			},
			{
				// Seit M3.23 (BO) halb: Der Hauptweg zum „Genießer“ ist das Küchenspiel
				id: "snack",
				kind: "snack",
				generic: true,
				feeds: { gourmet: likes.some },
			},
			{
				// Flecken kommen vom Spielen; Waschen ist Pflicht wie Essen und zählt nicht
				id: "wash",
				kind: "wash",
				generic: true,
				feeds: {},
			},
			// Gerichte prägen die Form (Philipp, 2026-12-18, AZ1), schwach, weil gegessen werden
			// muss. Zuordnung als Platzhalter: Reis gibt Kraft fürs Üben, Suppe wärmt, Obst macht flink
			{
				id: "meal",
				kind: "meal",
				generic: true,
				feeds: { diligent: likes.little },
			},
			{ id: "meal-soup", kind: "meal", feeds: { cuddly: likes.little } },
			{ id: "meal-fruit", kind: "meal", feeds: { nimble: likes.little } },
		],
	};
}

/** Der Katalog des Spiels. */
export const CATALOG: Catalog = catalogFrom(BALANCE);

/** Die Züge, die diese Version kennt. */
export const PREFERENCE_IDS: readonly PreferenceId[] = [
	"nimble",
	"curious",
	"waterbaby",
	"diligent",
	"cuddly",
	"gourmet",
];

/** Die Züge, die diese Version kennt: die Vorlieben, dazu Erziehung, Uhrzeit, Gewicht. */
export const TRAIT_IDS: readonly TraitId[] = [
	...PREFERENCE_IDS,
	"obedient",
	"cheeky",
	"night-owl",
	"round",
];

/**
 * Die Beschäftigung hinter einem Eintrag (M3.13, AX1): die genannte, wenn der Katalog sie
 * für diese Art kennt, sonst die allgemeine dieser Art. `undefined`, wenn es keine gibt.
 */
export function activityOf(
	kind: CareKind,
	id: string | undefined,
	catalog: Catalog = CATALOG,
): ActivityDef | undefined {
	const ofKind = catalog.activities.filter(
		(activity) => activity.kind === kind,
	);
	return (
		(id === undefined
			? undefined
			: ofKind.find((activity) => activity.id === id)) ??
		ofKind.find((activity) => activity.generic)
	);
}

// ── Nachschlagen ─────────────────────────────────────────────────────────────

class CatalogError extends Error {}

const findStage = (id: StageId, catalog: Catalog) =>
	catalog.stages.find((stage) => stage.id === id);

/** Die Stufen in der Reihenfolge des Lebens, ab der Start-Stufe. */
function stageOrder(catalog: Catalog): readonly StageId[] {
	const order: StageId[] = [];
	let current: StageId | null = catalog.start;
	while (current !== null && !order.includes(current)) {
		order.push(current);
		current = findStage(current, catalog)?.next ?? null;
	}
	return order;
}

/**
 * Gibt es diese Beschäftigung auf dieser Stufe schon (M3.23, BO)? Ohne `from` immer; eine
 * unbekannte Stufe gilt als noch nicht so weit.
 */
export function offeredAt(
	activity: { readonly from?: StageId | undefined },
	stage: StageId,
	catalog: Catalog = CATALOG,
): boolean {
	if (activity.from === undefined) return true;
	const order = stageOrder(catalog);
	const at = order.indexOf(stage);
	const from = order.indexOf(activity.from);
	return at >= 0 && from >= 0 && at >= from;
}

/** Die Stufe zu einer ID. Kennt der Katalog sie nicht, kommt die Ersatz-Stufe. */
export function stageOf(id: StageId, catalog: Catalog = CATALOG): StageDef {
	const stage =
		findStage(id, catalog) ?? findStage(catalog.fallbackStage, catalog);
	if (!stage) throw new CatalogError("Katalog: Ersatz-Stufe fehlt");
	return stage;
}

/**
 * Hat die Stufe Bedürfnisse? Eine Stufe ohne (das Ei) nimmt keine Pflege an und quengelt
 * nicht.
 */
export const hasNeeds = (
	stage: Pick<StageDef, "fullnessEveryMinutes" | "moodEveryMinutes">,
): boolean =>
	stage.fullnessEveryMinutes !== null || stage.moodEveryMinutes !== null;

/** Die Formen, die beim Eintritt in eine Stufe zur Wahl stehen, in Reihenfolge des Katalogs. */
export const formsOf = (
	stage: StageId,
	catalog: Catalog = CATALOG,
): readonly FormDef[] => catalog.forms.filter((form) => form.stage === stage);

/**
 * Der Ersatz einer Stufe: die Form, die gewinnt, wenn nichts heraussticht. Hat die
 * Stufe keine eigenen Formen (Senior), ist es der Ersatz der nächsten früheren Stufe,
 * die welche hat.
 */
export function fallbackForm(
	stage: StageId,
	catalog: Catalog = CATALOG,
): FormDef {
	let current = stageOf(stage, catalog);
	const seen = new Set<StageId>();
	while (current.keepsForm && !seen.has(current.id)) {
		seen.add(current.id);
		const before = catalog.stages.find(
			(candidate) => candidate.next === current.id,
		);
		if (!before) break;
		current = before;
	}
	const form = formsOf(current.id, catalog).find(
		(candidate) => candidate.fallback,
	);
	if (!form)
		throw new CatalogError(`Katalog: Stufe „${stage}“ hat keinen Ersatz`);
	return form;
}

/** Die Form zu einer ID. Kennt der Katalog sie nicht, kommt der Ersatz der Stufe. */
export function formOf(
	id: FormId,
	stage: StageId,
	catalog: Catalog = CATALOG,
): FormDef {
	return (
		catalog.forms.find((form) => form.id === id) ?? fallbackForm(stage, catalog)
	);
}

/** Schlafzeit für eine Form in einer Stufe; `null` = schläft nicht. */
export function sleepOf(
	form: FormId,
	stage: StageId,
	catalog: Catalog = CATALOG,
): SleepWindow | null {
	const stageDef = stageOf(stage, catalog);
	if (!stageDef.sleep) return null;
	return formOf(form, stage, catalog).sleep ?? stageDef.sleep;
}

/**
 * Die Übergänge des Graphen: Zu welchen Formen kann es von hier am Ende der Stufe
 * weitergehen? Leer am Lebensende.
 */
export function successors(
	form: FormId,
	stage: StageId,
	catalog: Catalog = CATALOG,
): readonly FormDef[] {
	const next = stageOf(stage, catalog).next;
	if (next === null) return [];
	if (stageOf(next, catalog).keepsForm) return [formOf(form, stage, catalog)];
	return formsOf(next, catalog);
}

// ── Prüfung ──────────────────────────────────────────────────────────────────

const ID_PATTERN = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

const duplicates = (ids: readonly string[]) =>
	[...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))].sort();

const validWindow = (span: SleepWindow) =>
	[span.from, span.to].every(
		(minute) => Number.isInteger(minute) && minute >= 0 && minute < DAY,
	) && span.from !== span.to;

/**
 * Prüft einen Katalog auf Widersprüche und gibt sie als Liste zurück; leer heißt:
 * in Ordnung. So fällt ein fehlerhafter Eintrag im Test auf und nicht erst im Spiel.
 */
export function checkCatalog(catalog: Catalog = CATALOG): string[] {
	const problems: string[] = [];
	const stageIds = catalog.stages.map((stage) => stage.id);
	const knownStage = (id: StageId) => stageIds.includes(id);

	for (const id of [
		...stageIds,
		...catalog.forms.map((form) => form.id),
		...catalog.growths.map((growth) => growth.id),
	])
		if (!ID_PATTERN.test(id))
			problems.push(`ID „${id}“: nur Kleinbuchstaben, Ziffern und Bindestrich`);
	for (const id of duplicates(stageIds))
		problems.push(`Stufe „${id}“ kommt doppelt vor`);
	for (const id of duplicates(catalog.forms.map((form) => form.id)))
		problems.push(`Form „${id}“ kommt doppelt vor`);
	for (const id of duplicates(catalog.growths.map((growth) => growth.id)))
		problems.push(`Reifung „${id}“ kommt doppelt vor`);

	if (!knownStage(catalog.start))
		problems.push(`Start-Stufe „${catalog.start}“ fehlt`);
	if (!knownStage(catalog.fallbackStage))
		problems.push(`Ersatz-Stufe „${catalog.fallbackStage}“ fehlt`);
	if (findStage(catalog.fallbackStage, catalog)?.keepsForm)
		problems.push(
			`Ersatz-Stufe „${catalog.fallbackStage}“ braucht eigene Formen`,
		);

	const checkConditions = (owner: string, conditions: readonly Condition[]) => {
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
				condition.kind === "care-mistakes-at-most" ||
				condition.kind === "affection-days-at-least" ||
				condition.kind === "strokes-at-least"
			) {
				if (condition.stages.length === 0)
					problems.push(`${owner}: Bedingung ohne Stufe`);
				for (const stage of condition.stages)
					if (!knownStage(stage))
						problems.push(`${owner}: Stufe „${stage}“ ist unbekannt`);
			}
		}
	};

	for (const stage of catalog.stages) {
		const name = `Stufe „${stage.id}“`;
		const forms = formsOf(stage.id, catalog);
		if (stage.next !== null && !knownStage(stage.next))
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

	// Die Kette ab der Start-Stufe erreicht jede Stufe und endet.
	const visited = new Set<StageId>();
	let current: StageId | null = catalog.start;
	while (current !== null && knownStage(current)) {
		if (visited.has(current)) {
			problems.push(`Die Stufen laufen ab „${current}“ im Kreis`);
			break;
		}
		visited.add(current);
		current = findStage(current, catalog)?.next ?? null;
	}
	for (const id of stageIds)
		if (!visited.has(id))
			problems.push(`Stufe „${id}“ ist vom Start aus nicht erreichbar`);

	for (const form of catalog.forms) {
		const name = `Form „${form.id}“`;
		if (!knownStage(form.stage))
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
		if (form.requires) checkConditions(name, form.requires);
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

	for (const growth of catalog.growths) {
		const name = `Reifung „${growth.id}“`;
		if (!knownStage(growth.stage))
			problems.push(`${name}: Stufe „${growth.stage}“ fehlt`);
		if (!(growth.afterMinutes > 0))
			problems.push(`${name}: Zeitpunkt muss größer als 0 sein`);
		checkConditions(name, growth.requires);
	}

	// Beschäftigungen (M3.13, AX7): bekannte Vorlieben, je Art höchstens eine allgemeine,
	// und jede Vorliebe führt zu mindestens einer Form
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
		if (activity.from !== undefined && !knownStage(activity.from))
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
