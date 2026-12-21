/**
 * npm run check:i18n – schlägt fehl, wenn sichtbarer Text direkt im JSX steht.
 * Gelesen wird mit einem Parser (tools/i18n-scan.ts), nicht per Textsuche.
 * Die Vollständigkeit der Sprachen prüfen der Typ `Messages` und src/i18n/i18n.test.ts.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { scanJsxForText } from "./i18n-scan.ts";

const root = join(import.meta.dirname, "..");
const src = join(root, "src");

/** Alle Dateien mit JSX unter `src/`, ohne Tests. */
const tsxFiles = readdirSync(src, { recursive: true, encoding: "utf8" })
	.filter((name) => name.endsWith(".tsx") && !name.includes(".test."))
	.sort()
	.map((name) => join(src, name));

let problems = 0;
for (const file of tsxFiles) {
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
		`\n${problems} Text(e) ohne i18n gefunden. Regeln: src/i18n/README.md`,
	);
	process.exit(1);
}
console.log("i18n: keine Texte direkt im JSX gefunden.");
