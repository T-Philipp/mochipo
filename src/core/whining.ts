/**
 * Quengeln (M1.7, seit M3.15 nach BD). Reine Funktionen.
 *
 * Mochipo quengelt, wenn es etwas will, das gerade nicht gut ist – in vier Lagen:
 * - `snack`: naschen, obwohl es satt ist. Gewürfelt je wacher Minute (`whine`).
 * - `stay-up`: zur Schlafenszeit weiterspielen, wenn man das Licht ausmacht.
 * - `no-bath`: nicht baden, wenn man einen Fleck abwaschen will.
 * - `no-medicine`: keine Medizin, wenn man sie geben will.
 * Die letzten drei würfelt die Aktion selbst (`refusalOf`, in `actions.ts`).
 *
 * Nein (das ✕, oder den Handgriff noch einmal versuchen) hebt die Erziehung und holt den
 * Handgriff nach; Nachgeben senkt sie und hat die natürliche Folge (`actions.ts`). Wie oft
 * Mochipo quengelt, hängt an der Erziehung: Ein freches quengelt öfter (K1). Nach jedem
 * Quengeln ist eine Weile Ruhe, damit der Spaß nicht verloren geht.
 *
 * Seit M3.22 (BK) will ein sattes Mochipo auch beim Ankommen des Spielers manchmal naschen
 * (`arrive`): So erlebt jeder das Quengeln regelmäßig, und die Erziehung hängt vor allem
 * daran, wie er damit umgeht.
 *
 * Quengeln kostet in der Abwesenheit nichts: Die Frist zum Nein läuft erst, wenn der Spieler
 * es gesehen hat, und nur in wachen Minuten, in denen er da ist. Fällt die Lage weg (Hunger,
 * Fleck weg, gesund) oder schläft Mochipo ein, endet das Quengeln ohne Folgen.
 *
 * Platzhalter, nicht entschieden: alle Zahlen in `balance.whining` und `balance.discipline`.
 */
import { BALANCE, type Balance } from "./balance";
import { CATALOG, hasNeeds, stageOf } from "./forms";
import { CHANNELS, rand } from "./random";
import type {
	Catalog,
	HoldoutKind,
	Pet,
	PetState,
	SimpleCareKind,
	WhineWish,
} from "./types";

/** Hebt oder senkt die Erziehung, in den Grenzen von 0 bis zum Höchstwert. */
export const trained = (
	state: PetState,
	by: number,
	balance: Balance,
): PetState => ({
	...state,
	discipline: Math.max(
		0,
		Math.min(balance.discipline.max, state.discipline + by),
	),
});

/** Welcher Handgriff gehört zu welcher Lage – er ist das, was Mochipo verweigert. */
export const DEFERRED: Readonly<Record<WhineWish, SimpleCareKind | null>> = {
	snack: null,
	"stay-up": "light-off",
	"no-bath": "wash",
	"no-medicine": "medicine",
};

/** Was nach dem Nachgeben eine Weile nicht geht. */
export const HOLDOUT: Readonly<Partial<Record<WhineWish, HoldoutKind>>> = {
	"no-bath": "wash",
	"no-medicine": "medicine",
};

/** Zwischen dem Wert bei 0 % und bei 100 % Erziehung, linear. */
function byDiscipline(
	state: Pick<PetState, "discipline">,
	atNone: number,
	atFull: number,
	balance: Balance,
): number {
	const share = Math.max(
		0,
		Math.min(1, state.discipline / balance.discipline.max),
	);
	return atNone + (atFull - atNone) * share;
}

/** K1: Im Schnitt einmal in so vielen wachen Minuten will es naschen, obwohl es satt ist. */
export const snackEveryMinutes = (
	state: Pick<PetState, "discipline">,
	balance: Balance = BALANCE,
) =>
	byDiscipline(
		state,
		balance.whining.everyMinutesAtNone,
		balance.whining.everyMinutesAtFull,
		balance,
	);

/** K1, K3: So oft verweigert es Waschen, Medizin oder Licht aus. */
export const refuseChance = (
	state: Pick<PetState, "discipline">,
	balance: Balance = BALANCE,
) =>
	byDiscipline(
		state,
		balance.whining.refuseAtNone,
		balance.whining.refuseAtFull,
		balance,
	);

/**
 * Der Spieler ist da: Quengelt Mochipo, hat er es ab dieser Minute gesehen. Im Schlaf
 * und im Urlaubs-Modus nicht – dann könnte er nicht Nein sagen.
 */
export function noticeWhining(state: PetState): PetState {
	if (
		!state.whining ||
		state.whining.seenAt !== null ||
		state.asleep ||
		state.vacation
	)
		return state;
	return { ...state, whining: { ...state.whining, seenAt: state.minute } };
}

