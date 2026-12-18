/**
 * Deterministischer Zufall (M1.2). Reine Funktion, kein Zustand, kein `Math.random`.
 *
 * Jeder Wurf hängt nur von Startwert, Minute und Kanal ab – nicht davon, wie oft
 * vorher gewürfelt wurde. Deshalb kommt dasselbe heraus, egal wie oft die App
 * geöffnet wird und in wie vielen Schritten die Simulation nachholt.
 *
 * Jede Ereignisart würfelt auf einem eigenen Kanal. Ein neuer Kanal verschiebt die
 * Würfe der anderen nicht. Der Name eines Kanals ist eine stabile ID: Wer ihn
 * umbenennt, ändert das Schicksal lebender Tiere – das ist eine Regeländerung
 * (`RULES_VERSION`). Dasselbe gilt für jede Änderung an der Rechnung hier; ein Test
 * hält deshalb feste Werte fest.
 */

/** Kanäle, auf denen die Regeln würfeln. Weitere kommen mit ihren Aufgaben dazu. */
export const CHANNELS = {
	sicknessFromPoop: "sickness-poop",
	sicknessFromSnack: "sickness-snack",
	sicknessFromHunger: "sickness-hunger",
	sicknessSeverity: "sickness-severity",
	whining: "whining",
	/** Will Mochipo beim Ankommen des Spielers naschen? (M3.22, BK) */
	whiningOnArrival: "whining-arrival",
	/** Abstand eines weiteren Häufchens aus derselben Fütterung (M2.15 f, AE3). */
	poopSpacing: "poop-spacing",
	/** Wird Mochipo beim Spielen oder Naschen schmutzig? (M2.15 f, AE2) */
	dirt: "dirt",
	/** Vorsilbe: Je Zug würfelt das Temperament auf `temperament-<Zug>`. */
	temperament: "temperament",
	/** Vorsilbe (M3.15): Verweigert Mochipo einen Handgriff? `refusal-<Lage>`. */
	refusal: "refusal",
} as const;

/** Verwürfelt 32 Bit gründlich: Jedes Bit der Eingabe wirkt auf jedes der Ausgabe. */
function mix(value: number): number {
	let h = value;
	h ^= h >>> 16;
	h = Math.imul(h, 0x7feb352d);
	h ^= h >>> 15;
	h = Math.imul(h, 0x846ca68b);
	h ^= h >>> 16;
	return h >>> 0;
}

/** Macht aus dem Namen eines Kanals eine Zahl (FNV-1a). */
function hashText(text: string): number {
	let h = 0x811c9dc5;
	for (let i = 0; i < text.length; i++) {
		h ^= text.charCodeAt(i);
		h = Math.imul(h, 0x01000193);
	}
	return h >>> 0;
}

/**
 * Ein Wurf: gleichmäßig verteilte Zahl von 0 (einschließlich) bis 1 (ausschließlich).
 *
 * Alle Zahlen werden wie ganze Zahlen mit 32 Bit behandelt: Nachkommastellen fallen
 * weg, was nicht darstellbar ist (NaN), zählt als 0, größere Werte laufen um.
 *
 * Grenze: Gerechnet wird mit 32 Bit. Zwei Tiere können deshalb – selten, etwa eines
 * von 30.000 Paaren – zeitversetzt dieselbe Folge von Würfen haben. Für das Spiel
 * ist das unerheblich, weil Würfe nur zählen, wenn die Pflege sie auslöst.
 *
 * @param seed Startwert des Tiers (`Pet.seed`), ganze Zahl von 0 bis 2^32 − 1
 * @param minute ganze Zahl ab 0, üblicherweise die Uhr-Minute
 * @param channel Ereignisart, siehe `CHANNELS`; frei wählbar für Neues
 * @param index der wievielte Wurf dieser Art in dieser Minute, ab 0 – etwa beim
 *   zweiten Snack in derselben Minute
 */
export function rand(
	seed: number,
	minute: number,
	channel: string,
	index = 0,
): number {
	let h = mix((seed ^ 0x9e3779b9) >>> 0);
	h = mix((h ^ minute) >>> 0);
	h = mix((h ^ hashText(channel)) >>> 0);
	h = mix((h ^ index) >>> 0);
	return h / 0x1_0000_0000;
}
