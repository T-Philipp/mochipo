/**
 * Findet sichtbaren Text, der direkt im JSX steht statt über t() zu kommen.
 * Bewusst einfach gehalten (Textsuche, kein Parser): erkennt Text zwischen Tags
 * sowie Text in den Attributen, die Menschen zu sehen oder zu hören bekommen.
 */

export type Finding = { line: number; text: string };

const TEXT_ATTRIBUTES = [
	"aria-label",
	"aria-description",
	"title",
	"alt",
	"placeholder",
	"label",
];
const LETTER = /\p{L}/u;

export function scanJsxForText(source: string): Finding[] {
	const findings: Finding[] = [];
	const lineOf = (index: number) => source.slice(0, index).split("\n").length;

	// Text zwischen > und < (nicht in geschweiften Klammern)
	for (const match of source.matchAll(/>([^<>{}]+)</g)) {
		const text = match[1]?.trim() ?? "";
		if (text && LETTER.test(text))
			findings.push({ line: lineOf(match.index), text });
	}

	// Feste Texte in sichtbaren Attributen: aria-label="…" oder aria-label={"…"}
	const attr = new RegExp(
		`\\b(?:${TEXT_ATTRIBUTES.join("|")})=(?:"([^"]*)"|'([^']*)'|\\{\\s*["'\`]([^"'\`]*)["'\`]\\s*\\})`,
		"g",
	);
	for (const match of source.matchAll(attr)) {
		const text = (match[1] ?? match[2] ?? match[3] ?? "").trim();
		if (text && LETTER.test(text))
			findings.push({ line: lineOf(match.index), text });
	}

	return findings.sort((a, b) => a.line - b.line);
}