/** Besteht die Lage noch? Sonst endet das Quengeln ohne Folgen. */
export function stillWants(
	state: PetState,
	wants: WhineWish,
	balance: Balance = BALANCE,
): boolean {
	// Im Schlaf hört jedes Quengeln auf; morgens ist es vergessen
	if (state.asleep) return false;
	switch (wants) {
		case "snack":
			return (
				state.illness === null &&
				state.fullness >= balance.whining.snackFromFullness
			);
		case "stay-up":
			return !state.asleep;
		case "no-bath":
			return state.spots > 0;
		case "no-medicine":
			return state.illness !== null;
	}
}

/** Darf jetzt ein neues Quengeln beginnen? Wach, mit Bedürfnissen, und nach einer Weile Ruhe. */
export function mayWhine(
	state: PetState,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): boolean {
	return (
		state.whining === null &&
		!state.asleep &&
		!state.vacation &&
		!state.death &&
		hasNeeds(stageOf(state.stage, catalog)) &&
		(state.lastWhineAt === null ||
			state.minute - state.lastWhineAt >= balance.whining.gapMinutes)
	);
}

/** Mochipo beginnt zu quengeln. `seen`: Der Spieler ist gerade dabei (er hat es ausgelöst). */
export const startWhining = (
	state: PetState,
	wants: WhineWish,
	seen: boolean,
): PetState => ({
	...state,
	whining: {
		wants,
		since: state.minute,
		seenAt: seen ? state.minute : null,
		seenFor: 0,
	},
	lastWhineAt: state.minute,
});

/**
 * Verweigert Mochipo diesen Handgriff (K3)? Gewürfelt je Handgriff und Minute; nur, wenn
 * gerade ein Quengeln beginnen darf. Ob der Handgriff überhaupt passt (Fleck da, krank,
 * Schlafenszeit), prüft der Aufrufer.
 */
export function refuses(
	state: PetState,
	wants: WhineWish,
	pet: Pick<Pet, "seed">,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): boolean {
	if (!mayWhine(state, catalog, balance)) return false;
	return (
		rand(pet.seed, state.minute, `${CHANNELS.refusal}-${wants}`) <
		refuseChance(state, balance)
	);
}

/**
 * Jemand kommt (ein Besuch nach einer Weile ohne jemanden, M3.22, BK): Ist Mochipo satt, will
 * es manchmal naschen – ein freches öfter. Der Spieler sieht es sofort.
 *
 * @param state der Zustand vor dem Besuch; `presentUntil` sagt, ob eben noch jemand da war
 */
export function arrive(
	state: PetState,
	pet: Pick<Pet, "seed">,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): PetState {
	const { snackFromFullness, onArrivalAtNone, onArrivalAtFull } =
		balance.whining;
	if (state.minute <= state.presentUntil) return state;
	const sated = state.illness === null && state.fullness >= snackFromFullness;
	if (!sated || !mayWhine(state, catalog, balance)) return state;
	const chance = byDiscipline(state, onArrivalAtNone, onArrivalAtFull, balance);
	if (rand(pet.seed, state.minute, CHANNELS.whiningOnArrival) >= chance)
		return state;
	return startWhining(state, "snack", true);
}

/** Lässt Mochipo diesen Handgriff nach dem Nachgeben gerade nicht zu? */
export const holdsOut = (state: PetState, kind: HoldoutKind) =>
	(state.holdout[kind] ?? -Infinity) > state.minute;

/**
 * Quengeln im Minutentakt: Die Frist zum Nein läuft in wachen Minuten, in denen jemand da
 * ist; ist sie um, kostet das etwas Erziehung. Sonst kann Mochipo neu naschen wollen.
 *
 * @param state der Zustand im neuen Moment
 * @param before der Zustand vor dem Takt – er sagt, ob die vergangene Minute wach war
 */
export function whine(
	state: PetState,
	before: Pick<PetState, "asleep">,
	pet: Pick<Pet, "seed">,
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
): PetState {
	const { patienceMinutes, ignored, snackFromFullness } = balance.whining;
	const { whining, minute } = state;

	if (whining) {
		// Die Lage ist weg: Das Quengeln endet ohne Folgen.
		if (!stillWants(state, whining.wants, balance))
			return { ...state, whining: null };
		const present = minute <= state.presentUntil;
		if (whining.seenAt === null || before.asleep || !present) return state;
		const seenFor = whining.seenFor + 1;
		return seenFor >= patienceMinutes
			? { ...trained(state, ignored, balance), whining: null }
			: { ...state, whining: { ...whining, seenFor } };
	}

	const sated = state.illness === null && state.fullness >= snackFromFullness;
	if (!sated || before.asleep || !mayWhine(state, catalog, balance))
		return state;
	if (
		rand(pet.seed, minute, CHANNELS.whining) >=
		1 / snackEveryMinutes(state, balance)
	)
		return state;
	return startWhining(state, "snack", false);
}
