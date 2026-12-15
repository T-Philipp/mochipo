/** Mehrzahlformen nach Intl.PluralRules; „other“ ist immer Pflicht. */
export type PluralForms = {
	readonly zero?: string;
	readonly one?: string;
	readonly two?: string;
	readonly few?: string;
	readonly many?: string;
	readonly other: string;
};

/** Ein Wörterbuch: verschachtelte Objekte, Blätter sind Texte oder Mehrzahlformen. */
export type Dictionary = {
	readonly [key: string]: string | PluralForms | Dictionary;
};

/** Gleiche Struktur wie die Referenz, aber jeder Text ist ein beliebiger String. */
export type Widen<T> = {
	readonly [K in keyof T]: T[K] extends string
		? string
		: T[K] extends { readonly other: string }
			? { readonly [F in keyof T[K]]: string }
			: Widen<T[K]>;
};

type IsPlural<T> = T extends { readonly other: string } ? true : false;

/** Alle Schlüsselpfade bis zu einem Text oder einer Mehrzahlform, z. B. "action.play". */
export type MessageKey<T, Prefix extends string = ""> = {
	[K in keyof T & string]: T[K] extends string
		? `${Prefix}${K}`
		: IsPlural<T[K]> extends true
			? `${Prefix}${K}`
			: MessageKey<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

/** Wert hinter einem Schlüsselpfad. */
export type MessageAt<
	T,
	P extends string,
> = P extends `${infer Head}.${infer Rest}`
	? Head extends keyof T
		? MessageAt<T[Head], Rest>
		: never
	: P extends keyof T
		? T[P]
		: never;

/** Platzhalter {name} aus einem Text. */
type Placeholders<S> = S extends `${string}{${infer Name}}${infer Rest}`
	? Name | Placeholders<Rest>
	: never;

type PlaceholdersOf<V> = V extends string
	? Placeholders<V>
	: V extends PluralForms
		? Placeholders<V[keyof V]> | "count"
		: never;

export type ParamValue = string | number;

/** Parameter, die ein Schlüssel verlangt. Mehrzahl-Texte verlangen immer „count“. */
export type ParamsFor<T, K extends string> = [
	PlaceholdersOf<MessageAt<T, K>>,
] extends [never]
	? []
	: [
			params: {
				readonly [P in PlaceholdersOf<MessageAt<T, K>> &
					string]: P extends "count" ? number : ParamValue;
			},
		];
