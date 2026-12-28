/**
 * Der Entwicklungsbaum als Daten: Stufen, Formen, Reifungen und Beschäftigungen.
 *
 * Ein Graph, keine if-Kaskade. Die Stufen bilden eine Kette über `next`. Jede Form
 * gehört zu der Stufe, bei deren Eintritt sie zur Wahl steht; von jeder Form führt
 * ein Übergang zu jeder Form der nächsten Stufe (`successors`). Es gibt keine Pfade,
 * die etwas verbauen. Eine weitere Form oder Stufe ist ein neuer Eintrag hier – kein
 * Code verlässt sich auf eine feste Zahl von Stufen.
 *
 * So wird beim Eintritt in eine Stufe gewählt (`chooseForm` in `evolve.ts`):
 * 1. Geheimformen (`requires`) in der Reihenfolge des Katalogs: Die erste, deren
 *    Bedingungen alle erfüllt sind, gewinnt.
 * 2. Sonst die Form mit der stärksten Neigung (`affinity`) – wenn sie die Schwellen
 *    der Stufe (`choice`) erreicht. Bei Gleichstand gewinnt der frühere Eintrag.
 *    Eine Form mit `upbringing` (brav, frech) tritt mit eigenem Gewicht mit an, wenn ihre
 *    Neigung stark genug ist.
 * 3. Sticht keine heraus, entscheidet die Erziehung, wenn sie stark genug ist.
 * 4. Sonst der Ersatz der Stufe (`fallback`).
 *
 * Die Zahlen stehen in `balance.ts`. Wie die Figuren aussehen, weiß der Kern nicht. Ob
 * ein Katalog in sich stimmt, prüft `catalog-check.ts`.
 */
import { BALANCE, type Balance } from "./balance";
import type {
	ActivityDef,
	Affinity,
	CareKind,
	Catalog,
	FormDef,
	FormId,
	PreferenceId,
	SleepWindow,
	StageDef,
	StageId,
	TraitId,
} from "./types";

/**
 * Baut den Katalog aus einem Satz Zahlen. So können Tests mit eigenen Zahlen rechnen,
 * ohne dass hier etwas doppelt steht.
 */
