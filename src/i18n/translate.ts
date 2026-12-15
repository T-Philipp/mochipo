import type { Dictionary, ParamValue, PluralForms } from "./types";

function isPlural(value: unknown): value is PluralForms {
	return typeof value === "object" && value !== null && "other" in value;
}

function lookup(
	dictionary: Dictionary,
	key: string,
): string | PluralForms | undefined {
	let node: unknown = dictionary;
	for (const part of key.split(".")) {
		if (typeof node !== "object" || node === null) return undefined;
		node = (node as Record<string, unknown>)[part];
	}
	if (typeof node === "string" || isPlural(node)) return node;
	return undefined;
}

/**
 * Erzeugt eine Übersetzungsfunktion für eine Sprache.
 * Reine Funktion ohne Zugriff auf Browser oder globalen Zustand – dadurch testbar.
 */
export function createTranslator(locale: string, dictionary: Dictionary) {
	const pluralRules = new Intl.PluralRules(locale);
	const numberFormat = new Intl.NumberFormat(locale);

	const format = (value: ParamValue) =>
		typeof value === "number" ? numberFormat.format(value) : value;

	return (
		key: string,
		params: Readonly<Record<string, ParamValue>> = {},
	): string => {
		const entry = lookup(dictionary, key);
		if (entry === undefined) return key;

		let text: string;
		if (isPlural(entry)) {
			const count = params.count;
			const category =
				typeof count === "number" ? pluralRules.select(count) : "other";
			text =
				(count === 0 ? entry.zero : undefined) ??
				entry[category] ??
				entry.other;
		} else {
			text = entry;
		}

		return text.replace(/\{(\w+)\}/g, (match, name: string) => {
			const value = params[name];
			return value === undefined ? match : format(value);
		});
	};
}

/** Wählt die beste verfügbare Sprache aus den Browser-Sprachen, Rückfall auf den Standard. */
export function detectLocale<L extends string>(
	preferred: readonly string[],
	available: readonly L[],
	fallback: L,
): L {
	for (const wanted of preferred) {
		const lower = wanted.toLowerCase();
		const exact = available.find((l) => l.toLowerCase() === lower);
		if (exact) return exact;
		const base = lower.split("-")[0];
		const byBase = available.find(
			(l) => l.toLowerCase().split("-")[0] === base,
		);
		if (byBase) return byBase;
	}
	return fallback;
}
