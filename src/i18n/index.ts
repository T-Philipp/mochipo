import { signal } from "@preact/signals";
import { de } from "./de";
import { createTranslator, detectLocale } from "./translate";
import type { MessageKey, ParamsFor, Widen } from "./types";

/** Struktur aller Sprachen. Die Texte selbst sind frei, nur die Schlüssel sind fest. */
export type Messages = Widen<typeof de>;

/** Alle verfügbaren Sprachen. Neue Sprache: Datei anlegen und hier eintragen (siehe src/i18n/README.md). */
export const locales = { de } as const satisfies Record<string, Messages>;
export type Locale = keyof typeof locales;

export const defaultLocale: Locale = "de";

const browserLanguages =
	typeof navigator === "undefined" ? [] : navigator.languages;

/** Aktuelle Sprache als Signal – Komponenten, die t() nutzen, aktualisieren sich bei Wechsel. */
export const locale = signal<Locale>(
	detectLocale(
		browserLanguages,
		Object.keys(locales) as Locale[],
		defaultLocale,
	),
);

const translators = Object.fromEntries(
	Object.entries(locales).map(([code, messages]) => [
		code,
		createTranslator(code, messages),
	]),
) as Record<Locale, ReturnType<typeof createTranslator>>;

export type Key = MessageKey<typeof de>;

/** Übersetzt einen Schlüssel. Schlüssel und Parameter sind typgeprüft. */
export function t<K extends Key>(
	key: K,
	...args: ParamsFor<typeof de, K>
): string {
	return translators[locale.value](key, args[0] ?? {});
}

/**
 * Name einer Form. Formen sind im Kern nur Zeichenketten; eine unbekannte zeigt
 * ihre ID, damit nichts leer bleibt.
 */
export function formName(id: string): string {
	return id in de.form ? t(`form.${id as keyof typeof de.form}`) : id;
}

/**
 * Warum Mochipo diese Form bekommen hat, klein unter dem Namen; `undefined` für Formen
 * ohne Grund (Ei, Baby) und unbekannte.
 */
export function formReason(id: string): string | undefined {
	return id in de.formReason
		? t(`formReason.${id as keyof typeof de.formReason}`)
		: undefined;
}

/** Statt des Grundes, wenn die angeborene Begabung den Ausschlag gab; sonst `undefined`. */
export function giftReason(id: string): string | undefined {
	return id in de.giftReason
		? t(`giftReason.${id as keyof typeof de.giftReason}`)
		: undefined;
}

/** Zahlen, Daten und Zeitspannen immer über Intl in der aktuellen Sprache formatieren. */
export const fmt = {
	number: (value: number, options?: Intl.NumberFormatOptions) =>
		new Intl.NumberFormat(locale.value, options).format(value),
	date: (value: Date | number, options?: Intl.DateTimeFormatOptions) =>
		new Intl.DateTimeFormat(locale.value, options).format(value),
	relative: (
		value: number,
		unit: Intl.RelativeTimeFormatUnit,
		options?: Intl.RelativeTimeFormatOptions,
	) => new Intl.RelativeTimeFormat(locale.value, options).format(value, unit),
	/** Aufzählung wie „Purzelbaum, Pfannkuchen und Sternsprung“. */
	list: (values: readonly string[]) =>
		new Intl.ListFormat(locale.value, { type: "conjunction" }).format(values),
};
