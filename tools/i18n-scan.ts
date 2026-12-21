/**
 * Findet sichtbaren Text, der direkt im JSX steht statt über t() zu kommen.
 * Liest die Datei mit dem Parser, den Vite mitbringt (oxc), statt im Text zu suchen:
 * Typangaben in spitzen Klammern und Pfeile vor JSX lösen so keinen Fehlalarm aus.
 *
 * Gemeldet wird fester Text
 * - zwischen Tags: `<p>Hallo</p>`
 * - als Kind in geschweiften Klammern: `<p>{"Hallo"}</p>`, auch hinter `?:`, `&&`, `||`, `??`
 *   und zusammengeklebt mit `+`
 * - in den Attributen, die Menschen zu sehen oder zu hören bekommen.
 */
import { parseSync } from "vite";

export type Finding = { line: number; text: string };

const TEXT_ATTRIBUTES = new Set([
	"aria-label",
	"aria-description",
	"aria-valuetext",
	"aria-roledescription",
	"aria-placeholder",
	"title",
	"alt",
	"placeholder",
	"label",
]);
const LETTER = /\p{L}/u;
/** Zeichen wie `&nbsp;` oder `&#8211;` sind kein Text. */
const ENTITY = /&#?\w+;/g;

/** Knoten des Syntaxbaums, nur so weit beschrieben, wie die Suche ihn braucht. */
type Node = { type: string; start: number; [key: string]: unknown };

function isNode(value: unknown): value is Node {
	return (
		typeof value === "object" &&
		value !== null &&
		typeof (value as Node).type === "string"
	);
}

/** Feste Texte in einem Ausdruck: Zeichenfolgen, auch in den Zweigen von `?:`, `&&`, `||`, `??` und in Summen. */
function literalTexts(node: unknown): { start: number; text: string }[] {
	if (!isNode(node)) return [];
	switch (node.type) {
		case "Literal":
			return typeof node.value === "string"
				? [{ start: node.start, text: node.value }]
				: [];
		case "TemplateLiteral":
			return (node.quasis as { value: { cooked: string | null } }[]).map(
				(quasi) => ({ start: node.start, text: quasi.value.cooked ?? "" }),
			);
		case "ConditionalExpression":
			return [
				...literalTexts(node.consequent),
				...literalTexts(node.alternate),
			];
		case "LogicalExpression":
			return [...literalTexts(node.left), ...literalTexts(node.right)];
		case "BinaryExpression":
			// Zusammengeklebter Text: "Hallo " + name (src/i18n/README.md, Regel 4)
			return node.operator === "+"
				? [...literalTexts(node.left), ...literalTexts(node.right)]
				: [];
		case "ParenthesizedExpression":
		case "TSAsExpression":
		case "TSSatisfiesExpression":
		case "TSNonNullExpression":
			return literalTexts(node.expression);
		default:
			return [];
	}
}

export function scanJsxForText(
	source: string,
	filename = "datei.tsx",
): Finding[] {
	const { program, errors } = parseSync(filename, source);
	const first = errors[0];
	if (first) {
		throw new Error(`${filename} lässt sich nicht lesen: ${first.message}`);
	}

	const lineOf = (index: number) => source.slice(0, index).split("\n").length;
	const found: { start: number; text: string }[] = [];
	const report = (start: number, raw: string) => {
		const text = raw.replace(ENTITY, " ").trim();
		if (text && LETTER.test(text)) found.push({ start, text });
	};
	const reportAll = (expression: unknown) => {
		for (const literal of literalTexts(expression)) {
			report(literal.start, literal.text);
		}
	};

	const visit = (value: unknown): void => {
		if (Array.isArray(value)) {
			for (const item of value) visit(item);
			return;
		}
		if (!isNode(value)) return;

		if (value.type === "JSXText") {
			// Führender Leerraum gehört nicht zum Text: Die Zeile soll die des ersten Zeichens sein
			const raw = String(value.value);
			report(value.start + raw.length - raw.trimStart().length, raw);
		} else if (value.type === "JSXAttribute") {
			const name = (value.name as { name?: unknown }).name;
			if (typeof name === "string" && TEXT_ATTRIBUTES.has(name)) {
				const content = value.value;
				reportAll(
					isNode(content) && content.type === "JSXExpressionContainer"
						? content.expression
						: content,
				);
			}
		} else if (value.type === "JSXElement" || value.type === "JSXFragment") {
			for (const child of value.children as unknown[]) {
				if (isNode(child) && child.type === "JSXExpressionContainer") {
					reportAll(child.expression);
				}
			}
		}

		for (const key in value) {
			if (key !== "type") visit(value[key]);
		}
	};
	visit(program);

	// In der Reihenfolge, in der die Texte in der Datei stehen
	return found
		.sort((a, b) => a.start - b.start)
		.map(({ start, text }) => ({ line: lineOf(start), text }));
}
