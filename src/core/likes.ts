/**
 * Vorlieben: womit man Mochipo freiwillig Freude macht. Reine Funktionen.
 *
 * Jede Freude (ein Spiel, ein Ballpunkt je Stunde, eine Übung, Streicheln, ein Kuchen,
 * ein abgewaschener Fleck) schlägt ihre Beschäftigung im Katalog nach (`activityOf`) und
 * zahlt auf deren Vorlieben ein. Was schon da ist, verblasst mit der Zeit: Nach
 * `halfLifeMinutes` gelebten Minuten zählt es halb (jüngere Tage zählen mehr). Gelesen
 * wird der Anteil jeder Vorliebe an allem (`shareOf`), nie die Menge.
 *
 * Ein neues Spiel, Gericht oder Spielzeug braucht nur einen Eintrag im Katalog.
 */
import { BALANCE, type Balance } from "./balance";
import { activityOf, CATALOG, PREFERENCE_IDS } from "./forms";
import type {
	CareAction,
	Catalog,
	Keepsake,
	PetState,
	PreferenceId,
} from "./types";

type Likes = PetState["likes"];

/** Die Vorlieben, verblasst bis `at` (gelebte Minuten). */
export function fadedLikes(
	state: Pick<PetState, "likes" | "likesAt">,
	at: number,
	balance: Balance = BALANCE,
): Likes {
	const elapsed = Math.max(0, at - state.likesAt);
	if (elapsed === 0) return state.likes;
	const keep = 0.5 ** (elapsed / balance.likes.halfLifeMinutes);
	return Object.fromEntries(
		Object.entries(state.likes).map(([id, value]) => [id, (value ?? 0) * keep]),
	);
}

/**
 * Bucht eine Freude: ihre Beschäftigung zahlt auf ihre Vorlieben ein. `times`: so viel vom
 * Gewicht im Katalog (jedes weitere Streicheln zählt schwächer).
 */
export function liked(
	state: PetState,
	action: Pick<CareAction, "kind"> & { readonly activity?: string },
	catalog: Catalog = CATALOG,
	balance: Balance = BALANCE,
	times = 1,
): PetState {
	const activity = activityOf(action.kind, action.activity, catalog);
	const feeds = Object.entries(activity?.feeds ?? {});
	if (feeds.length === 0) return state;
	const now = state.livedMinutes;
	const likes: Record<string, number> = {
		...fadedLikes(state, now, balance),
	};
	for (const [id, weight] of feeds)
		likes[id] = (likes[id] ?? 0) + (weight ?? 0) * times;
	return { ...state, likes, likesAt: now };
}

/** Zählt, welches Gericht gewählt wurde (`PetState.dishes`). */
export function chose(
	state: PetState,
	dish: string | undefined,
	catalog: Catalog = CATALOG,
): PetState {
	const id = activityOf("meal", dish, catalog)?.id;
	if (id === undefined) return state;
	return {
		...state,
		dishes: { ...state.dishes, [id]: (state.dishes[id] ?? 0) + 1 },
	};
}

/**
 * Anteil jeder Vorliebe an allem, von 0 bis 1, verblasst bis jetzt (gelebte Minuten). Die
 * Dämpfung `prior` zählt mit, als hätte
 * es schon so viele Freuden gegeben, die auf nichts einzahlen: Wer erst wenig getan hat,
 * hat noch keine deutliche Vorliebe.
 */
export function shareOf(
	state: Pick<PetState, "likes" | "likesAt" | "livedMinutes">,
	balance: Balance = BALANCE,
): Readonly<Record<PreferenceId, number>> {
	// Erst verblassen bis jetzt: Sonst stünde Altes gegen die Dämpfung zu stark da, bis zur
	// nächsten Freude, und eine einzige Freude könnte alles sprunghaft verschieben
	const likes = fadedLikes(state, state.livedMinutes, balance);
	const values = PREFERENCE_IDS.map((id) => Math.max(0, likes[id] ?? 0));
	const total =
		values.reduce((sum, value) => sum + value, 0) + balance.likes.prior;
	return Object.fromEntries(
		PREFERENCE_IDS.map((id, i) => [
			id,
			total > 0 ? (values[i] ?? 0) / total : 0,
		]),
	) as Record<PreferenceId, number>;
}

/**
 * Zählt noch ein Streicheln, wenn in dieser Stunde nach dem ersten schon `more` kamen? Die
 * ersten sind nebenbei, danach zählen so viele, wie der Deckel erlaubt.
 */
export const strokeCounts = (
	more: number,
	{ likes: { strokesAside, strokesMorePerHour } }: Balance = BALANCE,
): boolean => more >= strokesAside && more < strokesAside + strokesMorePerHour;

/** Wie stark eine Vorliebe ist: ihr Anteil, gemessen am Anteil für „voll“. Ohne Deckel. */
export const strengthOf = (share: number, balance: Balance = BALANCE): number =>
	share / balance.likes.shareForFull;

/**
 * Andenken beim Verlassen einer Stufe: die stärkste Vorliebe, wenn ihr Anteil
 * deutlich ist (`keepsakeMin` gemessen wie ein Zug); sonst keins.
 */
export function keepsakeOf(
	state: PetState,
	balance: Balance = BALANCE,
): Keepsake | undefined {
	const shares = shareOf(state, balance);
	let best: PreferenceId | undefined;
	for (const id of PREFERENCE_IDS)
		if (best === undefined || shares[id] > shares[best]) best = id;
	if (best === undefined) return undefined;
	return strengthOf(shares[best], balance) >= balance.likes.keepsakeMin
		? { stage: state.stage, preference: best }
		: undefined;
}
