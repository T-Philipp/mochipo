/**
 * Einrichtung nach `npm install` (läuft automatisch über das npm-Skript „prepare“).
 * Ziel: Auf jedem Rechner reicht `npm install` – nichts muss von Hand nachinstalliert werden.
 *
 * - aktiviert den Doku-Wächter als Git-Hook (core.hooksPath = .githooks)
 * - lädt Chromium für Playwright herunter (für Ende-zu-Ende-Tests)
 *
 * In CI und auf Vercel wird beides übersprungen. Ein Fehler hier bricht `npm install` nie ab,
 * sondern meldet nur, was fehlt und wie man es nachholt.
 */
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");

if (process.env.CI || process.env.VERCEL) {
	console.log("Einrichtung: CI/Vercel erkannt – übersprungen.");
	process.exit(0);
}

function step(name: string, fix: string, action: () => void) {
	try {
		action();
		console.log(`Einrichtung: ${name} – ok`);
	} catch (error) {
		console.warn(
			`Einrichtung: ${name} – fehlgeschlagen (${(error as Error).message.split("\n")[0]})`,
		);
		console.warn(`  Nachholen mit: ${fix}`);
	}
}

if (existsSync(join(root, ".git"))) {
	step("Git-Hook (Doku-Wächter)", "npm run hooks:install", () => {
		execFileSync("git", ["config", "core.hooksPath", ".githooks"], {
			cwd: root,
		});
	});
}

step("Playwright-Chromium", "npx playwright install chromium", () => {
	execFileSync("npx", ["playwright", "install", "chromium"], {
		cwd: root,
		stdio: "inherit",
	});
});
