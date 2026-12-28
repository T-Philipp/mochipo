/**
 * Vielfalt: Was bekommt dasselbe Kind beim nächsten Ei? Ein Kind ist hier ein fester
 * Geschmack und eine feste Art zu erziehen, im Alltag eines Profils. Es zieht viele Eier
 * groß, immer auf dieselbe Weise; gezählt wird, wie oft zwei davon gleich ausfallen.
 */
import type { PreferenceId } from "../../src/core/types";
import type { LifeResult } from "./life";
import { PROFILES, type Profile } from "./profiles";

/** Die Erwachsenenform steht nach elf gelebten Tagen fest; ein Ei braucht nicht länger. */
export const VARIETY_DAYS = 13;

const TASTES: readonly (PreferenceId | null)[] = [
	null,
	"nimble",
	"curious",
	"waterbaby",
	"diligent",
	"cuddly",
	"gourmet",
];
/** Lasch, mittel und streng: so oft sagt das Kind Nein und lobt. */
const UPBRINGINGS = [0.1, 0.5, 0.9] as const;
const EVERYDAY = ["schulkind", "streichler", "berufstaetig", "dreimal"];

export interface Child {
	/** Der Alltag, in dem dieses Kind spielt. */
	readonly everyday: Profile;
	readonly taste: PreferenceId | null;
	readonly discipline: number;
	readonly profile: Profile;
}

export const CHILDREN: readonly Child[] = PROFILES.filter(({ id }) =>
	EVERYDAY.includes(id),
).flatMap((everyday) =>
	TASTES.flatMap((taste) =>
		UPBRINGINGS.map((discipline) => ({
			everyday,
			taste,
			discipline,
			profile: {
				...everyday,
				id: `${everyday.id}-${taste ?? "ohne"}-${discipline}`,
				taste,
				discipline,
			},
		})),
	),
);

type Counts = ReadonlyMap<string, number>;

export function countBy<T>(items: readonly T[], key: (item: T) => string) {
	const counts = new Map<string, number>();
	for (const item of items) {
		const name = key(item);
		counts.set(name, (counts.get(name) ?? 0) + 1);
	}
	return counts as Counts;
}

const total = (counts: Counts) =>
	[...counts.values()].reduce((sum, count) => sum + count, 0);

/** Wie wahrscheinlich zwei verschiedene Eier gleich ausfallen, von 0 bis 1. */
export function repeats(counts: Counts): number {
	const all = total(counts);
	if (all < 2) return Number.NaN;
	return [...counts.values()].reduce(
		(sum, count) => sum + (count * (count - 1)) / (all * (all - 1)),
		0,
	);
}

/** Bei welchem Anteil der Eier sich zwei Verteilungen unterscheiden, von 0 bis 1. */
export function shift(a: Counts, b: Counts): number {
	const [allA, allB] = [total(a), total(b)];
	return (
		[...new Set([...a.keys(), ...b.keys()])].reduce(
			(sum, key) =>
				sum + Math.abs((a.get(key) ?? 0) / allA - (b.get(key) ?? 0) / allB),
			0,
		) / 2
	);
}

const mean = (values: readonly number[]) =>
	values.reduce((sum, value) => sum + value, 0) / values.length;

export interface Variety {
	readonly everyday: Profile;
	/** Dasselbe Kind, zwei Eier: gleiche Form, im Schnitt aller Kinder. */
	readonly child: number;
	readonly teen: number;
	readonly adult: number;
	/** Dasselbe beim Kind mit der wenigsten Abwechslung, nur Erwachsene. */
	readonly worst: number;
	/** So oft ändert strenge statt lascher Erziehung die Erwachsenenform. */
	readonly upbringing: number;
	/** So oft nennt das Spiel die Begabung als Grund der Erwachsenenform. */
	readonly gift: number;
	/** Die häufigsten Erwachsenenformen aller Kinder dieses Alltags. */
	readonly adults: Counts;
}

/** `lives`: je Kind aus `CHILDREN` seine Eier, in derselben Reihenfolge. */
export function varietyOf(
	children: readonly Child[],
	lives: readonly (readonly LifeResult[])[],
): Variety[] {
	const rows = children.map((child, i) => {
		const eggs = lives[i] ?? [];
		const formAt = (stage: string) => (life: LifeResult) =>
			life.forms.find((form) => form.startsWith(`${stage}-`)) ?? "–";
		return {
			child,
			eggs,
			kid: repeats(countBy(eggs, formAt("child"))),
			teen: repeats(countBy(eggs, formAt("teen"))),
			adults: countBy(eggs, (life) => life.adultForm ?? "–"),
		};
	});
	return [...new Set(children.map(({ everyday }) => everyday))].map(
		(everyday) => {
			const mine = rows.filter((row) => row.child.everyday === everyday);
			const adult = mine.map((row) => repeats(row.adults));
			const raised = (taste: PreferenceId | null, discipline: number) =>
				mine.find(
					({ child }) =>
						child.taste === taste && child.discipline === discipline,
				)?.adults ?? new Map();
			const eggs = mine.flatMap((row) => row.eggs);
			return {
				everyday,
				child: mean(mine.map((row) => row.kid)),
				teen: mean(mine.map((row) => row.teen)),
				adult: mean(adult),
				worst: Math.max(...adult),
				upbringing: mean(
					TASTES.map((taste) =>
						shift(raised(taste, UPBRINGINGS[0]), raised(taste, UPBRINGINGS[2])),
					),
				),
				gift: eggs.filter((life) => life.byGift).length / eggs.length,
				adults: countBy(eggs, (life) => life.adultForm ?? "–"),
			};
		},
	);
}
