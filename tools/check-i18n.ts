/**
 * npm run check:i18n – schlägt fehl, wenn sichtbarer Text direkt im JSX steht.
 * Gelesen wird mit einem Parser (tools/i18n-scan.ts), nicht per Textsuche.
 * Die Vollständigkeit der Sprachen prüfen der Typ `Messages` und src/i18n/i18n.test.ts.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { scanJsxForText } from "./i18n-scan.ts";

const root = join(import.meta.dirname, "..");

function tsxFiles(dir: string): string[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) return tsxFiles(path);
		return entry.name.endsWith(".tsx") && !entry.name.includes(".test.")
			? [path]
			: [];
	});
}

let problems = 0;
for (const file of tsxFiles(join(root, "src"))) {
	const name = relative(root, file);
	try {
		for (const finding of scanJsxForText(readFileSync(file, "utf8"), name)) {
			problems++;
			console.error(
				`${name}:${finding.line}  Text direkt im JSX: "${finding.text}" – bitte über t() aus src/i18n`,
			);
		}
	} catch (error) {
		// Syntaxfehler: Die Typprüfung nennt die Stelle genauer
		problems++;
		console.error(error instanceof Error ? error.message : String(error));
	}
}

if (problems > 0) {
	console.error(
		`\n${problems} Text(e) ohne i18n gefunden. Regeln: docs/i18n.md`,
	);
	process.exit(1);
}
console.log("i18n: keine Texte direkt im JSX gefunden.");