export function catalogFrom(balance: Balance): Catalog {
	const { stages, formChoice, secrets, bloom, sleepByForm, likes } = balance;

	const choice = { minScore: formChoice.minScore, minLead: formChoice.minLead };

	const strongest = (...traits: Affinity["traits"]): Affinity => ({
		combine: "strongest",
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
	/** Ein Kunststück auf der Turnmatte: ab dieser Stufe zu haben, zahlt auf „fleißig“ ein. */
	const trick = (id: string, from: StageId): ActivityDef => ({
		id,
		kind: "exercise",
		from,
		feeds: { diligent: likes.full },
	});

	return {
		start: "egg",
		fallbackStage: "adult",

		stages: [
			{ id: "egg", next: "baby", keepsForm: false, ...stages.egg },
			{ id: "baby", next: "child", keepsForm: false, ...stages.baby },
			// Ab dem Kind wählt jede Stufe mit Schwelle: Sticht nichts heraus, ist es ausgeglichen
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

			// Jede Stufe ist eine echte Wahl. Ihr Ersatz: „ausgeglichen“, wenn nichts heraussticht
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
				// Das Gewicht spricht mit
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
					// Vielseitig: an keinen bestimmten Geschmack gebunden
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
						kind: "share-at-least",
						preference: "cuddly",
						value: secrets.heartMinCuddlyShare,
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
				// Deutliche Erziehung tritt gegen die Vorlieben an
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
					// Erziehung hat Folgen für das spätere Leben
					{ kind: "discipline-at-least", value: bloom.minDiscipline },
				],
			},
		],

		// Beschäftigungen: Was die Oberfläche anbietet, steht hier mit den
		// Vorlieben, auf die es einzahlt. Neues ist ein neuer Eintrag; ein Test prüft, dass
		// nichts fehlt (`src/ui/game/activities.test.ts`). Waschen ist Pflicht und zählt nicht
		//; bei Gerichten zählt die Wahl schwach.
		activities: [
			{
				id: "play",
				kind: "play",
				generic: true,
				feeds: { nimble: likes.some, curious: likes.some },
			},
			{ id: "blossoms", kind: "play", feeds: { nimble: likes.full } },
			// Ab dem Schlüpfen: Das Kind wählt seine Form nach dem Baby-Tag, dafür braucht es dort
			// für jede Vorliebe etwas (gäbe es Verstecken und Seifenblasen erst ab dem Kind,
			// entstünde `child-splashy` nie)
			{ id: "hide", kind: "play", feeds: { curious: likes.full } },
			{ id: "bubbles", kind: "play", feeds: { waterbaby: likes.full } },
			// Küchenspiel „Rezept“: ab der Jugend, damit es die Erwachsenenform
			// mitbestimmt, der zweite Weg zum „Genießer“ neben dem Kuchen; macht nicht satt und
			// ändert das Gewicht nicht, sonst wäre es ein zweites Füttern
			{
				id: "recipe",
				kind: "play",
				from: "teen",
				keepsWeight: true,
				feeds: { gourmet: likes.full },
			},
			// Spiegelspiel im Bad: etwas Neues für die lange Erwachsenenzeit. Gefühle nachmachen ist
			// Nähe; keine Bewegung, darum bleibt das Gewicht
			{
				id: "mirror",
				kind: "play",
				from: "adult",
				keepsWeight: true,
				feeds: { cuddly: likes.full },
			},
			// Der Ball prägt nur schwach: Er liegt überall bereit und wird nebenbei angetippt
			{
				id: "toy",
				kind: "toy",
				generic: true,
				feeds: { nimble: likes.little },
			},
			{ id: "ball", kind: "toy", feeds: { nimble: likes.little } },
			// Kunststücke ab den Stufen wie in `src/ui/game/tricks.ts` (ein Test hält beides gleich)
			{
				id: "exercise",
				kind: "exercise",
				generic: true,
				from: "child",
				feeds: { diligent: likes.full },
			},
			trick("roll", "child"),
			trick("pancake", "child"),
			trick("star", "teen"),
			// Für Erwachsene, je Woche eins; die Staffelung steht in `tricks.ts`
			trick("tower", "adult"),
			trick("wobble", "adult"),
			trick("double", "adult"),
			{
				// Streicheln gehört zu jedem Besuch; „verschmust“ ist, wer es mehr tut als anderes
				id: "stroke",
				kind: "stroke",
				generic: true,
				feeds: { cuddly: likes.stroke },
			},
			{
				// Nur schwach: Der Hauptweg zum „Genießer“ ist das Küchenspiel
				id: "snack",
				kind: "snack",
				generic: true,
				feeds: { gourmet: likes.snack },
			},
			{
				// Flecken kommen vom Spielen; Waschen ist Pflicht wie Essen und zählt nicht
				id: "wash",
				kind: "wash",
				generic: true,
				feeds: {},
			},
			// Gerichte prägen die Form, schwach, weil gegessen werden
			// muss. Die Zuordnung ist eine Annahme: Reis gibt Kraft fürs Üben, Suppe wärmt, Obst
			// macht flink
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

/** Die Vorlieben, die diese Version kennt. */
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

// ── Nachschlagen ─────────────────────────────────────────────────────────────

/**
 * Die Beschäftigung hinter einem Eintrag: die genannte, wenn der Katalog sie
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

/** Die Stufe zu einer ID, ohne Ersatz: `undefined`, wenn der Katalog sie nicht kennt. */
export const findStage = (
	id: StageId,
	catalog: Catalog,
): StageDef | undefined => catalog.stages.find((stage) => stage.id === id);

/**
 * Die Stufen in der Reihenfolge des Lebens, ab der Start-Stufe. Läuft die Kette im Kreis,
 * endet sie vor der ersten Wiederholung.
 */
export function stageOrder(catalog: Catalog = CATALOG): readonly StageId[] {
	const order: StageId[] = [];
	let current: StageId | null = catalog.start;
	while (current !== null && !order.includes(current)) {
		order.push(current);
		current = findStage(current, catalog)?.next ?? null;
	}
	return order;
}

/**
 * Gibt es diese Beschäftigung auf dieser Stufe schon? Ohne `from` immer; eine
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
	if (!stage) throw new Error("Katalog: Ersatz-Stufe fehlt");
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
	if (!form) throw new Error(`Katalog: Stufe „${stage}“ hat keinen Ersatz`);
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
